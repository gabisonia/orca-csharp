import path from 'node:path'
import { cp, readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dotnetFor, run } from '../src/worker/dotnet.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))

export const sdk = await dotnetFor(here)
export const framework = 'net' + sdk.sdkMajor + '.0'
export const previousFramework = 'net' + (sdk.sdkMajor - 1) + '.0'

export function dotnet(args, options = {}) {
  return run(sdk.exe, args, { ...options, env: sdk.env(options.env) })
}

export function withFramework(text) {
  return text.replaceAll('net10.0', framework)
}

async function retarget(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) await retarget(file)
    else if (/\.csproj$/i.test(entry.name)) await writeFile(file, withFramework(await readFile(file, 'utf8')))
  }
}

// Fixtures name net10.0. Retarget them to the SDK under test so its own runtime runs the tests.
export async function copyFixture(source, destination) {
  await cp(source, destination, { recursive: true, filter: file => !['bin', 'obj'].includes(path.basename(file)) })
  await retarget(destination)
}
