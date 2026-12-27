import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, chmod, realpath, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { selectToolchain } from '../src/worker/toolchain.mjs'
import { copyFixture, dotnet, framework, sdk } from './framework.mjs'


const fixture = fileURLToPath(new URL('./fixture', import.meta.url))
const packageDir = process.env.CSHARP_TEST_PACKAGE || process.env.CSHARP_BENCH_PACKAGE
const dist = packageDir ? path.resolve(packageDir) : fileURLToPath(new URL('../dist/csharp', import.meta.url))
const { createWorker } = await import(pathToFileURL(path.join(dist, 'worker.mjs')))
const server = path.join(dist, 'server')

test(
  'Solution Explorer opens Orca tabs and Roslyn popups follow the caret and keyboard',
  { timeout: packageDir ? 220000 : 100000 },
  async (t) => {
    const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-browser-csharp-')))
    t.after(() => rm(root, { recursive: true, force: true }))
    await copyFixture(fixture, root)
    await writeFile(path.join(root, 'Shared.cs'), 'class Shared {}')
    await writeFile(path.join(root, 'Core/Catalog.cs'), [
      'namespace Demo { public static class Names { public static int OldMember = 1; } }',
      'namespace Demo { public static class ErrorCodes { public const int Missing = 7; } }',
      'namespace First { public class Book {} } namespace Second { public class Book {} }',
      ...Array.from({ length: 106 }, (_, i) => 'namespace Catalog { class Entry' + i + ' { void PageMarker() {} } }'),
    ].join('\n'))
    const peerPath = path.join(root, 'App/Peer.cs')
    const peer = 'class Peer { int Seen() => Demo.Names.OldMember; } class Other { public int OldMember; }'
    await writeFile(peerPath, peer)
    const coreProject = path.join(root, 'Core/Core.csproj')
    await writeFile(
      coreProject,
      (await readFile(coreProject, 'utf8')).replace(
        '</Project>',
        '<ItemGroup><Compile Include="../Shared.cs" Link="Models/Shared.cs"/></ItemGroup></Project>',
      ),
    )
    await dotnet(['restore', 'Greetings.slnx'], { cwd: root })
    const other = path.join(root, 'App')
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1060, height: 480 } })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    const typography = {
      cssFontFamily: 'Menlo, monospace',
      fontSize: 14,
      fontWeight: '400',
      lineHeight: 21,
      fontLigatures: true,
      wordWrap: 'on',
    }
    const texts = {}
    for (const file of ['App/Caller.cs', 'Core/IGreeting.cs', 'Core/Greetings.cs'])
      texts[file] = await readFile(path.join(root, file), 'utf8')
    texts['Shared.cs'] = await readFile(path.join(root, 'Shared.cs'), 'utf8')
    texts['Tests/Checks.cs'] = await readFile(new URL('./vstest-fixture/Checks.cs', import.meta.url), 'utf8')
    texts['Caller.cs'] = texts['App/Caller.cs']
    texts['Script.csx'] = 'System.Console.WriteLine(1);'
    await writeFile(path.join(root, 'Script.csx'), texts['Script.csx'])
    const handlers = new Map()
    let workspaceId = 'greetings'
    async function showTab(file) {
      await page.evaluate((file) => {
        for (const frame of document.querySelectorAll('main iframe')) frame.hidden = frame.name !== file
        if (![...document.querySelectorAll('iframe')].some((el) => el.name === file)) {
          const frame = document.createElement('iframe')
          frame.name = file
          frame.src = '/editor/index.html'
          document.querySelector('main').append(frame)
        }
      }, file)
    }
    const stop = createWorker(
      {
        log: () => {},
        host: {
          call: async (method, params) => {
            if (method === 'workspace.readContext') return { workspaceId }
            if (method === 'workspace.list')
              return {
                workspaces: [
                  { id: 'greetings', name: 'Greetings', path: root },
                  { id: 'app', name: 'App', path: other },
                ],
              }
            if (method === 'editor.open') return showTab(params.path)
            throw Error(method)
          },
        },
        panels: {
          handle: (name, fn) => handlers.set(name, fn),
          post: (name, data, { panel }) =>
            page
              .frame({ name: panel })
              ?.evaluate(([name, data]) => window.events[name]?.(data), [name, data])
              .catch(() => {}),
        },
      },
      server,
    )
    t.after(stop)
    let dependencyRequests = 0
    let failProjectLoad
    let holdResponse
    function delayNextResponse(predicate) {
      let notify, release
      const ready = new Promise(resolve => { notify = resolve })
      const gate = new Promise(resolve => { release = resolve })
      holdResponse = { predicate, notify, gate }
      return { ready, release }
    }
    await page.exposeBinding('request', async ({ frame }, name, data) => {
      if (name === 'projectDependencies') dependencyRequests++
      if (name === 'projectFiles' && failProjectLoad) {
        const blocked = failProjectLoad
        failProjectLoad = null
        await blocked
        return { error: 'Project evaluation failed' }
      }
      // Exercise typing into a fresh tab before background preparation connects it.
      if (frame.name() === 'App/Caller.cs' && name === 'prepare' && data.warm) return { value: null }
      assert.deepEqual(data, JSON.parse(JSON.stringify(data)), 'Orca requires JSON-safe request inputs')
      const held = holdResponse?.predicate(name, data) && holdResponse
      if (held) holdResponse = null
      const reply = await handlers.get(name)(data, { panel: { id: frame.name() }, signal: AbortSignal.timeout(60000) })
      if (held) { held.notify(); await held.gate }
      return reply
    })
    await page.addInitScript(
      ({ texts, typography }) => {
        window.events = {}
        document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('dark'))
        const session = {
          value: texts[window.name] || '',
          readOnly: false,
          change(value) {
            this.value = value
          },
          onReplace(fn) {
            window.replaceText = fn
          },
          dispose() {},
        }
        window.orca = {
          host: { has: () => true, call: async () => typography },
          document: { session: async () => session },
          on: (name, fn) => {
            window.events[name] = fn
          },
          plugin: {
            on: (name, fn) => {
              window.events[name] = fn
            },
            request: (name, data) => (name === 'lease' ? new Promise(() => {}) : window.request(name, data)),
          },
        }
      },
      { texts, typography },
    )
    const origin = 'http://csharp.test'
    await page.route(origin + '/**', async (route) => {
      const url = new URL(route.request().url()).pathname
      if (url === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<style>*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(165px,24vw,280px);height:100vh}main{min-width:0}iframe{width:100%;height:100%;border:0}#sidebar{border-left:1px solid #8886}</style><main></main><iframe id="sidebar" name="tree" src="/panel/index.html"></iframe>',
        })
      return route.fulfill({
        path: path.join(dist, url),
        contentType: url.endsWith('.html') ? 'text/html' : 'text/javascript',
      })
    })
    await page.goto(origin)
    const panel = page.frame({ name: 'tree' })
    const item = (name) => panel.getByRole('treeitem', { name, exact: true })
    async function bind(file) {
      const frame = page.frameLocator('iframe[name="' + file + '"]')
      await frame.locator('#crumbs span').last().waitFor()
      await frame.locator('#status:empty').waitFor({ state: 'attached' })
      return page.frame({ name: file })
    }
    async function caret(frame, token, delta = 0, modifiers = []) {
      const pos = await frame.locator('.cm-content').evaluate(
        (el, { token, delta }) => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
          while (walker.nextNode()) {
            const node = walker.currentNode
            if (!node.textContent.startsWith(token)) continue
            const range = document.createRange()
            range.setStart(node, delta)
            range.collapse(true)
            const box = range.getBoundingClientRect()
            const bounds = el.getBoundingClientRect()
            return { x: box.x - bounds.x + 0.1, y: box.y - bounds.y + box.height / 2 }
          }
          throw Error('Missing token ' + token)
        },
        { token, delta },
      )
      await frame.locator('.cm-content').click({ position: pos, modifiers })
    }
    async function captures(name, frame, selector) {
      if (!process.env.CSHARP_CAPTURE) return
      const dir = path.resolve('.orca/shots')
      await mkdir(dir, { recursive: true })
      for (const width of [1060, 620]) {
        await page.setViewportSize({ width, height: 420 })
        for (const mode of ['dark', 'light']) {
          for (const f of page.frames())
            await f.evaluate((mode) => {
              document.documentElement.className = mode
            }, mode)
          await frame.locator(selector).first().waitFor()
          await page.screenshot({ path: path.join(dir, name + '-' + mode + '-' + width + '.png') })
        }
      }
      await page.setViewportSize({ width: 1060, height: 480 })
    }

    assert.ok(await panel.getByRole('button', { name: 'Reveal Active File' }).isDisabled())
    let finishProjectLoad
    failProjectLoad = new Promise(resolve => { finishProjectLoad = resolve })
    // The community package builds its helpers on first use, within the panel's 120s request timeout.
    if (packageDir) await item('App').waitFor({ timeout: 120000 })
    const built = selectToolchain(JSON.parse(await readFile(path.join(server, 'toolchains.json'), 'utf8')), sdk.sdkVersion)
    const install = '.NET SDK ' + sdk.sdkVersion + ' · ' + sdk.exe
    await panel.locator('#toolchain:not([hidden])').waitFor()
    assert.equal(await panel.locator('#toolchain').textContent(), built.bestEffort
      ? 'Running the .NET ' + built.knownMajor + ' language service on .NET ' + built.sdkMajor + '. Update C# for Orca for full support. ' + install
      : install)
    await item('App').focus()
    await item('App').press('ArrowRight')
    await panel.locator('[aria-label="App"][aria-busy="true"]').waitFor()
    finishProjectLoad()
    const retry = panel.getByRole('button', { name: 'Retry loading App' })
    await retry.waitFor()
    assert.equal(await retry.getAttribute('title'), 'Project evaluation failed')
    await retry.click()
    await item('Caller.cs').waitFor()
    assert.equal(dependencyRequests, 0)
    await item('Dependencies').click()
    await item('Projects').click()
    await item('../Core/Core.csproj').waitFor()
    await item('Frameworks').click()
    await item('Microsoft.NETCore.App').waitFor()
    assert.equal(dependencyRequests, 1)
    const assetsFile = path.join(root, 'App/obj/project.assets.json')
    const assets = await readFile(assetsFile)
    await rm(assetsFile)
    await panel.locator('[aria-label="Packages"][aria-expanded="false"]').waitFor()
    await item('Packages').click()
    await item('Restore required · ' + framework).waitFor()
    await writeFile(assetsFile, assets)
    await item('Restore required · ' + framework).waitFor({ state: 'detached' })
    await item('Microsoft.NETCore.App').waitFor()
    await item('Dependencies').click()
    await item('App').press('ArrowRight')
    await item('Caller.cs').press('Enter')
    const callerFrame = page.frameLocator('iframe[name="App/Caller.cs"]')
    await callerFrame.locator('.cm-content').waitFor()
    const callerTab = page.frame({ name: 'App/Caller.cs' })
    const code = texts['App/Caller.cs']
    const line = code.split('\n').findIndex(line => line.includes('service.Greet'))
    const dot = code.split('\n')[line].indexOf('.Greet')
    const selectMember = () => callerTab.evaluate(({ line, dot }) => window.events.reveal({
      range: { start: { line, character: dot }, end: { line, character: dot + '.Greet'.length } },
    }), { line, dot })
    const restoreCaller = () => callerTab.evaluate(text => window.replaceText(text), code)
    if (process.env.CSHARP_BENCH_PACKAGE) {
      for (let attempt = 0; attempt < 6; attempt++) {
        await selectMember()
        await callerTab.evaluate(() => {
          document.addEventListener('keydown', () => {
            const start = performance.now()
            window.memberLatency = new Promise(resolve => {
              function frame() {
                const visible = [...document.querySelectorAll('.cm-tooltip-autocomplete [role=option]')]
                  .some(el => el.textContent.includes('Greet') && el.getClientRects().length)
                if (visible) resolve(Math.round(performance.now() - start))
                else requestAnimationFrame(frame)
              }
              requestAnimationFrame(frame)
            })
          }, { once: true, capture: true })
        })
        await page.keyboard.type('.')
        await callerTab.getByRole('option', { name: /Greet/ }).first().waitFor()
        const latency = await callerTab.evaluate(() => window.memberLatency)
        t.diagnostic('LATENCY ' + (attempt ? 'warm' : 'cold') + ' ' + latency)
        await page.keyboard.press('Escape')
        await restoreCaller()
      }
      return
    }
    await t.test('typing a dot opens Roslyn members on a fresh tab and typing a prefix narrows them', async () => {
      await selectMember()
      await page.keyboard.type('.')
      const greet = callerTab.getByRole('option', { name: /Greet/ })
      await greet.waitFor()
      assert.equal(await callerTab.locator('#picker').isVisible(), false)
      await callerTab.getByRole('option', { name: /ToString/ }).waitFor()
      await page.keyboard.type('Gr')
      await callerTab.getByRole('option', { name: /ToString/ }).waitFor({ state: 'detached' })
      await greet.click()
      await callerTab.waitForFunction(expected =>
        [...document.querySelectorAll('.cm-content .cm-line')].map(line => line.textContent).join('\n').trim() === expected,
        code.trim())
    })
    await t.test('conditional access opens members and moving the caret discards a pending result', async () => {
      await selectMember()
      await page.keyboard.type('?.')
      await callerTab.getByRole('option', { name: /Greet/ }).waitFor()
      await page.keyboard.press('Escape')
      await restoreCaller()
      await selectMember()
      await callerTab.evaluate(() => {
        const bridge = window.orca.plugin
        const send = bridge.request
        bridge.request = async (name, data) => {
          const result = await send(name, data)
          if (name === 'feature' && data.method === 'completion') {
            bridge.request = send
            await new Promise(resolve => { window.releaseMemberReply = resolve })
          }
          return result
        }
      })
      await page.keyboard.type('.')
      await callerTab.waitForFunction(() => !!window.releaseMemberReply)
      await page.keyboard.press('Home')
      await callerTab.evaluate(async () => {
        window.releaseMemberReply()
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      assert.equal(await callerTab.locator('.cm-tooltip-autocomplete').count(), 0)
      await restoreCaller()
    })
    await t.test('a connected tab restores its unsaved receiver after the worker forgets the binding', async () => {
      const draft = 'class Draft { public int UnsavedProperty { get; set; }\n' +
        '  void Read(Draft document) { document } }'
      const position = { line: 1, character: draft.split('\n')[1].lastIndexOf('document') + 8 }
      await callerTab.evaluate(({ draft, position }) => {
        window.replaceText(draft)
        window.events.reveal({ range: { start: position, end: position } })
      }, { draft, position })
      // Drop the worker-side binding, as happens after the host reaps an idle worker.
      await callerTab.evaluate(() => window.request('close', {}))
      await page.keyboard.type('.')
      await callerTab.getByRole('option', { name: /UnsavedProperty/ }).click()
      assert.match(await callerTab.locator('.cm-content').innerText(), /document\.UnsavedProperty/)
      assert.equal(await readFile(path.join(root, 'App/Caller.cs'), 'utf8'), code)
      await restoreCaller()
    })
    await t.test('indented member access completes on the selected line before a return', async () => {
      const source = [
        'class Note { public string Content { get; set; } }',
        'class Caller {',
        '    string Read(Note document) {',
        '        if (document == null) throw new System.Exception();',
        '        document',
        '        return document.Content ??',
        '               document.Content;',
        '    }',
        '}',
      ].join('\r\n')
      const line = 4, end = '        document'.length
      await callerTab.evaluate(({ source, line, end }) => {
        window.replaceText(source)
        const pos = { line, character: end }
        window.events.reveal({ range: { start: pos, end: pos } })
      }, { source, line, end })
      const editor = callerTab.locator('.cm-content')
      await editor.press('.')
      const content = callerTab.getByRole('option', { name: /Content/ })
      await content.waitFor()
      await editor.press('Escape')
      await editor.press('Home')
      const receiverLine = editor.locator('.cm-line').nth(line)
      const click = await receiverLine.evaluate(el => {
        const range = document.createRange()
        range.selectNodeContents(el)
        const text = range.getBoundingClientRect(), box = el.getBoundingClientRect()
        return { x: text.right - box.left + 1, y: text.top - box.top + text.height / 2 }
      })
      await receiverLine.click({ position: click })
      await content.waitFor()
      await editor.press('Escape')
      // Select from the dot back into the indentation, as with Shift+Home.
      await callerTab.evaluate(({ line, end }) => window.events.reveal({ range: {
        start: { line, character: end + 1 }, end: { line, character: 0 },
      } }), { line, end })
      assert.equal(await callerTab.locator('.cm-selectionMatch').count(), 0)
      await callerTab.evaluate(source => window.replaceText('// refreshed\r\n' + source), source.replace('        document\r', '        document.\r'))
      assert.equal(await callerTab.evaluate(() => getSelection().toString()), '        document.')
      await editor.press('Control+Space')
      await content.click()
      const lines = await editor.locator('.cm-line').allTextContents()
      assert.equal(lines[line + 1], '        document.Content')
      assert.equal(lines[line + 2], '        return document.Content ??')
      assert.equal(lines[line + 3], '               document.Content;')
      await restoreCaller()
    })
    await bind('App/Caller.cs')
    await callerFrame.getByRole('button', { name: 'Quick Open', exact: true }).click()
    const search = callerFrame.getByRole('combobox', { name: 'Search files or symbols' })
    await search.fill('IGreeting')
    await callerFrame.getByRole('option', { name: /IGreeting.cs/ }).waitFor()
    await search.press('Enter')
    await bind('Core/IGreeting.cs')
    await panel.getByRole('button', { name: 'Reveal Active File' }).click()
    await item('IGreeting.cs').waitFor()
    assert.equal(await item('IGreeting.cs').getAttribute('aria-selected'), 'true')
    assert.equal(await item('App').getAttribute('aria-expanded'), 'true')
    await item('Core').click()
    await item('Contracts').click()
    await item('Libraries').click()
    await item('Caller.cs').focus()
    await showTab('App/Caller.cs')
    await panel.getByRole('button', { name: 'Quick Open', exact: true }).click()
    const panelSearch = panel.getByRole('combobox', { name: 'Search files or symbols' })
    await panelSearch.fill('#Greet')
    await panel.getByRole('option', { name: /Greet.*Core/ }).first().waitFor()
    await panelSearch.press('Enter')
    await bind('Core/Greetings.cs')
    await page.frame({ name: 'Core/Greetings.cs' }).waitForFunction(() => getSelection().toString() === 'Greet')
    await showTab('App/Caller.cs')
    await callerFrame.getByRole('button', { name: 'Quick Open', exact: true }).click()
    await search.fill('#Greet')
    await captures('quick-open', page.frame({ name: 'App/Caller.cs' }), '#quick-results [role=option]')
    await search.press('Escape')
    await caret(callerFrame, 'Greet', 2)
    await callerFrame.locator('.cm-content').press(process.platform === 'darwin' ? 'Meta+F12' : 'Control+F12')
    const caller = page.frame({ name: 'App/Caller.cs' })
    await caller.getByRole('option').first().waitFor()
    assert.equal(await caller.getByRole('option').count(), 2)
    await caller.getByRole('option').first().press('Escape')
    assert.deepEqual(await caller.locator('#crumbs span').allTextContents(), ['App', 'Caller.cs'])
    await panel.getByRole('button', { name: 'Refresh Solution Explorer' }).click()
    await panel.locator('#tree[aria-busy="false"]').waitFor()
    await item('Caller.cs').waitFor()
    assert.equal(await item('Caller.cs').getAttribute('aria-selected'), 'true')
    await item('Libraries').press('ArrowRight')
    await item('Contracts').press('ArrowRight')
    assert.equal(await item('Core').getAttribute('aria-level'), '4')
    assert.equal(await item('Core').evaluate(el => getComputedStyle(el, '::before').width), '39px')
    assert.ok(await item('Core').evaluate(el => el.classList.contains('in-branch')))
    assert.equal(await item('App').evaluate(el => el.classList.contains('in-branch')), false)
    await item('Core').click()
    await item('Models').press('ArrowRight')
    await item('Shared.cs').click()
    await bind('Shared.cs')
    await item('Models').click()
    await panel.getByRole('button', { name: 'Reveal Active File' }).click()
    await item('Shared.cs').waitFor()
    assert.equal(await item('Shared.cs').getAttribute('aria-selected'), 'true')
    await item('IGreeting.cs').click()
    const contract = await bind('Core/IGreeting.cs')
    // Edit the live interface buffer, leaving the fixture on disk untouched.
    await caret(contract, 'Greet')
    await contract.locator('.cm-content').press('Home')
    await page.keyboard.insertText('string UnsavedGreeting();\n    ')
    await showTab('App/Caller.cs')
    await caret(caller, 'Greet', 0)
    await caller.locator('.cm-content').press('Control+Space')
    const suggestion = caller.getByRole('option', { name: /UnsavedGreeting/ })
    await suggestion.waitFor()
    await captures('completion', caller, '.cm-tooltip-autocomplete')
    await suggestion.click()
    await caller.waitForFunction(() =>
      document.querySelector('.cm-content').textContent.includes('UnsavedGreeting'),
    )
    await caller.locator('.cm-content').press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z')
    await caret(caller, '"Orca"', 0)
    await caller
      .locator('.cm-content')
      .press(process.platform === 'darwin' ? 'Meta+Shift+Space' : 'Control+Shift+Space')
    await caller.locator('.signature').waitFor()
    assert.match(await caller.locator('.signature strong').textContent(), /name/)
    const before = await caller.evaluate(() => getSelection().focusOffset)
    await captures('signature', caller, '.signature')
    await caller.locator('.cm-content').press('Escape')
    await caller.locator('.signature').waitFor({ state: 'detached' })
    assert.equal(await caller.evaluate(() => getSelection().focusOffset), before)

    await caret(caller, 'Greet', 2)
    await caller.locator('.cm-content').press(process.platform === 'darwin' ? 'Meta+F12' : 'Control+F12')
    const options = caller.getByRole('option')
    await options.first().waitFor()
    assert.equal(await options.count(), 2)
    await options.first().press('ArrowDown')
    await caller.locator('.peek mark').filter({ hasText: 'Greet' }).waitFor()
    const expectedLine = await caller.locator('.peek button[aria-selected="true"] small').textContent()
    await captures('peek', caller, '.peek mark')
    await options.nth(1).click()
    const implementation = await bind('Core/Greetings.cs')
    await implementation.waitForFunction(() => getSelection().toString() === 'Greet')
    assert.equal(expectedLine, await implementation.evaluate(() => {
      const selection = getSelection()
      const line = selection.anchorNode.parentElement.closest('.cm-line')
      const lines = [...document.querySelectorAll('.cm-content > .cm-line')]
      return (lines.indexOf(line) + 1) + ':' + (line.textContent.indexOf('Greet(') + 1)
    }))
    await showTab('App/Caller.cs')
    await caller.locator('.cm-content').press('Alt+F12')
    await caller.getByRole('listbox', { name: 'Peek Definition' }).waitFor()
    await caller.getByRole('option').first().press('Escape')
    await caller.locator('.cm-content').press('F12')
    await contract.waitForFunction(() => getSelection().toString() === 'Greet')
    await showTab('App/Caller.cs')
    await contract.locator('.cm-content').press('Home')
    await caret(caller, 'Greet', 2, [process.platform === 'darwin' ? 'Meta' : 'Control'])
    await contract.waitForFunction(() => getSelection().toString() === 'Greet')
    await showTab('App/Caller.cs')
    await caller.locator('.cm-content').press('Shift+F12')
    await caller.getByRole('listbox', { name: 'Peek References' }).waitFor()
    assert.ok((await caller.locator('.matches .group').count()) >= 2)
    await captures('references', caller, '.peek mark')
    await caller.getByRole('option').first().press('Escape')

    const symbol = caller
      .locator('.cm-line span')
      .filter({ hasText: /^Greet$/ })
      .first()
    await symbol.hover()
    await caller.locator('.cm-tooltip-hover').waitFor()
    await caller.locator('.cm-content').press('Escape')
    await caller.locator('.cm-tooltip-hover').waitFor({ state: 'detached' })
    const restoredText = texts['App/Caller.cs']
    const callLine = restoredText.split('\n').findIndex(line => line.includes('service.Greet'))
    const expression = 'service.Greet("Orca")'
    const start = restoredText.split('\n')[callLine].indexOf(expression)
    await caller.evaluate(({ line, start, end }) => window.events.reveal({
      range: { start: { line, character: start }, end: { line, character: end } },
    }), { line: callLine, start, end: start + expression.length })
    await page.keyboard.insertText('42')
    await caller.locator('.cm-lintRange-error').waitFor()
    for (const mode of ['light', 'dark']) {
      await caller.evaluate((mode) => {
        document.documentElement.className = mode
      }, mode)
      const ratio = await caller
        .locator('.cm-lintRange-error')
        .first()
        .evaluate((el) => {
          function luminance(css) {
            const [r, g, b] = css
              .match(/[0-9.]+/g)
              .map(Number)
              .map((value) => {
                const s = value / 255
                return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
              })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          const fg = luminance(getComputedStyle(el).textDecorationColor)
          const bg = luminance(getComputedStyle(el.closest('.cm-editor')).backgroundColor)
          return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
        })
      assert.ok(ratio >= 3, mode + ' diagnostic contrast ' + ratio)
    }
    await captures('diagnostic', caller, '.cm-lintRange-error')
    await t.test('undo, redo and host revert refresh Roslyn diagnostics on the restored text', async () => {
      const editor = caller.locator('.cm-content')
      const errors = caller.locator('.cm-lintRange-error')
      const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
      await editor.press(mod + '+z')
      await errors.waitFor({ state: 'detached' })
      assert.ok((await editor.innerText()).includes(expression))
      await editor.press(mod + '+Shift+z')
      await errors.waitFor()
      assert.equal(await errors.first().innerText(), '42')
      await caller.evaluate(text => window.replaceText(text), restoredText)
      await errors.waitFor({ state: 'detached' })
    })

    await caller.evaluate(() =>
      window.events['editor.typography.changed']({
        cssFontFamily: 'monospace',
        fontSize: 17,
        fontWeight: '500',
        lineHeight: 25,
        fontLigatures: false,
        wordWrap: 'off',
      }),
    )
    assert.equal(await caller.locator('.cm-scroller').evaluate((el) => getComputedStyle(el).fontSize), '17px')
    assert.equal(await caller.locator('.cm-lineWrapping').count(), 0)
    await t.test('semantic symbols, live outline, import fixes and pagination', async () => {
      const sample = 'using System.Text;\nnamespace Area;\nclass Box { int field; public int Size => field; ' +
        'class Inner { void Read(int parameter) {} void Read(string parameter) {} } Book Missing; }\n' +
        'class Lookup { int Code() => Demo.ErrorCodes.Missing; int Count(string ErrorCodes) => ErrorCodes.Length; }'
      await caller.evaluate(text => window.replaceText(text), sample)
      for (const kind of ['namespace','class','method','property','field','parameter'])
        await caller.locator('.cs-sem-' + kind).first().waitFor()
      const typeReceiver = caller.locator('.cs-sem-class').filter({ hasText: /^ErrorCodes$/ })
      const parameterReceiver = caller.locator('.cs-sem-parameter').filter({ hasText: /^ErrorCodes$/ }).last()
      await typeReceiver.waitFor()
      await parameterReceiver.waitFor()
      for (const theme of ['dark','light']) {
        await caller.evaluate(mode => document.documentElement.className = mode, theme)
        const colors = await caller.evaluate(() => ['namespace','class','method','property','field','parameter']
          .map(k => getComputedStyle(document.querySelector('.cs-sem-' + k)).color))
        assert.equal(new Set(colors).size, 6)
        const renderedColor = el => getComputedStyle(el.firstElementChild || el).color
        assert.equal(await typeReceiver.evaluate(renderedColor), colors[1])
        assert.equal(await parameterReceiver.evaluate(renderedColor), colors[5])
      }
      const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
      const editor = caller.locator('.cm-content')
      const staleColors = delayNextResponse((name, data) => name === 'feature' && data.method === 'semanticTokens/range')
      await caller.evaluate(() => {
        const start = { line: 0, character: 0 }
        window.events.reveal({ range: { start, end: start } })
      })
      await page.keyboard.insertText('// inserted line\n')
      await staleColors.ready
      assert.equal(await typeReceiver.count(), 1, 'an unrelated edit keeps the static receiver colored while Roslyn refreshes')
      await editor.press(mod + '+z')
      await caller.locator('.cs-sem-namespace').filter({ hasText: /^Area$/ }).waitFor()
      staleColors.release()
      await caller.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.ok(await caller.locator('.cs-sem-namespace').filter({ hasText: /^Area$/ }).isVisible())
      await editor.press(mod + '+Shift+o')
      const filter = caller.getByRole('textbox', { name: 'Filter symbols in this file' })
      await filter.fill('Read(string')
      await caller.locator('#items button').filter({ hasText: 'Inner' }).waitFor()
      await filter.press('Enter')
      assert.equal(await caller.evaluate(() => getSelection().toString()), 'Read')
      async function fixAt(token) {
        const pos = sample.indexOf(token) + 1
        const lines = sample.slice(0, pos).split('\n')
        await caller.evaluate(start => window.events.reveal({ range: { start, end: start } }),
          { line: lines.length - 1, character: lines.at(-1).length })
        await editor.press(mod + '+.')
      }
      await fixAt('Book')
      await caller.locator('#items button').filter({ hasText: /using First/ }).waitFor()
      await caller.locator('#items button').filter({ hasText: /using Second/ }).click()
      assert.match(await editor.innerText(), /using Second;/)
      await editor.press(mod + '+z')
      await fixAt('System.Text')
      await caller.getByRole('button', { name: 'Remove unnecessary using' }).click()
      assert.doesNotMatch(await editor.innerText(), /using System.Text/)
      await editor.press(mod + '+z')
      assert.match(await editor.innerText(), /using System.Text/)
      await caller.getByRole('button', { name: 'Quick Open', exact: true }).click()
      const query = caller.getByRole('combobox')
      await query.fill('#PageMarker')
      const more = caller.getByRole('button', { name: 'Show more results' })
      const next = delayNextResponse((name, data) => name === 'search' && data.offset === 100)
      await more.click()
      await next.ready
      assert.equal(await caller.getByRole('option').count(), 100)
      next.release()
      await more.waitFor({ state: 'hidden' })
      assert.equal(await caller.getByRole('option').count(), 106)
      await query.fill('#Catalog.Entry71.PageMarker')
      await caller.waitForFunction(() => document.querySelectorAll('#quick-results [role=option]').length === 1)
      assert.match(await caller.getByRole('option').innerText(), /Entry71/)
      for (const offset of [0, 100]) {
        const pending = delayNextResponse((name, data) => name === 'search' && data.query === '#PageMarker' && data.offset === offset)
        await query.fill('#PageMarker')
        if (offset) await caller.getByRole('button', { name: 'Show more results' }).click()
        await pending.ready
        await query.fill('#Catalog.Entry71.PageMarker')
        await caller.getByRole('option').filter({ hasText: /Entry71/ }).waitFor()
        pending.release()
        await caller.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        assert.equal(await caller.getByRole('option').count(), 1)
      }
      await query.press('Escape')
      await caller.evaluate(text => window.replaceText(text), code)
    })
    await t.test('F2 previews live and saved files and rejects conflicts before applying', async () => {
      const sample = 'public class Caller { int Read() => Demo.Names.OldMember; }'
      await caller.evaluate(text => window.replaceText(text), sample)
      const editor = caller.locator('.cm-content')
      async function preview() {
        const position = { line: 0, character: sample.indexOf('OldMember') + 2 }
        await caller.evaluate(start => window.events.reveal({ range: { start, end: start } }), position)
        await editor.press('F2')
        await caller.getByLabel('New name').fill('NewMember')
        await caller.getByRole('button', { name: 'Preview', exact: true }).click()
        await caller.getByRole('button', { name: 'Apply Rename' }).waitFor()
        assert.match(await caller.locator('#rename-files').innerText(), /Peer.cs/)
        assert.match(await caller.locator('#rename-files').innerText(), /Core\/Catalog.cs/)
      }
      await preview()
      await caller.getByRole('button', { name: 'Cancel', exact: true }).click()
      assert.equal(await readFile(peerPath, 'utf8'), peer)
      await preview()
      await chmod(peerPath, 0o444)
      try {
        await caller.getByRole('button', { name: 'Apply Rename' }).click()
        await caller.locator('#rename-status').filter({ hasText: /Peer.cs/ }).waitFor()
        assert.match(await editor.innerText(), /OldMember/)
      } finally { await chmod(peerPath, 0o644) }
      await caller.getByRole('button', { name: 'Cancel', exact: true }).click()
      await preview()
      await writeFile(peerPath, peer + ' ')
      await caller.getByRole('button', { name: 'Apply Rename' }).click()
      await caller.locator('#rename-status').filter({ hasText: /Peer.cs/ }).waitFor()
      await caller.getByRole('button', { name: 'Cancel', exact: true }).click()
      await writeFile(peerPath, peer)
      await preview()
      await caller.getByRole('button', { name: 'Apply Rename' }).click()
      await caller.locator('#rename').waitFor({ state: 'hidden' })
      assert.match(await editor.innerText(), /NewMember/)
      assert.match(await readFile(peerPath, 'utf8'), /Names.NewMember.*Other.*OldMember/)
      assert.equal(await readFile(path.join(root, 'App/Caller.cs'), 'utf8'), code)
      await caller.evaluate(text => window.replaceText(text), code)
    })
    workspaceId = 'app'
    await panel.evaluate(() => window.events['workspace.changed']({ context: { workspaceId: 'app' } }))
    await item('App').waitFor()
    assert.equal(await item('Greetings.slnx').count(), 0)
    await item('App').click()
    await item('Caller.cs').click()
    await bind('Caller.cs')
    await panel.getByRole('button', { name: 'Collapse All' }).click()
    assert.equal(await item('Caller.cs').count(), 0)
    await panel.getByRole('button', { name: 'Reveal Active File' }).click()
    await item('Caller.cs').waitFor()
    assert.equal(await item('Caller.cs').getAttribute('aria-selected'), 'true')
    workspaceId = 'greetings'
    await writeFile(path.join(root, 'notes.md'), 'Build notes')
    await writeFile(
      path.join(root, 'CoreOnly.slnx'),
      '<Solution><Folder Name="/Build notes/"><File Path="notes.md"/></Folder><Folder Name="/Empty/"/><Project Path="Core/Core.csproj"/></Solution>',
    )
    await panel.evaluate(() => window.events['workspace.changed']({ context: { workspaceId: 'greetings' } }))
    await item('Caller.cs').waitFor()
    await panel.goto(origin + '/panel/index.html')
    await item('Shared.cs').waitFor()
    assert.equal(await item('IGreeting.cs').getAttribute('aria-selected'), 'true')
    await panel.getByLabel('Choose a solution').selectOption('CoreOnly.slnx')
    await item('CoreOnly.slnx').waitFor()
    assert.equal(await item('App').count(), 0)
    await panel.getByLabel('Choose a solution').selectOption('')
    await item('Greetings.slnx').waitFor()
    await item('CoreOnly.slnx').press('ArrowRight')
    await item('Empty').waitFor()
    await item('Build notes').click()
    await item('notes.md').press('Enter')
    await page.frameLocator('iframe[name="notes.md"]').locator('.cm-content').waitFor()
    await item('Greetings.slnx').press('ArrowRight')
    await item('App').waitFor()
    await item('App').click()
    await item('Caller.cs').focus()
    await panel.getByRole('button', { name: 'Collapse All' }).click()
    assert.equal(await item('Greetings.slnx').getAttribute('aria-expanded'), 'true')
    assert.equal(await item('CoreOnly.slnx').getAttribute('aria-expanded'), 'true')
    assert.equal(await item('Caller.cs').count(), 0)
    assert.equal(await item('App').evaluate(el => el === document.activeElement), true)
    await panel.goto(origin + '/panel/index.html')
    await item('App').waitFor()
    assert.equal(await item('App').getAttribute('aria-expanded'), 'false')
    await showTab('Script.csx')
    const script = page.frameLocator('iframe[name="Script.csx"]')
    await script.getByText('Connect this file', { exact: true }).click()
    await script.getByRole('button', { name: /Script.csx/ }).click()
    await script.getByText('C# script · standalone editing').waitFor()
    await script.locator('.cm-content').press('End')
    await page.keyboard.insertText(' // standalone')
    assert.match(await script.locator('.cm-content').textContent(), /standalone/)
    async function openTool(name) {
      await page.evaluate(name => {
        const f = document.createElement('iframe')
        f.name = name
        f.src = '/' + name + '/index.html'
        document.querySelectorAll('main iframe').forEach(el => { el.hidden = true })
        document.querySelector('main').append(f)
      }, name)
      await page.frameLocator('iframe[name="' + name + '"]').locator('h1').waitFor()
      return page.frame({ name })
    }
    await t.test('Problems lists current buffers by severity and navigates to a diagnostic', async () => {
      await caller.evaluate(text => window.replaceText('#warning CallerNotice\n' + text.replace('service.Greet', 'service.MissingProblem')), code)
      await contract.evaluate(text => window.replaceText('#warning ContractNotice\n' + text), texts['Core/IGreeting.cs'])
      const problems = await openTool('problems')
      const diagnostic = problems.getByRole('button', { name: /MissingProblem/ })
      await diagnostic.waitFor()
      await problems.getByRole('button', { name: /ContractNotice/ }).waitFor()
      await problems.getByRole('heading', { name: 'Warning', exact: true }).first().waitFor()
      await diagnostic.click()
      await caller.waitForFunction(() => getSelection().toString() === 'MissingProblem')
      await caller.evaluate(text => window.replaceText(text), code)
      await diagnostic.waitFor({ state: 'detached' })
      await contract.evaluate(() => window.request('close', {}))
      await problems.getByRole('button', { name: /ContractNotice/ }).waitFor({ state: 'detached' })
    })
    await t.test('Explorer restores and builds the selected solution and Test Explorer runs a single test', async () => {
      await item('Greetings.slnx').focus()
      const output = panel.locator('#task-output h2')
      await item('Greetings.slnx').getByRole('button', { name: 'Restore', exact: true }).click()
      await output.filter({ hasText: /Restore.*Greetings.slnx.*passed/ }).waitFor()
      await writeFile(peerPath, peer.replace('Names.OldMember', 'Names.BuildFailure'))
      await item('Greetings.slnx').getByRole('button', { name: 'Build', exact: true }).click()
      await output.filter({ hasText: /Build saved files.*Greetings.slnx.*failed/ }).waitFor()
      await panel.locator('#task-output button').filter({ hasText: /Peer.cs.*CS0117/ }).waitFor()
      await copyFixture(new URL('./vstest-fixture/', import.meta.url), path.join(root, 'Tests'))
      await panel.getByRole('button', { name: 'Refresh Solution Explorer' }).click()
      await item('Suite').waitFor()
      const testPanel = await openTool('testing')
      await testPanel.getByLabel('Project', { exact: true }).selectOption('Tests/Suite.csproj')
      await testPanel.getByRole('button', { name: 'Discover tests' }).click()
      await testPanel.getByRole('button', { name: 'Demo.Checks.Works', exact: true }).click()
      await testPanel.getByRole('button', { name: /Passed · Demo.Checks.Works/ }).waitFor()
      for (const mode of ['light','dark']) {
        await testPanel.evaluate(mode => document.documentElement.className = mode, mode)
        assert.ok(await testPanel.getByRole('button', { name: /Passed · Demo.Checks.Works/ }).isVisible())
      }
      await item('Suite').click()
      await item('Checks.cs').click()
      const checks = await bind('Tests/Checks.cs')
      await checks.getByTitle('Run or debug Works').click()
      await checks.getByRole('button', { name: 'Run test', exact: true }).click()
      await checks.locator('#status').filter({ hasText: 'Works · passed · 1 test results' }).waitFor()

    })
    assert.deepEqual(errors, [])
  },
)
