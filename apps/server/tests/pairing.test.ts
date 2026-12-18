import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createRemoteServer } from '../src/server.js'

const account = 'owner@example.com'
const password = 'local-test-password'
let app: ReturnType<typeof createRemoteServer>
let dir: string
let base: string

async function api(path: string, method = 'GET', body?: unknown, token?: string) {
  const response = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  return { status: response.status, data: await response.json() as Record<string, any> }
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'pult-pairing-test-'))
  app = createRemoteServer({ account, password, dataFile: join(dir, 'state.json'), publicUrl: 'http://localhost:8080' })
  app.server.listen(0, '127.0.0.1')
  await once(app.server, 'listening')
  base = `http://127.0.0.1:${(app.server.address() as { port: number }).port}`
})

afterEach(async () => {
  await app.close()
  rmSync(dir, { recursive: true, force: true })
})

describe('QR onboarding pairing codes', () => {
  it('requires an account token to issue a code', async () => {
    const result = await api('/pairing/code', 'POST', {})
    expect(result.status).toBe(401)
    expect(result.data.account).toBeUndefined()
  })

  it('issues an 8-digit one-time code and exchanges it for an account session', async () => {
    const login = await api('/auth/login', 'POST', { email: account, password })
    expect(login.status).toBe(200)

    const issued = await api('/pairing/code', 'POST', {}, login.data.token)
    expect(issued.status).toBe(200)
    expect(issued.data.code).toMatch(/^\d{8}$/)
    expect(issued.data.serverUrl).toBe('http://localhost:8080')
    expect(issued.data.ttlSeconds).toBe(300)
    expect(issued.data.expiresAt).toBeGreaterThan(Date.now() + 4 * 60_000)
    expect(issued.data.payload).toBe(`pult://pair?url=${encodeURIComponent('http://localhost:8080')}&code=${issued.data.code}`)

    const wrong = await api('/auth/pair', 'POST', { code: '00000000' === issued.data.code ? '00000001' : '00000000' })
    expect(wrong.status).toBe(401)
    expect(wrong.data.error.code).toBe('PAIRING_CODE_INVALID')

    const paired = await api('/auth/pair', 'POST', { code: issued.data.code })
    expect(paired.status).toBe(200)
    expect(paired.data.account).toBe(account)
    expect(typeof paired.data.token).toBe('string')
    expect(paired.data.token.length).toBeGreaterThan(16)

    const me = await api('/auth/me', 'GET', undefined, paired.data.token)
    expect(me.status).toBe(200)
    expect(me.data.account).toBe(account)

    // One-time: the same QR code cannot be replayed.
    const replay = await api('/auth/pair', 'POST', { code: issued.data.code })
    expect(replay.status).toBe(401)
    expect(replay.data.error.code).toBe('PAIRING_CODE_INVALID')
  })

  it('rejects malformed codes without consuming a valid code', async () => {
    const login = await api('/auth/login', 'POST', { email: account, password })
    const issued = await api('/pairing/code', 'POST', {}, login.data.token)
    expect(issued.status).toBe(200)

    const malformed = await api('/auth/pair', 'POST', { code: '12ab' })
    expect(malformed.status).toBe(400)

    const paired = await api('/auth/pair', 'POST', { code: issued.data.code })
    expect(paired.status).toBe(200)
  })

  it('lets a paired token register a client device', async () => {
    const login = await api('/auth/login', 'POST', { email: account, password })
    const issued = await api('/pairing/code', 'POST', {}, login.data.token)
    const paired = await api('/auth/pair', 'POST', { code: issued.data.code })
    const registered = await api('/devices/register', 'POST', {
      v: 1,
      device: {
        deviceId: '11111111-1111-4111-8111-111111111111',
        name: 'paired phone',
        role: 'client',
        platform: 'android',
        identityKey: 'A'.repeat(43),
        clientVersion: '0.6.13',
      },
    }, paired.data.token)
    expect(registered.status).toBe(200)
    expect(registered.data.accessToken).toBeTruthy()
  })
})
