import path from 'node:path'
import { dotnet, projectDependencies, resolveFile, run } from './workspace.mjs'

const packageId = /^[a-z0-9_][a-z0-9_.-]*$/i
export function packageManagement({ register, workspace, explorers, indexFor }) {
  const updating = new Set()
  async function projectContext({ workspaceId, project }) {
    const ws = await workspace()
    if (ws.id !== workspaceId || !explorers.get(ws.id)?.projects.includes(project))
      throw Error('Select a project in the active workspace.')
    const file = await resolveFile(ws.root, project, /\.csproj$/i)
    return { ws, file, cwd: path.dirname(file) }
  }
  register('packageSearch', async (input, _id, signal) => {
    const { cwd } = await projectContext(input)
    const query = input.query?.trim()
    if (!query || query.startsWith('-')) throw Error('Enter a package name.')
    const args = ['package', 'search', query, '--format', 'json', ...(input.exact ? ['--exact-match'] : ['--take', '40'])]
    const { stdout } = await run(dotnet(), args, { cwd, signal, maxBuffer: 8 * 1024 * 1024 })
    const data = JSON.parse(stdout)
    const results = new Map()
    for (const source of data.searchResult || []) for (const pkg of source.packages || []) {
      const row = { id: pkg.id, version: pkg.version || pkg.latestVersion }
      results.set(JSON.stringify([row.id.toLowerCase(), input.exact ? row.version : '']), row)
    }
    const warnings = (data.problems || []).map(p => typeof p === 'string' ? p : p.text || p.message || JSON.stringify(p))
    return { rows: [...results.values()], warnings }
  })
  register('installedPackages', async input => {
    const { ws } = await projectContext(input)
    const { groups } = await projectDependencies(ws.root, input.project)
    return [...new Set(groups.Packages.map(row => row.split(' ')[0]))]
  })
  register('changePackage', async input => {
    const { ws, file, cwd } = await projectContext(input)
    const { action, id, version } = input
    if (!packageId.test(id || '') || !['add', 'remove'].includes(action) ||
        (action === 'add' && !/^[0-9][a-z0-9.+-]*$/i.test(version || ''))) throw Error('Choose a package and version.')
    if (updating.has(ws.root)) throw Error('A package operation is already running.')
    updating.add(ws.root)
    const cache = indexFor(ws)
    cache.beginRestore()
    let completed = false
    try {
      const args = ['package', action, id, '--project', file, ...(action === 'add' ? ['--version', version] : [])]
      await run(dotnet(), args, { cwd })
      if (action === 'remove') await run(dotnet(), ['restore', file], { cwd })
      completed = true
      return { message: (action === 'remove' ? 'Removed ' + id : 'Restored ' + id + ' ' + version) }
    } catch (error) {
      throw Error((error.stdout || '') + '\n' + (error.stderr || error.message))
    } finally { updating.delete(ws.root); cache.endRestore(completed ? input.project : null) }
  })
}
