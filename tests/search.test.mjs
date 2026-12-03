import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, realpath, writeFile, rename, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { candidates } from '../src/worker/workspace.mjs'
import { fileHint } from '../src/file-hint.mjs'
import { searchFiles, workspaceIndex } from '../src/worker/search.mjs'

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
  await writeFile(path.join(root, 'New.cs'), updated)
  await waitUntil(async () => (await cache.read()).files.includes('New.cs'))
})
