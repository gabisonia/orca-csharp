import { sha256 } from '@noble/hashes/sha2'
import { bytesToHex } from '@noble/hashes/utils'

// Orca supplies the buffer without its path. Compare the entire normalized content
// so a saved file can be identified across BOM and line-ending transformations.
export function fileHint(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const bytes = new TextEncoder().encode(normalized)
  let lines = 1
  for (let i = 0; i < normalized.length; i++) if (normalized.charCodeAt(i) === 10) lines++
  return { hash: bytesToHex(sha256(bytes)), bytes: bytes.length, lines }
}
