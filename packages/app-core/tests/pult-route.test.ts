import { describe, expect, it } from 'vitest'
import { pultRouteFor } from '../src/ui/pult-route'

describe('ПУЛЬТ route bar mapping', () => {
  it('maps inherited connection modes to exactly one active route segment', () => {
    expect(pultRouteFor('P2P', true)).toBe('LAN')
    expect(pultRouteFor('P2P', false)).toBe('P2P')
    expect(pultRouteFor('WebRTC')).toBe('P2P')
    expect(pultRouteFor('TURN')).toBe('TURN')
    expect(pultRouteFor('Relay')).toBe('RELAY')
    expect(pultRouteFor('Disconnected')).toBeUndefined()
    expect(pultRouteFor(undefined)).toBeUndefined()
  })
})
