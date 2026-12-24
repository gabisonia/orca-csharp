import path from 'node:path'
import os from 'node:os'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { StreamMessageReader, StreamMessageWriter } from 'vscode-jsonrpc/node'

export function debugAdapter(onEvent, onExit, env = process.env) {
  const name = process.platform === 'win32' ? 'netcoredbg.exe' : 'netcoredbg'
  const local = path.join(os.homedir(), '.local', 'share', 'orca-csharp', 'netcoredbg', name)
  const hotReload = path.join(path.dirname(path.dirname(local)), 'netcoredbg-hotreload', name)
  const exe = process.env.ORCA_NETCOREDBG || [hotReload, local].find(file => existsSync(file)) || name
  const child = spawn(exe, ['--interpreter=vscode'], { stdio: 'pipe', windowsHide: true, env })
  const reader = new StreamMessageReader(child.stdout), writer = new StreamMessageWriter(child.stdin)
  const pending = new Map()
  let sequence = 0, ended = false, log = ''
  function end(message) {
    if (ended) return
    ended = true
    for (const { reject } of pending.values()) reject(Error(message))
    pending.clear()
    onExit(message)
  }
  child.stderr.setEncoding('utf8').on('data', chunk => { log = (log + chunk).slice(-2000) })
  child.once('error', error => end(error.code === 'ENOENT' ? 'Install NetCoreDbg or set ORCA_NETCOREDBG to its executable.' : error.message))
  child.once('close', code => end(log.trim() || 'Debugger exited' + (code ? ' (' + code + ')' : '') + '.'))
  reader.onError(error => end(error.message))
  writer.onError(([error]) => end(error.message))
  reader.listen(msg => {
    if (msg.type === 'event') { onEvent(msg.event, msg.body || {}); return }
    const job = pending.get(msg.request_seq)
    if (!job) return
    pending.delete(msg.request_seq)
    if (msg.success) job.resolve(msg.body || {})
    else job.reject(Error(msg.message || msg.command + ' failed.'))
  })
  function request(command, args = {}) {
    if (ended) return Promise.reject(Error('The debugger has stopped.'))
    const seq = ++sequence
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(seq); reject(Error(command + ' timed out.')) }, 30000)
      pending.set(seq, { resolve: value => { clearTimeout(timer); resolve(value) }, reject: error => { clearTimeout(timer); reject(error) } })
      writer.write({ seq, type: 'request', command, arguments: args }).catch(error => {
        pending.get(seq)?.reject(error); pending.delete(seq)
      })
    })
  }
  return { request, async stop() {
    try { if (!ended) await request('disconnect', { terminateDebuggee: true }) }
    finally { child.stdin.end(); child.kill() }
  } }
}
