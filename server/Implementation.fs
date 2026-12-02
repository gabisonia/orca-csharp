module Orca.CSharp.Implementation

open System.Collections.Generic
open System.Threading
open Microsoft.CodeAnalysis
open Microsoft.CodeAnalysis.FindSymbols
open Ionide.LanguageServerProtocol.Types
open CSharpLanguageServer.Lsp.Workspace
open CSharpLanguageServer.Lsp.WorkspaceFolder
open CSharpLanguageServer.Runtime.RequestScheduling
open CSharpLanguageServer.Types

let private overridden (symbol: ISymbol) : ISymbol =
    match symbol with
    | :? IMethodSymbol as method -> method.OverriddenMethod
    | :? IPropertySymbol as property -> property.OverriddenProperty
    | :? IEventSymbol as event -> event.OverriddenEvent
    | _ -> null

let private implementsSlot (candidate: ISymbol) (slot: ISymbol) =
    let rec overrides (memberSymbol: ISymbol) =
        memberSymbol <> null &&
            (SymbolEqualityComparer.Default.Equals(memberSymbol.OriginalDefinition, slot.OriginalDefinition)
             || overrides (overridden memberSymbol))
    slot <> null && overrides candidate

// A sibling can override a base method without implementing the requested
// interface, or can reimplement the interface explicitly. Resolve the slot in
// the candidate's compilation before including that override.
let private implementsContract (solution: Solution) (contract: ISymbol) (candidate: ISymbol) ct = async {
    let source = candidate.DeclaringSyntaxReferences |> Seq.tryHead
    match source |> Option.bind (fun syntax -> solution.GetDocument(syntax.SyntaxTree) |> Option.ofObj) with
    | None -> return false
    | Some document ->
        let! compilation = document.Project.GetCompilationAsync(ct) |> Async.AwaitTask
        let members =
            HashSet<ISymbol>(SymbolFinder.FindSimilarSymbols(contract.OriginalDefinition, compilation, ct),
                             SymbolEqualityComparer.Default)
        return
            candidate.ContainingType.AllInterfaces
            |> Seq.collect (fun iface -> iface.GetMembers(contract.Name))
            |> Seq.exists (fun memberSymbol ->
                members.Contains(memberSymbol.OriginalDefinition)
                && implementsSlot candidate (candidate.ContainingType.FindImplementationForInterfaceMember(memberSymbol)))
}

let private find (solution: Solution) (symbol: ISymbol) (ct: CancellationToken) = async {
    let results = HashSet<ISymbol>(SymbolEqualityComparer.Default)
    let add (symbol: ISymbol) =
        if not symbol.IsAbstract then results.Add(symbol) |> ignore
    match symbol with
    | :? INamedTypeSymbol as named ->
        match named.TypeKind with
        | TypeKind.Interface ->
            let! types = SymbolFinder.FindImplementationsAsync(named, solution, cancellationToken = ct) |> Async.AwaitTask
            for t in types do add t
        | TypeKind.Class ->
            let! types = SymbolFinder.FindDerivedClassesAsync(named, solution, true, cancellationToken = ct) |> Async.AwaitTask
            for t in types do add t
            if results.Count = 0 then add named
        | TypeKind.Struct -> add named
        | _ -> ()
    | :? IMethodSymbol | :? IPropertySymbol | :? IEventSymbol ->
        let isInterface = symbol.ContainingType <> null && symbol.ContainingType.TypeKind = TypeKind.Interface
        let! members = async {
            if isInterface then
                let! impls = SymbolFinder.FindImplementationsAsync(symbol, solution, cancellationToken = ct) |> Async.AwaitTask
                return Seq.append [symbol] impls
            else return Seq.singleton symbol
        }
        for memberSymbol in members do
            add memberSymbol
            if memberSymbol.ContainingType.TypeKind <> TypeKind.Interface &&
               (memberSymbol.IsAbstract || memberSymbol.IsVirtual || memberSymbol.IsOverride) then
                let! overrides = SymbolFinder.FindOverridesAsync(memberSymbol, solution, cancellationToken = ct) |> Async.AwaitTask
                for candidate in overrides do
                    if isInterface then
                        let! matches = implementsContract solution symbol candidate ct
                        if matches then add candidate
                    else add candidate
    | _ -> ()
    return results
}

let handle (context: RequestContext) (p: ImplementationParams) = async {
    let! folder, solution = context.LoadWorkspaceFolder(p.TextDocument.Uri)
    match folder, solution with
    | Some wf, Some solution ->
        let! resolved = workspaceFolderDocumentSymbol AnyDocument p.TextDocument.Uri p.Position wf
        match resolved with
        | Some(symbol, project, _) ->
            let! ct = Async.CancellationToken
            let target =
                match symbol with
                | :? IAliasSymbol as alias -> alias.Target :> ISymbol
                | _ -> symbol
            let! symbols = find solution target ct
            let! locations, updates = workspaceFolderSymbolsLocations context.Config project symbols wf
            let rows =
                locations
                |> Seq.collect (fun (symbol, matches) ->
                    let name = symbol.ToDisplayString(SymbolDisplayFormat.CSharpShortErrorMessageFormat)
                    matches |> Seq.map (fun loc -> {| Uri = loc.Uri; Range = loc.Range; Label = name |}))
                |> Seq.distinctBy (fun row -> row.Uri, row.Range)
                |> Seq.toArray
            return rows, LspWorkspaceUpdate.Empty.WithFolderUpdates(wf.Uri, updates)
        | None -> return [||], LspWorkspaceUpdate.Empty
    | _ -> return [||], LspWorkspaceUpdate.Empty
}
