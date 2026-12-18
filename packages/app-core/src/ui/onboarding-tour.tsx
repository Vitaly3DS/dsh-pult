import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Folder,
  Laptop,
  MessageSquare,
  QrCode,
  Radio,
  ScanLine,
  Sparkles,
  Wifi,
} from 'lucide-react-native'
import { strings } from '../locales/i18n'
import { useOnboarding } from './use-onboarding'
import { useReduceMotion } from './use-reduce-motion'

/** Fixed ПУЛЬТ "night console" palette: one brand moment, readable in any system theme. */
const N = {
  bg: '#070B0C',
  panel: '#0F1718',
  panelRaised: '#152023',
  panelSoft: '#101A1B',
  border: '#253538',
  borderSoft: 'rgba(255,255,255,0.08)',
  amber: '#FFB23E',
  amberBright: '#FFD18A',
  amberSoft: 'rgba(255,178,62,0.14)',
  amberLine: 'rgba(255,178,62,0.35)',
  teal: '#2ED3B7',
  tealSoft: 'rgba(46,211,183,0.14)',
  green: '#3DD68C',
  text: '#F5F2EA',
  muted: '#9AA9AA',
  dim: '#5C6E70',
  inkOnAmber: '#1D1405',
  white: '#FFFFFF',
  qrDark: '#0D1213',
} as const

function tapTick(): void {
  void Haptics.selectionAsync().catch(() => undefined)
}

function Floating({ children, reduceMotion, distance = 6, duration = 2600, delay = 0, style }: {
  children: ReactNode
  reduceMotion: boolean
  distance?: number
  duration?: number
  delay?: number
  style?: object
}) {
  const motion = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduceMotion) {
      motion.setValue(0.5)
      return
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(motion, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(motion, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [motion, reduceMotion, duration, delay])
  return (
    <Animated.View style={[style, { transform: [{ translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [distance, -distance] }) }] }]}>
      {children}
    </Animated.View>
  )
}

function PulseHalo({ reduceMotion, size = 240, color = N.amberSoft, duration = 2200, style }: {
  reduceMotion: boolean
  size?: number
  color?: string
  duration?: number
  style?: object
}) {
  const pulse = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(0.4)
      return
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [pulse, reduceMotion, duration])
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.halo,
        style,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: pulse.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.55, 0.4, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1.08] }) }],
        },
      ]}
    />
  )
}

/* ── Step 1: phone in 3D with a live chat ─────────────────────────────── */

function PhoneChatMock({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <View style={styles.stage}>
      <PulseHalo reduceMotion={reduceMotion} size={258} style={{ top: 16 }} />
      <PulseHalo reduceMotion={reduceMotion} size={210} color={N.tealSoft} duration={2800} style={{ top: 40, left: 42 }} />
      <View style={[styles.orbit, { width: 286, height: 286, borderRadius: 143, top: 2 }]} />
      <Floating reduceMotion={reduceMotion} distance={7} duration={3000} style={styles.phoneFloat}>
        <View style={styles.phone3d}>
          <View style={styles.phoneNotch} />
          <View style={styles.phoneTopRow}>
            <View style={styles.brandDot} />
            <Text style={styles.phoneBrand}>ПУЛЬТ</Text>
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>online</Text>
            </View>
          </View>
          <View style={styles.phoneRule} />
          <View style={[styles.bubble, styles.bubbleUser]}>
            <Text style={styles.bubbleText}>Проверь сборку GoPdf</Text>
          </View>
          <View style={[styles.bubble, styles.bubbleAgent]}>
            <View style={styles.agentAvatar}>
              <Sparkles size={12} color={N.amber} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.bubbleAgentName}>ПУЛЬТ · агент</Text>
              <View style={[styles.skeletonLine, { width: '88%' }]} />
              <View style={[styles.skeletonLine, { width: '66%' }]} />
            </View>
          </View>
          <View style={styles.toolCard}>
            <View style={styles.toolIcon}>
              <ScanLine size={13} color={N.teal} />
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={styles.toolTitle}>bash · build</Text>
              <View style={[styles.skeletonLine, { width: '52%', backgroundColor: 'rgba(46,211,183,0.24)' }]} />
            </View>
            <Check size={14} color={N.green} />
          </View>
          <View style={styles.composerMock}>
            <Text style={styles.composerPlaceholder}>Сообщение…</Text>
            <View style={styles.composerSend}>
              <ChevronRight size={14} color={N.inkOnAmber} />
            </View>
          </View>
        </View>
      </Floating>
      <Floating reduceMotion={reduceMotion} distance={5} duration={2700} delay={300} style={styles.floatBadgeTop}>
        <View style={styles.glassBadge}>
          <Laptop size={14} color={N.amber} />
          <Text style={styles.glassBadgeText}>DSH · ПК</Text>
          <View style={styles.statusDot} />
        </View>
      </Floating>
      <Floating reduceMotion={reduceMotion} distance={6} duration={2400} delay={700} style={styles.floatBadgeBottom}>
        <View style={styles.glassBadge}>
          <Radio size={14} color={N.teal} />
          <Text style={styles.glassBadgeText}>Агент работает</Text>
        </View>
      </Floating>
    </View>
  )
}

