module Orca.CSharp.WorkspaceSymbols

open System
open System.Collections.Concurrent
open System.Collections.Generic
open System.IO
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
let private find (context: RequestContext) (query: string) includeUri = async {
    let! folders = context.GetWorkspaceFolderList()
    let! ct = Async.CancellationToken
    let matches = ResizeArray<int * SymbolInformation>()
    let split = query.LastIndexOf('.')
    let qualifier, name = if split < 0 then "", query else query.Substring(0, split), query.Substring(split + 1)
    for folder in folders do
        let! wf, solution = context.LoadWorkspaceFolder(folder.Uri)
        match wf, solution with
        | Some loaded, Some solution when not (String.IsNullOrWhiteSpace name) ->
            let! symbols =
                SymbolFinder.FindSourceDeclarationsWithPatternAsync(solution, name, SymbolFilter.TypeAndMember, cancellationToken = ct)
                |> Async.AwaitTask
            let uris = Dictionary<_, _>()
            let toUri path =
                match uris.TryGetValue path with
                | true, uri -> uri
                | _ ->
                    let uri = workspaceFolderPathToUri path loaded
                    uris[path] <- uri
                    uri
            for symbol in symbols do
                ct.ThrowIfCancellationRequested()
                let exact = String.Equals(symbol.Name, name, StringComparison.OrdinalIgnoreCase)
                let container = symbol.ContainingSymbol.ToDisplayString()
                if qualifier = "" || container.Equals(qualifier, StringComparison.OrdinalIgnoreCase)
                       || container.EndsWith("." + qualifier, StringComparison.OrdinalIgnoreCase) then
                    let rank =
                        if not exact then 2
                        elif qualifier = "" || container.Equals(qualifier, StringComparison.OrdinalIgnoreCase) then 0
                        else 1
                    for item in SymbolInformation.fromSymbol toUri SymbolDisplayFormat.MinimallyQualifiedFormat symbol do
                        if includeUri item.Location.Uri then matches.Add(rank, { item with ContainerName = Some container })
        | _ -> ()
    ct.ThrowIfCancellationRequested()
    return
        matches
        |> Seq.distinct
        |> Seq.sortBy (fun (rank, item) -> rank, item.Name, item.ContainerName, item.Location)
        |> Seq.map snd
        |> Seq.toArray
}

let handle context (p: WorkspaceSymbolParams) = async {
    let! rows = find context p.Query (fun _ -> true)
    return rows, LspWorkspaceUpdate.Empty
}

type PageParams = { Query: string; Root: string; Token: string; Offset: int }
type ReleaseParams = { Token: string }

// Each live picker owns its snapshot until it changes search, closes, or loses the server.
let private snapshots = ConcurrentDictionary<string, SymbolInformation array>()

let private workspaceSourceFilter root =
    let paths = Dictionary<string, bool>()
    fun uri ->
        match paths.TryGetValue uri with
        | true, included -> included
        | _ ->
            let included =
                match Uri.TryCreate(uri, UriKind.Absolute) with
                | true, url when url.IsFile ->
                    let rel = Path.GetRelativePath(root, url.LocalPath)
                    let ext = Path.GetExtension(rel)
                    not (Path.IsPathRooted(rel) || rel.StartsWith(".." + string Path.DirectorySeparatorChar, StringComparison.Ordinal))
                    && (ext.Equals(".cs", StringComparison.OrdinalIgnoreCase) || ext.Equals(".csx", StringComparison.OrdinalIgnoreCase))
                | _ -> false
            paths[uri] <- included
            included

let page context (p: PageParams) = async {
    let! rows = async {
        if p.Offset = 0 then
            let! all = find context p.Query (workspaceSourceFilter p.Root)
            if all.Length > 100 then snapshots[p.Token] <- all
            return all
        else
            match snapshots.TryGetValue p.Token with
            | true, snapshot -> return snapshot
            | _ -> return invalidOp "Search changed. Run the query again."
    }
    let count = min 100 (rows.Length - p.Offset)
    return {| Rows = Array.sub rows p.Offset count; More = p.Offset + count < rows.Length |}, LspWorkspaceUpdate.Empty
}

let release (_: RequestContext) (p: ReleaseParams) = async {
    snapshots.TryRemove(p.Token) |> ignore
    return true, LspWorkspaceUpdate.Empty
}
