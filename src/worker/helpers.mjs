import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, utimes, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { run } from './dotnet.mjs'
import { selectToolchain } from './toolchain.mjs'

const helperSources = /\.(?:fs|fsproj|cs|csproj)$|^toolchains\.json$/i
const unusedAfter = 30 * 24 * 60 * 60 * 1000
const abandonedBuildAfter = 60 * 60 * 1000

export function summarizeBuildOutput(text) {
  const errors = [...new Set(text.split(/\r?\n/).filter(line => /(?:^|\s|:)error [A-Z]+\d+\s*:|: error /.test(line))
    .map(line => line.trim()))]
  return errors.length ? errors.slice(0, 20).join('\n') : text.trim().slice(-4000)
}

export async function sourceHash(source) {
  const files = []
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!['bin', 'obj'].includes(entry.name)) await visit(path.join(dir, entry.name))
      } else if (entry.isFile() && helperSources.test(entry.name)) files.push(path.join(dir, entry.name))
    }
  }
  await visit(source)
  const hash = createHash('sha256')
  for (const file of files.sort()) {
    hash.update(path.relative(source, file).replaceAll('\\', '/') + '\0')
    hash.update(await readFile(file))
    hash.update('\0')
  }
  return hash.digest('hex')
}

// Keep MSBuild intermediates outside the installed plugin. The same projects build
// the precompiled development package and the helpers for a directory install.
export async function buildHelpers(source, output, artifacts, dotnet) {
  const table = JSON.parse(await readFile(path.join(source, 'toolchains.json'), 'utf8'))
  const toolchain = { ...selectToolchain(table, dotnet.sdkVersion), sourceHash: await sourceHash(source) }
  const properties = ['-p:HelperFramework=' + toolchain.framework]
  // HotReload compiles against the building SDK's own Roslyn, so build on exactly the SDK
  // that the target folder resolved, even when the install has a newer one.
  await mkdir(artifacts, { recursive: true })
  await writeFile(path.join(artifacts, 'global.json'), JSON.stringify({ sdk: { version: dotnet.sdkVersion, rollForward: 'disable' } }))
  const publish = (project, dest, extra = []) => run(dotnet.exe, [
    'publish', path.join(source, project), '-c', 'Release', '--artifacts-path', artifacts,
    '-p:DebugType=None', '-o', dest, ...properties, ...extra,
  ], { cwd: artifacts, windowsHide: true, maxBuffer: 64 * 1024 * 1024, env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: 'en-US', DOTNET_NOLOGO: '1' }) })
  try {
    await publish('Orca.Roslyn.fsproj', path.join(artifacts, 'roslyn-host'),
      ['-p:CSharpLsVersion=' + toolchain.csharpLs, '-p:CSharpLsFramework=' + toolchain.csharpLsFramework])
    await mkdir(output, { recursive: true })
    await cp(path.join(artifacts, 'roslyn-host/Orca.Roslyn.dll'), path.join(output, 'Orca.Roslyn.dll'))
    await publish('SolutionTree/SolutionTree.csproj', path.join(output, 'tree'))
    await publish('HotReload/HotReload.csproj', path.join(output, 'hotreload'))
  } catch (error) {
    const log = (error.stdout || '') + '\n' + (error.stderr || '')
    throw new Error('C# helper setup failed with .NET SDK ' + toolchain.sdkVersion + ' (' + dotnet.exe + '). ' +
      'Install the .NET 10 SDK or later and check NuGet access.\n' + summarizeBuildOutput(log.trim() ? log : error.message), { cause: error })
  }
  await cp(path.join(source, 'SolutionTree/LICENSE.txt'), path.join(output, 'tree/SolutionPersistence-LICENSE.txt'))
  await writeFile(path.join(output, 'toolchain.json'), JSON.stringify(toolchain, null, 2) + '\n')
  await writeFile(path.join(output, 'dotnet-tools.json'), JSON.stringify({
    version: 1, isRoot: true, tools: { 'csharp-ls': { version: toolchain.csharpLs, commands: ['csharp-ls'] } },
  }, null, 2) + '\n')
  return toolchain
}

