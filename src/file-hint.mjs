// Orca gives the editor text without a path. This fingerprint ranks suggestions
// even in frames without Web Crypto. The user confirms the actual file.
export function fileHint(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  let hash = 2166136261
  let lines = 1
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i)
    hash = Math.imul(hash ^ code, 16777619)
    if (code === 10) lines++
  }
  return { hash: (hash >>> 0).toString(16), bytes: new TextEncoder().encode(normalized).length, lines }
}
