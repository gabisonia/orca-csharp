import path from 'node:path'
import { lstatSync, watch } from 'node:fs'

// The SDK for a folder comes from the nearest global.json at or above it.
function watchSdkSelection(root, onChange) {
  const watchers = []
  for (let dir = path.dirname(root); ; dir = path.dirname(dir)) {
    try {
      const watcher = watch(dir, { persistent: false }, (_, name) => {
        if (name === 'global.json') onChange()
      })
      watcher.on('error', () => watcher.close())
      watchers.push(watcher)
    } catch {
      // A folder without read access cannot hold a global.json the SDK would read.
    }
    if (path.dirname(dir) === dir) break
  }
  return () => { for (const watcher of watchers) watcher.close() }
}
import { indexWorkspace } from './workspace.mjs'

export function workspaceIndex(root, onRestore, onSdkChange) {
  let index, knownSources, restoreTimer, activeRestores = 0
  const stopSdkWatch = onSdkChange ? watchSdkSelection(root, onSdkChange) : () => {}
  const sizes = new Map()
  const assets = new Set(), targets = new Set()
  function scheduleRestore() {
    clearTimeout(restoreTimer)
    if (activeRestores || !(assets.size || targets.size)) return
    restoreTimer = setTimeout(() => {
      const changes = { assets: [...assets], targets: [...targets] }
      assets.clear()
      targets.clear()
      onRestore?.(changes)
    }, 500)
  }
  const state = {
    generation: 0,
    membership: 0,
    beginRestore() {
      activeRestores++
      clearTimeout(restoreTimer)
    },
    endRestore(target) {
      activeRestores--
      if (target) targets.add(target)
      scheduleRestore()
    },
    owners: new Map(),
    invalidate(membership = false) {
      if (membership) {
        state.membership++
        state.owners.clear()
        knownSources = null
      }
      state.generation++
      sizes.clear()
      index = null
    },
    read(fresh = false) {
      if (!index || fresh) {
        if (fresh) sizes.clear()
        const pending = indexWorkspace(root).then(inventory => {
          if (index === pending) {
            // A forced inventory read can discover a new source before its watcher event arrives.
            if (knownSources && (inventory.files.length !== knownSources.size ||
                inventory.files.some(file => !knownSources.has(file)))) {
              state.membership++
              state.generation++
              state.owners.clear()
            }
            knownSources = new Set(inventory.files)
          }
          return { ...inventory, sizes }
        }).catch((error) => {
          if (index === pending) index = null
          throw error
        })
        index = pending
      }
      return index
    },
    close() {
      clearTimeout(restoreTimer)
      watcher?.close()
      stopSdkWatch()
    },
  }
  let watcher
  try {
    watcher = watch(root, { recursive: true, persistent: false }, (event, name) => {
      // NuGet updates one assets file per project. Reload once the writes settle.
      if (name && path.basename(name) === 'project.assets.json') {
        assets.add(path.resolve(root, name))
        scheduleRestore()
        return
      }
      if (name && /\.nuget\.g\.(props|targets)$/i.test(name)) return
      if (name && path.basename(name) === 'global.json') onSdkChange?.()
      if (name && /(?:^|[/\\])(?:\.git|\.orca|bin|obj|node_modules|packages)(?:[/\\]|$)/.test(name)) return
      const source = name && /\.csx?$/i.test(name)
      // Some watchers report a rewrite of an existing source file as a rename.
      if (source && knownSources?.has(path.normalize(name))) {
        let stillPresent = event === 'change'
        if (!stillPresent) {
          try { stillPresent = lstatSync(path.join(root, name), { throwIfNoEntry: false })?.isFile() }
          catch { /* Rebuild if the entry cannot be inspected. */ }
        }
        if (stillPresent) {
          sizes.delete(path.normalize(name))
          state.generation++
          return
        }
      }
      const projectChange = !name || /\.(?:csproj|slnx?|props|targets|projitems)$/i.test(name)
      if (projectChange || event === 'rename' || source)
        state.invalidate(
          projectChange || source || (event === 'rename' && !path.extname(name)),
        )
    })
    watcher.on('error', () => {
      watcher.close()
      watcher = null
      state.invalidate(true)
    })
  } catch {
    // When native watching is unavailable, rebuild on the next search session.
  }
  state.refreshIfUnwatched = () => {
    if (!watcher) state.invalidate(true)
  }
  return state
}

function fileRow(file) {
  return { path: file, name: path.basename(file), detail: path.dirname(file) }
}

function fileScore({ name, stem, full }, query) {
  if (name === query || stem === query) return 0
  if (name.startsWith(query)) return 1
  if (name.includes(query)) return 2
  if (full.includes(query)) return 3
  let i = 0
  for (const char of name) {
    if (query[i] === char && ++i === query.length) return 4
  }
  return -1
}

export function searchFiles(index, input) {
  const query = input.trim().toLowerCase().replaceAll('\\', '/')
  if (!query) return index.paths.slice(0, 100).sort((a, b) => a.length - b.length).map(fileRow)

  index.searchKeys ??= index.paths.map(file => {
    const full = file.toLowerCase().replaceAll('\\', '/')
    const name = path.posix.basename(full)
    return { file, full, name, stem: name.replace(/\.[^.]+$/, '') }
  })
  const previous = index.lastFileSearch
  const candidates = previous && query.startsWith(previous.query) ? previous.matches : index.searchKeys
  const matches = [], ranked = []
  for (const entry of candidates) {
    const score = fileScore(entry, query)
    if (score < 0) continue
    // Keep every match in inventory order so narrower queries retain ties and hidden results.
    matches.push(entry)
    ranked.push({ file: entry.file, score })
  }
  index.lastFileSearch = { query, matches }
  return ranked
    .sort((a, b) => a.score - b.score || a.file.length - b.file.length)
    .slice(0, 100)
    .map(({ file }) => fileRow(file))
}
