// Adapted from csharp-ls 0.28.0's MIT-licensed Lsp/Server.fs.
// All requests share its scheduler, Roslyn solution and unsaved documents.
module Orca.CSharp.Program

open System
open Ionide.LanguageServerProtocol.JsonRpc
open Ionide.LanguageServerProtocol.Server
open Ionide.LanguageServerProtocol.Types
open CSharpLanguageServer.Logging
open CSharpLanguageServer.Lsp
open CSharpLanguageServer.Lsp.Client
open CSharpLanguageServer.Lsp.Workspace
#if CSHARP_LS_030
open JsonRpc
#else
open CSharpLanguageServer.Runtime.JsonRpc
#endif
open CSharpLanguageServer.Runtime.RequestScheduling
open CSharpLanguageServer.Runtime.ServerStateLoop
open CSharpLanguageServer.Types
open CSharpLanguageServer.Util

let readOnly handler (actor: MailboxProcessor<ServerEvent>) (request: JsonRpcRequestContext) = async {
    let! ctx = actor.PostAndAsyncReply(fun reply ->
        EnterRequestContext(request.RequestOrdinal, request.MethodName, ReadOnly, request.CancellationTokenSource, reply))
    let mutable update = LspWorkspaceUpdate.Empty
    try
        let parameters = request.Params.Value |> LSPAny.fromJsonElement |> deserialize
        let! locations, changes = handler ctx parameters
        update <- changes
        return Ok (serialize locations).JsonElement
    finally
        actor.Post(LeaveRequestContext(request.RequestOrdinal, update))
}

type WarmProjectParams = { Project: string }

let warmProject (context: RequestContext) (p: WarmProjectParams) = async {
    let! folders = context.GetWorkspaceFolderNameUriList()
    let! ct = Async.CancellationToken
    for _, uri in folders do
        let! _, solution = context.LoadWorkspaceFolder(uri)
        match solution with
        | Some loaded ->
            for project in loaded.Projects do
                if project.FilePath = p.Project then
                    let! _ = project.GetCompilationAsync(ct) |> Async.AwaitTask
                    ()
        | None -> ()
    return true, LspWorkspaceUpdate.Empty
}

let startServer args =
    let solution = args |> Array.tryHead
    let config = { CSharpConfiguration.Default with solutionPathOverride = solution }
    Logging.setupLogging Microsoft.Extensions.Logging.LogLevel.Information
    let actor = MailboxProcessor.Start(serverEventLoop { ServerState.Empty with Config = config; Workspace = LspWorkspace.Empty })
    use input = Console.OpenStandardInput()
    use output = Console.OpenStandardOutput()
    let transport = startJsonRpcTransport input output None (fun rpc ->
        let client = new CSharpLspClient(sendJsonRpcNotification rpc, sendJsonRpcCall rpc)
        actor.Post(ServerStarted(client, fun () -> getJsonRpcStats rpc))
#if CSHARP_LS_030
        let calls, notifications = Server.configureRpcTransport config [] actor rpc
#else
        let calls, notifications = Server.configureRpcTransport config actor rpc
#endif
        calls
        |> Map.add "textDocument/implementation" (readOnly Implementation.handle actor)
        |> Map.add "orca/externalDefinition" (readOnly ExternalDefinition.handle actor)
        |> Map.add "orca/testDeclarations" (readOnly TestDeclarations.handle actor)
        |> Map.add "orca/warmProject" (readOnly warmProject actor)
        |> Map.add "orca/memberCompletion" (readOnly MemberCompletion.handle actor)
        |> Map.add "orca/memberInfo" (readOnly MemberCompletion.info actor)
        |> Map.add "orca/workspaceSymbolPage" (readOnly WorkspaceSymbols.page actor)
        |> Map.add "orca/releaseSymbolPage" (readOnly WorkspaceSymbols.release actor)
        |> Map.add "workspace/symbol" (readOnly WorkspaceSymbols.handle actor), notifications)
    transport.PostAndAsyncReply(AwaitShutdown) |> Async.RunSynchronously
    0

[<EntryPoint>]
let main args =
    if args = [| "--project-targets" |] || args = [| "--restore-inputs" |] then
        try
            Microsoft.Build.Locator.MSBuildLocator.RegisterDefaults() |> ignore
            if args[0] = "--restore-inputs" then ProjectTargets.restoreInputs()
            else ProjectTargets.run()
            0
        with ex ->
            Console.Error.WriteLine(ex.Message)
            1
    else startServer args
