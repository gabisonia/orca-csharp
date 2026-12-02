import { access, readdir, realpath, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileHint } from '../file-hint.mjs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync } from 'node:fs'

export const run = promisify(execFile)
const ignored = new Set(['.git', '.vs', '.idea', '.orca', 'bin', 'obj', 'node_modules', 'packages'])

export function dotnet() {
  const exe = process.platform === 'win32' ? 'dotnet.exe' : 'dotnet'
  const dirs = [
    ...(process.env.PATH || '').split(path.delimiter),
    process.env.DOTNET_ROOT,
    '/opt/homebrew/bin',
    '/usr/local/share/dotnet',
    '/usr/share/dotnet',
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'dotnet'),
  ]
  return (
    dirs
      .filter(Boolean)
      .map((dir) => path.join(dir, exe))
      .find((file) => path.isAbsolute(file) && existsSync(file)) || exe
  )
}

export function inside(root, file) {
  const rel = path.relative(root, file)
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel)
}

export async function resolveFile(root, relative, extension) {
  if (typeof relative !== 'string' || path.isAbsolute(relative) || !extension.test(relative))
    throw Error('Choose a workspace file.')
  const file = await realpath(path.resolve(root, relative))
  if (!inside(root, file) || !(await stat(file)).isFile()) throw Error('Choose a file inside this workspace.')
  return file
}

export async function indexWorkspace(root, includeSources = true) {
  const paths = [],
    files = [],
    projects = [],
    solutions = []
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name)
      if (entry.isDirectory() && !ignored.has(entry.name)) await visit(file)
      else if (entry.isFile()) {
        const rel = path.relative(root, file)
        if (includeSources) paths.push(rel)
        if (includeSources && /\.csx?$/i.test(file)) files.push(rel)
        else if (/\.csproj$/i.test(file)) projects.push(rel)
        else if (/\.slnx?$/i.test(file)) solutions.push(rel)
      }
    }
  }
  await visit(root)
  return { paths: paths.sort(), files: files.sort(), projects: projects.sort(), solutions: solutions.sort() }
}

export async function candidates(root, index, input, suggested = []) {
  const query = String(input.query || '').toLowerCase()
  const paths = [...new Set([...suggested, ...index.files])].filter((rel) => rel.toLowerCase().includes(query))
  if (!input.hash) return paths.slice(0, 100).map((path) => ({ path, matches: false }))

  async function check(rel) {
    index.sizes ??= new Map()
    if (!index.sizes.has(rel))
      index.sizes.set(rel, stat(path.join(root, rel)).then((info) => info.size, () => null))
    const size = await index.sizes.get(rel)
    if (size >= input.bytes && size <= input.bytes + input.lines + 3) {
      const file = await resolveFile(root, rel, /\.csx?$/i).catch(() => null)
      if (file) {
        const text = await readFile(file, 'utf8').catch(() => undefined)
        if (text !== undefined) return { path: rel, matches: fileHint(text).hash === input.hash }
      }
    }
    return { path: rel, matches: false }
  }
  const matching = [], others = []
  // Keep the suggestion order while overlapping filesystem reads in large folders.
  for (let offset = 0; offset < paths.length && matching.length < 100; offset += 32) {
    const batch = await Promise.all(paths.slice(offset, offset + 32).map(check))
    for (const row of batch) {
      const group = row.matches ? matching : others
      if (group.length < 100) group.push(row)
    }
  }
  return [...matching, ...others].slice(0, 100)
}

export async function solutionLayouts(root, index, solutions, serverDir) {
  if (!solutions.length) return []
  const reader = run(dotnet(), [path.join(serverDir, 'tree/SolutionTree.dll')], {
    cwd: root, maxBuffer: 64 * 1024 * 1024, windowsHide: true,
  })
  reader.child.stdin.on('error', () => {})
  reader.child.stdin.end(JSON.stringify(solutions))
  const { stdout } = await reader
  const files = new Set(index.paths), projects = new Set(index.projects)
  return JSON.parse(stdout).map(layout => {
    if (layout.error) return layout
    return {
      solution: layout.solution,
      projects: layout.projects.filter(project => projects.has(project.path)),
      folders: layout.folders.map(folder => ({ path: folder.path, items: folder.items.filter(file => files.has(file)) })),
    }
  })
}

export async function compileItems(root, project) {
  const file = await resolveFile(root, project, /\.csproj$/i)
  async function evaluate(framework) {
    const args = ['msbuild', file, '-nologo', '-getItem:Compile', '-getProperty:TargetFrameworks']
    if (framework) args.push('-property:TargetFramework=' + framework)
    const { stdout } = await run(dotnet(), args, { cwd: root, maxBuffer: 64 * 1024 * 1024 })
    return JSON.parse(stdout)
  }
  const initial = await evaluate()
  const frameworks = initial.Properties.TargetFrameworks.split(';').filter(Boolean)
  const items = new Map()
  async function collect(evaluation) {
    for (const item of evaluation.Items.Compile) {
      const rel = path.relative(root, item.FullPath)
      if (!inside(root, item.FullPath) || !/\.cs$/i.test(rel)) continue
      const safe = await resolveFile(root, rel, /\.cs$/i).catch(() => null)
      if (!safe) continue
      const logical = (item.Link || path.relative(path.dirname(file), item.FullPath)).replaceAll('\\', '/')
      const display = logical.split('/').includes('..') ? path.basename(item.FullPath) : logical
      const row = { path: path.relative(root, safe), display }
      items.set(JSON.stringify(row), row)
    }
  }
  if (frameworks.length) {
    for (const framework of frameworks) await collect(await evaluate(framework))
  } else await collect(initial)
  return [...items.values()].sort((a, b) => a.display.localeCompare(b.display))
}

export async function roslynHostArgs(toolDir, signal) {
  const manifest = JSON.parse(await readFile(path.join(toolDir, 'dotnet-tools.json'), 'utf8'))
  const { stdout } = await run(
    dotnet(),
    ['nuget', 'locals', 'global-packages', '--list', '--force-english-output'],
    { cwd: toolDir, signal },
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
  return [
    'exec',
    '--depsfile',
    runtime + '.deps.json',
    '--runtimeconfig',
    runtime + '.runtimeconfig.json',
    path.join(toolDir, 'Orca.Roslyn.dll'),
  ]
}

export async function findProjectTarget(root, index, relative, { toolDir, project, target, signal }) {
  const proximity = (project) => {
    const dir = path.dirname(project)
    return inside(dir, relative) ? dir.length : -1
  }
  const projects = project ? [project] : [...index.projects].sort((a, b) => proximity(b) - proximity(a))
  const host = await roslynHostArgs(toolDir, signal)
  const lookup = run(dotnet(), [...host, '--project-targets'], { cwd: root, signal, windowsHide: true })
  // execFile reports child startup and cancellation errors through the promise.
  lookup.child.stdin.on('error', () => {})
  const request = { file: relative, projects, solutions: index.solutions, preferred: target }
  lookup.child.stdin.end(JSON.stringify(request))
  const { stdout } = await lookup
  return JSON.parse(stdout)
}
