import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { Lock, ShieldCheck, X } from 'lucide-react-native'
import { strings } from '../locales/i18n'
import {
  checkAppLockPin,
  disableAppLock,
  isAppLockoutActive,
  isValidPin,
  lockAppNow,
  lockoutRemainingSeconds,
  setAppLockPin,
  setAutoLockDelay,
  setBiometricsEnabled,
  unlockWithPin,
  type AutoLockDelay,
} from '../services/app-lock'
import { IconButton } from '../ui/components'
import { useAppLock } from '../ui/use-app-lock'
import { radius, spacing, type } from '../ui/theme'
import { useTheme, type ThemeColors } from '../ui/theme-context'
import { SheetModal } from '../ui/sheet'
import { useThemedStyles } from '../ui/use-themed-styles'

type Step = 'main' | 'create' | 'verify-change' | 'verify-disable'

/** Modal for enabling/changing the local app lock and its options. */
export function AppLockSettingsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const snapshot = useAppLock()
  const styles = useThemedStyles(createStyles)
  const { colors } = useTheme()
  const [step, setStep] = useState<Step>('main')
  const [pin, setPin] = useState('')
  const [repeatPin, setRepeatPin] = useState('')
  const [verifyPin, setVerifyPin] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const reset = useCallback(() => {
    setStep('main')
    setPin('')
    setRepeatPin('')
    setVerifyPin('')
    setError(undefined)
    setBusy(false)
  }, [])

  useEffect(() => {
    if (visible) reset()
  }, [visible, reset])

  const handleClose = () => {
    if (busy) return
    reset()
    onClose()
  }

  const sanitize = (value: string) => value.replace(/\D/g, '').slice(0, 6)

  const saveNewPin = async () => {
    if (busy) return
    setError(undefined)
    if (!isValidPin(pin) || !isValidPin(repeatPin)) {
      setError(strings.appLock.invalidPin)
      return
    }
    if (pin !== repeatPin) {
      setError(strings.appLock.pinMismatch)
      return
    }
    setBusy(true)
    try {
      const ok = await setAppLockPin(pin)
      if (!ok) {
        setError(strings.appLock.invalidPin)
        return
      }
      reset()
    } finally {
      setBusy(false)
    }
  }

  const verifyCurrent = async (purpose: 'change' | 'disable') => {
    if (busy) return
    setError(undefined)
    if (isAppLockoutActive()) {
      setError(strings.appLock.tooManyAttempts(lockoutRemainingSeconds()))
      return
    }
    setBusy(true)
    try {
      const ok = await unlockWithPin(verifyPin)
      if (!ok) {
        setVerifyPin('')
        setError(isAppLockoutActive() ? strings.appLock.tooManyAttempts(lockoutRemainingSeconds()) : strings.appLock.wrongPin)
        return
      }
      if (purpose === 'disable') {
        await disableAppLock()
        reset()
        return
      }
      setVerifyPin('')
      setPin('')
      setRepeatPin('')
      setError(undefined)
      setStep('create')
    } finally {
      setBusy(false)
    }
  }

  const autoLockOptions: Array<{ value: AutoLockDelay; label: string }> = [
    { value: 'immediate', label: strings.appLock.autoLockImmediate },
    { value: '1m', label: strings.appLock.autoLock1m },
    { value: '5m', label: strings.appLock.autoLock5m },
    { value: '1h', label: strings.appLock.autoLock1h },
  ]

  const renderPinField = (value: string, onChange: (value: string) => void, label: string, placeholder: string, onSubmit?: () => void) => (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={text => { onChange(sanitize(text)); setError(undefined) }}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={6}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        editable={!busy}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
    </View>
  )

  return (
    <SheetModal visible={visible} onClose={handleClose} sheetStyle={{ maxHeight: '88%' }}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <View style={styles.headerIcon}><ShieldCheck size={19} color={colors.primary} strokeWidth={2.1} /></View>
          <Text style={styles.title} accessibilityRole="header">{strings.appLock.title}</Text>
        </View>
        <IconButton label={strings.common.close} icon={X} onPress={handleClose} dense />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 'main' && (
          <>
            <View style={styles.statusCard}>
              <View style={[styles.statusIcon, snapshot.enabled && { backgroundColor: colors.primarySoft }]}>
                <Lock size={20} color={snapshot.enabled ? colors.primary : colors.muted} strokeWidth={2.1} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.statusTitle}>{snapshot.enabled ? strings.appLock.statusEnabled : strings.appLock.statusDisabled}</Text>
                <Text style={styles.hint}>{snapshot.enabled ? strings.appLock.enabledDesc : strings.appLock.disabledDesc}</Text>
              </View>
            </View>

            {!snapshot.enabled ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.appLock.enable}
                onPress={() => { setStep('create'); setPin(''); setRepeatPin(''); setError(undefined) }}
                style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.86 }]}
              >
                <Text style={styles.primaryButtonText}>{strings.appLock.enable}</Text>
              </Pressable>
            ) : (
              <>
                <Text style={styles.sectionLabel}>{strings.appLock.autoLockLabel}</Text>
                <View style={styles.chipsRow}>
                  {autoLockOptions.map(option => {
                    const active = snapshot.autoLock === option.value
                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => { void setAutoLockDelay(option.value) }}
                        style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.7 }]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
                      </Pressable>
                    )
                  })}
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{strings.appLock.biometricsLabel}</Text>
                    {!snapshot.biometricsAvailable && <Text style={styles.hint}>{strings.appLock.biometricsUnavailable}</Text>}
                  </View>
                  <Switch
                    value={snapshot.biometrics}
                    disabled={!snapshot.biometricsAvailable || busy}
                    onValueChange={async next => {
                      setError(undefined)
                      setBusy(true)
                      try {
                        const ok = await setBiometricsEnabled(next)
                        if (next && !ok) setError(strings.appLock.biometricFailed)
                      } finally {
                        setBusy(false)
                      }
                    }}
                    trackColor={{ false: colors.surfaceStrong, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                </View>

                <View style={styles.actionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => { setStep('verify-change'); setVerifyPin(''); setError(undefined) }}
                    style={({ pressed }) => [styles.secondaryButton, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={styles.secondaryButtonText}>{strings.appLock.changePin}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => { setStep('verify-disable'); setVerifyPin(''); setError(undefined) }}
                    style={({ pressed }) => [styles.secondaryButton, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={[styles.secondaryButtonText, { color: colors.danger }]}>{strings.appLock.disable}</Text>
                  </Pressable>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={strings.appLock.lockNow}
                  onPress={() => { lockAppNow(); handleClose() }}
                  style={({ pressed }) => [styles.lockNowButton, pressed && { opacity: 0.7 }]}
                >
                  <Lock size={16} color={colors.ink} strokeWidth={2.1} />
                  <Text style={styles.lockNowText}>{strings.appLock.lockNow}</Text>
                </Pressable>
                <Text style={styles.hintCenter}>{strings.appLock.lockNowDesc}</Text>
              </>
            )}
          </>
        )}

        {step === 'create' && (
          <>
            <Text style={styles.stepTitle}>{strings.appLock.newPinTitle}</Text>
            <Text style={styles.hint}>{strings.appLock.setupHint}</Text>
            {renderPinField(pin, setPin, strings.appLock.newPinLabel, '••••')}
            {renderPinField(repeatPin, setRepeatPin, strings.appLock.repeatPinLabel, '••••', () => void saveNewPin())}
            {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.appLock.savePin}
              disabled={busy}
              onPress={() => void saveNewPin()}
              style={({ pressed }) => [styles.primaryButton, busy && { opacity: 0.6 }, pressed && { opacity: 0.86 }]}
            >
              {busy ? <ActivityIndicator color={colors.onPrimary ?? colors.white} /> : <Text style={styles.primaryButtonText}>{strings.appLock.savePin}</Text>}
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { reset() }} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>{strings.appLock.cancel}</Text>
            </Pressable>
          </>
        )}

        {(step === 'verify-change' || step === 'verify-disable') && (
          <>
            <Text style={styles.stepTitle}>
              {step === 'verify-change' ? strings.appLock.changePin : strings.appLock.disable}
            </Text>
            <Text style={styles.hint}>{strings.appLock.currentPinLabel}</Text>
            {renderPinField(verifyPin, setVerifyPin, strings.appLock.currentPinLabel, '••••', () => { void verifyCurrent(step === 'verify-change' ? 'change' : 'disable') })}
            {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={step === 'verify-change' ? strings.appLock.changePin : strings.appLock.disable}
              disabled={busy}
              onPress={() => void verifyCurrent(step === 'verify-change' ? 'change' : 'disable')}
              style={({ pressed }) => [styles.primaryButton, busy && { opacity: 0.6 }, pressed && { opacity: 0.86 }]}
            >
              {busy ? <ActivityIndicator color={colors.onPrimary ?? colors.white} /> : <Text style={styles.primaryButtonText}>{strings.appLock.confirm}</Text>}
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { setStep('main'); setVerifyPin(''); setError(undefined) }} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>{strings.appLock.cancel}</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SheetModal>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
    headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
    title: { ...type.heading, color: colors.ink, flex: 1 },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
    statusCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    statusIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceStrong },
    statusTitle: { ...type.smallStrong, fontSize: 15, color: colors.ink },
    hint: { ...type.caption, color: colors.muted, lineHeight: 18, marginTop: 2 },
    hintCenter: { ...type.caption, color: colors.muted, textAlign: 'center' },
    sectionLabel: { ...type.caption, color: colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 2 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip: { paddingHorizontal: spacing.sm + 2, minHeight: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { ...type.caption, fontSize: 13, fontWeight: '600', color: colors.ink },
    chipTextActive: { color: colors.onPrimary ?? colors.white, fontWeight: '800' },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    rowTitle: { ...type.smallStrong, fontSize: 14.5, color: colors.ink },
    primaryButton: { minHeight: 50, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, paddingHorizontal: spacing.lg, marginTop: 4 },
    primaryButtonText: { ...type.smallStrong, fontSize: 15.5, color: colors.onPrimary ?? colors.white },
    secondaryButton: { flex: 1, minHeight: 46, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.sm },
    secondaryButtonText: { ...type.smallStrong, fontSize: 14, color: colors.ink },
    actionsRow: { flexDirection: 'row', gap: spacing.sm },
    lockNowButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 46, borderRadius: radius.lg, backgroundColor: colors.surfaceStrong, borderWidth: 1, borderColor: colors.border },
    lockNowText: { ...type.smallStrong, fontSize: 14.5, color: colors.ink },
    stepTitle: { ...type.heading, color: colors.ink },
    fieldBlock: { gap: 6 },
    fieldLabel: { ...type.caption, color: colors.muted, fontWeight: '600' },
    input: { minHeight: 50, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: spacing.md, color: colors.ink, fontSize: 18, letterSpacing: 4 },
    error: { ...type.caption, color: colors.danger, fontWeight: '600' },
    cancelLink: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
    cancelLinkText: { ...type.small, color: colors.muted, fontWeight: '600' },
  })
}
