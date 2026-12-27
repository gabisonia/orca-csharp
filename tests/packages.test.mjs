import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import os from 'node:os'
import { mkdtemp, mkdir, realpath, readFile, writeFile, rm } from 'node:fs/promises'
import { projectDependencies } from '../src/worker/workspace.mjs'
import { packageManagement } from '../src/worker/packages.mjs'
import { dotnet, framework } from './framework.mjs'

test('search a local NuGet feed, change central versions, and recover from a failed restore', async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-packages-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const xml = '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>' + framework + '</TargetFramework></PropertyGroup></Project>'
  for (const dir of ['Library', 'App', 'feed']) await mkdir(path.join(root, dir))
  const project = 'App/App.csproj', ws = { id: 'local', root }
  await writeFile(path.join(root, project), xml)
  await writeFile(path.join(root, 'Library/Library.csproj'), xml)
  await writeFile(path.join(root, 'NuGet.Config'), '<configuration><packageSources><clear/><add key="local" value="feed"/></packageSources>' +
    '<config><add key="globalPackagesFolder" value="packages"/></config></configuration>')
  const central = path.join(root, 'App/Directory.Packages.props')
  await writeFile(central, '<Project><PropertyGroup><ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally></PropertyGroup></Project>')
  for (const version of ['1.0.0', '1.1.0']) await dotnet(['pack', 'Library/Library.csproj', '-o', 'feed', '-p:PackageId=Orca.Fixture.Library', '-p:PackageVersion=' + version], { cwd: root })
  const handlers = new Map(), finished = []
  packageManagement({ register: (name, fn) => handlers.set(name, fn), workspace: async () => ws,
    explorers: new Map([[ws.id, { projects: [project] }]]), indexFor: () => ({ beginRestore() {}, endRestore: target => finished.push(target) }) })
  const call = (name, input = {}) => handlers.get(name)({ project, workspaceId: ws.id, ...input })
  const id = 'Orca.Fixture.Library'
  assert.equal((await call('packageSearch', { query: 'Orca.Fixture' })).rows[0].id, id)
  assert.deepEqual((await call('packageSearch', { query: id, exact: true })).rows.map(row => row.version).sort(), ['1.0.0', '1.1.0'])
  await assert.rejects(() => call('changePackage', { action: 'add', id, version: '9.0.0' }), /NU1102|unable to find/i)
  assert.equal(finished.pop(), null)
  for (const version of ['1.0.0', '1.1.0']) {
    await call('changePackage', { action: 'add', id, version })
    assert.deepEqual((await projectDependencies(root, project)).groups.Packages, [id + ' · ' + version])
    assert.ok((await readFile(central, 'utf8')).includes(version))
  }
  await call('changePackage', { action: 'remove', id })
  assert.deepEqual(await call('installedPackages'), [])
})
