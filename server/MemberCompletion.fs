module Orca.CSharp.MemberCompletion

open System
open Microsoft.Extensions.Caching.Memory
open Microsoft.CodeAnalysis
open Microsoft.CodeAnalysis.Completion
open CSharpLanguageServer.Handlers
open CSharpLanguageServer.Lsp.Workspace
open CSharpLanguageServer.Runtime.RequestScheduling
open Ionide.LanguageServerProtocol.Types

// One cache entry per member list allows lazy documentation without retaining each keystroke.
let private cache = new MemoryCache(new MemoryCacheOptions(SizeLimit = 64L))
let private kind tags =
    match Seq.tryHead tags with
    | Some "Method" | Some "ExtensionMethod" -> 2
    | Some "Field" -> 5
    | Some "Class" -> 7
    | Some "Interface" -> 8
    | Some "Namespace" -> 9
    | Some "Enum" -> 13
    | Some "EnumMember" -> 20
    | Some "Constant" -> 21
    | Some "Structure" -> 22
    | Some "Event" -> 23
    | Some "TypeParameter" -> 25
    | _ -> 10

let handle (context: RequestContext) (p: CompletionParams) = async {
    let! result = Completion.getCompletionsForCSharpDocument p context
    let token = Guid.NewGuid().ToString()
    let items =
        match result with
        | None -> [||]
        | Some(list, doc) ->
            let members = list.ItemsList |> Seq.toArray
            let options = MemoryCacheEntryOptions(Size = 1L, SlidingExpiration = TimeSpan.FromMinutes(2.))
            cache.Set(token, (doc, members), options) |> ignore
            members |> Array.mapi (fun index item ->
                {| Label = item.DisplayText; SortText = item.SortText; FilterText = item.FilterText
                   InsertText = item.Properties.TryGetValue("InsertionText") |> function true, s -> s | _ -> item.DisplayText
                   Preselect = item.Rules.MatchPriority > 0; Kind = kind item.Tags
                   Data = {| Token = token; Index = index |} |})
    return {| Items = items; IsIncomplete = false |}, LspWorkspaceUpdate.Empty
}

type InfoParams = { Token: string; Index: int }
let info (_context: RequestContext) (p: InfoParams) = async {
    let mutable list = Unchecked.defaultof<Document * Microsoft.CodeAnalysis.Completion.CompletionItem array>
    let! ct = Async.CancellationToken
    let! detail, documentation = async {
        if cache.TryGetValue(p.Token, &list) then
            let doc, items = list
            if p.Index >= 0 && p.Index < items.Length then
                let service = CompletionService.GetService(doc)
                let! description = service.GetDescriptionAsync(doc, items[p.Index], ct) |> Async.AwaitTask
                if not (isNull description) then return Completion.parseAndFormatDocumentation description
                else return None, None
            else return None, None
        else return None, None
    }
    return {| Detail = defaultArg detail ""; Documentation = defaultArg documentation "" |}, LspWorkspaceUpdate.Empty
}
