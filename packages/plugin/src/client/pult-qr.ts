import QRCode from 'qrcode'
import type { ClientReact } from './types.js'
import type { Translate } from '../client-locale.js'

interface PultPairingResult {
  code: string
  expiresAt: number
  ttlSeconds: number
  serverUrl: string
  phoneUrl: string
  payload: string
}

type ControlCall = <T>(endpoint: string, payload?: unknown) => Promise<T>

function codeOf(reason: unknown): string | undefined {
  if (typeof reason !== 'object' || reason === null) return undefined
  for (const key of ['code', 'reason', 'errorCode'] as const) {
    const value = (reason as Record<string, unknown>)[key]
    if (typeof value === 'string') return value
  }
  const nested = (reason as { cause?: unknown }).cause
  return nested === undefined ? undefined : codeOf(nested)
}

/**
 * "Show QR for phone sign-in" panel used inside the host login form.
 * The QR is a one-time `pult://pair?url=<phone-reachable>&code=…` payload,
 * created by the local host plugin through the same self-hosted server. It
 * signs the ПУЛЬТ app in without exposing the owner's password in the QR.
 */
export function createPultQrPanel(React: ClientReact) {
  return function PultQrPanel(props: {
    control: ControlCall
    account: string
    password: string
    serverUrl?: string
    disabled: boolean
    /** Authorized host view: ask for the server password locally, without storing it. */
    askCredentials?: boolean
    t: Translate
  }): unknown {
    const { t } = props
    const [open, setOpen] = React.useState(false)
    const [busy, setBusy] = React.useState(false)
    const [result, setResult] = React.useState<PultPairingResult | undefined>(undefined)
    const [qrImage, setQrImage] = React.useState<string | undefined>(undefined)
    const [phoneUrl, setPhoneUrl] = React.useState('')
    const [error, setError] = React.useState<string | undefined>(undefined)
    const [now, setNow] = React.useState(Date.now())
    const [localAccount, setLocalAccount] = React.useState(props.account)
    const [localPassword, setLocalPassword] = React.useState('')
    const mounted = React.useRef(false)
    const run = React.useRef(0)

    React.useEffect(() => {
      mounted.current = true
      return () => { mounted.current = false; run.current += 1 }
    }, [])

    React.useEffect(() => {
      if (props.askCredentials === true) setLocalAccount(props.account)
    }, [props.account, props.askCredentials])

    const effectiveAccount = props.askCredentials === true ? localAccount : props.account
    const effectivePassword = props.askCredentials === true ? localPassword : props.password

    // Editing credentials or saving another server invalidates a displayed QR.
    React.useEffect(() => {
      run.current += 1
      setResult(undefined)
      setQrImage(undefined)
      setError(undefined)
      setBusy(false)
      setNow(Date.now())
    }, [props.account, props.password, props.serverUrl, localAccount, localPassword])

    const active = result !== undefined && result.expiresAt > now
    React.useEffect(() => {
      if (!open || result === undefined) return
      const timer = setInterval(() => setNow(Date.now()), 1000)
      return () => clearInterval(timer)
    }, [open, result])

    const generate = async (manualPhoneUrl: boolean): Promise<void> => {
      if (props.disabled || busy) return
      if (effectiveAccount.trim() === '' || effectivePassword === '') {
        setOpen(true)
        setError(t('phoneQrNeedCredentials'))
        return
      }
      const current = ++run.current
      setBusy(true)
      setError(undefined)
      try {
        const next = await props.control<PultPairingResult>('pult.pairing.code', {
          account: effectiveAccount,
          password: effectivePassword,
          ...(manualPhoneUrl && phoneUrl.trim() !== '' ? { phoneUrl: phoneUrl.trim() } : {}),
        })
        if (!mounted.current || current !== run.current) return
        const image = await QRCode.toDataURL(next.payload, { width: 220, margin: 1, errorCorrectionLevel: 'L' })
        if (!mounted.current || current !== run.current) return
        setResult(next)
        setPhoneUrl(next.phoneUrl)
        setQrImage(image)
        setNow(Date.now())
      } catch (reason) {
        if (!mounted.current || current !== run.current) return
        const code = codeOf(reason)
        if (code === 'LOGIN_FAILED' || code === 'AUTH_INVALID') setError(t('phoneQrLoginFailed'))
        else if (code === 'SERVER_UNREACHABLE') setError(t('phoneQrServerUnreachable'))
        else if (code === 'PHONE_URL_REQUIRED' || code === 'PHONE_URL_INVALID' || code === 'PHONE_URL_INSECURE') {
          setPhoneUrl(prev => prev === '' ? (props.serverUrl ?? '') : prev)
          setError(t('phoneQrPhoneUrlRequired'))
        } else if (code === 'SERVER_NOT_CONFIGURED') setError(t('saveServerBeforeLogin'))
        else setError(t('phoneQrFailed'))
        setResult(undefined)
        setQrImage(undefined)
      } finally {
        if (mounted.current && current === run.current) setBusy(false)
      }
    }

    const toggle = (): void => {
      if (busy) return
      if (open) {
        run.current += 1
        setOpen(false)
        setResult(undefined)
        setQrImage(undefined)
        setError(undefined)
        setBusy(false)
        return
      }
      setOpen(true)
      setPhoneUrl('')
      void generate(false)
    }

    const remaining = result === undefined ? 0 : Math.max(0, Math.ceil((result.expiresAt - now) / 1000))
    const expired = result !== undefined && remaining <= 0
    const canGenerate = !props.disabled && !busy && effectiveAccount.trim() !== '' && effectivePassword !== ''

    return React.createElement('div', { className: 'dshPultQr' },
      React.createElement('button', {
        type: 'button',
        className: 'dshPultQrToggle',
        'aria-expanded': open,
        disabled: props.disabled || (busy && !open),
        onClick: toggle,
      }, t(open ? 'hidePhoneQr' : 'showPhoneQr')),
      !open ? null : React.createElement('div', { className: 'dshPultQrPanel', role: 'region', 'aria-label': t('phoneQrTitle') },
        React.createElement('strong', { className: 'dshPultQrTitle' }, t('phoneQrTitle')),
        props.askCredentials === true ? React.createElement('div', { className: 'dshPultQrCredentials' },
          React.createElement('label', null,
            React.createElement('span', null, t('serverLoginLabel')),
            React.createElement('input', {
              type: 'email',
              value: localAccount,
              placeholder: t('serverLoginLabel'),
              'aria-label': t('serverLoginLabel'),
              disabled: busy || props.disabled,
              autoComplete: 'username',
              onChange: (event: Event) => { setLocalAccount((event.target as HTMLInputElement).value); setError(undefined) },
            })),
          React.createElement('label', null,
            React.createElement('span', null, t('serverPasswordLabel')),
            React.createElement('input', {
              type: 'password',
              value: localPassword,
              placeholder: t('serverPasswordLabel'),
              'aria-label': t('serverPasswordLabel'),
              disabled: busy || props.disabled,
              autoComplete: 'current-password',
              onChange: (event: Event) => { setLocalPassword((event.target as HTMLInputElement).value); setError(undefined) },
            }))) : null,
        qrImage !== undefined && !expired
          ? React.createElement('img', { src: qrImage, width: 200, height: 200, alt: t('phoneQrAlt') })
          : null,
        busy
          ? React.createElement('div', { className: 'dshRemoteLoginProgress', role: 'status', 'aria-live': 'polite' },
              React.createElement('span', { className: 'dshRemoteLoginSpinner', 'aria-hidden': true }),
              t('phoneQrLoading'))
          : null,
        result !== undefined && !expired
          ? React.createElement('p', { className: 'dshPultQrCountdown', role: 'status' }, t('phoneQrExpires', { seconds: remaining }))
          : null,
        expired ? React.createElement('p', { className: 'dshPultQrExpired', role: 'status' }, t('phoneQrExpired')) : null,
        error === undefined ? null : React.createElement('p', { className: 'dshRemoteError', role: 'alert' }, error),
        result !== undefined && !expired
          ? React.createElement('p', { className: 'dshPultQrHint' }, t('phoneQrHint'))
          : React.createElement('p', { className: 'dshPultQrHint' }, t('phoneQrShowHint')),
        React.createElement('label', { className: 'dshPultQrServer' },
          React.createElement('span', null, t('phoneQrServerLabel')),
          React.createElement('input', {
            type: 'url',
            value: phoneUrl,
            placeholder: t('phoneQrServerPlaceholder'),
            'aria-label': t('phoneQrServerLabel'),
            disabled: busy || props.disabled,
            autoComplete: 'url',
            onChange: (event: Event) => setPhoneUrl((event.target as HTMLInputElement).value),
          })),
        React.createElement('p', { className: 'dshPultQrServerHint' }, t('phoneQrServerHint')),
        React.createElement('button', {
          type: 'button',
          className: 'dshPultQrGenerate',
          disabled: busy || !canGenerate,
          onClick: () => void generate(true),
        }, t(busy ? 'phoneQrLoading' : expired || result !== undefined ? 'phoneQrRefresh' : 'phoneQrGenerate')),
        React.createElement('p', { className: 'dshPultQrHostNote' }, t('phoneQrHostNote'))))
  }
}
