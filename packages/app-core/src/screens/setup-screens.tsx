import { useEffect, useRef, useState } from 'react'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as IntentLauncher from 'expo-intent-launcher'
import { ActivityIndicator, AppState, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { CircleHelp, Mail, MoreVertical, QrCode as QrCodeIcon, ShieldAlert, Terminal } from 'lucide-react-native'
import { Alert } from '../ui/alert'
import { useAppStore } from '../state/store'
import type { QrLoginStart } from '../state/store-state'
import type { OAuthProviderInfo } from '../services/api'
import { DEFAULT_SERVER_URL } from '../services/membership'
import { BlurHeaderFrame, Button, Field, IconButton, Screen, TopBar } from '../ui/components'
import type { LoginMethod } from '../types'
import { QrCode } from '../ui/qr-code'
import { QrScannerOverlay } from '../ui/qr-scanner-overlay'
import { ServerProfilesModal } from './server-profiles-modal'
import { GithubIcon, GoogleIcon, ZhihuIcon } from '../ui/brand-icons'
import { floatingShadow, radius, spacing, type } from '../ui/theme'
import { useTheme, type ThemeColors } from '../ui/theme-context'
import { useResponsiveLayout } from '../ui/responsive'
import { useThemedStyles } from '../ui/use-themed-styles'
import { strings as zhCN } from '../locales/i18n'

export { HomeActionsMenu, type HomeActionsMenuAnchor } from './home-actions-menu'

type SetupLoginMethod = LoginMethod

function qrProviderFor(method: SetupLoginMethod): string | undefined {
  if (method === 'oauth') return 'zhihu'
  if (method === 'github-oauth') return 'github'
  if (method === 'google-oauth') return 'google'
  if (method === 'qq-oauth') return 'qq'
  return undefined
}

export function ServerSetupScreen({ onComplete, onBack, onMore, serverExpanded, setServerExpanded }: { onComplete: () => void; onBack?: () => void; onMore: () => void; serverExpanded: boolean; setServerExpanded: (expanded: boolean) => void }) {
  const config = useAppStore(state => state.config)
  const busy = useAppStore(state => state.busyAction === 'server')
  const language = useAppStore(state => state.language)
  const oauthBusy = useAppStore(state => state.busyAction === 'oauth')
  const pendingOAuthLoginMethod = useAppStore(state => state.pendingOAuthLoginMethod)
  const oauthFlowBusy = oauthBusy || pendingOAuthLoginMethod !== undefined
  const selectServer = useAppStore(state => state.selectServer)
  const configure = useAppStore(state => state.configureServer)
  const pairWithQr = useAppStore(state => state.pairWithQr)
  const startOAuth = useAppStore(state => state.startOAuth)
  const startGithubOAuth = useAppStore(state => state.startGithubOAuth)
  const startGoogleOAuth = useAppStore(state => state.startGoogleOAuth)
  const startQQOAuth = useAppStore(state => state.startQQOAuth)
  const listLoginProviders = useAppStore(state => state.listLoginProviders)
  const listQrProviders = useAppStore(state => state.listQrProviders)
  const startQrLogin = useAppStore(state => state.startQrLogin)
  const pollQrLogin = useAppStore(state => state.pollQrLogin)
  const completeQrLogin = useAppStore(state => state.completeQrLogin)
  const [serverUrl, setServerUrl] = useState(config?.baseUrl ?? process.env.EXPO_PUBLIC_DSH_REMOTE_SERVER ?? DEFAULT_SERVER_URL)
  const [serverDraft, setServerDraft] = useState(serverUrl)
  const [profilesOpen, setProfilesOpen] = useState(false)
  const [serverError, setServerError] = useState<string>()
  const serverDirty = serverDraft.trim() !== serverUrl
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [challenge, setChallenge] = useState<string>()
  const [code, setCode] = useState('')
  const clearVerification = () => {
    setChallenge(undefined)
    setCode('')
  }
  const [showPassword, setShowPassword] = useState(false)
  const preferredLoginMethod: SetupLoginMethod = language.startsWith('zh-') ? 'oauth' : 'google-oauth'
  const [loginMethod, setLoginMethod] = useState<SetupLoginMethod>(preferredLoginMethod)
  const [showQr, setShowQr] = useState(false)
  const [loginProviders, setLoginProviders] = useState<OAuthProviderInfo[]>([])
  const [providersPhase, setProvidersPhase] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [providerReload, setProviderReload] = useState(0)
  const availableMethods: SetupLoginMethod[] = ([preferredLoginMethod, 'oauth', 'github-oauth', 'google-oauth', 'qq-oauth'] as const)
    .filter((method, index, methods) => methods.indexOf(method) === index)
    .filter(method => loginProviders.some(provider => provider.id === qrProviderFor(method)))
  availableMethods.push('password')

  const [qrLogin, setQrLogin] = useState<QrLoginStart>()
  const [qrPhase, setQrPhase] = useState<'idle' | 'loading' | 'waiting' | 'expired' | 'unsupported' | 'failed'>('idle')
  const qrRun = useRef(0)
  const lastServerUrl = useRef(serverUrl)
  // Keep navigation out of the polling effect dependencies: completing QR
  // sign-in updates the store (and re-renders the app), which must not cancel
  // the in-flight registration and re-poll an already-consumed one-time token.
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete
  const qrCompleted = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const { width, height, sheetMaxHeight } = useResponsiveLayout()
  // Give tablets a larger code while keeping the same login tabs on all screens.
  const largeScreen = Math.min(width, height) >= 600
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const [cameraPermission, requestCameraPermission] = useCameraPermissions()
  const [scannerOpen, setScannerOpen] = useState(false)
  const [pairError, setPairError] = useState<string>()
  const [pairHelpOpen, setPairHelpOpen] = useState(false)
  const scanLocked = useRef(false)

  useEffect(() => {
    let cancelled = false
    qrRun.current += 1
    setQrLogin(undefined)
    setShowQr(false)
    setLoginProviders([])
    setProvidersPhase('loading')
    void listLoginProviders(serverUrl).then(result => {
      if (cancelled) return
      if (result === undefined) {
        qrRun.current += 1
        setProvidersPhase('failed')
        setLoginMethod('password')
        setShowPassword(false)
        setShowQr(false)
        setQrLogin(undefined)
        setQrPhase('idle')
        return
      }
      setLoginProviders(result.providers)
      setProvidersPhase('ready')
      const nextMethod = ([preferredLoginMethod, 'oauth', 'github-oauth', 'google-oauth', 'qq-oauth'] as const)
        .find(method => result.providers.some(provider => provider.id === qrProviderFor(method))) ?? 'password'
      setLoginMethod(nextMethod)
      setShowPassword(nextMethod === 'password')
      setShowQr(false)
    }).catch(() => {
      if (cancelled) return
      qrRun.current += 1
      setProvidersPhase('failed')
      setLoginMethod('password')
      setShowPassword(false)
      setShowQr(false)
      setQrLogin(undefined)
      setQrPhase('idle')
    })
    return () => { cancelled = true }
  }, [serverUrl, providerReload, listLoginProviders, preferredLoginMethod, largeScreen])

  const closeServerEditor = () => {
    if (busy) return
    setServerDraft(serverUrl)
    setServerError(undefined)
    setServerExpanded(false)
  }

  const saveServer = async () => {
    setServerError(undefined)
    const saved = await selectServer(serverDraft)
    if (saved === undefined) {
      setServerError(useAppStore.getState().error ?? zhCN.tools.failed)
      return
    }
    setServerUrl(saved)
    setServerDraft(saved)
    setProviderReload(value => value + 1)
    setPassword('')
    clearVerification()
    setServerExpanded(false)
  }

  const submit = async () => {
    if (serverDirty || busy || oauthFlowBusy) return
    const result = await configure(serverUrl, email, password, challenge === undefined ? undefined : { challenge, code })
    if (!mounted.current) return
    if (typeof result === 'object' && 'challenge' in result) {
      setChallenge(result.challenge)
      setPassword('')
    } else if (result === true) {
      clearVerification()
      onComplete()
    } else if (result !== false) {
      clearVerification()
    }
  }

  const signInWithZhihu = async () => {
    if (serverDirty) return
    const url = await startOAuth(serverUrl)
    if (url === undefined) return
    if (Platform.OS === 'android') {
      try {
        // Zhihu's hybrid route takes zh_url; an unknown route only opens its home screen.
        // Keep the server OAuth entry and nested return_to intact.
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: `zhihu://hybrid?zh_url=${encodeURIComponent(url)}`,
          packageName: 'com.zhihu.android',
        })
        return
      } catch {
        // Zhihu may be missing or unable to handle this link; use the browser.
      }
    }
    await Linking.openURL(url)
  }

  const signInWithGithub = async () => {
    if (serverDirty) return
    const url = await startGithubOAuth(serverUrl)
    if (url !== undefined) await Linking.openURL(url)
  }

  const signInWithGoogle = async () => {
    if (serverDirty) return
    const url = await startGoogleOAuth(serverUrl)
    if (url !== undefined) await Linking.openURL(url)
  }
  const signInWithQQ = async () => {
    if (serverDirty) return
    if (!loginProviders.some(provider => provider.id === 'qq' && provider.qrStartUrl)) {
      const url = await startQQOAuth(serverUrl)
      if (url !== undefined) await Linking.openURL(url)
      return
    }
    const run = ++qrRun.current
    qrCompleted.current = false
    setQrLogin(undefined)
    setQrPhase('loading')
    const started = await startQrLogin(serverUrl, 'qq')
    if (!mounted.current || qrRun.current !== run) return
    if (!started) {
      setQrPhase('failed')
      return
    }
    setQrLogin(started)
    setQrPhase('waiting')
    try {
      await Linking.openURL(started.session.scanUrl)
    } catch {
      if (mounted.current && qrRun.current === run) {
        setQrLogin(undefined)
        setQrPhase('failed')
      }
    }
  }

  const canSubmit = challenge === undefined
    ? email.trim().length > 0 && password.length > 0
    : code.trim().length > 0

  const startQrFor = async (provider: OAuthProviderInfo, run: number) => {
    qrCompleted.current = false
    setQrPhase('loading')
    setQrLogin(undefined)
    const started = await startQrLogin(serverUrl, provider.id)
    if (run !== qrRun.current) return
    if (started === undefined) {
      setQrPhase('failed')
      return
    }
    setQrLogin(started)
    setQrPhase('waiting')
  }

  const refreshQr = async (method = loginMethod) => {
    if (serverDirty) return
    const run = ++qrRun.current
    qrCompleted.current = false
    setQrPhase('loading')
    setQrLogin(undefined)
    const result = await listQrProviders(serverUrl)
    if (run !== qrRun.current) return
    if (result === undefined) {
      setQrPhase('failed')
      return
    }
    const preferred = result.providers.find(provider => provider.id === qrProviderFor(method))
    if (preferred === undefined) {
      setQrPhase('unsupported')
      return
    }
    await startQrFor(preferred, run)
  }

  // Changing the Server invalidates every provider and QR session on screen.
  useEffect(() => {
    if (lastServerUrl.current === serverUrl) return
    lastServerUrl.current = serverUrl
    qrRun.current += 1
    qrCompleted.current = false
    setShowQr(false)
    setQrLogin(undefined)
    setQrPhase('idle')
  }, [serverUrl])

  // The QQ button opens the scan URL on this phone and claims the result on return.
  useEffect(() => {
    if (serverDirty || (!showQr && loginMethod !== 'qq-oauth') || qrLogin === undefined || qrLogin.provider.id !== qrProviderFor(loginMethod) || qrCompleted.current) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let failures = 0
    let waitingForForeground = false
    const poll = async () => {
      if (cancelled || qrCompleted.current) return
      if (!showQr && AppState.currentState !== 'active') {
        waitingForForeground = true
        return
      }
      const result = await pollQrLogin(qrLogin.baseUrl, qrLogin.session.qrId)
      if (cancelled || qrCompleted.current) return
      if (result === undefined) {
        failures += 1
        if (failures >= 5) {
          setQrPhase('failed')
          return
        }
        timer = setTimeout(() => void poll(), 3000)
        return
      }
      failures = 0
      if (result.status === 'expired') {
        setQrPhase('expired')
        return
      }
      if (result.status === 'complete') {
        // The one-time token can only be claimed once. From here on the app
        // must not poll again while device registration is in flight; the
        // registration also re-renders the app, so navigation is read from a
        // ref instead of being an effect dependency.
        qrCompleted.current = true
        const method = loginMethod
        if (method === 'password') return
        const ok = await completeQrLogin(qrLogin.baseUrl, result.token, method)
        if (ok) {
          // Finish navigation even if this render's tab was switched while the
          // registration was in flight; the account is already signed in.
          if (mounted.current) onCompleteRef.current()
        } else {
          qrCompleted.current = false
          if (mounted.current && !cancelled) setQrPhase('failed')
        }
        return
      }
      timer = setTimeout(() => void poll(), 2000)
    }
    const subscription = showQr ? undefined : AppState.addEventListener('change', state => {
      if (state === 'active' && waitingForForeground) {
        waitingForForeground = false
        void poll()
      }
    })
    timer = setTimeout(() => void poll(), 1200)
    return () => {
      subscription?.remove()
      cancelled = true
      if (timer !== undefined) clearTimeout(timer)
    }
  }, [completeQrLogin, loginMethod, pollQrLogin, qrLogin, showQr, serverDirty])

  const chooseLoginMethod = (method: SetupLoginMethod) => {
    if (method === loginMethod) return
    qrRun.current += 1
    setLoginMethod(method)
    setQrLogin(undefined)
    setQrPhase('idle')
    if (method === 'password') {
      setShowQr(false)
      setShowPassword(true)
    }
    else if (showQr) void refreshQr(method)
  }

  const qrMethods = availableMethods.filter(method => loginProviders.some(provider => provider.id === qrProviderFor(method) && provider.qrStartUrl !== undefined))
  const oauthMethods = availableMethods.filter(method => method !== 'password')

  const signInWithProvider = (method: SetupLoginMethod) => {
    qrRun.current += 1
    setShowQr(false)
    setQrLogin(undefined)
    setQrPhase('idle')
    setLoginMethod(method)
    setShowPassword(false)
    clearVerification()
    if (method === 'oauth') void signInWithZhihu()
    else if (method === 'github-oauth') void signInWithGithub()
    else if (method === 'google-oauth') void signInWithGoogle()
    else if (method === 'qq-oauth') void signInWithQQ()
  }

  const closeQr = () => {
    qrRun.current += 1
    setShowQr(false)
    setQrLogin(undefined)
    setQrPhase('idle')
  }

  const openQr = () => {
    const method = qrMethods.includes(loginMethod) ? loginMethod : qrMethods[0]
    if (method === undefined) return
    setLoginMethod(method)
    setShowPassword(false)
    setShowQr(true)
    clearVerification()
    void refreshQr(method)
  }

  const openScanner = async () => {
    setPairError(undefined)
    const permission = cameraPermission?.granted === true ? cameraPermission : await requestCameraPermission()
    if (!permission.granted) {
      setPairError(zhCN.setup.pairCameraDenied)
      return
    }
    scanLocked.current = false
    setScannerOpen(true)
  }

  const closeScanner = () => {
    scanLocked.current = true
    setScannerOpen(false)
  }

  const handlePairScan = async (data: string) => {
    if (scanLocked.current) return
    scanLocked.current = true
    const ok = await pairWithQr(data)
    if (!mounted.current) return
    if (ok) {
      setScannerOpen(false)
      setPairError(undefined)
      clearVerification()
      onComplete()
    } else {
      setPairError(useAppStore.getState().error ?? zhCN.setup.pairInvalid)
      scanLocked.current = false
    }
  }

  // Third-party sign-in is the primary path; email is a collapsed fallback
  // (the Server has no email sign-up). QR is offered on large screens only.
  const qrVisible = largeScreen && showQr
  const emailVisible = challenge !== undefined || showPassword || (providersPhase === 'ready' && oauthMethods.length === 0)
  const controlsDisabled = busy || oauthBusy || serverDirty

  const providerIcon = (method: SetupLoginMethod, size = 22) => method === 'oauth'
    ? <ZhihuIcon size={size} color="#1772F6" />
    : method === 'github-oauth'
      ? <GithubIcon size={size} color={colors.ink} />
      : method === 'qq-oauth' ? <Text style={{ color: colors.ink }}>QQ</Text> : <GoogleIcon size={size} />

  const providerLabel = (method: SetupLoginMethod) => method === 'oauth'
    ? zhCN.setup.zhihu
    : method === 'github-oauth' ? zhCN.setup.github : method === 'qq-oauth' ? zhCN.setup.qq : zhCN.setup.google

  const providerShortName = (method: SetupLoginMethod) => method === 'oauth'
    ? zhCN.setup.oauth
    : method === 'github-oauth' ? zhCN.setup.githubOAuth : method === 'qq-oauth' ? 'QQ' : 'Google'

  const qrContent = !qrVisible ? null : (
    <View style={styles.qrPanel}>
      <Text style={styles.qrTitle} accessibilityRole="header">{zhCN.setup.qrScanTitle}</Text>
      {qrMethods.length > 1 && (
        <View style={styles.segmentRow} accessibilityRole="tablist">
          {qrMethods.map(method => (
            <Pressable
              key={method}
              accessibilityRole="tab"
              accessibilityState={{ selected: loginMethod === method }}
              onPress={() => chooseLoginMethod(method)}
              style={[styles.qrSegment, loginMethod === method && styles.segmentButtonActive]}
            >
              {providerIcon(method, 16)}
              <Text style={[styles.segmentButtonText, loginMethod === method && styles.segmentButtonTextActive]}>{providerShortName(method)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.qrFrame}>
        {qrPhase === 'waiting' && qrLogin !== undefined
          ? <QrCode value={qrLogin.session.scanUrl} size={232} label={`${zhCN.setup.qrScanTitle}. ${zhCN.setup.qrScanHint}`} />
          : qrPhase === 'loading' || qrPhase === 'idle'
            ? <ActivityIndicator color={colors.muted} accessibilityLabel={zhCN.setup.qrWaiting} />
            : <Text style={styles.qrMessage}>{qrPhase === 'unsupported' ? zhCN.setup.qrUnsupported : qrPhase === 'expired' ? zhCN.setup.qrExpired : zhCN.setup.qrFailed}</Text>}
      </View>
      <Text style={styles.qrHint}>{zhCN.setup.qrScanHint}</Text>
      <View style={styles.qrActions}>
        <Pressable accessibilityRole="button" onPress={closeQr} style={styles.textLink}>
          <Text style={styles.textLinkLabel}>{zhCN.common.back}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={busy || serverDirty || qrPhase === 'loading'}
          onPress={() => void refreshQr()}
          style={styles.textLink}
        >
          <Text style={[styles.textLinkLabel, qrPhase === 'loading' && styles.textLinkDisabled]}>{zhCN.setup.qrRefresh}</Text>
        </Pressable>
      </View>
    </View>
  )

  const emailContent = (
    <View style={styles.emailForm}>
      {challenge === undefined ? <>
        <TextInput
          style={styles.loginInput}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
          placeholder={zhCN.setup.emailPlaceholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={zhCN.setup.email}
        />
        <TextInput
          style={styles.loginInput}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => { if (canSubmit) void submit() }}
          placeholder={zhCN.setup.passwordPlaceholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={zhCN.setup.password}
        />
      </> : <TextInput
        style={styles.loginInput}
        value={code}
        onChangeText={setCode}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="one-time-code"
        maxLength={64}
        editable={!busy}
        returnKeyType="go"
        onSubmitEditing={() => { if (canSubmit && !busy) void submit() }}
        placeholder={zhCN.setup.twoFactorCode}
        placeholderTextColor={colors.muted}
        accessibilityLabel={zhCN.setup.twoFactorCode}
      />}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={zhCN.setup.title}
        accessibilityState={{ disabled: !canSubmit || serverDirty || busy, busy }}
        disabled={!canSubmit || serverDirty || busy}
        onPress={() => void submit()}
        style={({ pressed }) => [styles.emailSubmit, canSubmit && styles.emailSubmitReady, pressed && styles.providerButtonPressed]}
      >
        {busy
          ? <ActivityIndicator color={colors.onPrimary ?? colors.white} />
          : <Text style={[styles.emailSubmitText, canSubmit && styles.emailSubmitTextReady]}>{zhCN.setup.title}</Text>}
      </Pressable>
      {challenge === undefined ? <Text style={styles.passwordHint}>{zhCN.setup.passwordHint}</Text> :
        <Pressable accessibilityRole="button" disabled={busy} onPress={clearVerification} style={styles.textLink}>
          <Text style={styles.textLinkLabel}>{zhCN.setup.twoFactorRestart}</Text>
        </Pressable>}
    </View>
  )

  const markSize = largeScreen ? 76 : 64

  return (
    <View style={styles.flex}>
      <BlurHeaderFrame header={<TopBar title="" onBack={onBack} action={<IconButton label={zhCN.settings.more} icon={MoreVertical} onPress={onMore} />} />}>
        <Screen fill refreshing={providersPhase === 'loading'} onRefresh={() => setProviderReload(value => value + 1)}>
          <View style={styles.hero}>
            <Image source={require('../../assets/pult-mark.png')} style={{ width: markSize, height: markSize }} resizeMode="contain" accessible={false} />
            <View style={styles.wordmarkRow} accessible accessibilityRole="header" accessibilityLabel="ПУЛЬТ">
              <Text style={styles.wordmark}>ПУЛЬТ</Text>
            </View>
            <Text style={styles.heroLead}>{zhCN.setup.lead}</Text>
            {/^http:\/\//i.test(serverUrl.trim()) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(serverUrl.trim()) && (
              <View style={styles.httpWarning} accessibilityRole="alert">
                <ShieldAlert size={15} color={colors.danger} strokeWidth={2.1} />
                <Text style={styles.httpWarningText}>{zhCN.onboarding.httpWarning}</Text>
              </View>
            )}
          </View>

          <View style={styles.loginCard}>
            {providersPhase === 'loading'
              ? <View style={styles.loginLoading}><ActivityIndicator color={colors.muted} /></View>
              : qrVisible
                ? qrContent
                : <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={zhCN.setup.pairScanButton}
                      accessibilityState={{ disabled: controlsDisabled || busy }}
                      disabled={controlsDisabled || busy}
                      onPress={() => void openScanner()}
                      style={({ pressed }) => [styles.providerButton, pressed && styles.providerButtonPressed, (controlsDisabled || busy) && styles.providerButtonDisabled]}
                    >
                      <View style={styles.providerIcon}>
                        {busy ? <ActivityIndicator size="small" color={colors.muted} /> : <QrCodeIcon size={20} color={colors.ink} />}
                      </View>
                      <Text style={styles.providerButtonText} numberOfLines={2}>{zhCN.setup.pairScanButton}</Text>
                    </Pressable>
                    {pairError !== undefined && (
                      <Text accessibilityRole="alert" style={styles.preferenceError}>{pairError}</Text>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={zhCN.onboarding.pairHelpButton}
                      accessibilityState={{ expanded: pairHelpOpen }}
                      onPress={() => setPairHelpOpen(value => !value)}
                      hitSlop={6}
                      style={({ pressed }) => [styles.pairHelpToggle, pressed && styles.providerButtonPressed]}
                    >
                      <CircleHelp size={15} color={colors.muted} strokeWidth={2} />
                      <Text style={styles.pairHelpToggleText}>{zhCN.onboarding.pairHelpButton}</Text>
                    </Pressable>
                    {pairHelpOpen && (
                      <View style={styles.pairHelpCard}>
                        <Text style={styles.pairHelpHeading}>{zhCN.onboarding.pairHelpTitle}</Text>
                        {[
                          zhCN.onboarding.pairHelpStep1,
                          zhCN.onboarding.pairHelpStep2,
                          zhCN.onboarding.pairHelpStep3,
                        ].map((text, index) => (
                          <View key={index} style={styles.pairHelpRow}>
                            <View style={styles.pairHelpNum}>
                              <Text style={styles.pairHelpNumText}>{index + 1}</Text>
                            </View>
                            <Text style={styles.pairHelpStepText}>{text}</Text>
                          </View>
                        ))}
                        <View style={styles.pairHelpCommand}>
                          <Terminal size={14} color={colors.primary} strokeWidth={2.1} />
                          <Text style={styles.pairHelpCommandText} selectable numberOfLines={1} adjustsFontSizeToFit>
                            {zhCN.onboarding.pairHelpCommand}
                          </Text>
                        </View>
                      </View>
                    )}
                    {providersPhase === 'ready' && oauthMethods.map(method => {
                      const preparing = oauthBusy && loginMethod === method
                      return (
                        <Pressable
                          key={method}
                          accessibilityRole="button"
                          accessibilityLabel={providerLabel(method)}
                          accessibilityState={{ disabled: controlsDisabled, busy: preparing }}
                          disabled={controlsDisabled}
                          onPress={() => signInWithProvider(method)}
                          style={({ pressed }) => [styles.providerButton, pressed && styles.providerButtonPressed, controlsDisabled && !preparing && styles.providerButtonDisabled]}
                        >
                          <View style={styles.providerIcon}>
                            {preparing ? <ActivityIndicator size="small" color={colors.muted} /> : providerIcon(method)}
                          </View>
                          <Text style={styles.providerButtonText} numberOfLines={1}>{providerLabel(method)}</Text>
                        </Pressable>
                      )
                    })}
                    {providersPhase === 'ready' && oauthMethods.length > 0 && (
                      <Text style={styles.oauthHint}>{loginMethod === 'qq-oauth' && qrPhase !== 'idle' ? (qrPhase === 'failed' ? zhCN.setup.qrFailed : qrPhase === 'expired' ? zhCN.setup.qrExpired : zhCN.setup.qqReturnHint) : zhCN.setup.oauthHint}</Text>
                    )}
                    {providersPhase === 'failed' && (
                      <View style={styles.retryRow}><Button label={zhCN.common.retry} variant="secondary" onPress={() => setProviderReload(value => value + 1)} /></View>
                    )}
                    {(providersPhase === 'failed' || oauthMethods.length > 0) && (
                      <View style={styles.orDivider}>
                        <View style={styles.orLine} />
                        <Text style={styles.orText}>{zhCN.setup.or}</Text>
                        <View style={styles.orLine} />
                      </View>
                    )}
                    {emailVisible && emailContent}
                    {((largeScreen && qrMethods.length > 0) || providersPhase === 'failed' || oauthMethods.length > 0) && (
                      <View style={styles.altRow}>
                        {largeScreen && qrMethods.length > 0 && (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={zhCN.setup.qr}
                            accessibilityHint={zhCN.setup.qrEntryHint}
                            disabled={controlsDisabled}
                            onPress={openQr}
                            style={({ pressed }) => [styles.altButton, pressed && styles.providerButtonPressed]}
                          >
                            <QrCodeIcon size={18} color={colors.ink} />
                            <Text style={styles.altButtonText}>{zhCN.setup.qr}</Text>
                          </Pressable>
                        )}
                        {(providersPhase === 'failed' || oauthMethods.length > 0) && (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={emailVisible ? zhCN.setup.emailSignInCollapse : zhCN.setup.emailSignIn}
                            disabled={busy}
                            onPress={() => {
                              if (emailVisible) {
                                clearVerification()
                                setShowPassword(false)
                              } else {
                                setShowPassword(true)
                                setLoginMethod('password')
                              }
                            }}
                            style={({ pressed }) => [styles.altButton, pressed && styles.providerButtonPressed]}
                          >
                            <Mail size={18} color={colors.ink} />
                            <Text style={styles.altButtonText}>
                              {emailVisible ? zhCN.setup.emailSignInCollapse : zhCN.setup.emailSignIn}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    )}
                  </>}
          </View>

        </Screen>
      </BlurHeaderFrame>
      <Modal visible={scannerOpen} animationType="slide" onRequestClose={closeScanner} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: '#05090A' }}>
          {cameraPermission?.granted === true && (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={event => { if (scannerOpen) void handlePairScan(event.data) }}
            />
          )}
          <QrScannerOverlay error={pairError} onClose={closeScanner} />
        </View>
      </Modal>
      <Modal visible={serverExpanded} transparent animationType="fade" onRequestClose={closeServerEditor} statusBarTranslucent>
        <KeyboardAvoidingView behavior="padding" style={styles.serverBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={zhCN.common.close} onPress={closeServerEditor} />
          <View style={[styles.serverDialog, { maxHeight: sheetMaxHeight }]} accessibilityViewIsModal>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.serverDialogContent}>
              <Text style={styles.serverDialogTitle} accessibilityRole="header">{zhCN.setup.switchServer}</Text>
                <Field label={zhCN.setup.server} value={serverDraft} onChangeText={value => {
                  qrRun.current += 1
                  setQrLogin(undefined)
                  setQrPhase('idle')
                  setShowQr(false)
                  setServerDraft(value)
                  setServerError(undefined)
                }} editable={!busy && !oauthFlowBusy} autoCapitalize="none" autoCorrect={false} keyboardType="url" hint={zhCN.setup.switchServerHint} placeholder="https://remote.example.com" />
                {serverError !== undefined && <Text accessibilityRole="alert" style={styles.preferenceError}>{serverError}</Text>}
                <View style={styles.serverActions}>
                  <View style={styles.flex}>
                    <Button label={zhCN.setup.saveServer} onPress={() => void saveServer()} loading={busy} disabled={oauthFlowBusy || !serverDirty || serverDraft.trim() === ''} />
                  </View>
                  <View style={styles.flex}>
                    <Button label={zhCN.common.cancel} variant="secondary" disabled={busy} onPress={closeServerEditor} />
                  </View>
                </View>
                <Button
                  label={zhCN.serverProfiles.title}
                  variant="secondary"
                  disabled={busy || oauthFlowBusy}
                  onPress={() => {
                    setServerError(undefined)
                    setServerExpanded(false)
                    setProfilesOpen(true)
                  }}
                />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <ServerProfilesModal
        visible={profilesOpen}
        onClose={() => setProfilesOpen(false)}
        onActivated={url => {
          setServerUrl(url)
          setServerDraft(url)
          lastServerUrl.current = url
          setProviderReload(value => value + 1)
          setPassword('')
          clearVerification()
          setQrLogin(undefined)
          setQrPhase('idle')
          setShowQr(false)
        }}
      />
    </View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    hero: { width: '100%', maxWidth: 400, alignSelf: 'center', alignItems: 'center', paddingTop: spacing.xl, paddingHorizontal: spacing.lg },
    wordmarkRow: { alignItems: 'center', marginTop: spacing.md },
    wordmark: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: 0.8, color: colors.ink },
    heroLead: { ...type.small, color: colors.muted, textAlign: 'center', marginTop: spacing.xs, maxWidth: 340 },
    httpWarning: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 7,
      marginTop: spacing.sm, maxWidth: 360, paddingHorizontal: spacing.sm, paddingVertical: 8,
      borderRadius: radius.md, backgroundColor: colors.dangerSoft,
      borderWidth: 1, borderColor: colors.danger,
    },
    httpWarningText: { ...type.caption, color: colors.danger, lineHeight: 17, flex: 1, fontSize: 11.5 },
    loginCard: { width: '100%', maxWidth: 400, alignSelf: 'center', marginTop: spacing.xxl, gap: spacing.sm, paddingHorizontal: spacing.lg },
    loginLoading: { minHeight: 172, alignItems: 'center', justifyContent: 'center' },
    providerButton: { minHeight: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 52, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    providerIcon: { position: 'absolute', left: spacing.md + 2, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
    providerButtonText: { ...type.smallStrong, fontSize: 16, color: colors.ink },
    providerButtonPressed: { opacity: 0.7 },
    providerButtonDisabled: { opacity: 0.5 },
    oauthHint: { ...type.caption, color: colors.muted, textAlign: 'center', marginTop: spacing.xxs },
    passwordHint: { ...type.caption, color: colors.muted, textAlign: 'center', marginTop: spacing.xs },
    retryRow: { alignSelf: 'stretch' },
    orDivider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.sm },
    orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
    orText: { ...type.caption, color: colors.muted },
    altRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xxs },
    altButton: { flexGrow: 1, flexBasis: 'auto', minHeight: 44, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, backgroundColor: colors.surfaceStrong },
    altButtonText: { ...type.smallStrong, color: colors.ink },
    emailForm: { gap: spacing.sm },
    loginInput: { minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, backgroundColor: colors.surface, color: colors.ink, fontSize: 16 },
    emailSubmit: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: spacing.xxs, backgroundColor: colors.surfaceStrong },
    emailSubmitReady: { backgroundColor: colors.primary },
    emailSubmitText: { ...type.smallStrong, fontSize: 16, color: colors.muted },
    emailSubmitTextReady: { color: colors.onPrimary ?? colors.white },
    textLink: { minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.sm },
    textLinkLabel: { ...type.smallStrong, color: colors.primary },
    textLinkDisabled: { opacity: 0.5 },
    loginFooter: { marginTop: 'auto', paddingTop: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    loginCreditLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.xs },
    loginCreditName: { ...type.caption, color: colors.primary, textDecorationLine: 'underline' },
    serverActions: { flexDirection: 'row', gap: spacing.sm },
    serverBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: colors.modalBackdrop },
    serverDialog: { width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
    serverDialogContent: { gap: spacing.md },
    serverDialogTitle: { ...type.heading, color: colors.ink },
    qrPanel: { alignItems: 'center', gap: spacing.md },
    qrTitle: { ...type.heading, fontSize: 18, color: colors.ink, textAlign: 'center' },
    qrSegment: { flex: 1, minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.sm, paddingHorizontal: spacing.sm },
    qrFrame: { width: 264, height: 264, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', padding: spacing.md, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border },
    qrActions: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg },
    qrHint: { ...type.caption, color: colors.muted, textAlign: 'center', maxWidth: 420 },
    qrMessage: { ...type.small, color: colors.muted, textAlign: 'center', maxWidth: 420 },
    preferenceError: { ...type.caption, color: colors.danger },
    pairHelpToggle: { alignSelf: 'center', minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.sm },
    pairHelpToggleText: { ...type.caption, fontSize: 13, fontWeight: '600', color: colors.muted, textDecorationLine: 'underline' },
    pairHelpCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.sm,
    },
    pairHelpHeading: { ...type.smallStrong, fontSize: 14.5, color: colors.ink },
    pairHelpRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    pairHelpNum: { width: 21, height: 21, borderRadius: 10.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, marginTop: 1 },
    pairHelpNumText: { ...type.caption, fontSize: 11.5, fontWeight: '800', color: colors.primary },
    pairHelpStepText: { ...type.caption, fontSize: 13, lineHeight: 19, color: colors.muted, flex: 1 },
    pairHelpCommand: {
      flexDirection: 'row', alignItems: 'center', gap: 7,
      backgroundColor: colors.surfaceStrong, borderRadius: radius.sm,
      borderWidth: 1, borderColor: colors.border,
      paddingHorizontal: spacing.sm, paddingVertical: 9,
    },
    pairHelpCommandText: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12, color: colors.ink, flexShrink: 1 },
    segmentRow: { flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: colors.surfaceStrong },
    segmentButtonActive: { backgroundColor: colors.surface, ...floatingShadow(colors) },
    segmentButtonText: { ...type.small, fontSize: 15, color: colors.muted, textAlign: 'center' },
    segmentButtonTextActive: { color: colors.ink, fontWeight: '600' },
  })
}
