using System.Collections.Immutable;
using System.IO.Compression;
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using System.Text;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Emit;
using Microsoft.CodeAnalysis.Text;

sealed class EditSession : IDisposable
{
    // Portable PDB custom debug information identifiers defined by Roslyn.
    static readonly Guid EmbeddedSourceKind = new("0e8a571b-6926-466e-b4ad-8ab04611f5fe");
    static readonly Guid LocalSlotMap = new("755f52a8-91c5-45be-b4b8-209571e552bd");
    static readonly Guid LambdaMap = new("a643004c-0240-496f-a783-30d64f4979de");
    static readonly Guid StateMachineMap = new("8b78cd68-2ede-420b-980b-e15884b8aaa3");
    readonly string directory;
    readonly MetadataReaderProvider symbols;
    readonly PEReader pe;
    readonly ModuleMetadata module;
    CSharpCompilation compilation;
    EmitBaseline baseline;
    (CSharpCompilation Compilation, EmitBaseline Baseline)? pending;

    public EditSession(string directory, string program)
    {
        this.directory = directory;
        var cwd = Directory.GetCurrentDirectory();
        var arguments = JsonSerializer.Deserialize<string[]>(File.ReadAllText(Path.Combine(directory, "compiler.json")))!;
        var args = CSharpCommandLineParser.Default.Parse(arguments, cwd, null);
        CheckErrors(args.Errors);
        if (args.CompilationOptions.OptimizationLevel != OptimizationLevel.Debug)
            throw new InvalidOperationException("Hot Reload requires a Debug build.");

        pe = new PEReader(File.OpenRead(program), PEStreamOptions.PrefetchEntireImage);
        module = ModuleMetadata.CreateFromImage(pe.GetEntireImage().GetContent());
        if (!pe.TryOpenAssociatedPortablePdb(program, File.OpenRead, out var pdb, out _))
            throw new InvalidOperationException("Hot Reload needs matching portable debug symbols.");
        symbols = pdb!;
        var reader = symbols.GetMetadataReader();
        var sources = args.SourceFiles.Select(f => f.Path).ToHashSet();
        var trees = new Dictionary<string, SyntaxTree>();
        foreach (var handle in reader.Documents)
        {
            var doc = reader.GetDocument(handle);
            var name = reader.GetString(doc.Name);
            using var stream = sources.Contains(name) ? File.OpenRead(name) : EmbeddedSource(reader, handle);
            var text = SourceText.From(stream, args.Encoding ?? Encoding.UTF8, args.ChecksumAlgorithm);
            if (!text.GetChecksum().AsSpan().SequenceEqual(reader.GetBlobBytes(doc.Hash)))
                throw new InvalidOperationException("The saved source differs from the debug build. Restart to capture it.");
            trees[name] = CSharpSyntaxTree.ParseText(text, args.ParseOptions, name);
        }
        if (!sources.All(trees.ContainsKey))
            throw new InvalidOperationException("Missing debug symbols for " + string.Join(", ", sources.Except(trees.Keys).Take(3)));
        var references = args.MetadataReferences.Select(r =>
            MetadataReference.CreateFromFile(Path.GetFullPath(r.Reference, cwd), r.Properties));
        compilation = CSharpCompilation.Create(pe.GetMetadataReader().GetString(pe.GetMetadataReader().GetAssemblyDefinition().Name),
            args.SourceFiles.Select(f => trees[f.Path]).Concat(trees.Where(t => !sources.Contains(t.Key)).Select(t => t.Value)),
            references, args.CompilationOptions);
        CheckErrors(compilation.GetDiagnostics());
        baseline = EmitBaseline.CreateInitialBaseline(compilation, module, method =>
            EditAndContinueMethodDebugInformation.Create(
                DebugBlob(reader, method, LocalSlotMap), DebugBlob(reader, method, LambdaMap), DebugBlob(reader, method, StateMachineMap)),
            method =>
        {
            var rva = pe.GetMetadataReader().GetMethodDefinition(method).RelativeVirtualAddress;
            return rva == 0 ? default : pe.GetMethodBody(rva).LocalSignature;
        }, hasPortableDebugInformation: true);
    }

    static ImmutableArray<byte> DebugBlob(MetadataReader reader, MethodDefinitionHandle method, Guid kind)
    {
        foreach (var handle in reader.GetCustomDebugInformation(method))
        {
            var info = reader.GetCustomDebugInformation(handle);
            if (reader.GetGuid(info.Kind) == kind) return reader.GetBlobContent(info.Value);
        }
        return default;
    }

