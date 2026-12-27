import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { createWorker, Roslyn } from '../dist/csharp/worker.mjs'
import { fileHint } from '../src/file-hint.mjs'
import { dotnet, framework } from './framework.mjs'


const serverDir = fileURLToPath(new URL('../dist/csharp/server/', import.meta.url))
const toolchain = JSON.parse(await readFile(path.join(serverDir, 'prebuilt/toolchain.json'), 'utf8'))
const restoresOnLoad = toolchain.csharpLs.localeCompare('0.29.0', undefined, { numeric: true }) >= 0
const workspaceId = 'local'
const projectXml = items => '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>' + framework + '</TargetFramework></PropertyGroup><ItemGroup>' + items + '</ItemGroup></Project>'
const context = name => ({ workspaceId, solution: name + '.slnx', project: name + '/' + name + '.csproj' })

async function fixture(t, projectItems) {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-session-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  for (const [name, items] of Object.entries(projectItems)) {
    await mkdir(path.join(root, name))
    const { project, solution } = context(name)
    await writeFile(path.join(root, project), projectXml(items))
    await writeFile(path.join(root, solution), '<Solution><Project Path="' + project + '"/></Solution>')
    await writeFile(path.join(root, name, 'Code.cs'), 'class ' + name + ' { }')
  }
  return root
}

function worker(t, root) {
  const handlers = new Map(), posts = [], servers = [], warms = []
  const stop = createWorker({
    log: message => t.diagnostic(message),
    panels: {
      handle: (name, handler) => handlers.set(name, handler),
      post: (event, data, { panel }) => posts.push({ event, data, panel }),
    },
    host: { call: async name => {
      if (name === 'workspace.list') return { workspaces: [{ id: workspaceId, path: root }] }
      if (name === 'workspace.readContext') return { workspaceId }
      if (name !== 'editor.open') throw Error(name)
    } },
  }, serverDir, options => {
    // Count restore notifications separately from Roslyn's diagnostic refresh requests.
    const server = new Roslyn({ ...options, refresh() {} })
    servers.push({ target: options.target, server })
    const send = server.sendRequest.bind(server)
    server.sendRequest = (method, ...args) => {
      if (method === 'orca/warmProject') warms.push(options.target)
      return send(method, ...args)
    }
    return server
  })
  t.after(stop)
  async function call(panel, name, args = {}) {
    const caller = typeof panel === 'string' ? { id: panel } : panel
    const reply = await handlers.get(name)(args, { panel: caller })
    assert.equal(reply.error, undefined, name + ': ' + reply.error)
    return reply.value
  }
  async function open(id, name, file) {
    await call('tree', 'openSource', { ...context(name), path: file })
    const hint = fileHint(await readFile(path.join(root, file), 'utf8'))
    assert.ok(await call(id, 'prepare', hint))
    return call(id, 'autoBind', { hash: hint.hash })
  }
  const sync = (id, text) => call(id, 'sync', { revision: 1, part: 0, last: true, text })
  return { call, open, sync, servers, warms, posts }
}

test('host document identity connects identical and unsaved buffers in separate editor tabs', async t => {
  const root = await fixture(t, { First: '', Second: '' })
  const saved = 'class Duplicate {}'
  for (const name of ['First', 'Second']) await writeFile(path.join(root, name, 'Code.cs'), saved)
  const { call } = worker(t, root)
  const bind = async (name, text, documentId) => {
    const file = name + '/Code.cs'
    const panel = { surface: 'editor', id: 'shared', documentId, document: { workspaceId, path: file, hostId: null } }
    const hint = fileHint(text)
    assert.equal(await call(panel, 'prepare', { ...hint, warm: false }), true)
    const result = await call(panel, 'autoBind', { hash: hint.hash })
    assert.deepEqual([result.path, result.target], [file, name + '.slnx'])
    return panel
  }
  const first = await bind('First', saved, 'one')
  const second = await bind('Second', saved + ' // draft', 'two')
  await call(first, 'close')
  await bind('First', saved + ' // reopened', 'three')
  await call(second, 'editorActive', { active: true })
  assert.equal((await call('tree', 'solutions')).activeFile.path, 'Second/Code.cs')
})

test('Explorer warmup shares an in-flight session and linked files follow the selected project', async t => {
  const link = '<Compile Include="../Linked.cs" Link="External/Linked.cs"/>'
  const root = await fixture(t, { First: link, Second: link })
  await writeFile(path.join(root, 'Linked.cs'), 'class Linked {}')
  const { call, open, sync, servers, warms, posts } = worker(t, root)
  await call('tree', 'solutions')
  const [,, binding] = await Promise.all([
    call('tree', 'warmProject', context('Second')), call('tree', 'warmProject', context('Second')),
    open('linked', 'Second', 'Linked.cs'),
  ])
  assert.equal(binding.target, 'Second.slnx')
  assert.deepEqual(warms, ['Second.slnx'])
  assert.deepEqual(servers.map(s => s.target), ['Second.slnx'])
  const edited = 'class Linked { string Edited; }'
  await sync('linked', edited)
  await call('tree', 'openSource', { ...context('First'), path: 'Linked.cs' })
  const scope = posts.findLast(p => p.panel === 'linked' && p.event === 'scope').data
  assert.deepEqual([scope.project, scope.target], ['First/First.csproj', 'First.slnx'])
  assert.equal([...servers.at(-1).server.documents.values()][0].text, edited)

  await call('linked', 'close')
  const hint = fileHint(await readFile(path.join(root, 'Linked.cs'), 'utf8'))
  await call('tree', 'openSource', { ...context('First'), path: 'Linked.cs' })
  await call('pending', 'prepare', hint)
  await call('tree', 'openSource', { ...context('Second'), path: 'Linked.cs' })
  assert.equal((await call('pending', 'autoBind', { hash: hint.hash })).target, 'Second.slnx')
  await call('pending', 'close')
  await writeFile(path.join(root, context('Second').project), projectXml(''))
  await rename(path.join(root, 'Linked.cs'), path.join(root, 'Second', 'Moved.cs'))
  // The watcher must retire the cached Compile items even with the same tree snapshot.
  for (let i = 0; i < 50; i++) {
    const page = await call('tree', 'projectFiles', context('Second'))
    if (page.items.some(item => item.path === 'Second/Moved.cs')) break
    await delay(50)
  }
  const moved = await open('moved', 'Second', 'Second/Moved.cs')
  assert.equal(moved.target, 'Second.slnx')
  assert.equal(moved.display, 'Moved.cs')
})

