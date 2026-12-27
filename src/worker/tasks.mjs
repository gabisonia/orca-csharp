import path from 'node:path'
import os from 'node:os'
import { mkdtempSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { launchSettings } from './launch.mjs'
import { readCoverage } from './coverage.mjs'
import { testResults } from './test-results.mjs'
import { createInterface } from 'node:readline'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { dotnetFor, resolveFile, run as runCli, runDotnet } from './workspace.mjs'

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
async function testHostChild(pid, runner) {
  const visited = new Set()
  let current = pid
  while (Number.isSafeInteger(current) && current > 1 && !visited.has(current)) {
    visited.add(current)
    const { stdout } = process.platform === 'win32'
      ? await runCli('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        '(Get-CimInstance Win32_Process -Filter "ProcessId=' + current + '").ParentProcessId'])
      : await runCli('ps', ['-o', 'ppid=', '-p', String(current)])
    current = Number(stdout.trim())
    if (current === runner) return pid
  }
  throw Error('VSTest did not report a child of the selected test run.')
}
export function projectTasks({ register, workspace, explorers, indexFor, openFile, onRestoreStart, onRestore, attachTest, binding, coverageChanged = () => {}, startups = new Map() }) {
  const runs = new Map()
  const discoveries = new Map(), failures = new Map(), coverage = new Map()
  register('launchProfiles', async ({ workspaceId, target }) => {
    const ws = await workspace()
    if (ws.id !== workspaceId || !(await indexFor(ws).read()).projects.includes(target)) throw Error('Select a workspace project.')
    return Object.keys(await launchSettings(ws.root, target))
  })
  register('workspaceTestProjects', async (_, _id, signal) => {
    const ws = await workspace()
    const { projects } = await indexFor(ws).read()
    const tests = []
    for (let i = 0; i < projects.length; i += 4) {
      await Promise.all(projects.slice(i, i + 4).map(async project => {
        const file = await resolveFile(ws.root, project, /\.csproj$/i)
        const { stdout } = await runDotnet(path.dirname(file), ['msbuild', file, '-nologo', '-getProperty:IsTestProject', '-getItem:PackageReference'], { signal })
        const result = JSON.parse(stdout)
        if (result.Properties.IsTestProject?.toLowerCase() === 'true' ||
            result.Items.PackageReference.some(p => p.Identity.toLowerCase() === 'microsoft.net.test.sdk')) tests.push(project)
      }))
    }
    return { workspaceId: ws.id, projects: tests.sort() }
  })
  register('testProjects', async () => {
    const ws = await workspace()
    const { projects } = await indexFor(ws).read()
    return { workspaceId: ws.id, projects: [...projects].sort((a,b) =>
      Number(/test/i.test(b)) - Number(/test/i.test(a)) || a.localeCompare(b)) }
  })
  register('startTask', async ({ workspaceId, target, action, test, methods, profile }, id) => {
    const ws = await workspace()
    const snapshot = explorers.get(ws.id)
    const testing = ['discover', 'test', 'debugTest', 'coverage'].includes(action)
    const allowed = testing || action === 'run' ? (await indexFor(ws).read()).projects.includes(target) :
      snapshot?.projects.includes(target) || snapshot?.layouts.has(target)
    if (ws.id !== workspaceId || !allowed)
      throw Error('Select a project or solution in this workspace.')
    if (!testing && !['restore', 'build', 'clean', 'rebuild', 'watch', 'run'].includes(action)) throw Error('Unknown project command.')
    const file = await resolveFile(ws.root, target, /\.(csproj|slnx?)$/i)
    const key = JSON.stringify([ws.id, target])
    if (methods && (!Array.isArray(methods) || !methods.length || methods.some(m => typeof m !== 'string' || !m.length)))
      throw Error('Select a test method or class.')
    if (test && !discoveries.get(key)?.has(test)) throw Error('Discover this test before running it.')
    if (action === 'watch' && !target.endsWith('.csproj')) throw Error('Select a project to watch.')
    if (action === 'run') {
      const profiles = await launchSettings(ws.root, target)
      if (profile && !Object.hasOwn(profiles, profile)) throw Error('Select an available launch profile.')
      startups.set(ws.id, { target, profile })
    }
    const folder = path.dirname(file)
    const dotnet = await dotnetFor(folder)
    if (runs.get(id)?.state === 'running') throw Error('A command is already running.')
    const args = action === 'run' ? ['run', '--project', file, ...(profile ? ['--launch-profile', profile] : ['--no-launch-profile'])] :
      action === 'watch' ? ['watch', '--project', file, '--non-interactive', 'build'] :
      [testing ? 'test' : action === 'rebuild' ? 'build' : action, file, '--nologo']
    if (action === 'rebuild') args.push('-t:Rebuild')
    if (action === 'discover') args.push('--list-tests')
    let directory
    if (['test', 'debugTest', 'coverage'].includes(action)) {
      directory = mkdtempSync(path.join(os.tmpdir(), 'orca-vstest-'))
      args.push('--logger', 'trx', '--results-directory', directory)
      if (action === 'coverage') args.push('--collect', 'XPlat Code Coverage;Format=cobertura')
      if (methods) {
        const filters = methods.map(method => 'FullyQualifiedName=' + method.replace(/[\\()&|=!~]/g, c => '\\' + c))
        args.push('--filter', filters.map(f => '(' + f + ')').join('|'))
      } else if (test) {
        const exact = test.replace(/[\\()&|=!~]/g, c => '\\' + c)
        args.push('--filter', '(FullyQualifiedName=' + exact + ')|(DisplayName=' + exact + ')|(Name=' + exact + ')')
      }
    }
    const token = randomUUID()
    const run = { token, target, action, workspaceId, state: 'running', output: '', errors: [], tests: [] }
    runs.set(id, run)
    if (action === 'coverage') { coverage.set(ws.id, { token, files: new Map() }); coverageChanged(ws) }
    const child = run.child = spawn(dotnet.exe, args, {
      cwd: folder, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, detached: process.platform !== 'win32',
      env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: 'en-US', DOTNET_WATCH_SUPPRESS_EMOJIS: '1', ...(action === 'debugTest' ? { VSTEST_HOST_DEBUG: '1' } : {}) }),
    })
    if (action === 'restore') onRestoreStart(ws)
    const seen = new Set()
    let listing = false
    function parseLine(line) {
      if (action === 'debugTest' && !run.attaching) {
        const match = line.match(/^Process Id:\s*(\d+),\s*Name:/i)
        if (match) {
          run.attaching = true
          testHostChild(Number(match[1]), child.pid).then(pid => {
            if (run.cancelled) throw Error('Test cancelled.')
            return attachTest(ws, target, pid)
          }).then(stop => {
            if (run.cancelled || run.state !== 'running') void stop()
            else run.stopDebugger = stop
          }).catch(error => { append('\n' + error.message); terminate(child) })
        }
      }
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
      const rel = path.relative(ws.root, path.resolve(folder, file))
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
          if (action === 'coverage' && !run.cancelled) {
            const files = await readCoverage(directory, ws.root, target, (await indexFor(ws).read()).projects)
            if (coverage.get(ws.id)?.token === token && !run.cancelled) {
              coverage.set(ws.id, { token, files })
              coverageChanged(ws)
            }
          }
          const known = discoveries.get(key) || new Set()
          for (const result of run.tests) {
            known.add(result.name)
            const failureKey = JSON.stringify([ws.id, target, result.name])
            const source = result.detail.match(/ in ([^\n]+):line (\d+)/)
            if (source) failures.set(failureKey, { rel: path.relative(ws.root, source[1]), line: Number(source[2]) - 1 })
            else failures.delete(failureKey)
          }
          discoveries.set(key, known)
          if ((test || methods) && !run.cancelled && !run.tests.length) { append('No matching test ran.'); code = 1 }
        }
        if (action === 'discover' && code === 0 && !run.cancelled) {
          discoveries.set(key, seen)
          run.tests = [...seen].sort().map(name => ({ name }))
        }
      } catch (e) { append(e.message); code = 1 }
      finally { if (directory) await rm(directory, { recursive: true, force: true }).catch(e => append(e.message)) }

      await run.stopDebugger?.()
      run.state = run.cancelled ? 'cancelled' : code === 0 ? 'passed' : 'failed'
      if (action === 'restore') onRestore(ws, run.state === 'passed' ? target : null)
    })
    return { token }
  })
  register('coverageSummary', async ({ workspaceId, offset = 0 }) => {
    const ws = await workspace()
    if (ws.id !== workspaceId) throw Error('The active workspace changed.')
    const report = coverage.get(ws.id)
    const rows = [...(report?.files.values() || [])].slice(offset, offset + 80).map(file => ({
      path: file.path, project: file.project, total: file.lines.size,
      covered: [...file.lines.values()].filter(Boolean).length,
    }))
    return { token: report?.token, rows }
  })
  register('openCoverage', async ({ workspaceId, token, path: rel }) => {
    const ws = await workspace(), report = coverage.get(ws.id), file = report?.files.get(rel)
    if (ws.id !== workspaceId || report?.token !== token || !file) throw Error('Refresh the coverage report.')
    const line = [...file.lines.keys()].sort((a, b) => a - b)[0] - 1
    const start = { line, character: 0 }
    await openFile(ws, rel, { start, end: start })
  })
  register('coverageInfo', (_, id) => {
    const tab = binding(id)
    return coverage.get(tab.ws.id)?.files.get(path.relative(tab.ws.root, tab.file))?.hash || null
  })
  register('coverageLines', ({ hash, first, last }, id) => {
    const tab = binding(id)
    const file = coverage.get(tab.ws.id)?.files.get(path.relative(tab.ws.root, tab.file))
    if (!file || file.hash !== hash) return []
    return [...file.lines].filter(([line]) => line >= first && line <= last)
  })
  register('testRows', async ({ token, offset = 0 }, id) => {
    const run = runs.get(id)
    if (run?.token !== token || (await workspace()).id !== run.workspaceId) throw Error('Test run changed.')
    return run.tests.slice(offset, offset + 10)
  })
  register('openTestFailure', async ({ workspaceId, project, name }) => {
    const ws = await workspace()
    const source = failures.get(JSON.stringify([ws.id, project, name]))
    if (ws.id !== workspaceId || !source) throw Error('No current failure location for this test.')
    await resolveFile(ws.root, source.rel, /\.cs$/i)
    const start = { line: source.line, character: 0 }
    await openFile(ws, source.rel, { start, end: start }, { project })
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