    static Stream EmbeddedSource(MetadataReader reader, DocumentHandle document)
    {
        // The C# compiler embeds generator output in portable PDBs.
        foreach (var handle in reader.GetCustomDebugInformation(document))
        {
            var info = reader.GetCustomDebugInformation(handle);
            if (reader.GetGuid(info.Kind) != EmbeddedSourceKind) continue;
            var blob = reader.GetBlobReader(info.Value);
            var uncompressedSize = blob.ReadInt32();
            var bytes = blob.ReadBytes(blob.RemainingBytes);
            if (uncompressedSize == 0) return new MemoryStream(bytes);
            using var inflater = new DeflateStream(new MemoryStream(bytes), CompressionMode.Decompress);
            var result = new MemoryStream();
            inflater.CopyTo(result);
            result.Position = 0;
            return result;
        }
        throw new InvalidOperationException("The debug symbols do not contain all generated source.");
    }

    public string? Prepare(string file, string? editorText)
    {
        var old = compilation.SyntaxTrees.FirstOrDefault(t => t.FilePath == file)
            ?? throw new InvalidOperationException("This file is outside the startup assembly. Restart to apply its changes.");
        using var stream = File.OpenRead(file);
        var text = SourceText.From(stream, old.Encoding, old.GetText().ChecksumAlgorithm);
        if (editorText != null && text.ToString().ReplaceLineEndings("\n") != editorText.ReplaceLineEndings("\n"))
            throw new InvalidOperationException("Save this file before applying changes.");
        if (text.ContentEquals(old.GetText())) return null;
        var tree = old.WithChangedText(text);
        var next = compilation.ReplaceSyntaxTree(old, tree);
        CheckErrors(next.GetDiagnostics());

        var previousMethods = old.GetRoot().DescendantNodes().OfType<MethodDeclarationSyntax>().ToArray();
        var currentRoot = tree.GetRoot();
        var currentMethods = currentRoot.DescendantNodes().OfType<MethodDeclarationSyntax>().ToArray();
        var unsupported = "Restart to apply changes outside ordinary method bodies or edits that move source lines.";
        if (previousMethods.Length != currentMethods.Length) throw new InvalidOperationException(unsupported);
        var edits = new List<SemanticEdit>();
        var replacedBodies = new Dictionary<SyntaxNode, SyntaxNode>();
        var previousModel = compilation.GetSemanticModel(old);
        var currentModel = next.GetSemanticModel(tree);
        foreach (var (before, after) in previousMethods.Zip(currentMethods))
        {
            SyntaxNode? a = (SyntaxNode?)before.Body ?? before.ExpressionBody;
            SyntaxNode? b = (SyntaxNode?)after.Body ?? after.ExpressionBody;
            if (a?.ToFullString() == b?.ToFullString()) continue;
            if (a == null || b == null || a.GetLocation().GetLineSpan().EndLinePosition.Line != b.GetLocation().GetLineSpan().EndLinePosition.Line
                || before.Modifiers.Any(SyntaxKind.AsyncKeyword) || Complex(a) || Complex(b))
                throw new InvalidOperationException(unsupported);
            replacedBodies.Add(b, a);
            edits.Add(new SemanticEdit(SemanticEditKind.Update, previousModel.GetDeclaredSymbol(before), currentModel.GetDeclaredSymbol(after)));
        }
        if (edits.Count == 0 || currentRoot.ReplaceNodes(replacedBodies.Keys, (body, _) => replacedBodies[body]).ToFullString() != old.GetRoot().ToFullString())
            throw new InvalidOperationException(unsupported);

        // NetCoreDbg retains each generation's PDB until the debugging session ends.
        var generation = Guid.NewGuid().ToString("N");
        var output = Directory.CreateDirectory(Path.Combine(directory, generation)).FullName;
        using var md = File.Create(Path.Combine(output, "delta.metadata"));
        using var il = File.Create(Path.Combine(output, "delta.il"));
        using var pdb = File.Create(Path.Combine(output, "delta.pdb"));
        var result = next.EmitDifference(baseline, edits, _ => false, md, il, pdb);
        CheckErrors(result.Diagnostics);
        if (!result.Success || result.Baseline == null) throw new InvalidOperationException("Roslyn could not compile this update.");
        // Unedited methods retain their line positions. Updated methods have fresh sequence points in the delta PDB.
        File.WriteAllBytes(Path.Combine(output, "delta.lines"), new byte[4]);
        pending = (next, result.Baseline);
        return generation;
    }

    static bool Complex(SyntaxNode body) => body.ContainsDirectives || body.DescendantNodes().Any(n =>
        n is AnonymousFunctionExpressionSyntax or LocalFunctionStatementSyntax or YieldStatementSyntax or QueryExpressionSyntax or AnonymousObjectCreationExpressionSyntax);

    static void CheckErrors(IEnumerable<Diagnostic> diagnostics)
    {
        var errors = diagnostics.Where(d => d.Severity == DiagnosticSeverity.Error).Take(3).ToArray();
        if (errors.Length != 0) throw new InvalidOperationException(string.Join("\n", errors.Select(e => e.ToString())));
    }

    public void Commit()
    {
        (compilation, baseline) = pending!.Value;
        pending = null;
    }

    public void Dispose()
    {
        symbols.Dispose();
        module.Dispose();
        pe.Dispose();
    }
}
