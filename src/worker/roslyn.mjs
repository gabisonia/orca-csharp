import path from 'node:path'
import { readFile, access } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
  CancellationTokenSource,
} from 'vscode-jsonrpc/node'
import { dotnet, run } from './workspace.mjs'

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
    const manifest = JSON.parse(await readFile(path.join(toolDir, 'dotnet-tools.json'), 'utf8'))
    const { stdout } = await run(
      dotnet(),
      ['nuget', 'locals', 'global-packages', '--list', '--force-english-output'],
      { cwd: toolDir },
    )
    const cache = stdout.match(/^global-packages:\s*(.+)$/m)?.[1].trim()
    if (!cache) throw Error('Could not locate the .NET global packages folder.')
    const runtime = path.join(
      cache,
      'csharp-ls',
      manifest.tools['csharp-ls'].version,
      'tools',
      'net10.0',
      'any',
      'CSharpLanguageServer',
    )
    await access(runtime + '.deps.json').catch(() => {
      throw Error('Run dotnet tool restore to install csharp-ls.')
    })
    if (this.closed) throw Error('Roslyn stopped.')
    const uri = pathToFileURL(root).href
    const folders = [{ uri, name: path.basename(root) }]
    const solution = /\.slnx?$/i.test(target) ? [path.join(root, target)] : []
    const projectRoot = solution.length ? root : path.dirname(path.join(root, target))
    if (!solution.length)
      folders[0] = { uri: pathToFileURL(projectRoot).href, name: path.basename(projectRoot) }
    const child = spawn(
      dotnet(),
      [
        'exec',
        '--depsfile',
        runtime + '.deps.json',
        '--runtimeconfig',
        runtime + '.runtimeconfig.json',
        path.join(toolDir, 'Orca.Roslyn.dll'),
        ...solution,
      ],
      {
        cwd: toolDir,
        stdio: 'pipe',
        windowsHide: true,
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
          workspace: { configuration: true, workspaceFolders: true },
          textDocument: {
            completion: {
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
    await this.ready
    signal?.throwIfAborted()
    const source = new CancellationTokenSource()
    const cancel = () => source.cancel()
    signal?.addEventListener('abort', cancel, { once: true })
    try {
      return await this.rpc.sendRequest(
        'textDocument/' + method,
        { ...params, textDocument: { uri } },
        source.token,
      )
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
