import path from 'node:path'
import { watch } from 'node:fs'
import { indexWorkspace } from './workspace.mjs'

export function workspaceIndex(root, onRestore) {
  let index, restoreTimer, activeRestores = 0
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
      }
      state.generation++
      index = null
    },
    read(fresh = false) {
      if (!index || fresh) {
        const pending = indexWorkspace(root).catch((error) => {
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
      if (name && /(?:^|[/\\])(?:\.git|\.orca|bin|obj|node_modules|packages)(?:[/\\]|$)/.test(name)) return
      const projectChange = !name || /\.(?:csproj|slnx?|props|targets|projitems)$/i.test(name)
      if (projectChange || event === 'rename' || /\.csx?$/i.test(name))
        state.invalidate(
          projectChange || (event === 'rename' && (!path.extname(name) || /\.csx?$/i.test(name))),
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

export function searchFiles(index, input) {
  const query = input.trim().toLowerCase().replaceAll('\\', '/')
  const ranked = []
  for (const file of index.paths) {
    const full = file.toLowerCase().replaceAll('\\', '/')
    const name = path.posix.basename(full)
    let score
    if (!query) score = 0
    else if (name === query || name.replace(/\.[^.]+$/, '') === query) score = 0
    else if (name.startsWith(query)) score = 1
    else if (name.includes(query)) score = 2
    else if (full.includes(query)) score = 3
    else {
      let i = 0
      for (const char of name) if (query[i] === char) i++
      if (i !== query.length) continue
      score = 4
    }
    ranked.push({ file, score })
    if (!query && ranked.length === 100) break
  }
  return ranked
    .sort((a, b) => a.score - b.score || a.file.length - b.file.length)
    .slice(0, 100)
    .map(({ file }) => ({ path: file, name: path.basename(file), detail: path.dirname(file) }))
}
