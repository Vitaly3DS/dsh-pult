import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import * as ScreenCapture from 'expo-screen-capture'
import { Delete, Fingerprint, Lock, ShieldCheck } from 'lucide-react-native'
import { strings } from '../locales/i18n'
import {
  authenticateWithBiometrics,
  cancelAppLockChallenge,
  initializeAppLock,
  isAppLockoutActive,
  lockoutRemainingSeconds,
  onAppStateChange,
  unlockWithPin,
} from '../services/app-lock'
import { useAppLock } from './use-app-lock'
import { useTheme } from './theme-context'

const N = {
  bg: '#070B0C',
  panel: '#0F1718',
  raised: '#162225',
  border: 'rgba(255,255,255,0.09)',
  amber: '#FFB23E',
  amberBright: '#FFD18A',
  amberSoft: 'rgba(255,178,62,0.14)',
  text: '#F5F2EA',
  muted: '#9AA9AA',
  danger: '#FF9B8F',
  dangerBg: 'rgba(180,45,35,0.24)',
  key: '#121D1F',
  keyPressed: '#1E2D30',
} as const

interface ActivePrompt {
  mode: 'unlock' | 'step-up'
  reason?: string
  pinLength: number
  biometrics: boolean
  biometricsAvailable: boolean
  lockoutUntil: number
}

