import { networkInterfaces } from 'node:os'
import { createSocket } from 'node:dgram'

/**
 * Host-side helper for the ПУЛЬТ phone sign-in QR. It talks to the same
 * self-hosted server the host uses, exchanges the owner's account/password for
 * a short-lived one-time pairing code, and builds a `pult://pair` payload for
 * the address the PHONE can actually reach. Credentials and account tokens are
 * never logged or returned to the browser; only the payload/code are returned.
 */
export interface PultPairingCode {
  code: string
  expiresAt: number
  ttlSeconds: number
  serverUrl: string
  phoneUrl: string
  payload: string
}

export class PultPairingError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message)
    this.name = 'PultPairingError'
  }
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return host === 'localhost' || host === '::1' || host === '0:0:0:0:0:0:0:1' || host.startsWith('127.')
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (isLoopbackHost(host)) return true
  if (host === '0.0.0.0') return false
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4 !== null) {
    const a = Number(v4[1]); const b = Number(v4[2])
    return a === 10
      || a === 127
      || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168)
      || (a === 100 && b >= 64 && b <= 127)
      || (a === 169 && b === 254)
  }
  if (host.endsWith('.local') || host.endsWith('.lan') || host.endsWith('.home.arpa')) return true
  if (host.includes(':')) return host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')
  return false
}

function normalizePhoneUrl(raw: string): string {
  let parsed: URL
  try {
    parsed = new URL(raw.trim())
  } catch {
    throw new PultPairingError('PHONE_URL_INVALID', 'The phone server address is not a valid URL.')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new PultPairingError('PHONE_URL_INVALID', 'The phone server address must use http:// or https://.')
  }
  if (parsed.username.length > 0 || parsed.password.length > 0 || parsed.search.length > 0 || parsed.hash.length > 0) {
    throw new PultPairingError('PHONE_URL_INVALID', 'The phone server address must not contain credentials, query or fragment.')
  }
  if (parsed.pathname !== '/' && parsed.pathname !== '') {
    throw new PultPairingError('PHONE_URL_INVALID', 'The phone server address must be an origin without a path.')
  }
  if (parsed.protocol === 'http:' && !isPrivateHost(parsed.hostname)) {
    throw new PultPairingError('PHONE_URL_INSECURE', 'Plain HTTP is allowed only for local/private network addresses; use HTTPS for the internet.')
  }
  return parsed.origin
}

/**
 * Choose an address the phone can reach when the host connects to loopback.
 * The host plugin runs on the computer that serves the project, so its LAN
 * IPv4 is the natural default for the home Wi-Fi case; HTTPS URLs are kept.
 */
export function suggestPhoneUrl(serverUrl: string): string | undefined {
  let parsed: URL
  try {
    parsed = new URL(serverUrl)
  } catch {
    return undefined
  }
  if (!isLoopbackHost(parsed.hostname)) return normalizePhoneUrl(parsed.origin)
  const candidates: string[] = []
  for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue
      const ip = address.address
      const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
      if (m === null) continue
      const a = Number(m[1]); const b = Number(m[2])
      const privateLan = a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
      if (privateLan) candidates.push(ip)
    }
  }
  if (candidates.length === 0) return undefined
  candidates.sort((left, right) => Number(right.startsWith('192.168.')) - Number(left.startsWith('192.168.')))
  const next = new URL(parsed.origin)
  next.hostname = candidates[0]!
  return next.origin
}

/**
 * Prefer the IPv4 address the OS would use for outbound traffic (the real
 * Wi-Fi/Ethernet adapter) over virtual adapters returned by networkInterfaces.
 * UDP connect does not send a packet; it only asks the routing table.
 */
