import { normalizeServerUrl } from './server-url'

/**
 * QR payload produced by `scripts/pult-pair.mjs` and the server:
 * `pult://pair?url=<encoded server origin>&code=<8 digits>`.
 * Returns the normalized server origin and the one-time code, or undefined
 * for anything else (upstream links, malformed codes, forbidden server URLs).
 */
export interface PultPairingPayload {
  readonly serverUrl: string
  readonly code: string
}

export function parsePultPairingPayload(raw: string): PultPairingPayload | undefined {
  const value = raw.trim()
  if (value.length === 0 || value.length > 2048) return undefined
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'pult:' || parsed.hostname !== 'pair') return undefined
  const server = parsed.searchParams.get('url')
  const code = parsed.searchParams.get('code')?.trim()
  if (server === null || code === undefined || !/^\d{8}$/.test(code)) return undefined
  if (parsed.searchParams.getAll('url').length !== 1 || parsed.searchParams.getAll('code').length !== 1) return undefined
  try {
    const serverUrl = normalizeServerUrl(server)
    return { serverUrl, code }
  } catch {
    return undefined
  }
}
