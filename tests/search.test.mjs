import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, realpath, writeFile, rename, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Roslyn } from '../dist/csharp/worker.mjs'
import { candidates } from '../src/worker/workspace.mjs'
import { fileHint } from '../src/file-hint.mjs'
import { searchFiles, workspaceIndex } from '../src/worker/search.mjs'
import { dotnet, framework } from './framework.mjs'

test('filename search narrows past the first page and preserves ranking when a query changes', () => {
  const paths = [
    ...Array.from({ length: 125 }, (_, i) => 'Orders' + i + '.cs'),
    'src/OrderService.cs', 'src/AnOrderService.cs', 'OrderService/Other.cs', 'src/OrderedServices.cs',
    'src/ABC.cs', 'src/Abc.cs',
  ].sort()
  const index = { paths }
  const find = query => searchFiles(index, query).map(row => row.path)
  assert.equal(find('ord').length, 100)
  assert.ok(!find('ord').includes('src/OrderService.cs'))
  assert.deepEqual(find('ORDERSERVICE'), [
    'src/OrderService.cs', 'src/AnOrderService.cs', 'OrderService/Other.cs', 'src/OrderedServices.cs',
  ])
  assert.equal(find('ord').length, 100)
  assert.deepEqual(find(' abc '), ['src/ABC.cs', 'src/Abc.cs'])
  assert.deepEqual(find('src\\Ab'), ['src/ABC.cs', 'src/Abc.cs'])
  assert.deepEqual(find(''), paths.slice(0, 100).sort((a, b) => a.length - b.length))
  assert.deepEqual(searchFiles({ paths: ['Different.cs'] }, 'diff')[0].name, 'Different.cs')
})

test('source saves retain the inventory, refresh file sizes, and still detect structural changes', async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-search-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const file = path.join(root, 'Before.cs')
  await writeFile(file, 'class A {}')
  const cache = workspaceIndex(root)
  t.after(() => cache.close())
  const inventory = await cache.read()
  const lookup = (index, text) => candidates(root, index, fileHint(text))
  assert.equal((await lookup(inventory, 'class A {}'))[0].matches, true)
  const waitUntil = async predicate => {
    for (let i = 0; i < 200; i++) {
      if (await predicate()) return
      await delay(25)
    }
    assert.fail('Timed out waiting for workspace watcher')
  }
  const generation = cache.generation
  const membership = cache.membership
  const updated = 'class DifferentLength {}'
  await writeFile(file, updated)
  await waitUntil(() => cache.generation > generation)
  assert.equal(await cache.read(), inventory)
  assert.equal(cache.membership, membership)
  assert.equal((await lookup(inventory, updated))[0].matches, true)

  await rename(file, path.join(root, 'After.cs'))
  await waitUntil(async () => (await cache.read()).files.includes('After.cs'))
  assert.ok(cache.membership > membership)
  assert.deepEqual((await cache.read()).files, ['After.cs'])
  await rm(path.join(root, 'After.cs'))
  await waitUntil(async () => !(await cache.read()).files.length)
  const beforeCreate = cache.membership
  await writeFile(path.join(root, 'New.cs'), updated)
  assert.deepEqual((await cache.read(true)).files, ['New.cs'])
  await waitUntil(() => cache.membership > beforeCreate)
})

test('Roslyn pages the ranked workspace snapshot across edits and concurrent pickers', async t => {
  const temp = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-symbol-pages-')))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const root = path.join(temp, 'workspace')
  await mkdir(root)
  await writeFile(path.join(root, 'App.csproj'), `<Project Sdk="Microsoft.NET.Sdk">
    <PropertyGroup><TargetFramework>${framework}</TargetFramework></PropertyGroup>
    <ItemGroup><Compile Include="../Outside.cs" /></ItemGroup></Project>`)
  await writeFile(path.join(temp, 'Outside.cs'), 'class A { void Marker() {} }')
  const file = path.join(root, 'Entries.cs')
  await writeFile(file, Array.from({ length: 205 }, (_, i) =>
    'class Entry' + i + ' { void Marker() {} }').join('\n'))
  await dotnet(['restore', 'App.csproj'], { cwd: root })
  const server = new Roslyn({ root, target: 'App.csproj',
    toolDir: fileURLToPath(new URL('../dist/csharp/server/', import.meta.url)) })
  t.after(() => server.stop())
  const page = (token, offset) => server.sendRequest('orca/workspaceSymbolPage', { root, query: 'Marker', token, offset })
  const all = await server.sendRequest('workspace/symbol', { query: 'Marker' })
  const uri = pathToFileURL(file).href
  const expected = all.filter(s => s.location.uri === uri)
  assert.equal(all.length, 206)
  assert.equal(expected.length, 205)
  const first = await page('first', 0)
  assert.equal(first.more, true)
  assert.deepEqual(first.rows, expected.slice(0, 100))
  await server.sync(uri, 'class Replacement { void Marker() {} }')
  const other = await page('second', 0)
  assert.equal(other.more, false)
  assert.deepEqual(other.rows.map(s => s.containerName), ['Replacement'])
  const middle = await page('first', 100), last = await page('first', 200)
  assert.equal(middle.more, true)
  assert.equal(last.more, false)
  assert.deepEqual([...first.rows, ...middle.rows, ...last.rows], expected)
  await server.sendRequest('orca/releaseSymbolPage', { token: 'first' })
  await assert.rejects(page('first', 100))
})
