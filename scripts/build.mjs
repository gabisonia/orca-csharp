import { build } from 'esbuild'
import { csharpParser } from './csharp-parser.mjs'
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { dotnet, run } from '../src/worker/workspace.mjs'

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
const manifest = JSON.parse(await readFile('server/dotnet-tools.json', 'utf8'))
await run(dotnet(), [
  'build',
  'server/Orca.Roslyn.fsproj',
  '-c',
  'Release',
  '-p:CSharpLsVersion=' + manifest.tools['csharp-ls'].version,
])
await run(dotnet(), [
  'publish', 'server/SolutionTree/SolutionTree.csproj', '-c', 'Release',
  '-p:DebugType=None', '-o', path.join(out, 'server/tree'),
])
await run(dotnet(), ['publish', 'server/HotReload/HotReload.csproj', '-c', 'Release',
  '-p:DebugType=None', '-o', path.join(out, 'server/hotreload')])
await cp('server/SolutionTree/LICENSE.txt', path.join(out, 'server/tree/SolutionPersistence-LICENSE.txt'))
await cp('server/bin/Release/net10.0/Orca.Roslyn.dll', path.join(out, 'server/Orca.Roslyn.dll'))
for (const name of [
  'orca-plugin.json',
  'editor/bundle.js',
  'worker.mjs',
  'server/dotnet-tools.json',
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
  let html = await readFile(path.join(dir, 'index.html'), 'utf8')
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
  'Microsoft.VisualStudio.SolutionPersistence · see server/tree/SolutionPersistence-LICENSE.txt and server/tree/SolutionPersistence-NOTICE.txt',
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
await writeFile(path.join(out, 'THIRD-PARTY-NOTICES.txt'), notices.join('\n\n-----\n\n'))
