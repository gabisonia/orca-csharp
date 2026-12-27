import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import os from 'node:os'
import { mkdtemp, mkdir, realpath, readFile, writeFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { indexWorkspace, solutionLayouts } from '../src/worker/workspace.mjs'
import { projectAuthoring } from '../src/worker/authoring.mjs'
import { dotnet } from './framework.mjs'

const tree = fileURLToPath(new URL('../dist/csharp/server/', import.meta.url))
for (const format of ['sln', 'slnx']) test('create and reopen projects and files in .' + format, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-authoring-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const ws = { id: 'local', root }, solution = 'Example.' + format
  const cli = (...args) => dotnet(args, { cwd: root })
  await cli('new', 'sln', '-n', 'Example', '--format', format)
  await cli('new', 'classlib', '-o', 'Initial', '--no-restore')
  await cli('sln', solution, 'add', 'Initial/Initial.csproj', '--solution-folder', 'Libraries')
  await cli('new', 'classlib', '-o', 'Existing', '--no-restore')
  const explorers = new Map(), handlers = new Map(), opened = []
  async function reload() {
    const [layout] = await solutionLayouts(root, await indexWorkspace(root), [solution], tree)
    explorers.set(ws.id, { projects: layout.projects.map(p => p.path), layouts: new Map([[solution, layout]]) })
    return layout
  }
  await reload()
  projectAuthoring({ register: (name, fn) => handlers.set(name, fn), workspace: async () => ws,
    explorers, indexFor: () => ({ read: () => indexWorkspace(root), invalidate() {} }),
    openFile: (...args) => opened.push(args) })
  const input = { workspaceId: ws.id, solution, folder: '/Libraries/' }
  const opts = await handlers.get('authoringOptions')(input)
  assert.ok(opts.templates.some(t => t.value === 'classlib'))
  assert.deepEqual(opts.existing, ['Existing/Existing.csproj'])
  const add = args => handlers.get('addItem')({ ...input, ...args })
  await add({ existing: opts.existing[0] })
  await add({ name: 'Contracts', template: 'classlib' })
  const layout = await reload()
  assert.equal(layout.projects.filter(project => project.folder === '/Libraries/').length, 3)
  const project = 'Contracts/Contracts.csproj'
  await mkdir(path.join(root, 'Contracts/Model'))
  const item = { project, folder: 'Model', name: 'Customer', template: 'Record' }
  const created = await add(item)
  assert.equal(created.path, 'Contracts/Model/Customer.cs')
  assert.deepEqual(opened[0].slice(1), [created.path, null, { project, target: solution }])
  await writeFile(path.join(root, created.path), '// keep this file')
  await assert.rejects(() => add(item), /exist/)
  await assert.rejects(() => add({ name: 'Contracts', template: 'classlib' }), /exist/)
  assert.equal(await readFile(path.join(root, created.path), 'utf8'), '// keep this file')
})