export async function readToolchain(helpers) {
  return JSON.parse(await readFile(path.join(helpers, 'toolchain.json'), 'utf8'))
}

function cacheRoot() {
  const base = process.platform === 'win32' ? process.env.LOCALAPPDATA || os.homedir() :
    process.env.XDG_CACHE_HOME || path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache')
  return path.join(base, 'orca-csharp', 'helpers')
}

async function markUsed(dir) {
  const now = new Date()
  const marker = path.join(dir, 'last-used')
  try { await utimes(marker, now, now) } catch { await writeFile(marker, '') }
}

export async function pruneHelpers(parent, keep, now = Date.now()) {
  for (const entry of await readdir(parent, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory() || entry.name === keep) continue
    const dir = path.join(parent, entry.name)
    const building = entry.name.startsWith('.build-')
    const info = await stat(building ? dir : path.join(dir, 'last-used')).catch(() => stat(dir)).catch(() => null)
    if (info && now - info.mtimeMs > (building ? abandonedBuildAfter : unusedAfter))
      await rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

// The development package ships helpers for its build SDK beside the sources. Other SDK
// majors build those sources into the user cache, as a directory install does.
export const prebuiltDirectory = source => path.join(source, 'prebuilt')

async function prebuilt(source, dotnet) {
  const dir = prebuiltDirectory(source)
  if (!existsSync(path.join(dir, 'Orca.Roslyn.dll'))) return null
  const toolchain = await readToolchain(dir)
  return toolchain.sdkMajor === dotnet.sdkMajor ? { dir, toolchain } : null
}

async function prepare(source, dotnet, parent) {
  const shipped = await prebuilt(source, dotnet)
  if (shipped) return shipped
  const table = JSON.parse(await readFile(path.join(source, 'toolchains.json'), 'utf8'))
  const toolchain = selectToolchain(table, dotnet.sdkVersion)
  const name = (await sourceHash(source)).slice(0, 12) + '-net' + toolchain.sdkMajor
  const dest = path.join(parent, name)
  if (existsSync(path.join(dest, 'Orca.Roslyn.dll'))) {
    await markUsed(dest)
    return { dir: dest, toolchain: await readToolchain(dest) }
  }

  await mkdir(parent, { recursive: true })
  const stage = await mkdtemp(path.join(parent, '.build-'))
  try {
    const output = path.join(stage, 'server')
    await buildHelpers(source, output, path.join(stage, 'artifacts'), dotnet)
    await writeFile(path.join(output, 'last-used'), '')
    try {
      await rename(output, dest)
    } catch (error) {
      // Another worker may have published its complete directory while we built.
      if (!existsSync(path.join(dest, 'Orca.Roslyn.dll'))) throw error
    }
    await pruneHelpers(parent, name)
    return { dir: dest, toolchain: await readToolchain(dest) }
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}

const pending = new Map(), expected = new Map()

export function expectedToolchain(source, dotnet) {
  const key = JSON.stringify([source, dotnet.exe, dotnet.sdkMajor])
  if (!expected.has(key)) {
    expected.set(key, (async () => {
      const table = JSON.parse(await readFile(path.join(source, 'toolchains.json'), 'utf8'))
      return selectToolchain(table, dotnet.sdkVersion)
    })().catch(error => {
      expected.delete(key)
      throw error
    }))
  }
  return expected.get(key)
}

export function forgetHelpers() {
  pending.clear()
  expected.clear()
}

export function helperDirectory(source, dotnet, parent = cacheRoot()) {
  const key = JSON.stringify([source, dotnet.exe, dotnet.sdkMajor, parent])
  if (!pending.has(key)) {
    pending.set(key, prepare(source, dotnet, parent).catch(error => {
      pending.delete(key)
      throw error
    }))
  }
  return pending.get(key)
}
