import path from 'node:path'
import { readdir, readFile } from 'node:fs/promises'
import { SaxesParser } from 'saxes'

export async function testResults(directory) {
  const rows = []
  for (const name of await readdir(directory)) {
    if (!name.endsWith('.trx')) continue
    const parser = new SaxesParser({ xmlns: true })
    let row, field
    parser.on('opentag', tag => {
      if (tag.local === 'UnitTestResult') {
        const outcome = tag.attributes.outcome.value
        row = { name: tag.attributes.testName.value, outcome: outcome === 'NotExecuted' ? 'Skipped' : outcome, detail: '' }
      } else if (row && ['Message', 'StackTrace', 'StdOut', 'StdErr'].includes(tag.local)) field = tag.local
    })
    function append(text) { if (row && field) row.detail = (row.detail + text).slice(0, 4000) }
    parser.on('text', append)
    parser.on('cdata', append)
    parser.on('closetag', tag => {
      if (tag.local === field) { append('\n'); field = null }
      if (tag.local === 'UnitTestResult' && row) { rows.push(row); row = null }
    })
    parser.write(await readFile(path.join(directory, name), 'utf8')).close()
  }
  return rows
}
