module Orca.CSharp.WorkspaceSymbols

open System
open Microsoft.CodeAnalysis
open Microsoft.CodeAnalysis.FindSymbols
open Ionide.LanguageServerProtocol.Types
open CSharpLanguageServer.Lsp.Workspace
open CSharpLanguageServer.Lsp.WorkspaceFolder
open CSharpLanguageServer.Roslyn.Conversions
open CSharpLanguageServer.Runtime.RequestScheduling
open CSharpLanguageServer.Types

// Include the declaring namespace/type in the picker, even for linked files
// and multiple declarations in the same source file.
let handle (context: RequestContext) (p: WorkspaceSymbolParams) = async {
    let! folders = context.GetWorkspaceFolderList()
    let! ct = Async.CancellationToken
    let matches = ResizeArray<int * SymbolInformation>()
    let split = p.Query.LastIndexOf('.')
    let qualifier, name = if split < 0 then "", p.Query else p.Query.Substring(0, split), p.Query.Substring(split + 1)
    for folder in folders do
        let! wf, solution = context.LoadWorkspaceFolder(folder.Uri)
        match wf, solution with
        | Some loaded, Some solution when not (String.IsNullOrWhiteSpace name) ->
            let! symbols =
                SymbolFinder.FindSourceDeclarationsWithPatternAsync(solution, name, SymbolFilter.TypeAndMember, cancellationToken = ct)
                |> Async.AwaitTask
            for symbol in symbols do
                ct.ThrowIfCancellationRequested()
                let exact = String.Equals(symbol.Name, name, StringComparison.OrdinalIgnoreCase)
                let container = symbol.ContainingSymbol.ToDisplayString()
                let toUri path = workspaceFolderPathToUri path loaded
                for item in SymbolInformation.fromSymbol toUri SymbolDisplayFormat.MinimallyQualifiedFormat symbol do
                    if qualifier = "" || container.Equals(qualifier, StringComparison.OrdinalIgnoreCase)
                       || container.EndsWith("." + qualifier, StringComparison.OrdinalIgnoreCase) then
                        let rank =
                            if not exact then 2
                            elif qualifier = "" || container.Equals(qualifier, StringComparison.OrdinalIgnoreCase) then 0
                            else 1
                        matches.Add(rank, { item with ContainerName = Some container })
        | _ -> ()
    let rows =
        matches
        |> Seq.distinct
        |> Seq.sortBy (fun (rank, item) -> rank, item.Name, item.ContainerName, item.Location)
        |> Seq.map snd
        |> Seq.toArray
    return rows, LspWorkspaceUpdate.Empty
}
