export type PultRoute = 'LAN' | 'P2P' | 'TURN' | 'RELAY'

/** Maps an inherited connection mode to the active segment of the ПУЛЬТ route bar. */
export function pultRouteFor(mode: string | undefined, sameLinkIpv6 = false): PultRoute | undefined {
  if (mode === 'P2P' && sameLinkIpv6) return 'LAN'
  if (mode === 'P2P' || mode === 'WebRTC') return 'P2P'
  if (mode === 'TURN') return 'TURN'
  if (mode === 'Relay') return 'RELAY'
  return undefined
}
