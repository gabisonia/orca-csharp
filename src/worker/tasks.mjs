import path from 'node:path'
import os from 'node:os'
import { existsSync, mkdtempSync } from 'node:fs'
import { rm, stat } from 'node:fs/promises'
import { launchSettings } from './launch.mjs'
import { readCoverage } from './coverage.mjs'
import { testResults } from './test-results.mjs'
import { createInterface } from 'node:readline'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { dotnetFor, resolveFile, run as runCli, runDotnet } from './workspace.mjs'
import { coverageArguments, runTestingPlatform, selectTestingPlatformNodes, testingPlatformId, testingPlatformRow } from './testing-platform.mjs'
import { terminate } from './process-tree.mjs'

const testPackages = new Set(['microsoft.net.test.sdk', 'mstest', 'mstest.testadapter', 'xunit.v3', 'xunit.v3.mtp-v1',
  'xunit.v3.mtp-v2', 'nunit3testadapter', 'tunit', 'tunit.engine', 'microsoft.testing.platform'])
const enabled = value => value?.toLowerCase() === 'true'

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
  const discoveries = new Map(), failures = new Map(), coverage = new Map(), platformNodes = new Map(), platformTargets = new Map()
  function recordResults(ws, target, key, rows) {
    const known = discoveries.get(key) || new Set()
    for (const row of rows) {
      row.id ??= row.name
      known.add(row.id)
      const failureKey = JSON.stringify([ws.id, target, row.id])
      const source = row.detail.match(/ in ([^\n]+):line (\d+)/)
      const location = source ? { file: source[1], line: Number(source[2]) - 1 } :
        ['Failed', 'Error', 'Timeout'].includes(row.outcome) ? row.location : null
      delete row.location
      if (location) failures.set(failureKey, { rel: path.relative(ws.root, location.file), line: location.line })
      else failures.delete(failureKey)
      row.located = !!location
    }
    discoveries.set(key, known)
  }
  function capture(run, dotnet, folder, args, append, { echo = false } = {}) {
    return new Promise((resolve, reject) => {
      let stdout = ''
      const child = run.child = spawn(dotnet.exe, args, {
        cwd: folder, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, detached: process.platform !== 'win32',
        env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: 'en-US', DOTNET_NOLOGO: '1' }),
      })
      child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; if (echo) append(chunk) })
      child.stderr.setEncoding('utf8').on('data', append)
      child.once('error', reject)
      child.once('close', status => {
        if (status === 0) return resolve(stdout)
        if (!echo) append(stdout)
        reject(Error('dotnet ' + args[0] + ' failed.'))
      })
    })
  }
  async function stamp(...files) {
    return (await Promise.all(files.map(file => file ? stat(file).then(info => info.mtimeMs, () => 0) : 0))).join(':')
  }
  // Test packages set IsTestingPlatformApplication from their restored build files, and only
  // an inner build of a multi-targeted project imports them. A framework that still uses VSTest
  // keeps its entry without a target path, so a project-wide run cannot pass without it.
  async function testingPlatformTargets(run, dotnet, file, folder, append) {
    const cached = platformTargets.get(file)
    if (cached && cached.stamp === await stamp(file, cached.assets)) return cached.targets
    const query = async framework => JSON.parse(await capture(run, dotnet, folder, ['msbuild', file, '-nologo',
      '-getProperty:IsTestingPlatformApplication,IsTestProject,TargetPath,ProjectAssetsFile,TargetFrameworks',
      ...(framework ? ['-property:TargetFramework=' + framework] : [])], append)).Properties
    let properties = await query()
    const frameworks = [...new Set(properties.TargetFrameworks.split(';').map(name => name.trim()).filter(Boolean))]
    const targets = []
    for (const framework of frameworks.length ? frameworks : [undefined]) {
      if (framework) properties = await query(framework)
      if (!enabled(properties.IsTestingPlatformApplication) && !existsSync(properties.ProjectAssetsFile)) {
        await capture(run, dotnet, folder, ['restore', file], append, { echo: true })
        properties = await query(framework)
      }
      if (enabled(properties.IsTestingPlatformApplication)) targets.push({ framework, targetPath: properties.TargetPath })
      else if (enabled(properties.IsTestProject)) targets.push({ framework })
    }
    if (!targets.some(target => target.targetPath)) targets.length = 0
    platformTargets.set(file, { targets, assets: properties.ProjectAssetsFile, stamp: await stamp(file, properties.ProjectAssetsFile) })
    return targets
  }
  async function runTestingPlatformTask({ ws, run, target, file, folder, dotnet, key, test, methods, append, startCli }) {
    const { action, token } = run
    let directory, code = 1
    async function runTarget({ framework, targetPath }, selected) {
      if (!targetPath) throw Error('This target framework uses VSTest. Run its tests with dotnet test.')
      const common = { dotnet, targetPath, output: append, started: child => {
        run.child = child
        if (run.cancelled) terminate(child)
      } }
      let tests = selected && [selected]
      if (methods) {
        tests = selectTestingPlatformNodes(await runTestingPlatform({ ...common, method: 'testing/discoverTests' }), methods)
        if (!tests.length || run.cancelled) return []
      }
      const args = directory ? coverageArguments(targetPath, path.join(directory, framework || '')) : []
      const attached = action === 'debugTest' ? async pid => {
        if (framework) append('Debugging the ' + framework + ' build.\n')
        const stop = await attachTest(ws, target, pid)
        if (run.cancelled) await stop()
        else run.stopDebugger = stop
      } : undefined
      return runTestingPlatform({ ...common, args, attached, tests,
        method: action === 'discover' ? 'testing/discoverTests' : 'testing/runTests' })
    }
    try {
      if (!(await testingPlatformTargets(run, dotnet, file, folder, append)).length) {
        if (run.cancelled) return
        startCli()
        run.cli = true
        return
      }
      if (run.cancelled) return
      await capture(run, dotnet, folder, ['build', file, '--nologo'], append, { echo: true })
      if (run.cancelled) return
      // The build can restore a changed framework list.
      let targets = await testingPlatformTargets(run, dotnet, file, folder, append)
      const selected = test && platformNodes.get(key)?.get(test)
      if (test) targets = targets.filter(({ framework }) => selected && framework === selected.framework)
      if (action === 'coverage') directory = mkdtempSync(path.join(os.tmpdir(), 'orca-mtp-'))
      const known = action === 'discover' ? new Map() : platformNodes.get(key) || new Map()
      const rows = []
      let completed = 0, failed = false
      for (const { framework, targetPath } of targets) {
        if (run.cancelled) break
        try {
          const nodes = await runTarget({ framework, targetPath }, selected?.node)
          completed++
          for (const node of nodes) {
            const identity = Object.fromEntries(Object.entries(node).filter(([name]) =>
              ['uid', 'display-name', 'node-type'].includes(name) || name.startsWith('location.')))
            known.set(testingPlatformId(node, framework), { framework, node: { ...identity, 'execution-state': 'discovered' } })
            rows.push(testingPlatformRow(node, framework))
          }
          if (action === 'debugTest' && nodes.length) break
        } catch (error) {
          failed = true
          if (!run.cancelled) append('\n' + (framework ? framework + ': ' : '') + error.message + '\n')
          if (action === 'debugTest') break
        }
      }
      platformNodes.set(key, known)
      if (action === 'discover') {
        run.tests = rows.map(({ id, name, framework }) => ({ id, name, ...(framework ? { framework } : {}) }))
          .sort((a, b) => a.name.localeCompare(b.name))
        discoveries.set(key, new Set(run.tests.map(row => row.id)))
        code = failed ? 1 : 0
        return
      }
      run.tests = rows
      recordResults(ws, target, key, run.tests)
      if ((test || methods) && !rows.length && !failed) throw Error('No matching test ran.')
      if (action === 'coverage' && completed && !run.cancelled) {
        const files = await readCoverage(directory, ws.root, target, (await indexFor(ws).read()).projects)
        if (coverage.get(ws.id)?.token === token && !run.cancelled) {
          coverage.set(ws.id, { token, files })
          coverageChanged(ws)
        }
      }
      code = failed || rows.some(row => ['Failed', 'Error', 'Timeout', 'Aborted'].includes(row.outcome)) ? 1 : 0
    } catch (error) {
      if (!run.cancelled) append('\n' + error.message)
    } finally {
      if (directory) await rm(directory, { recursive: true, force: true }).catch(error => append(error.message))
      if (run.cli) return
      await run.stopDebugger?.()
      run.state = run.cancelled ? 'cancelled' : code === 0 ? 'passed' : 'failed'
    }
  }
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
        const { stdout } = await runDotnet(path.dirname(file), ['msbuild', file, '-nologo',
          '-getProperty:IsTestProject,IsTestingPlatformApplication,UsingMSTestSdk', '-getItem:PackageReference'], { signal })
        const { Properties: properties, Items: items } = JSON.parse(stdout)
        if (enabled(properties.IsTestProject) || enabled(properties.IsTestingPlatformApplication) || enabled(properties.UsingMSTestSdk) ||
            items.PackageReference.some(p => testPackages.has(p.Identity.toLowerCase()))) tests.push(project)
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
    const token = randomUUID()
    const run = { token, target, action, workspaceId, state: 'running', output: '', errors: [], tests: [] }
    runs.set(id, run)
    if (action === 'coverage') { coverage.set(ws.id, { token, files: new Map() }); coverageChanged(ws) }
    const append = chunk => { run.output = (run.output + chunk).slice(-20000) }
    if (testing && /\.csproj$/i.test(file))
      void runTestingPlatformTask({ ws, run, target, file, folder, dotnet, key, test, methods, append, startCli })
    else startCli()
    return { token }
    function startCli() {
      if (run.cancelled) { run.state = 'cancelled'; return }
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
            recordResults(ws, target, key, run.tests)
            if ((test || methods) && !run.cancelled && !run.tests.length) { append('No matching test ran.'); code = 1 }
          }
          if (action === 'discover' && code === 0 && !run.cancelled) {
            discoveries.set(key, seen)
            run.tests = [...seen].sort().map(name => ({ id: name, name }))
          }
        } catch (e) { append(e.message); code = 1 }
        finally { if (directory) await rm(directory, { recursive: true, force: true }).catch(e => append(e.message)) }

        await run.stopDebugger?.()
        run.state = run.cancelled ? 'cancelled' : code === 0 ? 'passed' : 'failed'
        if (action === 'restore') onRestore(ws, run.state === 'passed' ? target : null)
      })
    }
  })
  register('coverageSummary', async ({ workspaceId, offset = 0 }) => {
    const ws = await workspace()
    if (ws.id !== workspaceId) throw Error('The active workspace changed.')
    const report = coverage.get(ws.id)
    const rows = [...(report?.files.values() || [])].slice(offset, offset + 80).map(file => ({
      path: file.path, project: file.project, total: file.lines.size,
      covered: [...file.lines.values()].filter(Boolean).length,
    }))
    return { token: report?.token ?? null, rows }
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
  register('openTestFailure', async ({ workspaceId, project, test }) => {
    const ws = await workspace()
    const source = failures.get(JSON.stringify([ws.id, project, test]))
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
