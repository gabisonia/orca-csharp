module Orca.CSharp.TestDeclarations

open Microsoft.CodeAnalysis
open Microsoft.CodeAnalysis.CSharp.Syntax
open Ionide.LanguageServerProtocol.Types
open CSharpLanguageServer.Lsp.Workspace
open CSharpLanguageServer.Lsp.WorkspaceFolder
open CSharpLanguageServer.Runtime.RequestScheduling
open CSharpLanguageServer.Types

type Params = { TextDocument: TextDocumentIdentifier }
type Row = { Line: int; Name: string; Methods: string array; IsClass: bool }

let rec private testAttribute (symbol: INamedTypeSymbol) =
    if isNull symbol then false
    else
        match symbol.ToDisplayString() with
        | "Xunit.FactAttribute" | "NUnit.Framework.TestAttribute" | "NUnit.Framework.TestCaseAttribute"
        | "NUnit.Framework.TestCaseSourceAttribute" | "NUnit.Framework.TheoryAttribute"
        | "Microsoft.VisualStudio.TestTools.UnitTesting.TestMethodAttribute" | "TUnit.Core.TestAttribute" -> true
        | _ -> testAttribute symbol.BaseType

let private isTest (symbol: ISymbol) =
    symbol :? IMethodSymbol && symbol.GetAttributes() |> Seq.exists (fun a -> testAttribute a.AttributeClass)

let private qualified (method: ISymbol) = method.ContainingType.ToDisplayString() + "." + method.Name

let handle (context: RequestContext) (p: Params) = async {
    let! folder, _ = context.LoadWorkspaceFolder(p.TextDocument.Uri)
    let rows = ResizeArray<Row>()
    match folder |> Option.bind (workspaceFolderDocument UserDocument p.TextDocument.Uri) with
    | None -> ()
    | Some doc ->
        let! ct = Async.CancellationToken
        let! root = doc.GetSyntaxRootAsync(ct) |> Async.AwaitTask
        let! model = doc.GetSemanticModelAsync(ct) |> Async.AwaitTask
        for item in root.DescendantNodes() do
            match item with
            | :? MethodDeclarationSyntax as method when method.AttributeLists.Count > 0 ->
                let symbol = model.GetDeclaredSymbol(method, ct)
                if not (isNull symbol) && isTest symbol then
                    rows.Add { Line = method.Identifier.GetLocation().GetLineSpan().StartLinePosition.Line
                               Name = symbol.Name; Methods = [|qualified symbol|]; IsClass = false }
            | :? TypeDeclarationSyntax as ty ->
                match model.GetDeclaredSymbol(ty, ct) with
                | :? INamedTypeSymbol as symbol ->
                    let methods = symbol.GetMembers() |> Seq.filter isTest |> Seq.map qualified |> Seq.distinct |> Seq.toArray
                    if methods.Length > 0 then
                        rows.Add { Line = ty.Identifier.GetLocation().GetLineSpan().StartLinePosition.Line
                                   Name = symbol.Name; Methods = methods; IsClass = true }
                | _ -> ()
            | _ -> ()
    return rows.ToArray(), LspWorkspaceUpdate.Empty
}