async function defaultOutboundIpv4(): Promise<string | undefined> {
  return new Promise(resolve => {
    let settled = false
    const finish = (value: string | undefined): void => {
      if (settled) return
      settled = true
      try { socket.close() } catch { /* already closed */ }
      resolve(value)
    }
    const socket = createSocket('udp4')
    const timer = setTimeout(() => finish(undefined), 800)
    timer.unref?.()
    socket.once('error', () => finish(undefined))
    try {
      socket.connect(53, '8.8.8.8', () => {
        const address = socket.address().address
        finish(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(address) && isPrivateHost(address) ? address : undefined)
      })
    } catch {
      finish(undefined)
    }
  })
}

export async function suggestPhoneUrlAsync(serverUrl: string): Promise<string | undefined> {
  let parsed: URL
  try {
    parsed = new URL(serverUrl)
  } catch {
    return undefined
  }
  if (!isLoopbackHost(parsed.hostname)) return normalizePhoneUrl(parsed.origin)
  const outbound = await defaultOutboundIpv4()
  if (outbound !== undefined) {
    const next = new URL(parsed.origin)
    next.hostname = outbound
    return next.origin
  }
  return suggestPhoneUrl(serverUrl)
}

export async function createPultPairingCode(input: {
  serverUrl: string
  account: string
  password: string
  phoneUrl?: string
}, fetchImpl: typeof fetch = fetch): Promise<PultPairingCode> {
  const serverUrl = normalizePhoneUrl(input.serverUrl)
  const account = input.account.trim()
  const password = input.password
  if (account.length === 0 || password.length === 0) {
    throw new PultPairingError('INVALID_MESSAGE', 'Server login and password are required.')
  }
  if (account.length > 254 || password.length > 1024) {
    throw new PultPairingError('INVALID_MESSAGE', 'Server login or password is too long.')
  }
  const phoneUrl = input.phoneUrl === undefined || input.phoneUrl.trim() === ''
    ? await suggestPhoneUrlAsync(serverUrl)
    : normalizePhoneUrl(input.phoneUrl)
  if (phoneUrl === undefined) {
    throw new PultPairingError('PHONE_URL_REQUIRED', 'Enter the server address that the phone can reach.')
  }
  const request = async (path: string, init: RequestInit): Promise<{ response: Response; data: unknown }> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15_000)
    try {
      const response = await fetchImpl(serverUrl + path, { ...init, signal: controller.signal })
      const data: unknown = await response.json().catch(() => ({}))
      return { response, data }
    } catch {
      throw new PultPairingError('SERVER_UNREACHABLE', 'The ПУЛЬТ server is unreachable from this computer.')
    } finally {
      clearTimeout(timer)
    }
  }
  const login = await request('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: account, password }),
  })
  if (!login.response.ok) {
    throw new PultPairingError('LOGIN_FAILED', 'Server login failed; check the server login and password.')
  }
  const token = (login.data as { token?: unknown } | null)?.token
  if (typeof token !== 'string' || token.length < 16) {
    throw new PultPairingError('LOGIN_FAILED', 'The server did not return a login session.')
  }
  const pairing = await request('/api/v1/pairing/code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: '{}',
  })
  if (!pairing.response.ok) {
    throw new PultPairingError('PAIRING_FAILED', 'The server could not create a phone pairing code.')
  }
  const data = pairing.data as { code?: unknown; expiresAt?: unknown; ttlSeconds?: unknown } | null
  const code = data?.code
  if (typeof code !== 'string' || !/^\d{8}$/.test(code)) {
    throw new PultPairingError('PAIRING_FAILED', 'The server returned an invalid pairing code.')
  }
  const expiresAt = typeof data?.expiresAt === 'number' && Number.isFinite(data.expiresAt)
    ? data.expiresAt
    : Date.now() + 5 * 60_000
  const ttlSeconds = typeof data?.ttlSeconds === 'number' && Number.isFinite(data.ttlSeconds)
    ? data.ttlSeconds
    : Math.max(1, Math.round((expiresAt - Date.now()) / 1000))
  const payload = `pult://pair?url=${encodeURIComponent(phoneUrl)}&code=${code}`
  return { code, expiresAt, ttlSeconds, serverUrl, phoneUrl, payload }
}
