import test from 'node:test'
import assert from 'node:assert/strict'
import { searchFiles } from '../src/worker/search.mjs'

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
