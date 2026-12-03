module Orca.CSharp.ExternalDefinition

open Microsoft.CodeAnalysis
open Ionide.LanguageServerProtocol.Types
open CSharpLanguageServer.Lsp.Workspace
open CSharpLanguageServer.Lsp.WorkspaceFolder
open CSharpLanguageServer.Runtime.RequestScheduling
open CSharpLanguageServer.Types

let private format =
    SymbolDisplayFormat(
        typeQualificationStyle = SymbolDisplayTypeQualificationStyle.NameAndContainingTypesAndNamespaces,
        genericsOptions = SymbolDisplayGenericsOptions.IncludeTypeParameters,
        kindOptions = SymbolDisplayKindOptions.IncludeTypeKeyword,
        memberOptions = (SymbolDisplayMemberOptions.IncludeAccessibility ||| SymbolDisplayMemberOptions.IncludeModifiers
                         ||| SymbolDisplayMemberOptions.IncludeParameters ||| SymbolDisplayMemberOptions.IncludeType),
        parameterOptions = (SymbolDisplayParameterOptions.IncludeType ||| SymbolDisplayParameterOptions.IncludeName
                            ||| SymbolDisplayParameterOptions.IncludeParamsRefOut ||| SymbolDisplayParameterOptions.IncludeDefaultValue),
        miscellaneousOptions = (SymbolDisplayMiscellaneousOptions.UseSpecialTypes ||| SymbolDisplayMiscellaneousOptions.EscapeKeywordIdentifiers))

type Document = { Title: string; Source: string; Range: Range }

let private metadata (symbol: ISymbol) =
    let symbol =
        match symbol with
        | :? IMethodSymbol as m when not (isNull m.ReducedFrom) -> m.ReducedFrom.OriginalDefinition :> ISymbol
        | _ -> symbol.OriginalDefinition
    let isType = symbol :? INamedTypeSymbol
    let prefix = if isType then "" else symbol.ContainingType.ToDisplayString(format) + "\n{\n    "
    let parts = symbol.ToDisplayParts(format)
    let line = if isType then 0u else 2u
    let mutable column = if isType then 0u else 4u
    let mutable range = None
    for part in parts do
        let text = part.ToString()
        if range.IsNone && SymbolEqualityComparer.Default.Equals(part.Symbol, symbol) then
            range <- Some { Start = { Line = line; Character = column }; End = { Line = line; Character = column + uint32 text.Length } }
        column <- column + uint32 text.Length
    { Title = symbol.ContainingAssembly.Identity.Name + " · Metadata"
      Source = prefix + (parts |> Seq.map string |> String.concat "") + (if isType then "" else ";\n}")
      Range = defaultArg range { Start = { Line = line; Character = 0u }; End = { Line = line; Character = column } } }

let handle (context: RequestContext) (p: DefinitionParams) = async {
    let! folder, _ = context.LoadWorkspaceFolder(p.TextDocument.Uri)
    let! ct = Async.CancellationToken
    let! document = async {
        match folder with
        | None -> return None
        | Some wf ->
            let! resolved = workspaceFolderDocumentSymbol AnyDocument p.TextDocument.Uri p.Position wf
            match resolved with
            | None -> return None
            | Some(symbol, _, _) ->
                let symbol = match symbol with :? IAliasSymbol as alias -> alias.Target :> ISymbol | _ -> symbol
                match symbol.Locations |> Seq.tryFind (fun l -> l.IsInSource && not (isNull l.SourceTree)) with
                | Some location ->
                    let span = location.GetLineSpan()
                    let point (p: Text.LinePosition) = { Line = uint32 p.Line; Character = uint32 p.Character }
                    let! source = location.SourceTree.GetTextAsync(ct) |> Async.AwaitTask
                    return Some { Title = System.IO.Path.GetFileName(span.Path); Source = source.ToString()
                                  Range = { Start = point span.StartLinePosition; End = point span.EndLinePosition } }
                | None when symbol.ContainingAssembly <> null
                            && (symbol :? INamedTypeSymbol || symbol.ContainingType <> null)
                            && (symbol.Locations |> Seq.exists (fun l -> l.IsInMetadata)) ->
                    return Some(metadata symbol)
                | _ -> return None
    }
    return document, LspWorkspaceUpdate.Empty
}
