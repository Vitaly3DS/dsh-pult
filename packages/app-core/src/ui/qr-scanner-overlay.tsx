import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AlertCircle, QrCode, ScanLine, X } from 'lucide-react-native'
import { strings } from '../locales/i18n'
import { radius, spacing, type } from './theme'
import { useReduceMotion } from './use-reduce-motion'

const N = {
  amber: '#FFB23E',
  amberSoft: 'rgba(255,178,62,0.16)',
  amberLine: 'rgba(255,178,62,0.5)',
  bg: 'rgba(5,9,10,0.86)',
  text: '#F5F2EA',
  muted: '#B7C2C2',
  danger: '#FF9B8F',
  dangerBg: 'rgba(180,45,35,0.28)',
  dangerBorder: 'rgba(255,155,143,0.4)',
} as const

const FRAME = 252
const BEAM_TRAVEL = FRAME - 22

/**
 * Camera chrome laid over the live CameraView: dimmed bands, amber corner
 * brackets, an animated scan line and a readable instruction card.
 */
export function QrScannerOverlay({ error, onClose }: { error?: string; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  const reduceMotion = useReduceMotion()
  const beam = useRef(new Animated.Value(0)).current
  const pulse = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (reduceMotion) {
      beam.setValue(0.45)
      pulse.setValue(0.5)
      return
    }
    const beamLoop = Animated.loop(Animated.sequence([
      Animated.timing(beam, { toValue: 1, duration: 1650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.timing(beam, { toValue: 0, duration: 1650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
    ]))
    const pulseLoop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    beamLoop.start()
    pulseLoop.start()
    return () => { beamLoop.stop(); pulseLoop.stop() }
  }, [beam, pulse, reduceMotion])

  const translateY = beam.interpolate({ inputRange: [0, 1], outputRange: [10, BEAM_TRAVEL] })
  const cornerOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] })

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View pointerEvents="none" style={styles.topBand} />
      <View pointerEvents="none" style={styles.bottomBand} />

      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.topChip}>
          <ScanLine size={15} color={N.amber} strokeWidth={2.1} />
          <Text style={styles.topChipText}>ПУЛЬТ · QR</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.close}
          onPress={onClose}
          hitSlop={10}
          style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.65 }]}
        >
          <X size={20} color={N.text} strokeWidth={2.2} />
        </Pressable>
      </View>

      <View pointerEvents="none" style={styles.frameArea}>
        <View style={styles.frame}>
          <View style={[styles.frameInnerRing, { opacity: 0.55 }]} />
          <Animated.View style={[styles.beamGlow, { transform: [{ translateY }], opacity: cornerOpacity }]} />
          <Animated.View style={[styles.beam, { transform: [{ translateY }] }]} />
          <Animated.View style={[styles.corner, styles.tl, { opacity: cornerOpacity }]} />
          <Animated.View style={[styles.corner, styles.tr, { opacity: cornerOpacity }]} />
          <Animated.View style={[styles.corner, styles.bl, { opacity: cornerOpacity }]} />
          <Animated.View style={[styles.corner, styles.br, { opacity: cornerOpacity }]} />
        </View>
        <View style={styles.frameHintPill}>
          <QrCode size={13} color={N.amber} strokeWidth={2} />
          <Text style={styles.frameHintText}>держите код в рамке</Text>
        </View>
      </View>

      <View style={[styles.bottomCard, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}>
        <View style={styles.iconCircle}>
          <QrCode size={20} color={N.amber} strokeWidth={2.1} />
        </View>
        <Text style={styles.title} accessibilityRole="header">{strings.setup.pairScanTitle}</Text>
        <Text style={styles.hint}>{strings.setup.pairScanHint}</Text>
        {error !== undefined && (
          <View style={styles.errorBox} accessibilityRole="alert">
            <AlertCircle size={16} color={N.danger} strokeWidth={2.1} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.cancel}
          onPress={onClose}
          style={({ pressed }) => [styles.cancelButton, pressed && { opacity: 0.72 }]}
        >
          <Text style={styles.cancelText}>{strings.common.cancel}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const cornerSize = 30
const cornerWidth = 3.5

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  topBand: { position: 'absolute', left: 0, right: 0, top: 0, height: '26%', backgroundColor: 'rgba(5,9,10,0.74)' },
  bottomBand: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '37%', backgroundColor: 'rgba(5,9,10,0.82)' },
  topBar: {
    position: 'absolute', left: 0, right: 0, top: 0,
    paddingHorizontal: spacing.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  topChip: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: 'rgba(15,23,24,0.82)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  topChipText: { color: N.text, fontSize: 12, fontWeight: '800', letterSpacing: 0.9 },
  closeButton: {
    width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(15,23,24,0.82)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  frameArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 78 },
  frame: { width: FRAME, height: FRAME, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  frameInnerRing: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 30,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },
  beam: {
    position: 'absolute', top: 0, left: 16, right: 16, height: 2.5, borderRadius: 2,
    backgroundColor: N.amber,
    ...Platform.select({
      android: { elevation: 6 },
      default: { shadowColor: N.amber, shadowOpacity: 0.85, shadowRadius: 10 },
    }),
  },
  beamGlow: {
    position: 'absolute', top: -12, left: 16, right: 16, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(255,178,62,0.16)',
  },
  corner: { position: 'absolute', width: cornerSize, height: cornerSize, borderColor: N.amber },
  tl: { top: 0, left: 0, borderTopWidth: cornerWidth, borderLeftWidth: cornerWidth, borderTopLeftRadius: 16 },
  tr: { top: 0, right: 0, borderTopWidth: cornerWidth, borderRightWidth: cornerWidth, borderTopRightRadius: 16 },
  bl: { bottom: 0, left: 0, borderBottomWidth: cornerWidth, borderLeftWidth: cornerWidth, borderBottomLeftRadius: 16 },
  br: { bottom: 0, right: 0, borderBottomWidth: cornerWidth, borderRightWidth: cornerWidth, borderBottomRightRadius: 16 },
  frameHintPill: {
    marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill,
    backgroundColor: 'rgba(7,11,12,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
  },
  frameHintText: { color: N.muted, fontSize: 12, fontWeight: '600' },
  bottomCard: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    backgroundColor: N.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: spacing.lg, paddingTop: spacing.lg,
    alignItems: 'center', gap: 8,
  },
  iconCircle: {
    width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
    backgroundColor: N.amberSoft, borderWidth: 1, borderColor: N.amberLine, marginBottom: 2,
  },
  title: { ...type.heading, color: N.text, fontSize: 19, textAlign: 'center' },
  hint: { ...type.small, color: N.muted, fontSize: 13.5, lineHeight: 20, textAlign: 'center', maxWidth: 340 },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: N.dangerBg, borderWidth: 1, borderColor: N.dangerBorder,
    borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginTop: 2,
  },
  errorText: { color: N.danger, fontSize: 13, lineHeight: 18, fontWeight: '600', flexShrink: 1 },
  cancelButton: {
    alignSelf: 'stretch', minHeight: 50, borderRadius: 16, marginTop: 6,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
  },
  cancelText: { color: N.text, fontSize: 15.5, fontWeight: '700' },
})
