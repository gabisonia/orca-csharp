import path from 'node:path'
import { mkdir, mkdtemp, readdir, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { compileItems, dotnet, inside, resolveFile, run } from './workspace.mjs'

const fileTypes = new Map([['Class', 'class'], ['Interface', 'interface'], ['Record', 'record']])
const keywords = new Set(('abstract as base bool break byte case catch char checked class const continue decimal default ' +
  'delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int ' +
  'interface internal is lock long namespace new null object operator out override params private protected public ' +
  'readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ' +
  'ulong unchecked unsafe ushort using virtual void volatile while').split(' '))
const environment = { ...process.env, DOTNET_CLI_UI_LANGUAGE: 'en-US', DOTNET_NOLOGO: '1' }

async function projectTemplates(root) {
  const { stdout } = await run(dotnet(), ['new', 'list', '--type', 'project', '--language', 'C#', '--columns', 'type'],
    { cwd: root, env: environment })
  return stdout.split(/\r?\n/).flatMap(line => {
    const match = line.trimEnd().match(/^(.+?)\s{2,}(\S+)\s+project$/)
    return match ? [{ label: match[1], value: match[2].split(',')[0] }] : []
  })
}

export function projectAuthoring({ register, workspace, explorers, indexFor, openFile }) {
  const busy = new Set()
  async function context({ workspaceId, solution, project, folder }) {
    const ws = await workspace()
    const snapshot = explorers.get(ws.id)
    if (ws.id !== workspaceId || !snapshot) throw Error('Refresh Solution Explorer.')
    if (project) {
      if (!snapshot.projects.includes(project)) throw Error('Select a workspace project.')
      const file = await resolveFile(ws.root, project, /\.csproj$/i)
      const directory = await realpath(path.resolve(path.dirname(file), folder || '.'))
      if (!inside(path.dirname(file), directory)) throw Error('Select a folder inside the project.')
      return { ws, directory }
    }
    const layout = snapshot.layouts.get(solution)
    if (!layout?.projects || (folder && !layout.folders.some(entry => entry.path === folder)))
      throw Error('Select a solution or solution folder.')
    const file = await resolveFile(ws.root, solution, /\.slnx?$/i)
    return { ws, file, layout, directory: path.dirname(file) }
  }
  register('authoringOptions', async input => {
    const { ws, layout } = await context(input)
    if (input.project) return { fileTypes: [...fileTypes.keys()] }
    const index = await indexFor(ws).read()
    return { templates: await projectTemplates(ws.root),
      existing: index.projects.filter(project => !layout.projects.some(entry => entry.path === project)) }
  })
  register('addItem', async input => {
    const { ws, file, directory, layout } = await context(input)
    const { name, template, existing, project, folder } = input
    if (busy.has(ws.root)) throw Error('Another project change is in progress.')
    busy.add(ws.root)
    try {
      if (project) {
        const keyword = fileTypes.get(template)
        if (!keyword || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw Error('Enter a C# identifier for the new file.')
        const relative = path.relative(ws.root, path.join(directory, name + '.cs'))
        await writeFile(path.join(ws.root, relative), 'public ' + keyword + ' ' + (keywords.has(name) ? '@' : '') + name + '\n{\n}\n', { flag: 'wx' })
        indexFor(ws).invalidate(true)
        const items = await compileItems(ws.root, project)
        if (!items.some(item => item.path === relative)) throw Error('Created ' + relative + '. Its project excludes it from compilation.')
        await openFile(ws, relative, null, { project, target: input.solution || project })
        return { path: relative, project, target: input.solution || project }
      }
      let addition
      if (existing) {
        addition = await resolveFile(ws.root, existing, /\.csproj$/i)
        if (layout.projects.some(entry => entry.path === existing)) throw Error('The project already belongs to this solution.')
      } else {
        if (!/^[\w][\w.-]*$/.test(name) || !((await projectTemplates(ws.root)).some(t => t.value === template)))
          throw Error('Choose an installed project template and enter a project name.')
        const staging = await mkdtemp(path.join(directory, '.orca-new-'))
        try {
          const { stdout } = await run(dotnet(), ['new', template, '--help'], { cwd: directory, env: environment })
          const options = stdout.includes('--no-restore') ? ['--no-restore'] : []
          await run(dotnet(), ['new', template, '--language', 'C#', '--name', name, '--output', staging, '--no-update-check', ...options],
            { cwd: directory, env: environment })
          const projects = (await readdir(staging)).filter(f => /\.csproj$/i.test(f))
          if (projects.length !== 1) throw Error('Choose a template that creates one C# project.')
          const destination = path.join(directory, name)
          await mkdir(destination)
          try { await rename(staging, destination) }
          catch (error) { await rmdir(destination).catch(() => {}); throw error }
          addition = path.join(destination, projects[0])
        } finally { await rm(staging, { recursive: true, force: true }) }
      }
      await run(dotnet(), ['sln', file, 'add', addition, '--include-references', 'false',
        ...(folder ? ['--solution-folder', folder.replace(/^\/+|\/+$/g, '')] : ['--in-root'])], { cwd: ws.root, env: environment })
      indexFor(ws).invalidate(true)
      return { project: path.relative(ws.root, addition) }
    } finally { busy.delete(ws.root) }
  })
}
