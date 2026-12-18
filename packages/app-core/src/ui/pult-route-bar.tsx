import { StyleSheet, Text, View } from 'react-native'
import { hexToRgba, type ThemeColors } from './theme'
import { useTheme } from './theme-context'
import { useThemedStyles } from './use-themed-styles'
import { monoFontFamily } from './platform-style'
import type { PultRoute } from './pult-route'

export { pultRouteFor, type PultRoute } from './pult-route'

const ROUTES: readonly PultRoute[] = ['LAN', 'P2P', 'TURN', 'RELAY']

/**
 * Four-segment route bus from design/mockup.html (`LAN · P2P · TURN · RELAY`).
 * Exactly one segment is highlighted when a connection mode is known; labels are
 * technical protocol names and stay Latin in every locale.
 */
export function PultRouteBar({ active, label }: { active?: PultRoute; label?: string }) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  return (
    <View
      style={styles.bus}
      accessible
      accessibilityRole="text"
      accessibilityLabel={label === undefined ? active : `${label}: ${active ?? '—'}`}
    >
      {ROUTES.map(route => {
        const selected = route === active
        return (
          <View key={route} style={[styles.segment, selected && { backgroundColor: hexToRgba(colors.primary, 0.12), borderColor: hexToRgba(colors.primary, 0.34) }]}>
            <Text style={[styles.label, selected && { color: colors.primary, fontWeight: '700' }]}>{route}</Text>
          </View>
        )
      })}
    </View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    bus: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      padding: 10,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    segment: {
      flex: 1,
      height: 34,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    label: {
      fontFamily: monoFontFamily,
      fontSize: 10.5,
      lineHeight: 14,
      letterSpacing: 0.6,
      fontWeight: '600',
      color: colors.muted,
    },
  })
}