test('restore refreshes only sessions using the changed assets and replays unsaved files', { timeout: 90000 }, async t => {
  const ref = '<ProjectReference Include="../Common/Common.csproj"/>'
  const root = await fixture(t, { First: ref, Second: ref, Common: '' })
  const cli = (...args) => dotnet(args, { cwd: root })
  const library = path.join(root, 'Library')
  await mkdir(library)
  await writeFile(path.join(library, 'Library.csproj'), projectXml(''))
  await writeFile(path.join(library, 'Marker.cs'), 'namespace RestoreFixture; public class Marker {}')
  await cli('pack', 'Library/Library.csproj', '-o', 'feed', '-p:PackageId=SessionFixture.Library')
  await writeFile(path.join(root, 'NuGet.Config'),
    '<configuration><packageSources><clear/><add key="fixture" value="feed"/></packageSources>' +
    '<config><add key="globalPackagesFolder" value="packages"/></config></configuration>')
  for (const name of ['First', 'Second']) await cli('restore', name + '.slnx')
  // Load First against stale assets. Restoring it should clear this missing type.
  await writeFile(path.join(root, context('First').project), projectXml(ref +
    '<PackageReference Include="SessionFixture.Library" Version="1.0.0"/>'))
  const { call, open, sync, posts, servers } = worker(t, root)
  await call('tree', 'solutions')
  const diag = id => call(id, 'feature', { revision: 1, method: 'diagnostic', params: {} })
  const code = name => 'class ' + name + ' { ' + (name === 'First' ? 'RestoreFixture.Marker marker; ' : '') +
    `string Probe() => 123; void More() { "hello".ToString(); "hi".IndexOf('x', 1); } }`
  for (const name of ['First', 'Second']) {
    await open(name, name, name + '/Code.cs')
    await sync(name, code(name))
    const report = await diag(name)
    assert.ok(report.items.some(d => d.code === 'CS0029'))
    if (name === 'First') assert.equal(report.items.some(d => d.code === 'CS0246'), !restoresOnLoad)
  }
  if (restoresOnLoad) {
    await delay(1500)
    assert.deepEqual(posts.filter(p => p.event === 'refresh').map(p => p.panel), [])
    assert.equal(servers.filter(s => s.target === 'First.slnx').length, 1)
  }
  const latest = target => servers.findLast(s => s.target === target + '.slnx').server
  const second = latest('Second')
  async function waitForRefresh(start, names) {
    const events = () => posts.slice(start).filter(p => p.event === 'refresh').map(p => p.panel).sort()
    for (let i = 0; i < 160 && events().length < names.length; i++) await delay(50)
    await delay(650)
    assert.deepEqual(events(), names)
  }
  async function removeAssets(name) {
    await rm(path.join(root, name, 'obj/project.assets.json'))
  }
  let start = posts.length
  await removeAssets('First')
  await cli('restore', 'First.slnx')
  await waitForRefresh(start, ['First'])
  const previous = latest('First')
  const restored = await diag('First')
  assert.ok(restored.items.some(d => d.code === 'CS0029'))
  assert.ok(!restored.items.some(d => d.code === 'CS0246'))
  assert.notEqual(latest('First'), previous)
  for (const [name, signature] of [['Marker', /class RestoreFixture\.Marker/], ['IndexOf', /IndexOf\(char value, int startIndex\)/]]) {
    const [external] = await call('First', 'feature', { revision: 1, method: 'definition',
      params: { position: { line: 0, character: code('First').indexOf(name) + 1 } } })
    assert.match(external.source, signature)
    const { start, end } = external.range
    assert.equal(external.source.split('\n')[start.line].slice(start.character, end.character), name)
  }
  const begin = performance.now()
  const members = await call('Second', 'feature', { revision: 1, method: 'completion', params: {
    position: { line: 0, character: code('Second').indexOf('.ToString') + 1 },
    context: { triggerKind: 2, triggerCharacter: '.' },
  } })
  assert.ok(members.items.some(row => row.label === 'Length'))
  assert.equal(latest('Second'), second)
  t.diagnostic('Unaffected session dot request: ' + Math.round(performance.now() - begin) + ' ms')

  // One Explorer restore writes assets for both the selected project and its
  // transitive dependency. Both sessions use Common even though neither lists it.
  start = posts.length
  await Promise.all(['First', 'Common'].map(removeAssets))
  const { token } = await call('tree', 'startTask', { workspaceId, target: 'First.slnx', action: 'restore' })
  let status
  do {
    await delay(100)
    status = await call('tree', 'taskStatus', { token })
  } while (status.state === 'running')
  assert.equal(status.state, 'passed', status.output)
  await waitForRefresh(start, ['First', 'Second'])
  const first = latest('First')
  for (const id of ['First', 'Second']) assert.ok((await diag(id)).items.some(d => d.code === 'CS0029'))
  assert.notEqual(latest('First'), first)
  assert.notEqual(latest('Second'), second)
})
