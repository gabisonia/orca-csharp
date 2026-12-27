import net from 'node:net'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { createMessageConnection, SocketMessageReader, SocketMessageWriter } from 'vscode-jsonrpc/node'
import { terminate } from './process-tree.mjs'

const outcomes = { passed: 'Passed', failed: 'Failed', skipped: 'Skipped', 'timed-out': 'Timeout', error: 'Error', canceled: 'Aborted' }

// MTP reports reflection type names (Outer+Inner, Checks`1). The gutter sends C# names
// (Outer.Inner, Checks<T>). Compare and show both without nesting markers or type arguments.
function readableType(name) {
  let previous
  do { previous = name; name = name.replace(/<[^<>]*>/g, '') } while (name !== previous)
  return name.replace(/\+/g, '.').replace(/`\d+/g, '')
}

export function testingPlatformName(node) {
  const display = node['display-name'], type = node['location.type']
  if (!type) return display
  const readable = readableType(type)
  const prefix = [type + '.', readable + '.'].find(start => display.startsWith(start))
  return readable + '.' + (prefix ? display.slice(prefix.length) : display)
}

// Display names can repeat, and a multi-targeted project runs each test once per framework.
export function testingPlatformId(node, framework) {
  return framework ? framework + ' ' + node.uid : node.uid
}

export function testingPlatformRow(node, framework) {
  const state = node['execution-state']
  const detail = [...new Set([
    node['error.message'],
    node['assert.expected'] && 'Expected: ' + node['assert.expected'],
    node['assert.actual'] && 'Actual: ' + node['assert.actual'],
    node['error.stacktrace'],
    node.standardOutput,
    node.standardError,
  ].filter(Boolean))].join('\n').slice(0, 4000)
  const file = node['location.file'], line = node['location.line-start']
  return {
    id: testingPlatformId(node, framework),
    name: testingPlatformName(node),
    ...(framework ? { framework } : {}),
    ...(outcomes[state] ? { outcome: outcomes[state] } : {}),
    detail,
    ...(file && Number.isSafeInteger(line) ? { location: { file, line: line - 1 } } : {}),
  }
}

// Gutter actions name a method or a class by its fully qualified name.
export function selectTestingPlatformNodes(nodes, names) {
  const wanted = names.map(readableType)
  return nodes.filter(node => {
    const type = node['location.type'] && readableType(node['location.type'])
    const method = (node['location.method'] || '').split('(')[0]
    const qualified = type && method ? type + '.' + method : testingPlatformName(node).split('(')[0].trim()
    return wanted.some(name => qualified === name || type === name || qualified.startsWith(name + '.'))
  })
}

export function coverageArguments(targetPath, directory) {
  const output = path.dirname(targetPath)
  if (existsSync(path.join(output, 'coverlet.MTP.dll')))
    return ['--coverlet', '--coverlet-output-format', 'cobertura', '--results-directory', directory]
  if (existsSync(path.join(output, 'Microsoft.Testing.Extensions.CodeCoverage.dll')))
    return ['--coverage', '--coverage-output-format', 'cobertura', '--coverage-output', 'coverage.cobertura.xml', '--results-directory', directory]
  throw Error('Add Microsoft.Testing.Extensions.CodeCoverage or coverlet.MTP to the test project to collect coverage.')
}

function listen() {
  const server = net.createServer()
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

const wait = ms => delay(ms, undefined, { ref: false })

// Microsoft.Testing.Platform server mode: the test app connects back to a loopback port and
// answers one discovery or run request per process (experimental_multiRequestSupport is false).
// Extensions such as code coverage run a controller process that connects too. It reports
// multipleConnectionProvider and only pushes data, so requests go to the test host connection.
export async function runTestingPlatform({ dotnet, targetPath, method, tests, args = [], output, started, attached, timeout = 60000 }) {
  const server = await listen()
  const nodes = new Map(), connections = [], sockets = []
  const runId = randomUUID()
  let child, finish, choose
  const finished = new Promise(resolve => { finish = resolve })
  const host = new Promise((resolve, reject) => { choose = { resolve, reject } })
  server.on('connection', async socket => {
    sockets.push(socket)
    const connection = createMessageConnection(new SocketMessageReader(socket, 'utf-8'), new SocketMessageWriter(socket, 'utf-8'))
    connections.push(connection)
    connection.onNotification('testing/testUpdates/tests', ({ changes, runId: id }) => {
      if (id !== runId) return
      if (!changes) return finish()
      for (const { node } of changes) {
        const state = node?.['execution-state']
        if (node?.['node-type'] !== 'action' || state === 'in-progress' || node['retry.is-superseded']) continue
        nodes.set(node.uid, node)
      }
    })
    connection.onNotification('client/log', ({ message }) => output(message + '\n'))
    connection.onNotification('client/showMessage', ({ message }) => output(message + '\n'))
    connection.onNotification(() => {})
    connection.onRequest(() => null)
    connection.listen()
    try {
      const reply = await connection.sendRequest('initialize', {
        processId: process.pid,
        clientInfo: { name: 'C# for Orca', version: '1.0.0' },
        capabilities: { testing: { debuggerProvider: false } },
      })
      if (!reply?.capabilities?.testing?.multipleConnectionProvider) choose.resolve({ connection, pid: reply?.processId })
    } catch (error) { choose.reject(error) }
  })
  try {
    const [command, ...prefix] = path.extname(targetPath) === '.exe' ? [targetPath] : [dotnet.exe, 'exec', targetPath]
    child = spawn(command, [...prefix, '--server', 'jsonrpc', '--client-host', '127.0.0.1',
      '--client-port', String(server.address().port), '--no-banner', ...args], {
      cwd: path.dirname(targetPath), stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
      detached: process.platform !== 'win32', env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: 'en-US' }),
    })
    started(child)
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', output)
    const exited = new Promise(resolve => {
      child.once('error', error => { output(error.message + '\n'); resolve() })
      child.once('close', resolve)
    })
    const stopped = message => exited.then(() => { throw Error(message) })
    const { connection, pid } = await Promise.race([
      host,
      stopped('The test application stopped before it connected.'),
      wait(timeout).then(() => { throw Error('The test application did not connect to Test Explorer.') }),
    ])
    await attached?.(Number.isSafeInteger(pid) ? pid : child.pid)
    await Promise.race([
      connection.sendRequest(method, { runId, ...(tests ? { tests } : {}) }),
      stopped('The test application stopped during the request.'),
    ])
    await Promise.race([finished, wait(5000)])
    await connection.sendNotification('exit', {})
    await Promise.race([exited, wait(30000)])
    return [...nodes.values()]
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) terminate(child)
    for (const connection of connections) connection.dispose()
    for (const socket of sockets) socket.destroy()
    server.close()
  }
}
