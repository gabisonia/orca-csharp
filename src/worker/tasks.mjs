import path from 'node:path'
import { createInterface } from 'node:readline'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { dotnet, resolveFile } from './workspace.mjs'

function terminate(child) {
  if (!child?.pid) return
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    killer.on('error', () => child.kill())
  } else {
    try { process.kill(-child.pid, 'SIGTERM') } catch {}
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL') } catch {} }, 1500)
    child.once('close', () => clearTimeout(timer))
    timer.unref()
  }
}
export function projectTasks({ register, workspace, explorers, openFile, onRestore }) {
  const runs = new Map()
  register('startTask', async ({ workspaceId, target, action }, id) => {
    const ws = await workspace()
    const snapshot = explorers.get(ws.id)
    if (ws.id !== workspaceId || !(snapshot?.projects.includes(target) || snapshot?.layouts.has(target)))
      throw Error('Select a project or solution in this workspace.')
    if (!['restore', 'build'].includes(action)) throw Error('Unknown project command.')
    const file = await resolveFile(ws.root, target, /\.(csproj|slnx?)$/i)
    if (runs.get(id)?.state === 'running') throw Error('A command is already running.')
    const token = randomUUID()
    const run = { token, target, action, workspaceId, state: 'running', output: '', errors: [] }
    runs.set(id, run)
    const child = run.child = spawn(dotnet(), [action, file, '--nologo'], {
      cwd: ws.root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, detached: process.platform !== 'win32',
      env: { ...process.env, DOTNET_CLI_UI_LANGUAGE: 'en-US' },
    })
    const seen = new Set()
    function parseLine(line) {
      if (action !== 'build') return
      const match = line.match(/^\s*(.+?)\((\d+),(\d+)(?:,\d+,\d+)?\)\s*:\s*(error|warning)\s+([\w-]+)\s*:\s*(.*?)(?:\s+\[[^\]]+\])?$/i)
      if (!match) return
      const [, file, row, column, severity, code, message] = match
      const rel = path.relative(ws.root, path.resolve(ws.root, file))
      if (path.isAbsolute(rel) || rel.startsWith('..' + path.sep) || !/\.csx?$/i.test(rel)) return
      const label = rel + '(' + row + ',' + column + ') · ' + severity + ' ' + code + ' · ' + message
      if (seen.has(label)) return
      seen.add(label)
      run.errors.push({ label, rel, position: { line: Number(row) - 1, character: Number(column) - 1 } })
    }
    const append = chunk => { run.output = (run.output + chunk).slice(-20000) }
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8')
      stream.on('data', append)
      createInterface({ input: stream, crlfDelay: Infinity }).on('line', parseLine)
    }
    child.on('error', e => append(e.message))
    child.once('close', code => {
      run.state = run.cancelled ? 'cancelled' : code === 0 ? 'passed' : 'failed'
      if (run.state === 'passed' && action === 'restore') onRestore(ws)
    })
    return { token }
  })
  register('taskErrors', async ({ token, offset = 0 }, id) => {
    const run = runs.get(id)
    if (run?.token !== token || (await workspace()).id !== run.workspaceId) throw Error('Build changed.')
    return run.errors.slice(offset, offset + 40).map(e => e.label.slice(0, 800))
  })
  register('openBuildError', async ({ token, index }, id) => {
    const run = runs.get(id), ws = await workspace()
    const error = run?.errors[index]
    if (run?.token !== token || ws.id !== run.workspaceId || !error) throw Error('Build changed.')
    await openFile(ws, error.rel, { start: error.position, end: error.position }, { target: run.target })
  })
  register('taskStatus', async ({ token }, id) => {
    const run = runs.get(id)
    if (run?.token !== token || (await workspace()).id !== run.workspaceId) throw Error('Command context changed.')
    const { state, action, target, output, errors } = run
    return { state, action, target, output, errorCount: errors.length }
  })
  register('cancelTask', ({ token }, id) => {
    const run = runs.get(id)
    if (run?.token === token && run.state === 'running') { run.cancelled = true; terminate(run.child) }
  })
  return () => { for (const run of runs.values()) if (run.state === 'running') terminate(run.child) }
}