/* ── Step 2: PC monitor with a one-time QR and terminal pill ─────────── */

function qrMatrix(): boolean[] {
  // Deterministic decorative 7×7 pattern with real finder corners.
  const seed = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0]
  return seed.map(Boolean)
}

function QrTile({ size = 112 }: { size?: number }) {
  const cells = qrMatrix()
  const cell = (size - 20) / 7
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: N.white, padding: 10, justifyContent: 'space-between' }}>
      {Array.from({ length: 7 }).map((_, row) => (
        <View key={row} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({ length: 7 }).map((__, col) => (
            <View
              key={col}
              style={{
                width: cell - 1.5,
                height: cell - 1.5,
                borderRadius: 2,
                backgroundColor: cells[row * 7 + col] ? N.qrDark : 'transparent',
              }}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

function PcQrMock({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <View style={styles.stage}>
      <PulseHalo reduceMotion={reduceMotion} size={240} style={{ top: 24 }} />
      <Floating reduceMotion={reduceMotion} distance={6} duration={2900} style={styles.monitorFloat}>
        <View style={styles.monitor3d}>
          <View style={styles.monitorTopBar}>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              <View style={[styles.windowDot, { backgroundColor: '#FF6B6B' }]} />
              <View style={[styles.windowDot, { backgroundColor: N.amber }]} />
              <View style={[styles.windowDot, { backgroundColor: N.green }]} />
            </View>
            <Text style={styles.monitorTitle}>ПУЛЬТ · подключение</Text>
            <View style={{ width: 28 }} />
          </View>
          <View style={styles.monitorBody}>
            <View style={{ flex: 1, gap: 10 }}>
              <View style={styles.amberKicker}>
                <View style={styles.amberKickerDot} />
                <Text style={styles.amberKickerText}>QR ДЛЯ ВХОДА</Text>
              </View>
              <Text style={styles.monitorHeadline}>Наведите камеру{'\n'}на код с экрана</Text>
              <View style={styles.terminalPill}>
                <Text style={styles.terminalPrompt}>›</Text>
                <Text style={styles.terminalText} numberOfLines={1}>PULT-QR</Text>
              </View>
              <Text style={styles.monitorHint}>Одноразовый код · 5 минут</Text>
            </View>
            <View style={styles.qrPad}>
              <QrTile size={112} />
              <View style={styles.qrPadGlow} />
            </View>
          </View>
          <View style={styles.monitorStandNeck} />
        </View>
      </Floating>
      <View style={styles.monitorBase} />
      <Floating reduceMotion={reduceMotion} distance={5} duration={2500} delay={500} style={styles.qrFloatChip}>
        <View style={styles.glassBadge}>
          <QrCode size={14} color={N.amber} />
          <Text style={styles.glassBadgeText}>PULT-QR.cmd</Text>
        </View>
      </Floating>
    </View>
  )
}

/* ── Step 3: viewfinder with moving scan beam ─────────────────────────── */

function ScannerMock({ reduceMotion }: { reduceMotion: boolean }) {
  const beam = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduceMotion) {
      beam.setValue(0.45)
      return
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(beam, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.timing(beam, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [beam, reduceMotion])
  const translateY = beam.interpolate({ inputRange: [0, 1], outputRange: [0, 164] })
  return (
    <View style={styles.stage}>
      <PulseHalo reduceMotion={reduceMotion} size={244} style={{ top: 18 }} />
      <View style={styles.scannerShell}>
        <View style={styles.scannerFeed}>
          <View style={styles.scannerFeedGlow} />
          <Floating reduceMotion={reduceMotion} distance={3} duration={3200} style={{ alignItems: 'center', justifyContent: 'center' }}>
            <QrTile size={128} />
          </Floating>
          <Animated.View style={[styles.scanBeam, { transform: [{ translateY }] }]} />
          <View style={[styles.corner, styles.cornerTl]} />
          <View style={[styles.corner, styles.cornerTr]} />
          <View style={[styles.corner, styles.cornerBl]} />
          <View style={[styles.corner, styles.cornerBr]} />
        </View>
        <View style={styles.scanFooter}>
          <View style={styles.scanFooterDot} />
          <Text style={styles.scanFooterText}>Сканирование QR…</Text>
        </View>
      </View>
      <Floating reduceMotion={reduceMotion} distance={5} duration={2400} delay={400} style={styles.scanBadge}>
        <View style={styles.glassBadge}>
          <Wifi size={14} color={N.green} />
          <Text style={styles.glassBadgeText}>Без пароля</Text>
        </View>
      </Floating>
    </View>
  )
}

/* ── Step 4: workspace cards and online host pill ─────────────────────── */

function WorkspacesMock({ reduceMotion }: { reduceMotion: boolean }) {
  const rows = [
    { name: 'homeless-protocol', count: 1, tint: N.dim },
    { name: 'gopdf', count: 0, tint: N.dim },
    { name: 'DSH', count: 20, tint: N.amber, active: true },
    { name: 'All scripts', count: 16, tint: N.dim },
  ]
  return (
    <View style={styles.stage}>
      <PulseHalo reduceMotion={reduceMotion} size={240} style={{ top: 22 }} />
      <Floating reduceMotion={reduceMotion} distance={6} duration={2800} style={styles.wsFloat}>
        <View style={styles.wsPanel}>
          <View style={styles.wsHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Image source={require('../../assets/pult-mark.png')} style={{ width: 24, height: 24 }} resizeMode="contain" />
              <Text style={styles.wsBrand}>ПУЛЬТ</Text>
            </View>
            <View style={styles.wsHeaderDots}>
              <View style={styles.wsHeaderDot} />
              <View style={styles.wsHeaderDot} />
            </View>
          </View>
          <View style={styles.wsSearch}>
            <View style={styles.wsSearchDot} />
            <Text style={styles.wsSearchText}>Рабочие области</Text>
          </View>
          {rows.map(row => (
            <View key={row.name} style={[styles.wsRow, row.active && styles.wsRowActive]}>
              <Folder size={15} color={row.active ? N.amber : N.dim} strokeWidth={1.9} />
              <Text style={[styles.wsRowText, row.active && { color: N.text, fontWeight: '600' }]} numberOfLines={1}>{row.name}</Text>
              {row.active ? (
                <View style={styles.wsCountActive}><Text style={styles.wsCountActiveText}>{row.count}</Text></View>
              ) : (
                <Text style={styles.wsCount}>{row.count || ''}</Text>
              )}
            </View>
          ))}
          <View style={styles.wsFooter}>
            <Laptop size={14} color={N.amber} />
            <View style={{ flex: 1 }}>
              <Text style={styles.wsHostName}>ПУЛЬТ Host</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={styles.wsOnlineDot} />
                <Text style={styles.wsHostStatus}>В сети</Text>
              </View>
            </View>
            <ChevronRight size={15} color={N.muted} />
          </View>
        </View>
      </Floating>
      <Floating reduceMotion={reduceMotion} distance={5} duration={2500} delay={450} style={styles.wsTapBadge}>
        <View style={styles.glassBadge}>
          <MessageSquare size={13} color={N.amber} />
          <Text style={styles.glassBadgeText}>Нажмите на DSH</Text>
        </View>
      </Floating>
    </View>
  )
}

export function OnboardingTour({ visible, onSkip, onFinish }: {
  visible: boolean
  onSkip: () => void
  onFinish: () => void
}) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const reduceMotion = useReduceMotion()
  const [step, setStep] = useState(0)
  const transition = useRef(new Animated.Value(1)).current
  const compact = height < 720
  const steps = [strings.onboarding.steps.one, strings.onboarding.steps.two, strings.onboarding.steps.three, strings.onboarding.steps.four]
  const current = steps[step] ?? steps[0]!

  useEffect(() => {
    if (!visible) return
    setStep(0)
    transition.setValue(1)
  }, [visible, transition])

  const animateTo = useCallback((next: number) => {
    if (next < 0 || next > steps.length - 1 || next === step) return
    tapTick()
    if (reduceMotion) {
      setStep(next)
      transition.setValue(1)
      return
    }
    Animated.timing(transition, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      setStep(next)
      transition.setValue(0)
      Animated.timing(transition, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
    })
  }, [reduceMotion, step, steps.length, transition])

  const finish = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
    onFinish()
  }, [onFinish])

  const skip = useCallback(() => {
    tapTick()
    onSkip()
  }, [onSkip])

  const isLast = step === steps.length - 1
  const Stage: ComponentType<{ reduceMotion: boolean }> = [PhoneChatMock, PcQrMock, ScannerMock, WorkspacesMock][step] ?? PhoneChatMock

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={skip} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.root} accessibilityViewIsModal>
        <View pointerEvents="none" style={styles.ambientTop} />
        <View pointerEvents="none" style={styles.ambientBottom} />
        <View style={[styles.safe, { paddingTop: Math.max(insets.top, 14), paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <Image source={require('../../assets/pult-mark.png')} style={styles.brandMark} resizeMode="contain" accessible={false} />
              <Text style={styles.brandName}>ПУЛЬТ</Text>
              <View style={styles.badgePill}>
                <Text style={styles.badgePillText}>{strings.onboarding.tourBadge}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.onboarding.skip}
              onPress={skip}
              hitSlop={12}
              style={({ pressed }) => [styles.skipButton, pressed && { opacity: 0.55 }]}
            >
              <Text style={styles.skipText}>{strings.onboarding.skip}</Text>
            </Pressable>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.card}>
              <View style={styles.progressRow}>
                {steps.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.progressSegment,
                      index === step && styles.progressSegmentActive,
                      index < step && styles.progressSegmentDone,
                    ]}
                  />
                ))}
              </View>

              <Animated.View
                style={{
                  opacity: transition,
                  transform: [{ translateY: transition.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
                }}
              >
                <View style={[styles.stageWrap, compact && { height: 230 }]}>
                  <Stage reduceMotion={reduceMotion} />
                </View>

                <View style={styles.copy}>
                  <Text style={styles.eyebrow}>{strings.onboarding.stepPrefix} {step + 1} / {steps.length}</Text>
                  <Text style={styles.title} accessibilityRole="header">{current.title}</Text>
                  <Text style={styles.body}>{current.body}</Text>
                </View>
              </Animated.View>

              <View style={styles.actions}>
                {step > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={strings.onboarding.back}
                    onPress={() => animateTo(step - 1)}
                    style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
                  >
                    <ArrowLeft size={18} color={N.muted} strokeWidth={2} />
                    <Text style={styles.backText}>{strings.onboarding.back}</Text>
                  </Pressable>
                ) : <View style={{ width: 82 }} />}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isLast ? strings.onboarding.start : strings.onboarding.next}
                  onPress={() => {
                    if (isLast) finish()
                    else animateTo(step + 1)
                  }}
                  style={({ pressed }) => [styles.nextButton, pressed && { opacity: 0.86, transform: [{ scale: 0.985 }] }]}
                >
                  <Text style={styles.nextText}>{isLast ? strings.onboarding.start : strings.onboarding.next}</Text>
                  <View style={styles.nextIconCircle}>
                    {isLast ? <Check size={17} color={N.inkOnAmber} strokeWidth={2.8} /> : <ChevronRight size={17} color={N.inkOnAmber} strokeWidth={2.8} />}
                  </View>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

/**
 * Mount once at the app root: opens the welcome tour on the first connected
 * home screen and whenever «Как пользоваться ПУЛЬТ» requests a replay.
 */
export function OnboardingTourHost({ active, connected }: { active: boolean; connected: boolean }) {
  const onboarding = useOnboarding()
  const [visible, setVisible] = useState(false)
  const autoOpened = useRef(false)
  const lastReplay = useRef(onboarding.replayToken)

  useEffect(() => {
    if (!onboarding.ready || !active || autoOpened.current) return
    if (onboarding.state.welcomeTourSeen) return
    autoOpened.current = true
    setVisible(true)
  }, [active, onboarding.ready, onboarding.state.welcomeTourSeen])

  useEffect(() => {
    if (onboarding.replayToken === lastReplay.current) return
    lastReplay.current = onboarding.replayToken
    if (connected) setVisible(true)
  }, [connected, onboarding.replayToken])

  const finish = useCallback(() => {
    setVisible(false)
    if (!onboarding.state.welcomeTourSeen) void onboarding.markSeen('welcomeTourSeen')
  }, [onboarding])

  return <OnboardingTour visible={visible} onSkip={finish} onFinish={finish} />
}

const cornerSize = 26
const cornerWidth = 3.5

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: N.bg },
  ambientTop: {
    position: 'absolute', width: 420, height: 420, borderRadius: 210,
    backgroundColor: 'rgba(255,178,62,0.10)', top: -220, right: -160,
  },
  ambientBottom: {
    position: 'absolute', width: 380, height: 380, borderRadius: 190,
    backgroundColor: 'rgba(46,211,183,0.075)', bottom: -210, left: -170,
  },
  safe: { flex: 1, paddingHorizontal: 18 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, minHeight: 44 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 30, height: 30 },
  brandName: { color: N.text, fontSize: 17, fontWeight: '800', letterSpacing: 1.4 },
  badgePill: {
    borderWidth: 1, borderColor: N.amberLine, backgroundColor: N.amberSoft,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
  },
  badgePillText: { color: N.amberBright, fontSize: 9.5, fontWeight: '800', letterSpacing: 1.1 },
  skipButton: { paddingVertical: 10, paddingHorizontal: 6 },
  skipText: { color: N.muted, fontSize: 14, fontWeight: '500' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingVertical: 8 },
  card: {
    width: '100%', maxWidth: 480, alignSelf: 'center',
    backgroundColor: N.panel, borderRadius: 30,
    borderWidth: 1, borderColor: N.borderSoft,
    paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18,
    shadowColor: '#000', shadowOffset: { width: 0, height: 18 }, shadowOpacity: 0.45, shadowRadius: 30, elevation: 16,
  },
  progressRow: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 },
  progressSegment: { width: 16, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)' },
  progressSegmentActive: { width: 34, backgroundColor: N.amber },
  progressSegmentDone: { backgroundColor: 'rgba(255,178,62,0.45)' },
  stageWrap: { height: 286, alignItems: 'center', justifyContent: 'center' },
  stage: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  orbit: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.055)' },
  copy: { alignItems: 'center', paddingHorizontal: 6, paddingTop: 4 },
  eyebrow: { color: N.amber, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, textTransform: 'uppercase', marginBottom: 8 },
  title: { color: N.text, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' },
  body: { color: N.muted, fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 10, maxWidth: 400 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, gap: 12 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 50, paddingHorizontal: 6 },
  backText: { color: N.muted, fontSize: 14.5, fontWeight: '600' },
  nextButton: {
    flex: 1, maxWidth: 260, minHeight: 54, borderRadius: 18,
    backgroundColor: N.amber, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingHorizontal: 18,
    shadowColor: N.amber, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.26, shadowRadius: 16, elevation: 8,
  },
  nextText: { color: N.inkOnAmber, fontSize: 16, fontWeight: '800', letterSpacing: 0.1 },
  nextIconCircle: {
    width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(29,20,5,0.12)',
  },

  /* Shared glass badges */
  glassBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: 'rgba(19,29,31,0.94)', borderRadius: 999,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 11, paddingVertical: 7,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5,
  },
  glassBadgeText: { color: N.text, fontSize: 11.5, fontWeight: '600' },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: N.green },

  /* Step 1: phone */
  phoneFloat: { alignItems: 'center', justifyContent: 'center' },
  phone3d: {
    width: 196, borderRadius: 28, backgroundColor: N.panelRaised,
    borderWidth: 1.5, borderColor: '#314447', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12,
    transform: [{ perspective: 1000 }, { rotateY: '-15deg' }, { rotateX: '7deg' }, { rotateZ: '-2deg' }],
    shadowColor: '#000', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.45, shadowRadius: 22, elevation: 12,
  },
  phoneNotch: {
    alignSelf: 'center', width: 46, height: 8, borderRadius: 4,
    backgroundColor: '#060A0B', marginBottom: 8,
  },
  phoneTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: N.amber },
  phoneBrand: { color: N.text, fontSize: 11.5, fontWeight: '800', letterSpacing: 1, flex: 1 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(61,214,140,0.12)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  liveDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: N.green },
  liveText: { color: N.green, fontSize: 7.5, fontWeight: '700' },
  phoneRule: { height: 1, backgroundColor: N.borderSoft, marginTop: 7, marginBottom: 8 },
  bubble: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 7, marginBottom: 6 },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: N.amber, borderBottomRightRadius: 4, maxWidth: '86%' },
  bubbleText: { color: N.inkOnAmber, fontSize: 10, fontWeight: '700' },
  bubbleAgent: {
    flexDirection: 'row', gap: 7, backgroundColor: N.panelSoft,
    borderWidth: 1, borderColor: N.borderSoft, maxWidth: '94%',
  },
  agentAvatar: { width: 22, height: 22, borderRadius: 11, backgroundColor: N.amberSoft, alignItems: 'center', justifyContent: 'center' },
  bubbleAgentName: { color: N.amberBright, fontSize: 8.5, fontWeight: '700' },
  skeletonLine: { height: 5, borderRadius: 2.5, backgroundColor: 'rgba(255,255,255,0.12)' },
  toolCard: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#0C1415', borderRadius: 11, padding: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', marginBottom: 9,
  },
  toolIcon: { width: 22, height: 22, borderRadius: 7, backgroundColor: N.tealSoft, alignItems: 'center', justifyContent: 'center' },
  toolTitle: { color: N.text, fontSize: 8.5, fontWeight: '600' },
  composerMock: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: 999, backgroundColor: '#0B1213', borderWidth: 1, borderColor: N.borderSoft,
    paddingLeft: 10, paddingRight: 4, height: 30,
  },
  composerPlaceholder: { color: N.dim, fontSize: 9 },
  composerSend: { width: 22, height: 22, borderRadius: 11, backgroundColor: N.amber, alignItems: 'center', justifyContent: 'center' },
  floatBadgeTop: { position: 'absolute', top: 22, left: 10 },
  floatBadgeBottom: { position: 'absolute', bottom: 20, right: 6 },

  /* Step 2: monitor */
  monitorFloat: { alignItems: 'center', marginTop: 8 },
  monitor3d: {
    width: 272, borderRadius: 18, backgroundColor: N.panelRaised,
    borderWidth: 1.5, borderColor: '#314447', padding: 9,
    transform: [{ perspective: 1000 }, { rotateX: '8deg' }, { rotateY: '-8deg' }],
    shadowColor: '#000', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.45, shadowRadius: 22, elevation: 12,
  },
  monitorTopBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingBottom: 7 },
  windowDot: { width: 7, height: 7, borderRadius: 3.5 },
  monitorTitle: { color: N.dim, fontSize: 8.5, fontWeight: '600', letterSpacing: 0.3 },
  monitorBody: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#0B1314', borderRadius: 12, padding: 11,
    borderWidth: 1, borderColor: N.borderSoft,
  },
  amberKicker: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  amberKickerDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: N.amber },
  amberKickerText: { color: N.amber, fontSize: 7, fontWeight: '800', letterSpacing: 0.8 },
  monitorHeadline: { color: N.text, fontSize: 12.5, lineHeight: 16.5, fontWeight: '700' },
  terminalPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    backgroundColor: '#141F21', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4,
    borderWidth: 1, borderColor: N.borderSoft,
  },
  terminalPrompt: { color: N.amber, fontSize: 9, fontWeight: '800' },
  terminalText: { color: N.teal, fontSize: 8.5, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: '600' },
  monitorHint: { color: N.dim, fontSize: 7.5 },
  qrPad: { backgroundColor: N.white, borderRadius: 16, padding: 5, shadowColor: N.amber, shadowOpacity: 0.25, shadowRadius: 12 },
  qrPadGlow: { position: 'absolute', left: 12, right: 12, bottom: -6, height: 12, borderRadius: 8, backgroundColor: 'rgba(255,178,62,0.25)' },
  monitorStandNeck: { alignSelf: 'center', width: 46, height: 14, backgroundColor: '#1A282A', marginTop: -1, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  monitorBase: { width: 116, height: 7, borderRadius: 4, backgroundColor: '#223235', marginTop: -2 },
  qrFloatChip: { position: 'absolute', bottom: 20, right: 4 },

  /* Step 3: scanner */
  scannerShell: {
    width: 224, borderRadius: 26, backgroundColor: N.panelRaised,
    borderWidth: 1.5, borderColor: '#314447', padding: 8, marginTop: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.45, shadowRadius: 22, elevation: 12,
    transform: [{ perspective: 1000 }, { rotateY: '5deg' }, { rotateX: '3deg' }],
  },
  scannerFeed: {
    height: 182, borderRadius: 18, backgroundColor: '#0A1112', overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  scannerFeedGlow: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,178,62,0.12)' },
  scanBeam: {
    position: 'absolute', top: 6, left: 18, right: 18, height: 2.5, borderRadius: 2,
    backgroundColor: N.amber,
    shadowColor: N.amber, shadowOpacity: 0.9, shadowRadius: 10, elevation: 6,
  },
  corner: { position: 'absolute', width: cornerSize, height: cornerSize, borderColor: N.amber },
  cornerTl: { top: 14, left: 14, borderTopWidth: cornerWidth, borderLeftWidth: cornerWidth, borderTopLeftRadius: 10 },
  cornerTr: { top: 14, right: 14, borderTopWidth: cornerWidth, borderRightWidth: cornerWidth, borderTopRightRadius: 10 },
  cornerBl: { bottom: 14, left: 14, borderBottomWidth: cornerWidth, borderLeftWidth: cornerWidth, borderBottomLeftRadius: 10 },
  cornerBr: { bottom: 14, right: 14, borderBottomWidth: cornerWidth, borderRightWidth: cornerWidth, borderBottomRightRadius: 10 },
  scanFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 9, paddingBottom: 3 },
  scanFooterDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: N.amber },
  scanFooterText: { color: N.muted, fontSize: 10.5, fontWeight: '600' },
  scanBadge: { position: 'absolute', bottom: 18, right: 2 },

  /* Step 4: workspaces */
  wsFloat: { alignItems: 'center', marginTop: 2 },
  wsPanel: {
    width: 246, borderRadius: 22, backgroundColor: N.panelRaised,
    borderWidth: 1.5, borderColor: '#314447', paddingHorizontal: 11, paddingTop: 10, paddingBottom: 9,
    transform: [{ perspective: 1000 }, { rotateY: '10deg' }, { rotateX: '5deg' }],
    shadowColor: '#000', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.45, shadowRadius: 22, elevation: 12,
  },
  wsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  wsBrand: { color: N.text, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.1 },
  wsHeaderDots: { flexDirection: 'row', gap: 8 },
  wsHeaderDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#1D2B2D', borderWidth: 1, borderColor: N.borderSoft },
  wsSearch: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0B1213', borderRadius: 10, paddingHorizontal: 9, height: 28, marginBottom: 7 },
  wsSearchDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.3, borderColor: N.dim },
  wsSearchText: { color: N.dim, fontSize: 9.5 },
  wsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, height: 34, borderRadius: 10, marginBottom: 3 },
  wsRowActive: { backgroundColor: 'rgba(255,178,62,0.11)', borderWidth: 1, borderColor: N.amberLine },
  wsRowText: { flex: 1, color: N.muted, fontSize: 10.5, fontWeight: '500' },
  wsCount: { color: N.dim, fontSize: 9.5, fontWeight: '600' },
  wsCountActive: { backgroundColor: N.amber, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  wsCountActiveText: { color: N.inkOnAmber, fontSize: 9.5, fontWeight: '800' },
  wsFooter: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#0B1213', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7, marginTop: 5,
    borderWidth: 1, borderColor: N.borderSoft,
  },
  wsHostName: { color: N.text, fontSize: 10.5, fontWeight: '700' },
  wsHostStatus: { color: N.green, fontSize: 8.5, fontWeight: '600' },
  wsOnlineDot: { width: 5.5, height: 5.5, borderRadius: 2.75, backgroundColor: N.green },
  wsTapBadge: { position: 'absolute', top: 30, right: 2 },
})
