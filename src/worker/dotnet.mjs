import path from 'node:path'
import os from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { oldestSdkMajor } from './toolchain.mjs'

export const run = promisify(execFile)

const executable = process.platform === 'win32' ? 'dotnet.exe' : 'dotnet'
let configuredPath = ''
const choices = new Map()

function versionKey(name) {
  return (name.match(/\d+/g) || []).map(Number)
}

function newestFirst(a, b) {
  const left = versionKey(a), right = versionKey(b)
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (right[i] ?? -1) - (left[i] ?? -1)
    if (difference) return difference
  }
  return 0
}

function homebrewInstalls(prefix, list) {
  const opt = path.join(prefix, 'opt')
  let names = []
  try { names = list(opt) } catch { return [] }
  const versioned = names.filter(name => /^dotnet@\d/.test(name)).sort(newestFirst)
  return [names.includes('dotnet') ? 'dotnet' : null, ...versioned]
    .filter(Boolean)
    .map(name => path.join(opt, name, 'libexec', executable))
}

function registeredInstalls(read, arch) {
  const files = ['/etc/dotnet/install_location_' + arch, '/etc/dotnet/install_location']
  return files.flatMap(file => {
    try {
      const folder = read(file).split(/\r?\n/)[0].trim()
      return folder ? [path.join(folder, executable)] : []
    } catch { return [] }
  })
}

export function dotnetCandidates({
  setting = configuredPath,
  env = process.env,
  platform = process.platform,
  arch = process.arch,
  home = os.homedir(),
  exists = existsSync,
  read = file => readFileSync(file, 'utf8'),
  list = readdirSync,
  real = realpathSync,
} = {}) {
  if (setting) return [setting]
  const name = platform === 'win32' ? 'dotnet.exe' : 'dotnet'
  const delimiter = platform === 'win32' ? ';' : ':'
  const candidates = [
    ...(env.PATH || '').split(delimiter).filter(Boolean).map(dir => path.join(dir, name)),
    env.DOTNET_ROOT && path.join(env.DOTNET_ROOT, name),
  ]
  if (platform === 'win32') {
    candidates.push(env.ProgramFiles && path.join(env.ProgramFiles, 'dotnet', name))
  } else {
    candidates.push(
      ...registeredInstalls(read, arch),
      '/usr/local/share/dotnet/' + name,
      path.join(home, '.dotnet', name),
      ...homebrewInstalls('/opt/homebrew', list),
      ...homebrewInstalls('/usr/local', list),
      '/usr/share/dotnet/' + name,
      '/usr/lib/dotnet/' + name,
    )
  }
  const seen = new Set()
  return candidates.filter(file => {
    if (!file || !path.isAbsolute(file) || !exists(file)) return false
    let key = file
    try { key = real(file) } catch { return false }
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// Child processes must use the runtime that belongs to the chosen CLI, including apps,
// test hosts and debuggers the CLI starts on their own.
export function dotnetEnvironment(exe, base = process.env) {
  let folder = path.dirname(exe)
  try { folder = path.dirname(realpathSync(exe)) } catch {}
  const env = { ...base, DOTNET_ROOT: folder, PATH: folder + path.delimiter + (base.PATH || '') }
  for (const key of Object.keys(env)) if (/^DOTNET_ROOT_/i.test(key)) delete env[key]
  return env
}

function describe(exe, sdkVersion) {
  return {
    exe,
    sdkVersion,
    sdkMajor: Number(sdkVersion.split('.')[0]),
    env: (extra = {}) => dotnetEnvironment(exe, { ...process.env, ...extra }),
  }
}

async function sdkVersion(exe, cwd) {
  const { stdout } = await run(exe, ['--version'], {
    cwd, windowsHide: true, env: dotnetEnvironment(exe, { ...process.env, DOTNET_CLI_UI_LANGUAGE: 'en-US', DOTNET_NOLOGO: '1' }),
  })
  const version = stdout.trim().split(/\r?\n/).pop()
  if (!/^\d+\.\d+\.\d+/.test(version)) throw Error(exe + ' reported an unexpected SDK version: ' + version)
  return version
}

async function choose(root) {
  const candidates = dotnetCandidates()
  if (!candidates.length) {
    throw Error(configuredPath
      ? 'The .NET CLI path in C# settings does not exist: ' + configuredPath
      : 'Install the .NET 10 SDK or later. No dotnet executable was found on PATH or in the standard install folders.')
  }
  let first, unsupported
  for (const exe of candidates) {
    try {
      const dotnet = describe(exe, await sdkVersion(exe, root))
      if (dotnet.sdkMajor >= oldestSdkMajor) return dotnet
      unsupported ??= dotnet
    } catch (error) {
      first ??= (error.stderr || error.stdout || error.message).trim()
    }
  }
  if (unsupported) return unsupported
  throw Error(first.slice(0, 4000) + '\n\nChecked: ' + candidates.join(', '))
}

function sdkScope(dir) {
  for (let current = path.resolve(dir); ; current = path.dirname(current)) {
    if (existsSync(path.join(current, 'global.json'))) return current
    if (path.dirname(current) === current) return null
  }
}

// The nearest global.json at or above a folder decides its SDK, and a dotnet only
// sees the SDKs in its own install folder, so each global.json can need another install.
export function dotnetFor(dir) {
  const scope = sdkScope(dir)
  const key = scope ?? ''
  if (!choices.has(key)) {
    choices.set(key, choose(scope ?? path.resolve(dir))
      .then(dotnet => ({ ...dotnet, globalJson: scope && path.join(scope, 'global.json') }))
      .catch(error => {
        choices.delete(key)
        throw error
      }))
  }
  return choices.get(key)
}

export async function runDotnet(dir, args, options = {}) {
  const dotnet = await dotnetFor(dir)
  return run(dotnet.exe, args, { windowsHide: true, cwd: dir, ...options, env: dotnet.env(options.env) })
}

export function forgetDotnet() {
  choices.clear()
}

export function configureDotnet(setting) {
  const next = typeof setting === 'string' ? setting.trim() : ''
  if (next === configuredPath) return false
  configuredPath = next
  choices.clear()
  return true
}
