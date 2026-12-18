import { describe, expect, it } from 'vitest'
import { parsePultPairingPayload } from '../src/lib/pairing-payload'

describe('parsePultPairingPayload', () => {
  it('parses a desktop pairing QR for a LAN self-hosted server', () => {
    expect(parsePultPairingPayload('pult://pair?url=http%3A%2F%2F192.168.1.42%3A8080&code=01234567')).toEqual({
      serverUrl: 'http://192.168.1.42:8080',
      code: '01234567',
    })
  })

  it('accepts an HTTPS server and trims surrounding whitespace', () => {
    expect(parsePultPairingPayload('  pult://pair?url=https%3A%2F%2Fpult.example.com&code=87654321  ')).toEqual({
      serverUrl: 'https://pult.example.com',
      code: '87654321',
    })
  })

  it('rejects non-PULT, malformed or incomplete payloads', () => {
    expect(parsePultPairingPayload('https://example.com')).toBeUndefined()
    expect(parsePultPairingPayload('pult://other?url=http%3A%2F%2F192.168.1.42%3A8080&code=01234567')).toBeUndefined()
    expect(parsePultPairingPayload('pult://pair?url=http%3A%2F%2F192.168.1.42%3A8080&code=1234')).toBeUndefined()
    expect(parsePultPairingPayload('pult://pair?url=http%3A%2F%2F192.168.1.42%3A8080&code=0123456a')).toBeUndefined()
    expect(parsePultPairingPayload('pult://pair?url=http%3A%2F%2F192.168.1.42%3A8080')).toBeUndefined()
    expect(parsePultPairingPayload('')).toBeUndefined()
  })

  it('rejects unsafe or plain public-HTTP server URLs', () => {
    expect(parsePultPairingPayload('pult://pair?url=http%3A%2F%2Fexample.com&code=01234567')).toBeUndefined()
    expect(parsePultPairingPayload('pult://pair?url=https%3A%2F%2Fuser%3Apass%40example.com&code=01234567')).toBeUndefined()
    expect(parsePultPairingPayload('pult://pair?url=ftp%3A%2F%2Fexample.com&code=01234567')).toBeUndefined()
  })
})