function LockPrompt({ prompt }: { prompt: ActivePrompt }) {
  const insets = useSafeAreaInsets()
  const [entered, setEntered] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [, tick] = useState(0)
  const shake = useRef(new Animated.Value(0)).current
  const verifying = useRef(false)
  const isLock = prompt.mode === 'unlock'
  const lockoutActive = prompt.lockoutUntil > Date.now()

  useEffect(() => {
    if (!lockoutActive) return
    const timer = setInterval(() => tick(value => value + 1), 500)
    return () => clearInterval(timer)
  }, [lockoutActive])

  useEffect(() => {
    setEntered('')
    setError(undefined)
    setBusy(false)
    verifying.current = false
  }, [prompt.mode, prompt.reason, prompt.pinLength])

  const fail = useCallback((message: string) => {
    setEntered('')
    setError(message)
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined)
    shake.setValue(0)
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0.6, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start()
  }, [shake])

  const submitPin = useCallback(async (pin: string) => {
    if (verifying.current) return
    verifying.current = true
    setBusy(true)
    const ok = await unlockWithPin(pin)
    if (ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
      return
    }
    verifying.current = false
    setBusy(false)
    if (isAppLockoutActive()) fail(strings.appLock.tooManyAttempts(lockoutRemainingSeconds()))
    else fail(strings.appLock.wrongPin)
  }, [fail])

  const pressDigit = useCallback((digit: string) => {
    if (busy || verifying.current) return
    if (isAppLockoutActive()) {
      fail(strings.appLock.tooManyAttempts(lockoutRemainingSeconds()))
      return
    }
    const next = (entered + digit).slice(0, prompt.pinLength)
    setError(undefined)
    setEntered(next)
    void Haptics.selectionAsync().catch(() => undefined)
    if (next.length >= prompt.pinLength) void submitPin(next)
  }, [busy, entered, fail, prompt.pinLength, submitPin])

  const pressBackspace = useCallback(() => {
    if (busy || verifying.current) return
    setEntered(prev => prev.slice(0, -1))
    void Haptics.selectionAsync().catch(() => undefined)
  }, [busy])

  const pressBiometric = useCallback(async () => {
    if (busy || verifying.current) return
    verifying.current = true
    setBusy(true)
    const ok = await authenticateWithBiometrics(prompt.reason ?? strings.appLock.biometricsPrompt)
    if (!ok) {
      verifying.current = false
      setBusy(false)
      fail(strings.appLock.biometricFailed)
    }
  }, [busy, fail, prompt.reason])

  const remainingSeconds = lockoutRemainingSeconds()
  const shownError = lockoutActive
    ? strings.appLock.tooManyAttempts(remainingSeconds)
    : error

  const keys: Array<string | 'biometric' | 'backspace' | 'spacer'> = [
    '1', '2', '3',
    '4', '5', '6',
    '7', '8', '9',
    'biometric', '0', 'backspace',
  ]

  const dotsCount = Math.max(4, prompt.pinLength)

  return (
    <View style={styles.root} accessibilityViewIsModal>
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, 16) + 18, paddingBottom: Math.max(insets.bottom, 16) + 14 }]}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Image source={require('../../assets/icon.png')} style={styles.icon} resizeMode="cover" accessible={false} />
            <View style={styles.lockBadge}>
              {isLock ? <Lock size={14} color="#1D1405" strokeWidth={2.6} /> : <ShieldCheck size={15} color="#1D1405" strokeWidth={2.6} />}
            </View>
          </View>

          <Text style={styles.kicker}>{isLock ? 'ПУЛЬТ' : strings.appLock.confirmKicker}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {isLock ? strings.appLock.lockedTitle : strings.appLock.confirmTitle}
          </Text>
          <Text style={styles.subtitle}>
            {prompt.reason ?? (isLock ? strings.appLock.lockedSubtitle : strings.appLock.confirmSubtitle)}
          </Text>

          <Animated.View
            style={[styles.dotsRow, { transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-10, 10] }) }] }]}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`PIN ${entered.length}/${dotsCount}`}
          >
            {Array.from({ length: dotsCount }).map((_, index) => {
              const filled = index < entered.length
              return <View key={index} style={[styles.dot, filled && styles.dotFilled]} />
            })}
          </Animated.View>

          <View style={styles.messageSlot}>
            {busy ? (
              <ActivityIndicator size="small" color={N.amber} />
            ) : shownError !== undefined ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>{shownError}</Text>
              </View>
            ) : (
              <Text style={styles.hintText}>{isLock ? strings.appLock.lockedHint : strings.appLock.confirmHint}</Text>
            )}
          </View>

          <View style={styles.keypad}>
            {keys.map((key, index) => {
              if (key === 'spacer') return <View key={`spacer-${index}`} style={styles.keySlot} />
              if (key === 'biometric') {
                if (!prompt.biometrics || !prompt.biometricsAvailable) return <View key={`biometric-${index}`} style={styles.keySlot} />
                return (
                  <View key={`biometric-${index}`} style={styles.keySlot}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={strings.appLock.biometricsPrompt}
                      onPress={() => void pressBiometric()}
                      disabled={busy}
                      style={({ pressed }) => [styles.key, styles.keyUtility, pressed && styles.keyUtilityPressed]}
                    >
                      <Fingerprint size={26} color={N.amberBright} strokeWidth={2} />
                    </Pressable>
                  </View>
                )
              }
              if (key === 'backspace') {
                return (
                  <View key={`backspace-${index}`} style={styles.keySlot}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={strings.appLock.backspace}
                      onPress={pressBackspace}
                      disabled={busy || entered.length === 0}
                      style={({ pressed }) => [styles.key, styles.keyUtility, pressed && styles.keyUtilityPressed, entered.length === 0 && { opacity: 0.4 }]}
                    >
                      <Delete size={24} color={N.muted} strokeWidth={2} />
                    </Pressable>
                  </View>
                )
              }
              return (
                <View key={key} style={styles.keySlot}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={key}
                    onPress={() => pressDigit(key)}
                    disabled={busy}
                    style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
                  >
                    <Text style={styles.keyText}>{key}</Text>
                  </Pressable>
                </View>
              )
            })}
          </View>

          {!isLock && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.appLock.cancel}
              onPress={() => {
                cancelAppLockChallenge()
              }}
              style={({ pressed }) => [styles.cancelButton, pressed && { opacity: 0.65 }]}
            >
              <Text style={styles.cancelText}>{strings.appLock.cancel}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

