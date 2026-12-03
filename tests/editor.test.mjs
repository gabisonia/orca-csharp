import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileHint } from '../src/file-hint.mjs'
import { chromium } from 'playwright-core'

test('packaged editor handles Orca document changes, read-only tabs and keyboard navigation', async (t) => {
  const browser = await chromium.launch({ headless: true })
  t.after(() => browser.close())
  const context = await browser.newContext()
  context.setDefaultTimeout(6000)
  const origin = 'http://orca-editor.test'
  for (const [url, type, file] of [
    ['/', 'text/html', 'index.html'],
    ['/bundle.js', 'text/javascript', 'bundle.js'],
  ]) {
    const body = await readFile(new URL('../dist/csharp/editor/' + file, import.meta.url))
    await context.route(origin + url, (route) => route.fulfill({ contentType: type, body }))
  }
  const pages = new Map(),
    pending = new Map(),
    synced = new Map()
  let coverageHash, referenceReply, countReply, externalDefinition, implementationReply, targetsReply, completionReply, prepareReply, autoBindReply, semanticReply
  const files = {
    'Caller.cs': 'class Test { int Run() => Target.Value; }\r\n',
    'Copy/Caller.cs': 'class Test { int Run() => Target.Value; }\r\n',
    'Single.cs': 'class Single { int Get() => Target.Value; }\r\n',
    'Target.cs': 'class Target { public static int Value; }\r\n',
  }
  const range = { start: { line: 0, character: 33 }, end: { line: 0, character: 38 } }
  async function tab(file) {
    const page = await context.newPage()
    pages.set(file, page)
    await page.exposeFunction('worker', async (name, input) => {
      switch (name) {
        case 'prepare': return prepareReply?.(input) ?? null
        case 'coverageInfo': return coverageHash || null
        case 'coverageLines': return [[1, true], [2, false]]
        case 'autoBind': return autoBindReply?.(input) ?? null
        case 'files':
          return {
            workspace: 'Fixture',
            suggested: [...pending.keys()],
            files: Object.keys(files)
              .filter((path) => path.includes(input.query))
              .map((path) => ({ path, matches: files[path] === files[file] })),
          }
        case 'targets':
          if (targetsReply) await targetsReply()
          return file === 'Caller.cs' ? ['Greetings.slnx', 'Other.slnx'] : ['Greetings.slnx']
        case 'bind': {
          const range = pending.get(file)
          pending.delete(file)
          return { workspaceId: 'fixture', range }
        }
        case 'sync':
          synced.set(file, input.text)
          return null
        case 'feature':
          if (input.method === 'completion') return completionReply?.(input) || null
          if (input.method === 'definition')
            return externalDefinition || [{ path: 'Target.cs', range, preview: files['Target.cs'] }]
          if (input.method === 'implementation') return implementationReply(input.params.position)
          if (input.method === 'referenceCounts') return countReply?.(input.params.range) || []
          if (input.method === 'references' && referenceReply) return referenceReply(input.params)
          if (input.method === 'references') throw Error('Request timed out')
          if (input.method === 'semanticTokens/range') return semanticReply?.() ?? null
          if (input.method === 'inlayHint') return [
            { kind: 1, label: ': int', position: { line: 0, character: 10 } },
            { kind: 2, label: 'count:', position: { line: 0, character: 16 } },
          ]
          if (input.method === 'diagnostic') return { items: [] }
          return null
        case 'open': {
          const dest = pages.get(input.path)
          if (dest) await dest.evaluate((range) => window.events.reveal({ range }), input.range)
          else {
            pending.set(input.path, input.range)
            await tab(input.path)
          }
          return null
        }
      }
    })
    await page.addInitScript((text) => {
      window.events = {}
      window.edits = []
      window.session = {
        value: text,
        readOnly: false,
        change(value) {
          this.value = value
          window.edits.push(value)
        },
        onReplace(fn) {
          window.replace = (value, readOnly) => {
            this.value = value
            this.readOnly = readOnly
            fn(value)
          }
        },
        dispose() {},
      }
      window.orca = {
        document: { session: async () => window.session },
        plugin: {
          request: async (name, input) =>
            name === 'lease' ? new Promise(() => {}) : { value: await window.worker(name, input) },
          on: (event, fn) => {
            window.events[event] = fn
          },
        },
      }
    }, files[file])
    await page.goto(origin)
    await page.locator('.cm-content').waitFor()
    return page
  }
  async function connect(page) {
    await page.getByRole('button', { name: 'Connect this file' }).click()
    await page.waitForFunction(
      () =>
        document.querySelector('#crumbs').title.endsWith('Greetings.slnx') &&
        !document.querySelector('#status').textContent,
    )
  }
  const caller = await tab('Caller.cs')
  const editor = caller.locator('.cm-content')
  await t.test('file confirmation resumes navigation without a solution prompt', async () => {
    const key = process.platform === 'darwin' ? 'Meta+F12' : 'Control+F12'
    const offset = files['Caller.cs'].indexOf('Value')
    await caller.evaluate((offset) => window.events.reveal({ range: {
      start: { line: 0, character: offset }, end: { line: 0, character: offset + 5 },
    } }), offset)
    const positions = []
    implementationReply = (position) => {
      positions.push(position)
      return []
    }
    await editor.press(key)
    const matches = caller.locator('#items button')
    await matches.first().waitFor()
    assert.deepEqual(await matches.allTextContents(), ['Caller.cs · matching text', 'Copy/Caller.cs · matching text'])
    await caller.getByRole('textbox', { name: 'Filter by workspace path' }).fill('Target')
    await caller.getByRole('button', { name: 'Target.cs' }).waitFor()
    await caller.getByRole('button', { name: 'Close', exact: true }).click()
    assert.equal(positions.length, 0)
    await editor.press(key)
    targetsReply = () => { throw Error('Project evaluation failed') }
    await caller.getByRole('button', { name: 'Caller.cs · matching text', exact: true }).click()
    await caller.locator('#picker-message').filter({ hasText: 'Project evaluation failed' }).waitFor()
    let finishLookup
    targetsReply = () => new Promise((resolve) => { finishLookup = resolve })
    await caller.getByRole('button', { name: 'Caller.cs · matching text', exact: true }).click()
    await caller.locator('#picker-message').filter({ hasText: 'Finding the project' }).waitFor()
    assert.ok(await caller.getByRole('dialog').isVisible())
    // Orca may replay the same buffer or move the selection as focus changes.
    await caller.evaluate((source) => {
      window.replace(source, false)
      const start = { line: 0, character: 0 }
      window.events.reveal({ range: { start, end: start } })
    }, files['Caller.cs'])
    finishLookup()
    targetsReply = undefined
    await caller.locator('#picker-message').filter({ hasText: 'No source implementations' }).waitFor()
    assert.deepEqual(positions, [{ line: 0, character: offset + 2 }])
    assert.ok((await caller.locator('#crumbs').getAttribute('title')).endsWith('Greetings.slnx'))
    await caller.getByRole('button', { name: 'Close', exact: true }).click()
  })
  await t.test('late navigation during startup preserves the line being edited and its member list', async () => {
    const file = 'Pending.cs'
    files[file] = 'class C {\n    string M(string document) {\n        document\n        return document.Trim();\n    }\n}'
    const start = { line: 2, character: '        document'.length }
    const previousDestination = { start: { line: 3, character: 15 }, end: { line: 3, character: 23 } }
    let release, prepared
    const ready = new Promise(resolve => { prepared = resolve })
    prepareReply = input => { prepared(input); return new Promise(resolve => { release = resolve }) }
    autoBindReply = () => ({ path: file, target: 'Greetings.slnx', range: previousDestination })
    completionReply = () => ({ items: [{ label: 'Trim' }], isIncomplete: false })
    const page = await tab(file)
    try {
      const { hash } = await ready
      await page.evaluate(start => window.events.reveal({ range: { start, end: start } }), start)
      await page.locator('.cm-content').press('.')
      await page.evaluate(p => window.events.destination(p), { hash, range: previousDestination })
      release(true)
      await page.getByRole('option', { name: /Trim/ }).click()
      const lines = await page.locator('.cm-line').allTextContents()
      assert.equal(lines[2], '        document.Trim')
      assert.equal(lines[3], '        return document.Trim();')
    } finally {
      release?.(true)
      await page.close()
      prepareReply = autoBindReply = completionReply = undefined
    }
  })
  await t.test('completion retries when the workspace becomes available after an initial miss', async () => {
    const file = 'Deferred.cs'
    files[file] = 'class Draft { void M(string document) { document } }'
    let available = false
    prepareReply = () => available
    autoBindReply = () => ({ path: file, workspaceId: 'fixture', target: 'Greetings.slnx' })
    completionReply = () => ({ items: [{ label: 'Trim' }], isIncomplete: false })
    const page = await tab(file)
    try {
      const start = { line: 0, character: files[file].lastIndexOf('document') + 8 }
      await page.evaluate(start => window.events.reveal({ range: { start, end: start } }), start)
      await page.locator('.cm-content').press('.')
      await page.getByText('Connect this file to its C# project for IntelliSense.').waitFor()
      available = true
      await page.locator('.cm-content').press('Control+Space')
      await page.getByRole('option', { name: /Trim/ }).click()
      assert.match(await page.locator('.cm-content').innerText(), /document\.Trim/)
    } finally {
      await page.close()
      prepareReply = autoBindReply = completionReply = undefined
    }
  })
  await t.test('a visible tab recovers its static class colors without an editor command', async () => {
    const file = 'DeferredColors.cs'
    files[file] = 'class Lookup { int Code() => ErrorCodes.Missing; }'
    let attempts = 0
    prepareReply = () => ++attempts > 1
    autoBindReply = () => ({ path: file, workspaceId: 'fixture', target: 'Greetings.slnx' })
    semanticReply = () => ({ legend: ['class'], data: [0, files[file].indexOf('ErrorCodes'), 10, 0, 1] })
    const page = await tab(file)
    try {
      const receiver = page.locator('.cs-sem-class').filter({ hasText: /^ErrorCodes$/ })
      await receiver.waitFor()
      assert.ok(attempts >= 2)
      await page.evaluate(() => window.events.disconnected({ reason: 'Roslyn exited' }))
      await page.getByRole('button', { name: 'Reconnect' }).waitFor()
      await receiver.waitFor()
      assert.equal(await page.getByRole('button', { name: 'Reconnect' }).isVisible(), false)
    } finally {
      await page.close()
      prepareReply = autoBindReply = semanticReply = undefined
    }
  })
  await t.test('ranked dot completion filters locally and incomplete lists re-query', async () => {
    const source = 'class C { void M() { service } }'
    const pos = source.indexOf('service') + 7
    let requests = 0, incomplete = false
    completionReply = () => {
      requests++
      return { isIncomplete: incomplete, items: [
        { label: 'Paint', sortText: '02', filterText: 'DrawColor' },
        { label: 'Draw', sortText: '01', preselect: true },
      ] }
    }
    async function trigger() {
      await caller.evaluate(({ source, pos }) => {
        window.replace(source, false)
        const start = { line: 0, character: pos }
        window.events.reveal({ range: { start, end: start } })
      }, { source, pos })
      await editor.press('.')
      await caller.getByRole('option', { name: /Paint/ }).waitFor()
    }
    await trigger()
    assert.match(await caller.locator('[role="option"][aria-selected="true"]').innerText(), /Draw/)
    const count = requests
    await editor.pressSequentially('DrawC')
    await caller.getByRole('option', { name: /^Draw$/ }).waitFor({ state: 'detached' })
    assert.equal(requests, count)
    await caller.getByRole('option', { name: /Paint/ }).click()
    assert.match(await editor.innerText(), /service\.Paint/)
    incomplete = true
    await trigger()
    const before = requests
    await editor.press('D')
    for (let i = 0; i < 80 && requests === before; i++) await new Promise(resolve => setTimeout(resolve, 25))
    assert.ok(requests > before)
    await editor.press('Escape')
    completionReply = null
    await caller.evaluate(text => window.replace(text, false), files['Caller.cs'])
  })
  await editor.press('Home')
  await editor.press(process.platform === 'darwin' ? 'Meta+/' : 'Control+/')
  await caller.waitForFunction(() => window.session.value.startsWith('//'))
  assert.ok((await caller.evaluate(() => window.session.value)).endsWith('\r\n'))
  await editor.press(process.platform === 'darwin' ? 'Meta+/' : 'Control+/')
  await editor.press('End')
  await editor.press('(')
  await caller.waitForFunction(() => window.session.value.includes('()\r\n'))
  await caller.evaluate(() => window.replace('external source\n', true))
  await editor.press('X')
  assert.equal(await caller.evaluate(() => window.session.value), 'external source\n')
  assert.equal(await editor.getAttribute('contenteditable'), 'false')
  await caller.evaluate((text) => window.replace(text, false), files['Caller.cs'])
  await editor.press('F12')
  await caller.waitForFunction(() => !document.querySelector('#picker').open)
  await t.test('new target connects its unique path and selects the symbol', async () => {
    for (let i = 0; i < 100 && !pages.has('Target.cs'); i++)
      await new Promise((resolve) => setTimeout(resolve, 30))
    const target = pages.get('Target.cs')
    assert.ok(target)
    await target.locator('.cm-content').waitFor()
    await target.evaluate((source) => window.replace(source, true), files['Target.cs'])
    await connect(target)
    await target.waitForFunction(() => getSelection().toString() === 'Value')
    assert.equal(await target.locator('.cm-content').getAttribute('contenteditable'), 'false')
  })
  const target = pages.get('Target.cs')
  await target.locator('.cm-content').press('Home')
  await editor.press('F12')
  await target.waitForFunction(() => getSelection().toString() === 'Value')
  await t.test('inlay hints can be toggled independently without editing the buffer', async () => {
    const toggle = async label => {
      await caller.getByRole('button', { name: 'C# editor actions' }).click()
      await caller.getByRole('menuitem', { name: label }).click()
    }
    await toggle('Show parameter names')
    await caller.locator('.cs-inlay').filter({ hasText: 'count:' }).waitFor()
    assert.equal(await caller.locator('.cs-inlay').count(), 1)
    await toggle('Show inferred types')
    await caller.locator('.cs-inlay').filter({ hasText: ': int' }).waitFor()
    await toggle('Hide parameter names')
    await caller.locator('.cs-inlay').filter({ hasText: ': int' }).waitFor()
    assert.equal(await caller.locator('.cs-inlay').count(), 1)
    await toggle('Hide inferred types')
    assert.equal(await caller.evaluate(() => window.session.value), files['Caller.cs'])
  })
  await t.test('reference counts follow viewport changes and open the callers of a declaration', async () => {
    const source = Array.from({ length: 3000 }, (_, i) => 'class C' + i + ' {}').join('\n')
    await caller.evaluate(text => window.replace(text, false), source)
    let finish, next
    const requested = new Promise(resolve => { next = resolve })
    countReply = async () => { next(); return new Promise(resolve => { finish = resolve }) }
    await caller.getByRole('button', { name: 'C# editor actions' }).click()
    await caller.getByRole('menuitem', { name: 'Show reference counts' }).click()
    await requested
    countReply = range => [{ position: range.start, count: range.start.line > 100 ? 1 : 2 }]
    await editor.press('End')
    await editor.press('Space')
    finish([{ position: { line: 0, character: 6 }, count: 99 }])
    await editor.press(process.platform === 'darwin' ? 'Meta+End' : 'Control+End')
    await caller.locator('#editor .cm-scroller').evaluate(el => { el.scrollTop = el.scrollHeight })
    const button = caller.getByRole('button', { name: '1 reference', exact: true })
    await button.waitFor()
    assert.equal(await caller.getByRole('button', { name: '99 references' }).count(), 0)
    let refParams
    referenceReply = params => { refParams = params; return [] }
    await button.click()
    await caller.locator('#status').filter({ hasText: 'No source references' }).waitFor()
    assert.equal(refParams.context.includeDeclaration, false)
    assert.ok(refParams.position.line > 100)
    await caller.getByRole('button', { name: 'C# editor actions' }).click()
    await caller.getByRole('menuitem', { name: 'Hide reference counts' }).click()
    await caller.evaluate(text => window.replace(text, false), files['Caller.cs'])
    referenceReply = countReply = null
  })
  await t.test('coverage marks have distinct shapes in both themes and can be hidden', async () => {
    coverageHash = fileHint(files['Caller.cs']).hash
    await caller.evaluate(() => window.events.coverageChanged({}))
    for (const theme of ['light', 'dark']) {
      await caller.evaluate(mode => document.documentElement.className = mode, theme)
      await caller.getByTitle('Covered line', { exact: true }).waitFor()
      assert.equal(await caller.locator('.cs-covered').textContent(), '✓')
      assert.equal(await caller.locator('.cs-uncovered').textContent(), '×')
    }
    await caller.getByRole('button', { name: 'C# editor actions' }).click()
    await caller.getByRole('menuitem', { name: 'Hide line coverage' }).click()
    assert.equal(await caller.locator('.cs-covered').count(), 0)
    coverageHash = null
    await caller.evaluate(() => window.events.coverageChanged({}))
  })
  await t.test('external definitions open at the identifier and leave the caller intact', async () => {
    externalDefinition = [{ path: 'Library · Metadata', source: 'class Marker', range: {
      start: { line: 0, character: 6 }, end: { line: 0, character: 12 },
    } }]
    try {
      await editor.press('F12')
      const reader = caller.getByLabel('External C# declaration')
      await reader.waitFor()
      await caller.waitForFunction(() => getSelection().toString() === 'Marker')
      assert.equal(await reader.getAttribute('contenteditable'), 'false')
      await reader.press('Escape')
      await reader.waitFor({ state: 'detached' })
      assert.equal(await caller.evaluate(() => window.session.value), files['Caller.cs'])
    } finally { externalDefinition = null }
  })
  assert.ok(synced.get('Caller.cs').includes('Target.Value'))
  await t.test(
    'implementation uses the selected identifier and ignores a late answer after moving away',
    async () => {
      const start = files['Caller.cs'].indexOf('Target.')
      await caller.evaluate((character) => window.events.reveal({ range: {
        start: { line: 0, character },
        end: { line: 0, character: character + 'Target'.length },
      } }), start)
      assert.equal(await caller.evaluate(() => getSelection().toString()), 'Target')
      let finish
      let requested
      const started = new Promise((resolve) => {
        requested = resolve
      })
      implementationReply = (position) => {
        requested(position)
        return new Promise((resolve) => {
          finish = resolve
        })
      }
      const key = process.platform === 'darwin' ? 'Meta+F12' : 'Control+F12'
      await editor.press(key)
      const position = await started
      assert.ok(position.character >= start && position.character < start + 'Target'.length)
      await editor.press('Home')
      finish([{ path: 'Caller.cs', range, preview: '' }])
      implementationReply = () => []
      await editor.press(key)
      await caller.getByRole('status').filter({ hasText: 'No source implementations found' }).waitFor()
      assert.equal(await caller.evaluate(() => getSelection().toString()), '')
      assert.equal(await caller.locator('.peek').count(), 0)
    },
  )
  await t.test('one matching source and one implementation jump directly when preparation misses', async () => {
    const source = await tab('Single.cs')
    await source.evaluate(character => {
      window.events.reveal({ range: { start: { line: 0, character }, end: { line: 0, character: character + 5 } } })
      window.confirmations = new MutationObserver(records => { window.prompted ||= records.length > 0 })
      window.confirmations.observe(document.querySelector('#picker'), { attributes: true, attributeFilter: ['open'] })
    }, files['Single.cs'].indexOf('Value'))
    await target.locator('.cm-content').press('Home')
    implementationReply = () => [{ path: 'Target.cs', range }]
    await source.locator('.cm-content').press(process.platform === 'darwin' ? 'Meta+F12' : 'Control+F12')
    await target.waitForFunction(() => getSelection().toString() === 'Value')
    assert.equal(await source.evaluate(() => Boolean(window.prompted)), false)
    assert.equal(await source.locator('.peek').count(), 0)
  })
  await editor.press('Shift+F12')
  await caller.getByRole('status').filter({ hasText: 'Request timed out' }).waitFor()
  assert.equal(await caller.locator('#recover').isVisible(), false)
  await caller.evaluate(() =>
    window.events.disconnected({
      reason: 'Run "dotnet tool restore" to make the "csharp-ls" command available.',
    }),
  )
  assert.equal(await caller.getByRole('button', { name: 'Restore Roslyn' }).isVisible(), true)
  await t.test('awaited calls use the keyword color in both themes and local return types keep their type color', async () => {
    const sample = [
      'class Worker {',
      '  async Task Run(Message msg) {',
      '    await sink.Write(msg);',
      '    await Save(msg);',
      '    await Flush();',
      '    await Save(msg, msg);',
      '    await Publish(msg.Id);',
      '  }',
      '  void Other() {',
      '    await MakeLocal() => default;',
      '    static extern await Native(int arg);',
      '  }',
      '}',
    ].join('\n')
    await caller.evaluate(text => window.replace(text, true), sample)
    for (const theme of ['light', 'dark']) {
      const colors = await caller.evaluate(mode => {
        document.documentElement.className = mode
        const spans = [...document.querySelectorAll('.cm-line span')]
        const color = el => getComputedStyle(el).color
        return {
          keyword: color(spans.find(el => el.textContent === 'void')),
          type: color(spans.find(el => el.textContent === 'Task')),
          awaits: spans.filter(el => el.textContent === 'await').map(color),
        }
      }, theme)
      assert.notEqual(colors.keyword, colors.type)
      assert.deepEqual(colors.awaits, [...Array(5).fill(colors.keyword), colors.type, colors.type], theme)
    }
  })
})
