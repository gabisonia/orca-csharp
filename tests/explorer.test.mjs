import test from 'node:test'
import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createWorker } from '../dist/csharp/worker.mjs'
import { dotnet, run } from '../src/worker/workspace.mjs'

const server = fileURLToPath(new URL('../dist/csharp/server', import.meta.url))
const fixture = fileURLToPath(new URL('./fixture', import.meta.url))
const dist = fileURLToPath(new URL('../dist/csharp', import.meta.url))

test(
  'Solution Explorer opens Orca tabs and Roslyn popups follow the caret and keyboard',
  { timeout: 100000 },
  async (t) => {
    const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-browser-csharp-')))
    t.after(() => rm(root, { recursive: true, force: true }))
    await cp(fixture, root, { recursive: true, filter: (p) => !['bin', 'obj'].includes(path.basename(p)) })
    await writeFile(path.join(root, 'Shared.cs'), 'class Shared {}')
    const coreProject = path.join(root, 'Core/Core.csproj')
    await writeFile(
      coreProject,
      (await readFile(coreProject, 'utf8')).replace(
        '</Project>',
        '<ItemGroup><Compile Include="../Shared.cs" Link="Models/Shared.cs"/></ItemGroup></Project>',
      ),
    )
    await run(dotnet(), ['restore', 'Greetings.slnx'], { cwd: root })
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
      return handlers.get(name)(data, { panel: { id: frame.name() }, signal: AbortSignal.timeout(60000) })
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
    await item('Restore required · net10.0').waitFor()
    await writeFile(assetsFile, assets)
    await item('Restore required · net10.0').waitFor({ state: 'detached' })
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
    await panel.getByRole('combobox').selectOption('CoreOnly.slnx')
    await item('CoreOnly.slnx').waitFor()
    assert.equal(await item('App').count(), 0)
    await panel.getByRole('combobox').selectOption('')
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
    assert.deepEqual(errors, [])
  },
)