/** Root wrapper: initializes app lock, locks on background and shows the PIN prompt. */
export function AppLockGate({ children }: { children: ReactNode }) {
  const snapshot = useAppLock()
  const { colors } = useTheme()
  const visible = snapshot.ready && (snapshot.locked || snapshot.challenge !== undefined)

  useEffect(() => {
    void initializeAppLock()
    const subscription = AppState.addEventListener('change', onAppStateChange)
    return () => subscription.remove()
  }, [])

  // FLAG_SECURE while app lock is enabled: blocks screenshots and the
  // recent-apps preview. Turning the lock off restores normal capture.
  useEffect(() => {
    if (!snapshot.ready) return
    if (snapshot.enabled) void ScreenCapture.preventScreenCaptureAsync().catch(() => undefined)
    else void ScreenCapture.allowScreenCaptureAsync().catch(() => undefined)
  }, [snapshot.ready, snapshot.enabled])

  const mode: 'unlock' | 'step-up' = snapshot.challenge !== undefined ? 'step-up' : 'unlock'
  const prompt: ActivePrompt | undefined = visible
    ? {
        mode,
        reason: snapshot.challenge?.reason,
        pinLength: snapshot.pinLength > 0 ? snapshot.pinLength : 4,
        biometrics: snapshot.biometrics,
        biometricsAvailable: snapshot.biometricsAvailable,
        lockoutUntil: snapshot.lockoutUntil,
      }
    : undefined

  if (!snapshot.ready) {
    // Never flash protected content while the SecureStore settings are loading.
    return <View style={{ flex: 1, backgroundColor: colors.background }} />
  }

  return (
    <View style={{ flex: 1 }}>
      {children}
      <Modal
        visible={prompt !== undefined}
        animationType="fade"
        transparent={false}
        statusBarTranslucent
        onRequestClose={() => {
          if (prompt?.mode === 'step-up') cancelAppLockChallenge()
        }}
      >
        {prompt !== undefined ? <LockPrompt prompt={prompt} /> : null}
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: N.bg },
  glowTop: { position: 'absolute', width: 460, height: 460, borderRadius: 230, backgroundColor: 'rgba(255,178,62,0.10)', top: -250, right: -160 },
  glowBottom: { position: 'absolute', width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(46,211,183,0.06)', bottom: -230, left: -170 },
  scroll: { flexGrow: 1, paddingHorizontal: 20 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', maxWidth: 420, width: '100%', alignSelf: 'center' },
  iconWrap: { width: 92, height: 92, marginBottom: 20, position: 'relative' },
  icon: { width: 92, height: 92, borderRadius: 24, backgroundColor: N.panel },
  lockBadge: {
    position: 'absolute', right: -7, bottom: -7, width: 32, height: 32, borderRadius: 16,
    backgroundColor: N.amber, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: N.bg,
  },
  kicker: { color: N.amber, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.8, textTransform: 'uppercase', marginBottom: 8 },
  title: { color: N.text, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' },
  subtitle: { color: N.muted, fontSize: 14.5, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 340 },
  dotsRow: { flexDirection: 'row', gap: 14, alignItems: 'center', justifyContent: 'center', marginTop: 30, height: 28 },
  dot: { width: 15, height: 15, borderRadius: 7.5, borderWidth: 1.8, borderColor: 'rgba(255,255,255,0.28)', backgroundColor: 'transparent' },
  dotFilled: { backgroundColor: N.amber, borderColor: N.amber },
  messageSlot: { minHeight: 52, justifyContent: 'center', alignItems: 'center', marginTop: 10, paddingHorizontal: 6 },
  hintText: { color: N.muted, fontSize: 12.5, textAlign: 'center', opacity: 0.8 },
  errorBox: { backgroundColor: N.dangerBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(255,155,143,0.35)' },
  errorText: { color: N.danger, fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 18 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', width: 300, justifyContent: 'space-between', marginTop: 4 },
  keySlot: { width: 100, height: 76, alignItems: 'center', justifyContent: 'center' },
  key: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: N.key, borderWidth: 1, borderColor: N.border },
  keyPressed: { backgroundColor: N.keyPressed, borderColor: 'rgba(255,178,62,0.42)' },
  keyUtility: { backgroundColor: 'transparent', borderColor: 'transparent' },
  keyUtilityPressed: { backgroundColor: 'rgba(255,255,255,0.06)' },
  keyText: { color: N.text, fontSize: 27, fontWeight: '600', lineHeight: 32 },
  cancelButton: { marginTop: 14, minHeight: 46, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: N.muted, fontSize: 15, fontWeight: '600' },
})
