import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { parse } from 'jsonc-parser'
import { resolveFile, runDotnet } from './workspace.mjs'

export async function launchSettings(root, project) {
  const file = await resolveFile(root, project, /\.csproj$/i)
  const { stdout } = await runDotnet(path.dirname(file), ['msbuild', file, '-nologo', '-getProperty:OutputType'])
  if (!['exe', 'winexe'].includes(stdout.trim().toLowerCase())) throw Error('Select an executable C# project.')
  const relative = path.join(path.dirname(project), 'Properties', 'launchSettings.json')
  let text
  try { text = await readFile(await resolveFile(root, relative, /\.json$/i), 'utf8') }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error }
  const errors = []
  const settings = parse(text.replace(/^\uFEFF/, ''), errors, { allowTrailingComma: true })
  if (errors.length || !settings) throw Error('Check the JSON in ' + relative + '.')
  return Object.fromEntries(Object.entries(settings.profiles || {}).filter(([, value]) => value?.commandName === 'Project'))
}
