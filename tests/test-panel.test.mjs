import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const panel = pathToFileURL(fileURLToPath(new URL('../dist/csharp/testing/index.html', import.meta.url))).href

test('Test Explorer selects a row by its id when display names repeat', { timeout: 60000 }, async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.addInitScript(() => {
    const rows = [{ id: 'net10.0 a', framework: 'net10.0' }, { id: 'net9.0 a', framework: 'net9.0' }, { id: 'net10.0 b', framework: 'net10.0' }]
      .map(row => ({ ...row, name: 'Checks.same' }))
    let current = []
    window.requests = []
    window.orca = { on() {}, plugin: { async request(name, input) {
      window.requests.push([name, input])
      if (name === 'startTask') current = input.test
        ? rows.filter(row => row.id === input.test).map(row => ({ ...row, outcome: 'Failed', detail: 'boom', located: true })) : rows
      return { value: {
        testProjects: { workspaceId: 'local', projects: ['Suite.csproj'] }, coverageSummary: { token: null, rows: [] },
        startTask: { token: 'run' }, taskStatus: { state: 'passed', output: '', errorCount: 0, testCount: current.length }, testRows: current,
      }[name] }
    } } }
  })
  await page.goto(panel)
  await page.getByRole('button', { name: 'Discover tests' }).click()
  const tests = page.locator('#tests')
  await tests.getByRole('button', { name: 'Checks.same · net9.0', exact: true }).first().click()
  await tests.getByRole('button', { name: 'Open failure location' }).click()
  assert.deepEqual(await tests.getByRole('button', { name: /^(Failed · )?Checks\.same/ }).allTextContents(),
    ['Checks.same · net10.0', 'Failed · Checks.same · net9.0', 'Checks.same · net10.0'])
  const requests = await page.evaluate(() => window.requests)
  assert.deepEqual(requests.filter(([name]) => name === 'startTask').at(-1)[1],
    { workspaceId: 'local', target: 'Suite.csproj', action: 'test', test: 'net9.0 a' })
  assert.deepEqual(requests.at(-1), ['openTestFailure', { workspaceId: 'local', project: 'Suite.csproj', test: 'net9.0 a' }])
})
