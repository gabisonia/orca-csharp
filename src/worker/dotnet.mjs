import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync } from 'node:fs'

export const run = promisify(execFile)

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
