import path from 'node:path'
import os from 'node:os'
import { mkdtempSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { launchSettings } from './launch.mjs'
import { testResults } from './test-results.mjs'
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
    child.once('close', () => {
      try { process.kill(-child.pid, 0) } catch { clearTimeout(timer) }
    })
    timer.unref()
  }
}
export function projectTasks({ register, workspace, explorers, indexFor, openFile, onRestoreStart, onRestore, startups = new Map() }) {
  const runs = new Map()
  const discoveries = new Map()
  register('launchProfiles', async ({ workspaceId, target }) => {
    const ws = await workspace()
    if (ws.id !== workspaceId || !(await indexFor(ws).read()).projects.includes(target)) throw Error('Select a workspace project.')
    return Object.keys(await launchSettings(ws.root, target))
  })
  register('testProjects', async () => {
    const ws = await workspace()
    const { projects } = await indexFor(ws).read()
    return { workspaceId: ws.id, projects: [...projects].sort((a,b) =>
      Number(/test/i.test(b)) - Number(/test/i.test(a)) || a.localeCompare(b)) }
  })
  register('startTask', async ({ workspaceId, target, action, test, profile }, id) => {
    const ws = await workspace()
    const snapshot = explorers.get(ws.id)
    const testing = action === 'discover' || action === 'test'
    const allowed = testing || action === 'run' ? (await indexFor(ws).read()).projects.includes(target) :
      snapshot?.projects.includes(target) || snapshot?.layouts.has(target)
    if (ws.id !== workspaceId || !allowed)
      throw Error('Select a project or solution in this workspace.')
    if (!testing && !['restore', 'build', 'clean', 'rebuild', 'watch', 'run'].includes(action)) throw Error('Unknown project command.')
    const file = await resolveFile(ws.root, target, /\.(csproj|slnx?)$/i)
    if (runs.get(id)?.state === 'running') throw Error('A command is already running.')
    const key = JSON.stringify([ws.id, target])
    if (test && !discoveries.get(key)?.has(test)) throw Error('Discover this test before running it.')
    if (action === 'watch' && !target.endsWith('.csproj')) throw Error('Select a project to watch.')
    if (action === 'run') {
      const profiles = await launchSettings(ws.root, target)
      if (profile && !Object.hasOwn(profiles, profile)) throw Error('Select an available launch profile.')
      startups.set(ws.id, { target, profile })
    }
    const args = action === 'run' ? ['run', '--project', file, ...(profile ? ['--launch-profile', profile] : ['--no-launch-profile'])] :
      action === 'watch' ? ['watch', '--project', file, '--non-interactive', 'build'] :
      [testing ? 'test' : action === 'rebuild' ? 'build' : action, file, '--nologo']
    if (action === 'rebuild') args.push('-t:Rebuild')
    if (action === 'discover') args.push('--list-tests')
    let directory
    if (action === 'test') {
      directory = mkdtempSync(path.join(os.tmpdir(), 'orca-vstest-'))
      args.push('--logger', 'trx', '--results-directory', directory)
      if (test) {
        const exact = test.replace(/[\\()&|=!~]/g, c => '\\' + c)
        args.push('--filter', '(FullyQualifiedName=' + exact + ')|(DisplayName=' + exact + ')|(Name=' + exact + ')')
      }
    }
    const token = randomUUID()
    const run = { token, target, action, workspaceId, state: 'running', output: '', errors: [], tests: [] }
    runs.set(id, run)
    const child = run.child = spawn(dotnet(), args, {
      cwd: ws.root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, detached: process.platform !== 'win32',
      env: { ...process.env, DOTNET_CLI_UI_LANGUAGE: 'en-US', DOTNET_WATCH_SUPPRESS_EMOJIS: '1' },
    })
    if (action === 'restore') onRestoreStart(ws)
    const seen = new Set()
    let listing = false
    function parseLine(line) {
      if (action === 'discover') {
        if (/^The following Tests are available:/i.test(line.trim())) listing = true
        else if (listing && /^    \S/.test(line)) seen.add(line.trim())
        else if (line.trim()) listing = false
        return
      }
      if (!['build', 'rebuild', 'watch', 'clean'].includes(action)) return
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
    child.once('close', async code => {
      try {
        if (directory) {
          run.tests = await testResults(directory)
          const known = discoveries.get(key) || new Set()
          for (const result of run.tests) known.add(result.name)
          discoveries.set(key, known)
          if (test && !run.cancelled && !run.tests.length) { append('No matching test ran.'); code = 1 }
        }
        if (action === 'discover' && code === 0 && !run.cancelled) {
          discoveries.set(key, seen)
          run.tests = [...seen].sort().map(name => ({ name }))
        }
      } catch (e) { append(e.message); code = 1 }
      finally { if (directory) await rm(directory, { recursive: true, force: true }).catch(e => append(e.message)) }

      run.state = run.cancelled ? 'cancelled' : code === 0 ? 'passed' : 'failed'
      if (action === 'restore') onRestore(ws, run.state === 'passed' ? target : null)
    })
    return { token }
  })
  register('testRows', async ({ token, offset = 0 }, id) => {
    const run = runs.get(id)
    if (run?.token !== token || (await workspace()).id !== run.workspaceId) throw Error('Test run changed.')
    return run.tests.slice(offset, offset + 10)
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
    return { state, action, target, output, errorCount: errors.length, testCount: run.tests.length }
  })
  register('cancelTask', ({ token }, id) => {
    const run = runs.get(id)
    if (run?.token === token && run.state === 'running') { run.cancelled = true; terminate(run.child) }
  })
  return () => { for (const run of runs.values()) if (run.state === 'running') terminate(run.child) }
}
