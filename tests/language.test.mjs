import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, realpath, mkdtemp, writeFile, mkdir, symlink, cp, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { Roslyn, createWorker } from '../dist/csharp/worker.mjs'
import {
  indexWorkspace,
  candidates,
  resolveFile,
  dotnet,
  run,
  findProjectTarget,
  solutionLayouts,
  compileItems,
  projectDependencies,
} from '../src/worker/workspace.mjs'

import { fileHint } from '../src/file-hint.mjs'

const fixture = fileURLToPath(new URL('./fixture/', import.meta.url))
const server = fileURLToPath(new URL('../dist/csharp/server/', import.meta.url))
async function temporary(t) {
  const dir = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-csharp-')))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}
test('search preserves ambiguous matches and excludes generated files and escaping symlinks', async (t) => {
  const dir = await temporary(t)
  for (const name of ['One', 'Two', 'obj']) {
    await mkdir(path.join(dir, name))
    await writeFile(path.join(dir, name, 'Same.cs'), 'class A {}\r\n')
  }
  await symlink(path.join(fixture, 'Core/IGreeting.cs'), path.join(dir, 'Outside.cs'))
  const index = await indexWorkspace(dir)
  const rows = await candidates(dir, index, {
    ...fileHint('class A {}\n'),
    query: 'same',
  })
  assert.deepEqual(rows, [
    { path: 'One/Same.cs', matches: true },
    { path: 'Two/Same.cs', matches: true },
  ])
  await assert.rejects(resolveFile(dir, 'Outside.cs', /\.cs$/i))
})
test('solution membership, logical links and exclusions come from evaluated projects', async (t) => {
  const root = await temporary(t)
  await cp(fixture, root, { recursive: true, filter: (f) => !['bin', 'obj'].includes(path.basename(f)) })
  await writeFile(
    path.join(root, 'CoreOnly.slnx'),
    '<Solution><Project Path="Core/Core.csproj" /></Solution>',
  )
  await writeFile(path.join(root, 'Shared.cs'), 'class Shared {}')
  await writeFile(path.join(root, 'App/Omitted.cs'), 'class Omitted {}')
  const project = path.join(root, 'App/App.csproj')
  await writeFile(
    project,
    (await readFile(project, 'utf8')).replace(
      '</Project>',
      '<ItemGroup><Compile Include="../Shared.cs" Link="Logical/Shared.cs" /><Compile Remove="Omitted.cs" /></ItemGroup></Project>',
    ),
  )
  const index = await indexWorkspace(root)
  const [coreOnly, greetings] = await solutionLayouts(root, index, ['CoreOnly.slnx', 'Greetings.slnx'], server)
  assert.deepEqual(coreOnly.projects, [{ path: 'Core/Core.csproj', folder: null }])
  assert.deepEqual(greetings.projects.find(row => row.path === 'Core/Core.csproj').folder, '/Libraries/Contracts/')
  const items = await compileItems(root, 'App/App.csproj')
  assert.deepEqual(
    items.map((i) => i.display),
    ['Caller.cs', 'Logical/Shared.cs'],
  )
  assert.deepEqual(items[1].path, 'Shared.cs')
  const targetFor = (file, target) => findProjectTarget(root, index, file, { toolDir: server, target })
  assert.deepEqual(await targetFor('Shared.cs'), {
    target: 'Greetings.slnx', project: 'App/App.csproj', display: 'Logical/Shared.cs',
  })
  assert.equal(await targetFor('App/Omitted.cs'), null)
  assert.equal((await targetFor('Core/IGreeting.cs')).target, 'CoreOnly.slnx')
  assert.equal((await targetFor('Core/IGreeting.cs', 'Greetings.slnx')).target, 'Greetings.slnx')
  // The other solution gains a linked source through an imported, framework-specific item.
  await symlink(path.join(root, 'Shared.cs'), path.join(root, 'Alias.cs'))
  await writeFile(path.join(root, 'Core/Links.props'), `<Project>
    <ItemGroup Condition="'$(TargetFramework)' == 'net10.0'">
      <Compile Include="../Alias.cs" Link="External/Shared.cs" />
    </ItemGroup>
  </Project>`)
  await writeFile(path.join(root, 'Core/Core.csproj'), `<Project Sdk="Microsoft.NET.Sdk">
    <PropertyGroup><TargetFrameworks>net9.0;net10.0</TargetFrameworks></PropertyGroup>
    <Import Project="Links.props" />
  </Project>`)
  assert.deepEqual(await targetFor('Shared.cs', 'CoreOnly.slnx'), {
    target: 'CoreOnly.slnx', project: 'Core/Core.csproj', display: 'External/Shared.cs',
  })
  const standalone = await findProjectTarget(root, { ...index, solutions: [] }, 'Core/IGreeting.cs', { toolDir: server })
  assert.equal(standalone.target, 'Core/Core.csproj')
  await run(dotnet(), ['new', 'sln', '--format', 'sln', '--name', 'Legacy'], { cwd: root })
  await run(dotnet(), ['sln', 'Legacy.sln', 'add', 'Core/Core.csproj', '--solution-folder', 'Libraries/Contracts'], { cwd: root })
  const [legacy] = await solutionLayouts(root, await indexWorkspace(root), ['Legacy.sln'], server)
  assert.deepEqual(legacy.projects, [{ path: 'Core/Core.csproj', folder: '/Libraries/Contracts/' }])
  assert.deepEqual(legacy.folders, greetings.folders)
})
test('dependency groups use evaluated references and restored package versions', async t => {
  const root = await temporary(t)
  await cp(fixture, root, { recursive: true, filter: f => !['bin', 'obj'].includes(path.basename(f)) })
  const project = 'App/App.csproj', file = path.join(root, project)
  await writeFile(file, (await readFile(file, 'utf8')).replace('</ItemGroup>',
    '<PackageReference Include="Example.Library" Version="[1.2.0,2.0.0)" /></ItemGroup>'))
  const before = await projectDependencies(root, project)
  assert.deepEqual(before.missing, ['net10.0'])
  assert.deepEqual(before.groups.Packages, ['Example.Library'])
  assert.ok(before.groups.Projects.some(ref => ref.endsWith('Core.csproj')))
  assert.ok(before.groups.Frameworks.includes('Microsoft.NETCore.App'))
  await run(dotnet(), ['pack', 'Core/Core.csproj', '-o', 'feed', '-p:PackageId=Example.Library',
    '-p:PackageVersion=1.2.0'], { cwd: root })
  await run(dotnet(), ['restore', project, '--source', path.join(root, 'feed'), '--packages', path.join(root, 'packages')], { cwd: root })
  const after = await projectDependencies(root, project)
  assert.deepEqual(after.missing, [])
  assert.deepEqual(after.groups.Packages, ['Example.Library · 1.2.0'])
})
test('connecting tabs out of order keeps their file and selected solution', async (t) => {
  const root = await temporary(t)
  await cp(fixture, root, { recursive: true, filter: (f) => !['bin', 'obj'].includes(path.basename(f)) })
  await writeFile(path.join(root, 'Other.slnx'), '<Solution><Project Path="Core/Core.csproj" /></Solution>')
  const handlers = new Map()
  const stop = createWorker(
    {
      panels: { handle: (name, fn) => handlers.set(name, fn) },
      host: {
        call: async (method) => {
          if (method === 'workspace.readContext') return { workspaceId: 'ws' }
          if (method === 'workspace.list') return { workspaces: [{ id: 'ws', name: 'Test', path: root }] }
          if (method === 'editor.open') return { opened: true }
          throw Error(method)
        },
      },
    },
    server,
  )
  t.after(stop)
  async function call(id, name, input) {
    const reply = await handlers.get(name)(input, { panel: { id } })
    assert.equal(reply.error, undefined)
    return reply.value
  }
  await call('tree', 'solutions', { solution: 'Other.slnx', workspaceId: 'ws' })
  const project = { workspaceId: 'ws', project: 'Core/Core.csproj' }
  const first = 'Core/IGreeting.cs'
  const second = 'Core/Greetings.cs'
  for (const file of [first, second]) await call('tree', 'openSource', { ...project, path: file })
  for (const file of [first, second]) {
    const hint = fileHint(await readFile(path.join(root, file), 'utf8'))
    const { files } = await call(file, 'files', { reset: true, ...hint })
    assert.deepEqual(files[0], { path: file, matches: true })
    assert.deepEqual(await call(file, 'targets', { path: file }), ['Other.slnx'])
  }
})
test(
  'real Roslyn provides solution-aware editing and exact navigation for Orca tabs',
  { timeout: 110000 },
  async (t) => {
    const root = await temporary(t)
    await cp(fixture, root, { recursive: true, filter: (f) => !['bin', 'obj'].includes(path.basename(f)) })
    await writeFile(
      path.join(root, 'Core/Readers.cs'),
      [
        'namespace First {',
        '  public interface IReader { string Read(int n); }',
        '  public abstract class Reader : IReader { public abstract string Read(int n); public string Read(string s) => s; }',
        '  public class Local : Reader { public override string Read(int n) => "local"; }',
        '}',
        'namespace Second {',
        '  public interface IReader { string Read(int n); }',
        '  public class Local : IReader { public string Read(int n) => "second"; }',
        '}',
      ].join('\n'),
    )
    await writeFile(
      path.join(root, 'App/Readers.cs'),
      [
        'using Alias = First;',
        'public class Remote : Alias.Local { public override string Read(int n) => "remote"; }',
        'public class Other : Alias.IReader { string Alias.IReader.Read(int n) => "explicit"; }',
        'public class Calls {',
        '  public string ViaBase(Alias.Reader r) => r.Read(1);',
        '  public string ViaInterface(Alias.IReader r) => r.Read(1);',
        '  public string ViaSecond(Second.IReader r) => r.Read(1);',
        '  public string Overload(Alias.Reader r) => r.Read("s");',
        '  public Alias.IReader Contract() => new Other();',
        '}',
        'public class Remap : Alias.Local, Alias.IReader { string Alias.IReader.Read(int n) => "remap"; public override string Read(int n) => "different slot"; }',
        'namespace Consumer { using ReaderContract = First.IReader; public class AliasUse { public ReaderContract Create() => new Other(); } }',
      ].join('\n'),
    )
    await run(dotnet(), ['restore', path.join(root, 'Greetings.slnx')], { cwd: root })
    const handlers = new Map(),
      posts = [],
      opened = []
    let runningServer
    const stop = createWorker(
      {
        log: () => {},
        panels: {
          handle: (name, fn) => handlers.set(name, fn),
          post: (event, data, options) => posts.push({ event, data, ...options }),
        },
        host: {
          call: async (name, params) => {
            if (name === 'workspace.readContext') return { workspaceId: 'local-test' }
            if (name === 'workspace.list')
              return { workspaces: [{ id: 'local-test', name: 'Fixture', path: root, hostId: 'local' }] }
            if (name === 'editor.open') {
              opened.push(params)
              return { opened: true }
            }
            throw Error(name)
          },
        },
      },
      server,
      (options) => (runningServer = new Roslyn(options)),
    )
    t.after(stop)
    const call = async (id, name, input = {}) => {
      const result = await handlers.get(name)(input, { panel: { id }, signal: AbortSignal.timeout(24000) })
      assert.equal(result.error, undefined, result.error)
      assert.deepEqual(result, JSON.parse(JSON.stringify(result)), 'Orca requires JSON-safe replies')
      return result.value
    }
    const texts = {},
      revisions = {}
    const sync = async (id, text) => {
      texts[id] = text
      await call(id, 'sync', {
        revision: (revisions[id] = (revisions[id] ?? 0) + 1),
        text,
        part: 0,
        last: true,
      })
    }
    const bind = async (id, file) => {
      const index = await call(id, 'files', { reset: true, query: file })
      assert.ok(index.files.some((r) => r.path === file))
      assert.deepEqual(await call(id, 'targets', { path: file }), ['Greetings.slnx'])
      const binding = await call(id, 'bind', { target: 'Greetings.slnx' })
      await sync(id, await readFile(path.join(root, file), 'utf8'))
      return binding.range
    }
    const feature = (id, method, params) => call(id, 'feature', { method, params, revision: revisions[id] })
    const explorer = await call('tree', 'solutions')
    assert.deepEqual(explorer.projects, ['App/App.csproj', 'Core/Core.csproj'])
    assert.equal(explorer.solution, 'Greetings.slnx')
    const project = { workspaceId: explorer.workspaceId, project: explorer.projects[0] }
    const contents = await call('tree', 'projectFiles', project)
    assert.equal(contents.items[0].display, 'Caller.cs')
    await call('tree', 'openSource', { ...project, path: contents.items[0].path })
    assert.equal(opened.shift().path, 'App/Caller.cs')
    assert.deepEqual((await call('caller', 'files', { reset: true })).suggested, ['App/Caller.cs'])
    const diskText = await readFile(path.join(root, 'App/Caller.cs'), 'utf8')
    const hint = fileHint(diskText)
    const duplicate = 'App/Duplicate.cs'
    async function waitForIndexedDuplicate(present) {
      for (let i = 0; i < 80; i++) {
        const { items } = await call('tree', 'projectFiles', project)
        if (items.some(item => item.path === duplicate) === present) return
        await delay(50)
      }
      assert.fail('Timed out waiting for the project file list to update')
    }
    await writeFile(path.join(root, duplicate), diskText)
    assert.equal(await call('caller', 'prepare', hint), null)
    assert.deepEqual(await call('caller', 'prepare', { ...hint, background: true }), { ambiguous: true })
    assert.equal(await call('caller', 'autoBind', { hash: hint.hash }), null)
    assert.equal(runningServer, undefined)
    await waitForIndexedDuplicate(true)
    await rm(path.join(root, duplicate))
    await waitForIndexedDuplicate(false)
    assert.equal(await call('caller', 'prepare', hint), true)
    const preparedServer = runningServer
    assert.equal(preparedServer.documents.size, 0, 'preparing a solution must not open an editor buffer')
    const previewCaller = { panel: { id: 'caller' }, signal: AbortSignal.abort() }
    assert.deepEqual(await handlers.get('lease')({}, previewCaller), { value: true })
    assert.match((await handlers.get('sync')({}, previewCaller)).error, /Reconnect/)
    assert.equal((await call('caller', 'autoBind', { hash: hint.hash })).path, 'App/Caller.cs')
    await sync('caller', diskText)
    assert.equal(runningServer, preparedServer)
    // Orca may recreate the editor frame before the old panel lease expires.
    assert.equal(await call('caller', 'prepare', hint), true)
    assert.equal((await call('caller', 'autoBind', { hash: hint.hash })).path, 'App/Caller.cs')
    await sync('caller', diskText)
    const original = texts.caller
    const position = { line: 4, character: original.split('\n')[4].indexOf('Greet("') + 2 }
    let definition
    for (let i = 0; i < 30; i++) {
      definition = await feature('caller', 'definition', { position })
      if (definition?.length) break
      await delay(300)
    }
    assert.equal(definition[0]?.path, 'Core/IGreeting.cs')
    assert.equal(definition[0].range.start.line, 5)
    const loadedServer = runningServer
    await call('caller', 'close')
    await bind('caller', 'App/Caller.cs')
    assert.equal(runningServer, loadedServer, 'switching tabs should reuse the loaded solution')
    await call('caller', 'open', definition[0])
    assert.equal(opened[0].path, 'Core/IGreeting.cs')
    await bind('unrelated', 'Core/Greetings.cs')
    assert.deepEqual(await bind('interface', 'Core/IGreeting.cs'), definition[0].range)
    await call('caller', 'open', definition[0])
    assert.deepEqual(
      posts.find((p) => p.event === 'reveal'),
      { event: 'reveal', panel: 'interface', data: { range: definition[0].range } },
    )
    const impl = await feature('caller', 'implementation', { position })
    assert.deepEqual(impl.map((x) => [x.path, x.range.start.line]).sort(), [
      ['Core/Greetings.cs', 4],
      ['Core/Greetings.cs', 9],
    ])
    await bind('readers', 'App/Readers.cs')
    async function implementations(line, token) {
      const character = texts.readers.split('\n')[line].lastIndexOf(token) + 1
      const rows = await feature('readers', 'implementation', { position: { line, character } })
      return rows.map((r) => [r.path, r.range.start.line]).sort()
    }
    await t.test('implementation resolves namespace aliases, overloads and explicit interface dispatch across projects', async () => {
      assert.deepEqual(await implementations(4, 'Read('), [['App/Readers.cs', 1], ['App/Readers.cs', 10], ['Core/Readers.cs', 3]])
      const contract = await feature('readers', 'implementation', {
        position: { line: 5, character: texts.readers.split('\n')[5].indexOf('r.Read(') + 3 },
      })
      const remapped = contract.filter(row => row.path === 'App/Readers.cs' && row.range.start.line === 10)
      assert.equal(remapped.length, 1)
      assert.ok(remapped[0].range.start.character < texts.readers.split('\n')[10].indexOf('public override'))
      assert.deepEqual(await implementations(5, 'Read('), [['App/Readers.cs', 1], ['App/Readers.cs', 10], ['App/Readers.cs', 2], ['Core/Readers.cs', 3]])
      assert.deepEqual(await implementations(6, 'Read('), [['Core/Readers.cs', 7]])
      assert.deepEqual(await implementations(7, 'Read('), [['Core/Readers.cs', 2]])
      assert.deepEqual(await implementations(6, 'Second'), [])
      assert.deepEqual(await implementations(11, 'ReaderContract'), await implementations(8, 'IReader'))
    })
    await t.test('symbol search distinguishes namespaces and filename search spans the folder', async () => {
      const session = await call('caller', 'startSearch')
      const search = query => call('caller', 'search', { token: session.token, query })
      const { rows } = await search('#IReader')
      assert.deepEqual(rows.filter(row => row.name === 'IReader').map(row => row.detail).sort(), ['First', 'Second'])
      assert.ok(rows.every(row => row.range && row.path))
      assert.equal((await search('Core.csproj')).rows[0].path, 'Core/Core.csproj')
      await call('caller', 'openSearch', { token: session.token, ...rows[0] })
      assert.equal(opened.at(-1).path, rows[0].path)
    })
    assert.deepEqual(impl.map(row => row.label).sort(), ['Hello.Greet(string)', 'Welcome.Greet(string)'])
    assert.ok(impl.every(row => !('lines' in row)))
    const snippet = await call('caller', 'preview', impl[0])
    assert.match(snippet.lines[impl[0].range.start.line - snippet.firstLine], /Greet\(/)
    const refs = await feature('caller', 'references', { position, context: { includeDeclaration: true } })
    assert.ok(refs.some((r) => r.path === 'App/Caller.cs' && r.range.start.line === 4))
    assert.ok(refs.some((r) => r.path === 'Core/IGreeting.cs'))
    assert.match(JSON.stringify(await feature('caller', 'hover', { position })), /Greet/)
    const argument = { line: 4, character: original.split('\n')[4].indexOf('"Orca"') }
    assert.match(
      JSON.stringify(await feature('caller', 'signatureHelp', { position: argument })),
      /string name/,
    )
    await sync(
      'interface',
      texts.interface.replace('string Greet', 'string GreetAsync();\n    string UnsavedGreeting();\n    string Greet'),
    )
    const member = {
      line: 4,
      character: original.split('\n')[4].indexOf('service.Greet') + 'service.'.length,
    }
    const completions = await feature('caller', 'completion', { position: member })
    assert.ok(completions.items.some((c) => c.label === 'UnsavedGreeting'))
    await t.test('Roslyn supplies reusable ranked member lists for dot and conditional access', async () => {
      for (const access of ['.', '?.']) {
        await sync('caller', original.replace('service.Greet', 'service' + access))
        const response = await feature('caller', 'completion', {
          position: { line: member.line, character: member.character + access.length - 1 },
          context: { triggerKind: 2, triggerCharacter: '.' },
        })
        assert.equal(response.isIncomplete, false)
        const pair = response.items.filter(item => ['Greet', 'GreetAsync'].includes(item.label))
        assert.equal(pair.length, 2)
        assert.ok(pair.every(item => item.filterText && item.sortText && typeof item.preselect === 'boolean'))
        assert.match(JSON.stringify(await call('caller', 'completionInfo', pair.find(i => i.label === 'Greet').resolve)), /Greet|greeting/i)
      }
      await sync('caller', original)
    })
    const previous = runningServer
    previous.child.kill()
    for (let i = 0; i < 100 && !previous.closed; i++) await delay(25)
    assert.ok(posts.some((p) => p.event === 'disconnected'))
    let recovered = []
    for (let i = 0; i < 30 && !recovered.some((c) => c.label === 'UnsavedGreeting'); i++) {
      recovered = (await feature('caller', 'completion', { position: member })).items
      if (!recovered.some((c) => c.label === 'UnsavedGreeting')) await delay(200)
    }
    assert.ok(
      recovered.some((c) => c.label === 'UnsavedGreeting'),
      'restored unsaved member after server restart',
    )
    await sync('caller', original.replace('service.Greet("Orca")', '42'))
    const errors = await feature('caller', 'diagnostic', {})
    assert.ok(errors.items.some((d) => d.code === 'CS0029'))
    await sync('caller', original)
    assert.ok(!(await feature('caller', 'diagnostic', {})).items.some((d) => d.code === 'CS0029'))
    await sync('caller', original.replace(' => ', '    =>     '))
    assert.ok((await feature('caller', 'formatting', { options: { tabSize: 4, insertSpaces: true } })).length)
    assert.equal(
      await call('caller', 'feature', { method: 'hover', revision: 0, params: { position } }),
      null,
    )
    await t.test('changed NuGet assets refresh open tabs and reload their unsaved text', async () => {
      const before = runningServer
      const assets = path.join(root, 'App/obj/project.assets.json')
      await sync('caller', original.replace('service.Greet("Orca")', '42'))
      const start = posts.length
      await writeFile(assets, await readFile(assets))
      for (let i = 0; i < 100 && !posts.slice(start).some(p => p.panel === 'caller' && p.event === 'refresh'); i++)
        await delay(50)
      assert.ok(posts.slice(start).some(p => p.panel === 'caller' && p.event === 'refresh'))
      const report = await feature('caller', 'diagnostic', {})
      assert.notEqual(runningServer, before)
      assert.ok(report.items.some(d => d.code === 'CS0029'))
    })
    await t.test('Quick Actions generate overloaded interface stubs, a constructor and await', async () => {
      const cases = [
        ['interface IRun { int Run(int x); int Run(string x); } class Demo : IRun {}', 'IRun', /implement interface$/i],
        ['class Demo { private readonly int count; private readonly string label; }',
          'private readonly int count; private readonly string label;', /generate constructor/i],
        ['using System.Threading.Tasks; class Demo { async Task<int> Read() { return Task.FromResult(1); } }',
          'Task.FromResult(1)', /await/i],
      ]
      for (const [source, selected, title] of cases) {
        await sync('caller', source)
        const from = source.lastIndexOf(selected)
        const range = { start: { line: 0, character: from }, end: { line: 0, character: from + selected.length } }
        const actions = await feature('caller', 'codeAction', { range, context: { diagnostics: [] } })
        const action = actions.find(item => title.test(item.label))
        assert.ok(action, selected + ' actions: ' + actions.map(item => item.label).join(', '))
        let changed = source
        for (const edit of action.edits.toSorted((a, b) => b.range.start.character - a.range.start.character))
          changed = changed.slice(0, edit.range.start.character) + edit.newText + changed.slice(edit.range.end.character)
        await sync('caller', changed)
        const report = await feature('caller', 'diagnostic', {})
        assert.deepEqual(report.items.filter(d => d.severity === 1).map(d => d.message), [], changed)
        if (title.source.includes('constructor')) assert.match(changed, /Demo\(int count, string label\)/)
      }
    })
    await t.test('inlay hints reflect the selected overload and skip named arguments', async () => {
      const source = 'class C { int Map(int width, int height) => 0; int Map(string key, int index) => 1; ' +
        'void Run() { var result = Map("abc", index: 4); } }'
      await sync('caller', source)
      const hints = await feature('caller', 'inlayHint', { range: {
        start: { line: 0, character: 0 }, end: { line: 0, character: source.length },
      } })
      assert.ok(hints.some(h => h.kind === 1 && h.label.includes('int')))
      assert.ok(hints.some(h => h.kind === 2 && h.label.includes('key')))
      assert.ok(!hints.some(h => h.kind === 2 && /index|width|height/.test(h.label)))
    })
    await t.test('reference counts separate overloads in the requested viewport', async () => {
      const source = 'class Counter {\n void F(int x) {}\n void F(string x) {}\n void Use() { F(1); F(2); F("x"); }\n}'
      await sync('caller', source)
      const rows = await feature('caller', 'referenceCounts', { range: {
        start: { line: 1, character: 0 }, end: { line: 2, character: 17 },
      } })
      assert.deepEqual(rows.map(row => row.count), [2, 1])
      await sync('caller', source.replace('F(2);', ''))
      const edited = await feature('caller', 'referenceCounts', { range: {
        start: { line: 1, character: 0 }, end: { line: 1, character: 10 },
      } })
      assert.equal(edited[0].count, 1)
    })
    await t.test('edited project membership invalidates the connected owner', async () => {
      const project = path.join(root, 'App/App.csproj')
      await writeFile(project, (await readFile(project, 'utf8')).replace('</Project>',
        '<ItemGroup><Compile Remove="Caller.cs" /></ItemGroup></Project>'))
      await call('tree', 'solutions', { refresh: true })
      const response = await handlers.get('feature')({ method: 'definition', params: { position }, revision: revisions.caller },
        { panel: { id: 'caller' }, signal: AbortSignal.timeout(10000) })
      assert.match(response.error, /No C# project contains/)
    })
    assert.equal(await readFile(path.join(root, 'App/Caller.cs'), 'utf8'), original)
  },
)
