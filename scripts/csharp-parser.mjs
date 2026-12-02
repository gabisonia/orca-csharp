import { buildParserFile } from '@lezer/generator'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const entry = fileURLToPath(new URL('../src/csharp.ts', import.meta.resolve('@codincod/codemirror-lang-csharp')))
const source = path.dirname(entry)

export const csharpParser = {
  name: 'csharp-local-functions',
  async setup(build) {
    const grammar = await readFile(path.join(source, 'csharp.grammar'), 'utf8')
    // In 0.1.1 an unmodified, bodyless local function competes with awaited
    // calls. A legal bodyless local function requires the extern modifier.
    const rule = `LocalFunction {
  Modifiers? localType Definition TypeParameters? ParameterList constraints functionBody
}`
    if (!grammar.includes(rule)) throw Error('Review the upstream C# local function grammar.')
    // Prefer a complete local declaration when its return type is a contextual keyword.
    const corrected = grammar.replace(rule, `LocalFunction[@dynamicPrecedence=2] {
  Modifiers? localFunctionHead (Block | ArrowBody ";") | Modifiers localFunctionHead ";"
}
localFunctionHead { localType Definition TypeParameters? ParameterList constraints }`)
    const { parser, terms } = buildParserFile(corrected)
    build.onResolve({ filter: /^@codincod\/codemirror-lang-csharp$/ }, () => ({ path: entry }))
    build.onLoad({ filter: /[/\\]parser(?:\.terms)?\.js$/ }, ({ path: file }) => {
      if (path.dirname(file) !== source) return
      return { contents: file.endsWith('.terms.js') ? terms : parser, resolveDir: source, loader: 'js' }
    })
  },
}
