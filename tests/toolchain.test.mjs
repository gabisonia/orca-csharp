import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, utimes, writeFile } from 'node:fs/promises'
import { selectToolchain } from '../src/worker/toolchain.mjs'
import { expectedToolchain, forgetHelpers, pruneHelpers, sourceHash, summarizeBuildOutput } from '../src/worker/helpers.mjs'
import { dotnetCandidates, dotnetEnvironment, dotnetFor, forgetDotnet } from '../src/worker/dotnet.mjs'

const table = JSON.parse(await readFile(new URL('../server/toolchains.json', import.meta.url), 'utf8'))

test('each supported SDK major gets its own language server', () => {
  assert.deepEqual(selectToolchain(table, '10.0.405'), {
    sdkMajor: 10, sdkVersion: '10.0.405', knownMajor: 10, bestEffort: false,
    framework: 'net10.0', csharpLs: '0.28.0', csharpLsFramework: 'net10.0',
  })
  assert.deepEqual(selectToolchain(table, '11.0.101'), {
    sdkMajor: 11, sdkVersion: '11.0.101', knownMajor: 11, bestEffort: false,
    framework: 'net11.0', csharpLs: '0.30.0', csharpLsFramework: 'net11.0',
  })
})

test('a newer SDK reuses the newest language server and builds helpers for itself', () => {
  const toolchain = selectToolchain(table, '12.0.100-preview.3.26201.1')
  assert.equal(toolchain.bestEffort, true)
  assert.equal(toolchain.knownMajor, 11)
  assert.equal(toolchain.csharpLs, '0.30.0')
  assert.equal(toolchain.csharpLsFramework, 'net11.0')
  assert.equal(toolchain.framework, 'net12.0')
})

test('an SDK older than every toolchain is rejected with the minimum version', () => {
  assert.throws(() => selectToolchain(table, '9.0.300'), /needs the \.NET 10 SDK or later\. Found 9\.0\.300/)
  assert.throws(() => selectToolchain(table, 'not a version'), /Unrecognized \.NET SDK version/)
})

test('the toolchain follows the SDK the target folder resolved, not the newest SDK in the install', async t => {
  t.after(forgetHelpers)
  const source = new URL('../server/', import.meta.url).pathname
  const install = { exe: '/opt/sdk/dotnet', env: () => ({}) }
  const pinned = await expectedToolchain(source, { ...install, sdkVersion: '10.0.100', sdkMajor: 10 })
  const newest = await expectedToolchain(source, { ...install, sdkVersion: '11.0.100', sdkMajor: 11 })
  assert.deepEqual([pinned.framework, pinned.csharpLs], ['net10.0', '0.28.0'])
  assert.deepEqual([newest.framework, newest.csharpLs], ['net11.0', '0.30.0'])
})

test('helper build failures keep the compiler errors and drop the rest of the log', () => {
  const error = '/x/HotReload.csproj : error CS1705: Assembly uses System.Runtime 11 [/x/HotReload.csproj]'
  const log = [
    'Determining projects to restore...',
    ...Array.from({ length: 5000 }, (_, i) => 'warning MSB3277: Found conflicts ' + i),
    error,
    'Build FAILED.',
    error,
  ].join('\n')
  assert.equal(summarizeBuildOutput(log), error)
  const quiet = 'x'.repeat(10000)
  assert.equal(summarizeBuildOutput(quiet).length, 4000)
})

test('helper cache folders follow source content and old folders are pruned', async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-helper-cache-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const source = path.join(root, 'server')
  await mkdir(path.join(source, 'obj'), { recursive: true })
  await writeFile(path.join(source, 'Program.fs'), 'module A')
  await writeFile(path.join(source, 'toolchains.json'), '{}')
  await writeFile(path.join(source, 'notes.md'), 'ignored')
  const first = await sourceHash(source)
  await writeFile(path.join(source, 'notes.md'), 'still ignored')
  await writeFile(path.join(source, 'obj', 'Generated.fs'), 'ignored too')
  assert.equal(await sourceHash(source), first)
  await writeFile(path.join(source, 'Program.fs'), 'module B')
  assert.notEqual(await sourceHash(source), first)

  const cache = path.join(root, 'helpers')
  const now = Date.now(), old = new Date(now - 40 * 24 * 60 * 60 * 1000)
  for (const name of ['current', 'recent', 'stale', '.build-old', '.build-new']) await mkdir(path.join(cache, name), { recursive: true })
  for (const name of ['current', 'recent', 'stale']) await writeFile(path.join(cache, name, 'last-used'), '')
  await utimes(path.join(cache, 'stale', 'last-used'), old, old)
  await utimes(path.join(cache, '.build-old'), old, old)
  await pruneHelpers(cache, 'current', now)
  assert.deepEqual((await readdir(cache)).sort(), ['.build-new', 'current', 'recent'])
})

