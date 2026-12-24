import path from 'node:path'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
  CancellationTokenSource,
} from 'vscode-jsonrpc/node'
import { roslynHost } from './workspace.mjs'

export class Roslyn {
  constructor(options) {
    this.documents = new Map()
    this.ready = this.start(options).catch((error) => {
      if (!this.closed) {
        this.closed = true
        this.child?.kill()
        this.rpc?.dispose()
        options.onExit?.(error.message)
      }
      throw error
    })
    this.ready.catch(() => {})
  }
  async start({ root, target, toolDir, log = () => {}, onExit = () => {}, refresh = () => {} }) {
    const folder = path.dirname(path.join(root, target))
    const host = await roslynHost(folder, toolDir)
    this.toolchain = host.toolchain
    if (this.closed) throw Error('Roslyn stopped.')
    const uri = pathToFileURL(root).href
    const folders = [{ uri, name: path.basename(root) }]
    const solution = /\.slnx?$/i.test(target) ? [path.join(root, target)] : []
    if (!solution.length)
      folders[0] = { uri: pathToFileURL(folder).href, name: path.basename(folder) }
    const child = spawn(
      host.dotnet.exe,
      [...host.args, ...solution],
      {
        cwd: folder,
        stdio: 'pipe',
        windowsHide: true,
        env: host.dotnet.env(),
      },
    )
    this.child = child
    this.rpc = createMessageConnection(
      new StreamMessageReader(child.stdout),
      new StreamMessageWriter(child.stdin),
    )
    let error = ''
    child.stderr.on('data', (chunk) => {
      error = (error + chunk).slice(-2000)
    })
    const ended = (reason) => {
      if (this.closed) return
      this.closed = true
      this.rpc.dispose()
      onExit(reason)
    }
    child.on('error', (e) => ended(e.message))
    child.on('exit', () => ended(error || 'Roslyn stopped.'))
    this.rpc.onError(([e]) => log(e.message))
    this.rpc.onClose(() => ended(error || 'Roslyn disconnected.'))
    this.rpc.onRequest('workspace/configuration', ({ items }) => items.map(() => ({})))
    this.rpc.onRequest('workspace/workspaceFolders', () => folders)
    for (const method of [
      'client/registerCapability',
      'client/unregisterCapability',
      'window/workDoneProgress/create',
    ])
      this.rpc.onRequest(method, () => null)
    // csharp-ls 0.29+ restores unrestored projects while loading, then loads them again.
    // Remember when such a load ended so its own asset writes don't restart this session.
    let loadToken = null, restoring = false
    this.rpc.onNotification('$/progress', ({ token, value }) => {
      if (value?.kind === 'begin' && /^Loading /.test(value.title || '')) {
        loadToken = token
        restoring = false
      } else if (token !== loadToken) return
      else if (value?.kind === 'report' && /restoring/i.test(value.message || '')) restoring = true
      else if (value?.kind === 'end') {
        loadToken = null
        if (restoring) this.selfRestoredAt = Date.now()
      }
    })
    this.rpc.onRequest('workspace/diagnostic/refresh', () => {
      refresh()
      return null
    })
    this.rpc.listen()
    return this.rpc
      .sendRequest('initialize', {
        processId: process.pid,
        rootUri: folders[0].uri,
        workspaceFolders: folders,
        capabilities: {
          general: { positionEncodings: ['utf-16'] },
          window: { workDoneProgress: true },
          workspace: { configuration: true, workspaceFolders: true, workspaceEdit: { documentChanges: true } },
          textDocument: {
            documentSymbol: { hierarchicalDocumentSymbolSupport: true },
            completion: {
              contextSupport: true,
              completionItem: {
                snippetSupport: false,
                labelDetailsSupport: true,
                resolveSupport: { properties: ['detail', 'documentation'] },
              },
            },
            hover: { contentFormat: ['plaintext'] },
            signatureHelp: { signatureInformation: { documentationFormat: ['plaintext'] } },
            diagnostic: { dynamicRegistration: false },
          },
        },
      })
      .then(({ capabilities }) => {
        this.tokenLegend = capabilities.semanticTokensProvider?.legend?.tokenTypes || []
        this.resolveCompletions = capabilities.completionProvider?.resolveProvider
        return this.rpc.sendNotification('initialized', {})
      })
  }
  async sync(uri, text) {
    await this.ready
    const prev = this.documents.get(uri)
    if (prev?.text === text) return
    const version = (prev?.version || 0) + 1
    this.documents.set(uri, { version, text })
    const textDocument = { uri, version }
    if (!prev)
      await this.rpc.sendNotification('textDocument/didOpen', {
        textDocument: { ...textDocument, languageId: 'csharp', text },
      })
    else
      await this.rpc.sendNotification('textDocument/didChange', { textDocument, contentChanges: [{ text }] })
  }
  async closeDocument(uri) {
    if (!this.closed && this.documents.delete(uri))
      await this.rpc.sendNotification('textDocument/didClose', { textDocument: { uri } })
  }
  async request(method, uri, params, signal) {
    return this.sendRequest('textDocument/' + method, { ...params, textDocument: { uri } }, signal)
  }
  async sendRequest(method, params, signal) {
    await this.ready
    signal?.throwIfAborted()
    const source = new CancellationTokenSource()
    const cancel = () => source.cancel()
    signal?.addEventListener('abort', cancel, { once: true })
    try {
      return await this.rpc.sendRequest(method, params, source.token)
    } finally {
      signal?.removeEventListener('abort', cancel)
      source.dispose()
    }
  }
  stop() {
    this.closed = true
    this.child?.kill()
    this.rpc?.dispose()
  }
}
