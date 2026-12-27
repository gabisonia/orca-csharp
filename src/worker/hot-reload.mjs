import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { dotnetFor, rollForward, run } from './workspace.mjs'
import { helperDirectory } from './helpers.mjs'

export async function hotReloadSession(toolDir, project, signal) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'orca-hot-reload-'))
  let compiler, replies, diagnostic = ''
  const dispose = () => {
    compiler?.kill()
    return rm(directory, { recursive: true, force: true })
  }
  async function reply() {
    const timer = setTimeout(() => compiler.kill(), 30000)
    try {
      const row = await replies.next()
      if (row.done) throw Error(diagnostic.trim() || 'The Hot Reload compiler stopped.')
      return JSON.parse(row.value)
    } finally { clearTimeout(timer) }
  }
  async function start(program) {
    // Ask MSBuild for the compiler invocation even on an up-to-date build. Skip the compiler
    // and project references so this query leaves the launched assembly in place.
    const dotnet = await dotnetFor(path.dirname(project))
    const { stdout } = await run(dotnet.exe, ['msbuild', project, '-nologo', '-t:Compile', '-p:Configuration=Debug',
      '-p:BuildProjectReferences=false', '-p:SkipCompilerExecution=true', '-p:ProvideCommandLineArgs=true',
      '-p:NonExistentFile=' + path.join(directory, 'force-compile'), '-getItem:CscCommandLineArgs',
      '-getProperty:RoslynTargetsPath,TargetFrameworkIdentifier,TargetFrameworkVersion'],
    { cwd: path.dirname(project), signal, maxBuffer: 64 * 1024 * 1024, env: dotnet.env() })
    const { Properties: properties, Items: items } = JSON.parse(stdout)
    if (properties.TargetFrameworkIdentifier !== '.NETCoreApp' || properties.TargetFrameworkVersion !== 'v10.0')
      throw Error('This adapter supports Hot Reload for .NET 10 startup projects.')
    const args = items.CscCommandLineArgs.map(item => item.Identity)
    if (!args.length) throw Error('MSBuild did not supply the startup project’s compiler arguments.')
    await writeFile(path.join(directory, 'compiler.json'), JSON.stringify(args))
    const compilerDir = path.resolve(path.dirname(project), properties.RoslynTargetsPath, 'bincore')
    const { dir: helpers, toolchain } = await helperDirectory(toolDir, dotnet)
    compiler = spawn(dotnet.exe, ['exec', ...rollForward(toolchain), path.join(helpers, 'hotreload/HotReload.dll'), directory, program, compilerDir],
      { cwd: path.dirname(project), stdio: 'pipe', windowsHide: true, signal, env: dotnet.env() })
    compiler.on('error', error => { diagnostic = error.message })
    compiler.stdin.on('error', error => { diagnostic = error.message })
    compiler.stderr.setEncoding('utf8').on('data', chunk => { diagnostic = (diagnostic + chunk).slice(-2000) })
    replies = createInterface({ input: compiler.stdout })[Symbol.asyncIterator]()
    const result = await reply()
    if (result.status !== 'ready') throw Error(result.message || 'Could not read the initial debug build.')
  }
  async function apply(file, editorText, adapter) {
    compiler.stdin.write(JSON.stringify({ file, editorText }) + '\n')
    const result = await reply()
    if (result.status !== 'prepared') return result.message
    const paths = Object.fromEntries(['metadata', 'il', 'pdb', 'lines'].map(key => [key, path.join(directory, result.generation, 'delta.' + key)]))
    // The adapter can fail after CoreCLR accepts the IL. Never replay a generation.
    await adapter.request('orca/applyHotReload', paths)
    compiler.stdin.write('commit\n')
    const ack = await reply()
    if (ack.status !== 'committed') throw Error(ack.message || 'The compiler lost its update baseline.')
    return ack.message
  }
  return { start, apply, dispose }
}
