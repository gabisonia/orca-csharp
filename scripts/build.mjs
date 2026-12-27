import { build } from 'esbuild'
import { csharpParser } from './csharp-parser.mjs'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { buildHelpers, prebuiltDirectory } from '../src/worker/helpers.mjs'
import { dotnetFor } from '../src/worker/dotnet.mjs'

const shared = { bundle: true, metafile: true, legalComments: 'eof' }
const assets = [
  await build({
    ...shared,
    entryPoints: ['src/editor/main.js'],
    plugins: [csharpParser],
    outfile: 'editor/bundle.js',
    format: 'esm',
    minify: true,
  }),
  await build({
    ...shared,
    entryPoints: ['src/worker/main.mjs'],
    outfile: 'worker.mjs',
    platform: 'node',
    alias: { 'jsonc-parser': 'jsonc-parser/lib/esm/main.js' },
    format: 'esm',
    banner: {
      js: "import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);",
    },
  }),
]
const out = 'dist/csharp'
await mkdir(path.join(out, 'editor'), { recursive: true })
await mkdir(path.join(out, 'panel'), { recursive: true })
const artifacts = await mkdtemp(path.join(os.tmpdir(), 'orca-csharp-build-'))
try {
  const server = path.resolve(out, 'server')
  await rm(server, { recursive: true, force: true })
  await cp('server', server, { recursive: true, filter: file => !['bin', 'obj'].includes(path.basename(file)) })
  await buildHelpers(path.resolve('server'), prebuiltDirectory(server), artifacts, await dotnetFor(path.resolve('server')))
} finally {
  await rm(artifacts, { recursive: true, force: true })
}
for (const name of [
  'orca-plugin.json',
  'editor/bundle.js',
  'worker.mjs',
  'README.md',
  'LICENSE',
  'docs/peek-references.png',
  'docs/quick-open.png',
])
  await cp(name, path.join(out, name), { recursive: true })
// Orca serves HTML frames from its own origin. Keep styles and the sidebar script
// in the entry document so both the isolated and sandboxed frame loaders can use them.
for (const dir of ['editor', 'panel', 'problems', 'testing']) {
  await mkdir(path.join(out, dir), { recursive: true })
  const entry = path.join(out, dir, 'index.html')
  let html = await readFile(path.join(dir, 'template.html'), 'utf8')
  for (const [link, href] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g)) {
    const css = await readFile(path.join(dir, href), 'utf8')
    html = html.replace(link, () => '<style>' + css + '</style>')
  }
  if (dir !== 'editor') {
    const panel = await build({ ...shared, entryPoints: [path.join(dir, 'main.js')], write: false, format: 'esm' })
    const js = panel.outputFiles[0].text
    html = html.replace(
      '<script type="module" src="./main.js"></script>',
      () => '<script type="module">' + js + '</script>',
    )
  }
  await writeFile(path.join(dir, 'index.html'), html)
  await writeFile(entry, html)
}
const packages = new Set(
  assets
    .flatMap((a) => Object.keys(a.metafile.inputs))
    .map((file) => file.match(/^((?:.*\/)?node_modules\/(?:@[^/]+\/)?[^/]+)/)?.[1])
    .filter(Boolean),
)
const notices = [
  await readFile('server/CSHARP-LS-LICENSE.txt', 'utf8'),
  'Microsoft.VisualStudio.SolutionPersistence\n' + await readFile('server/SolutionTree/LICENSE.txt', 'utf8'),
  await readFile(path.join(out, 'server/prebuilt/tree/SolutionPersistence-NOTICE.txt'), 'utf8'),
]
for (const pkg of [...packages].sort()) {
  const license = (await readdir(pkg)).find((f) => /^licen[cs]e(\.|$)/i.test(f))
  // saxes 6.0.0 omits its upstream LICENSE from the npm tarball.
  if (!license && pkg.endsWith('/saxes')) {
    notices.push('saxes\n\n' + await readFile('scripts/licenses/saxes-LICENSE', 'utf8'))
    continue
  }
  if (!license) throw Error('Missing license for ' + pkg)
  notices.push(pkg.replace('node_modules/', '') + '\n\n' + (await readFile(path.join(pkg, license), 'utf8')))
}
await writeFile('THIRD-PARTY-NOTICES.txt', notices.join('\n\n-----\n\n'))
await cp('THIRD-PARTY-NOTICES.txt', path.join(out, 'THIRD-PARTY-NOTICES.txt'))
