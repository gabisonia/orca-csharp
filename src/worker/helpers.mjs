import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { dotnet, run } from './dotnet.mjs'

// Keep MSBuild intermediates outside the installed plugin. The same projects build
// the precompiled development package and the helpers for a directory install.
export async function buildHelpers(source, output, artifacts) {
  const manifest = JSON.parse(await readFile(path.join(source, 'dotnet-tools.json'), 'utf8'))
  const publish = (project, dest, properties = []) => run(dotnet(), [
    'publish', project, '-c', 'Release', '--artifacts-path', artifacts,
    '-p:DebugType=None', '-o', dest, ...properties,
  ], { cwd: source, windowsHide: true })
  await publish('Orca.Roslyn.fsproj', path.join(artifacts, 'roslyn-host'),
    ['-p:CSharpLsVersion=' + manifest.tools['csharp-ls'].version])
  await mkdir(output, { recursive: true })
  await cp(path.join(artifacts, 'roslyn-host/Orca.Roslyn.dll'), path.join(output, 'Orca.Roslyn.dll'))
  await publish('SolutionTree/SolutionTree.csproj', path.join(output, 'tree'))
  await publish('HotReload/HotReload.csproj', path.join(output, 'hotreload'))
  await cp(path.join(source, 'SolutionTree/LICENSE.txt'), path.join(output, 'tree/SolutionPersistence-LICENSE.txt'))
  await cp(path.join(source, 'dotnet-tools.json'), path.join(output, 'dotnet-tools.json'))
}

const pending = new Map()

async function prepare(source) {
  if (existsSync(path.join(source, 'Orca.Roslyn.dll'))) return source
  const manifest = JSON.parse(await readFile(path.join(source, '../orca-plugin.json'), 'utf8'))
  const cache = process.platform === 'win32' ? process.env.LOCALAPPDATA || os.homedir() :
    process.env.XDG_CACHE_HOME || path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache')
  const parent = path.join(cache, 'orca-csharp', 'helpers')
  const dest = path.join(parent, manifest.version)
  if (existsSync(path.join(dest, 'Orca.Roslyn.dll'))) return dest

  await mkdir(parent, { recursive: true })
  const stage = await mkdtemp(path.join(parent, '.build-'))
  try {
    const output = path.join(stage, 'server')
    await buildHelpers(source, output, path.join(stage, 'artifacts'))
    try {
      await rename(output, dest)
    } catch (error) {
      // Another worker may have published its complete directory while we built.
      if (!existsSync(path.join(dest, 'Orca.Roslyn.dll'))) throw error
    }
    return dest
  } catch (error) {
    throw new Error('C# helper setup failed. Install the .NET 10 SDK and check NuGet access.\n' +
      (error.stderr?.trim() || error.stdout?.trim() || error.message), { cause: error })
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}

export function helperDirectory(source) {
  if (!pending.has(source)) {
    pending.set(source, prepare(source).catch(error => {
      pending.delete(source)
      throw error
    }))
  }
  return pending.get(source)
}