test('dotnet candidates follow the setting, PATH, DOTNET_ROOT and standard folders without duplicates', () => {
  const files = new Set([
    '/custom/bin/dotnet', '/opt/homebrew/bin/dotnet', '/usr/local/share/dotnet/dotnet', '/home/me/.dotnet/dotnet',
    '/opt/homebrew/opt/dotnet/libexec/dotnet', '/opt/homebrew/opt/dotnet@10/libexec/dotnet',
    '/opt/homebrew/opt/dotnet@9/libexec/dotnet', '/registered/dotnet',
  ])
  const options = {
    setting: '',
    env: { PATH: '/custom/bin:/opt/homebrew/bin:/missing', DOTNET_ROOT: '/opt/homebrew/opt/dotnet/libexec' },
    platform: 'darwin', arch: 'arm64', home: '/home/me',
    exists: file => files.has(file),
    read: file => { if (file === '/etc/dotnet/install_location_arm64') return '/registered\n'; throw Error('missing') },
    list: dir => dir === '/opt/homebrew/opt' ? ['dotnet@9', 'node', 'dotnet', 'dotnet@10'] : [],
    real: file => file === '/opt/homebrew/bin/dotnet' ? '/opt/homebrew/opt/dotnet/libexec/dotnet' : file,
  }
  assert.deepEqual(dotnetCandidates(options), [
    '/custom/bin/dotnet',
    '/opt/homebrew/bin/dotnet',
    '/registered/dotnet',
    '/usr/local/share/dotnet/dotnet',
    '/home/me/.dotnet/dotnet',
    '/opt/homebrew/opt/dotnet@10/libexec/dotnet',
    '/opt/homebrew/opt/dotnet@9/libexec/dotnet',
  ])
  assert.deepEqual(dotnetCandidates({ ...options, setting: '/only/this/dotnet' }), ['/only/this/dotnet'])
})

test('child processes run on the chosen install', () => {
  const env = dotnetEnvironment('/opt/sdk/dotnet', { PATH: '/usr/bin', DOTNET_ROOT: '/elsewhere', DOTNET_ROOT_ARM64: '/elsewhere' })
  assert.equal(env.DOTNET_ROOT, '/opt/sdk')
  assert.equal(env.PATH, '/opt/sdk' + path.delimiter + '/usr/bin')
  assert.equal(env.DOTNET_ROOT_ARM64, undefined)
})

test('a folder uses the first install that resolves its nearest global.json and reports why none did', async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-dotnet-choice-')))
  const savedPath = process.env.PATH
  t.after(async () => {
    process.env.PATH = savedPath
    forgetDotnet()
    await rm(root, { recursive: true, force: true })
  })
  const real = await dotnetFor(root)
  const broken = path.join(root, 'broken')
  await mkdir(broken)
  await writeFile(path.join(broken, 'dotnet'), '#!/bin/sh\necho "A compatible .NET SDK was not found." >&2\nexit 1\n', { mode: 0o755 })
  process.env.PATH = broken + path.delimiter + savedPath
  forgetDotnet()
  const workspace = path.join(root, 'workspace')
  await mkdir(workspace)
  assert.equal((await dotnetFor(workspace)).exe, real.exe)

  const nested = path.join(workspace, 'Pinned', 'src')
  await mkdir(nested, { recursive: true })
  await writeFile(path.join(workspace, 'Pinned', 'global.json'), '{ "sdk": { "version": "99.0.100", "rollForward": "disable" } }')
  forgetDotnet()
  assert.equal((await dotnetFor(workspace)).globalJson, null)
  await assert.rejects(dotnetFor(nested), error =>
    /A compatible \.NET SDK was not found/.test(error.message) && error.message.includes('Checked: ' + path.join(broken, 'dotnet')))
})
