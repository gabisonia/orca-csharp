import { access, readdir, realpath, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileHint } from '../file-hint.mjs'
import { dotnetFor, run, runDotnet } from './dotnet.mjs'
import { helperDirectory } from './helpers.mjs'

export { dotnetFor, run, runDotnet }

export function targetFolder(root, target) {
  return path.dirname(path.resolve(root, target))
}
const ignored = new Set(['.git', '.vs', '.idea', '.orca', 'bin', 'obj', 'node_modules', 'packages'])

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
  const dotnet = await dotnetFor(root)
  const { dir: helpers, toolchain } = await helperDirectory(serverDir, dotnet)
  const reader = run(dotnet.exe, ['exec', ...rollForward(toolchain), path.join(helpers, 'tree/SolutionTree.dll')], {
    cwd: root, maxBuffer: 64 * 1024 * 1024, windowsHide: true, env: dotnet.env(),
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

async function evaluateFrameworks(root, project, items, properties) {
  const file = await resolveFile(root, project, /\.csproj$/i)
  async function evaluate(framework) {
    const args = ['msbuild', file, '-nologo', '-getItem:' + items, '-getProperty:TargetFrameworks,' + properties]
    if (framework) args.push('-property:TargetFramework=' + framework)
    const { stdout } = await runDotnet(path.dirname(file), args, { maxBuffer: 64 * 1024 * 1024 })
    return JSON.parse(stdout)
  }
  const initial = await evaluate()
  const frameworks = initial.Properties.TargetFrameworks.split(';').filter(Boolean)
  const evaluations = []
  for (const framework of frameworks) evaluations.push(await evaluate(framework))
  return evaluations.length ? evaluations : [initial]
}

export async function projectDependencies(root, project) {
  const evaluations = await evaluateFrameworks(root, project,
    'ProjectReference,PackageReference,FrameworkReference', 'TargetFramework,ProjectAssetsFile')
  const groups = { Projects: new Set(), Packages: new Set(), Frameworks: new Set() }
  const missing = new Set(), assetsFiles = new Map()
  for (const { Properties, Items } of evaluations) {
    const framework = Properties.TargetFramework
    const assetsFile = Properties.ProjectAssetsFile
    if (!assetsFiles.has(assetsFile)) {
      const file = assetsFile && await resolveFile(root, path.relative(root, assetsFile), /\.json$/i).catch(() => null)
      const assets = file && await readFile(file, 'utf8').then(JSON.parse).catch(() => null)
      assetsFiles.set(assetsFile, assets)
    }
    const assets = assetsFiles.get(assetsFile)
    const targetKey = Object.keys(assets?.project?.frameworks || {}).find(key =>
      key === framework || assets.project.frameworks[key].targetAlias === framework)
    const target = assets?.targets?.[targetKey]
    const versions = new Map()
    for (const [id, info] of Object.entries(target || {})) {
      if (info.type === 'package') {
        const [name, version] = id.split('/')
        versions.set(name.toLowerCase(), version)
      }
    }
    const suffix = evaluations.length > 1 ? ' (' + framework + ')' : ''
    for (const item of Items.ProjectReference) groups.Projects.add(item.Identity + suffix)
    for (const item of Items.FrameworkReference) groups.Frameworks.add(item.Identity + suffix)
    if (!target) missing.add(framework || 'project')
    for (const item of Items.PackageReference) {
      const version = versions.get(item.Identity.toLowerCase())
      groups.Packages.add(item.Identity + (version ? ' · ' + version : '') + suffix)
    }
  }
  return {
    groups: Object.fromEntries(Object.entries(groups).map(([name, values]) => [name, [...values].sort()])),
    missing: [...missing],
  }
}

export async function compileItems(root, project) {
  const file = path.resolve(root, project)
  const evaluations = await evaluateFrameworks(root, project, 'Compile', 'TargetFramework')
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
  for (const evaluation of evaluations) await collect(evaluation)
  return [...items.values()].sort((a, b) => a.display.localeCompare(b.display))
}

export function rollForward(toolchain) {
  return toolchain.bestEffort ? ['--roll-forward', 'Major'] : []
}

export async function roslynHost(dir, toolDir, signal) {
  const dotnet = await dotnetFor(dir)
  const { dir: helpers, toolchain } = await helperDirectory(toolDir, dotnet)
  const { stdout } = await run(
    dotnet.exe,
    ['nuget', 'locals', 'global-packages', '--list', '--force-english-output'],
    { cwd: helpers, signal, env: dotnet.env() },
  )
  const cache = stdout.match(/^global-packages:\s*(.+)$/m)?.[1].trim()
  if (!cache) throw Error('Could not locate the .NET global packages folder.')
  const runtime = path.join(
    cache,
    'csharp-ls',
    toolchain.csharpLs,
    'tools',
    toolchain.csharpLsFramework,
    'any',
    'CSharpLanguageServer',
  )
  await access(runtime + '.deps.json').catch(() => {
    throw Error('Run dotnet tool restore to install csharp-ls.')
  })
  return {
    dotnet,
    helpers,
    toolchain,
    args: [
      'exec',
      ...rollForward(toolchain),
      '--depsfile',
      runtime + '.deps.json',
      '--runtimeconfig',
      runtime + '.runtimeconfig.json',
      path.join(helpers, 'Orca.Roslyn.dll'),
    ],
  }
}

export async function findProjectTarget(root, index, relative, { toolDir, project, target, signal }) {
  const proximity = (project) => {
    const dir = path.dirname(project)
    return inside(dir, relative) ? dir.length : -1
  }
  const projects = project ? [project] : [...index.projects].sort((a, b) => proximity(b) - proximity(a))
  return projectQuery(root, toolDir, '--project-targets',
    { file: relative, projects, solutions: index.solutions, preferred: target }, signal)
}

export function restoreInputs(root, target, toolDir) {
  return projectQuery(targetFolder(root, target), toolDir, '--restore-inputs', path.resolve(root, target))
}

async function projectQuery(dir, toolDir, command, input, signal) {
  const host = await roslynHost(dir, toolDir, signal)
  const lookup = run(host.dotnet.exe, [...host.args, command], { cwd: dir, signal, windowsHide: true, env: host.dotnet.env() })
  lookup.child.stdin.on('error', () => {})
  lookup.child.stdin.end(JSON.stringify(input))
  const { stdout } = await lookup
  return JSON.parse(stdout)
}
