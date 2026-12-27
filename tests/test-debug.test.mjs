import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { managedDebugging } from '../src/worker/debugging.mjs'
import { projectTasks } from '../src/worker/tasks.mjs'
import { copyFixture } from './framework.mjs'

test('discover both suites and debug only the selected test host and method', { skip: !process.env.ORCA_NETCOREDBG, timeout: 90000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-debugtest-')))
  t.after(() => rm(root, { force: true, recursive: true }))
  for (const dir of ['First', 'Second']) await copyFixture(new URL('./vstest-fixture/', import.meta.url), path.join(root, dir))
  const projects = ['First/Suite.csproj', 'Second/Suite.csproj'], project = projects[1]
  const file = path.join(root, 'Second/Checks.cs'), ws = { id: 'local', root }
  const line = (await readFile(file, 'utf8')).split('\n').findIndex(line => line.includes('void Works')) + 1
  const handlers = new Map(), tab = { id: 'editor', project, file, ws }
  const common = { register: (name, fn) => handlers.set(name, fn), tabs: new Map([['editor', tab]]),
    workspace: async () => ws, binding: () => tab, indexFor: () => ({ read: async () => ({ projects }) }),
    startups: new Map(), openFile: async () => {}, post() {} }
  const debug = managedDebugging(common)
  t.after(() => debug.stop())
  t.after(projectTasks({ ...common, explorers: new Map(), attachTest: debug.attachTest }))
  const call = (name, data = {}, id = 'editor') => handlers.get(name)(data, id)
  assert.deepEqual((await call('workspaceTestProjects')).projects, projects)
  await call('toggleBreakpoint', { line })
  const task = await call('startTask', { workspaceId: ws.id, target: project, action: 'debugTest', methods: ['Demo.Checks.Works'] })
  let paused = false
  for (let i = 0; i < 500; i++) {
    const status = await call('taskStatus', task)
    if (status.state !== 'running') {
      assert.equal(status.state, 'passed', status.output)
      assert.ok(paused, status.output)
      assert.deepEqual((await call('testRows', task)).map(r => r.name), ['Demo.Checks.Works'])
      return
    }
    const debuggerState = await call('debugStatus')
    if (!paused && debuggerState.phase === 'paused' && debuggerState.frames[0]?.path === 'Second/Checks.cs') {
      paused = true
      await call('debugCommand', { command: 'continue' })
    }
    await delay(50)
  }
  assert.fail((await call('taskStatus', task)).output)
})
