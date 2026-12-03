import path from 'node:path'
import { readFile, readdir } from 'node:fs/promises'
import { SaxesParser } from 'saxes'
import { fileHint } from '../file-hint.mjs'
import { inside, resolveFile } from './workspace.mjs'

async function reports(directory) {
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await reports(file))
    else if (entry.isFile() && entry.name.endsWith('.cobertura.xml')) files.push(file)
  }
  return files
}
function parse(xml) {
  const parser = new SaxesParser(), sources = [], classes = []
  let source, assembly, current
  parser.on('opentag', ({ name, attributes }) => {
    if (name === 'source') source = ''
    if (name === 'package') assembly = attributes.name
    if (name === 'class') { current = { file: attributes.filename, assembly, lines: new Map() }; classes.push(current) }
    if (name === 'line' && current) {
      const line = Number(attributes.number), hits = Number(attributes.hits)
      if (Number.isSafeInteger(line) && line > 0) current.lines.set(line, current.lines.get(line) || hits > 0)
    }
  })
  parser.on('text', text => { if (source !== undefined) source += text })
  parser.on('closetag', ({ name }) => {
    if (name === 'source') { sources.push(source.trim()); source = undefined }
    if (name === 'class') current = null
  })
  parser.write(xml).close()
  return { sources, classes }
}
export async function readCoverage(directory, root, target, projects) {
  const xmlFiles = await reports(directory)
  if (!xmlFiles.length) throw Error('No Cobertura report. Check the test output and install coverlet.collector in the selected test project.')
  const files = new Map(), paths = new Map()
  for (const xml of xmlFiles) {
    const { sources, classes } = parse(await readFile(xml, 'utf8'))
    for (const entry of classes) {
      if (!entry.file || !entry.lines.size) continue
      const key = JSON.stringify([sources, entry.file])
      if (!paths.has(key)) {
        let file = null
        for (const base of [...sources, root, path.dirname(path.join(root, target))]) {
          const candidate = path.resolve(root, base, entry.file.replaceAll('\\', '/'))
          if (inside(root, candidate)) file = await resolveFile(root, path.relative(root, candidate), /\.cs$/i).catch(() => null)
          if (file) break
        }
        paths.set(key, file)
      }
      const file = paths.get(key)
      if (!file) continue
      const rel = path.relative(root, file)
      if (!files.has(rel)) {
        const owners = projects.filter(project => inside(path.resolve(root, path.dirname(project)), file))
          .sort((a, b) => path.dirname(b).length - path.dirname(a).length)
        const matching = projects.filter(project => path.basename(project, path.extname(project)) === entry.assembly)
        files.set(rel, { path: rel, project: matching.length === 1 ? matching[0] : owners[0] || entry.assembly, lines: new Map(), hash: fileHint(await readFile(file, 'utf8')).hash })
      }
      const lines = files.get(rel).lines
      for (const [line, hit] of entry.lines) lines.set(line, lines.get(line) || hit)
    }
  }
  return files
}
