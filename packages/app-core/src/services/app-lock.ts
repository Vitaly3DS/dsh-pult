import * as Crypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { strings } from '../locales/i18n'

/**
 * Local app lock (Telegram-style): a numeric PIN, optional biometrics,
 * auto-lock on background and a short step-up window for dangerous actions.
 * The PIN itself never leaves the device and is only stored as a salted
 * PBKDF2-HMAC-SHA256 hash in the Android Keystore-backed SecureStore.
 */

export type AutoLockDelay = 'immediate' | '1m' | '5m' | '1h'

export interface AppLockSettings {
  enabled: boolean
  pinLength: number
  salt: string
  hash: string
  iterations: number
  biometrics: boolean
  autoLock: AutoLockDelay
}

interface StoredAppLock extends AppLockSettings {
  failedAttempts: number
  lockoutUntil: number
}

export type AppLockChallengeMode = 'unlock' | 'step-up'

export interface AppLockChallenge {
  mode: AppLockChallengeMode
  reason?: string
}

export interface AppLockSnapshot {
  ready: boolean
  enabled: boolean
  locked: boolean
  biometrics: boolean
  biometricsAvailable: boolean
  autoLock: AutoLockDelay
  pinLength: number
  challenge?: AppLockChallenge
  lockoutUntil: number
  failedAttempts: number
}

const KEY = 'dshremote.app-lock.v1'
const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}
// Local PIN verification runs in Hermes JS: 10k PBKDF2 iterations take ~1 s
// on the test phone. Online guessing is bounded by the 5-attempt backoff, and
// the hash itself lives inside Keystore-encrypted SecureStore.
const ITERATIONS = 10_000
const MAX_ATTEMPTS_BEFORE_LOCKOUT = 5
const STEP_UP_GRACE_MS = 90_000
const DELAY_MS: Record<AutoLockDelay, number> = {
  immediate: 0,
  '1m': 60_000,
  '5m': 300_000,
  '1h': 3_600_000,
}

const DEFAULT_STORED: StoredAppLock = {
  enabled: false,
  pinLength: 0,
  salt: '',
  hash: '',
  iterations: ITERATIONS,
  biometrics: false,
  autoLock: 'immediate',
  failedAttempts: 0,
  lockoutUntil: 0,
}

let stored: StoredAppLock = DEFAULT_STORED
let ready = false
let loading: Promise<void> | undefined
let locked = false
let unlockedAt = 0
let backgroundAt = 0
let biometricsAvailable = false
let challenge: AppLockChallenge | undefined
let challengeResolve: ((unlocked: boolean) => void) | undefined
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of [...listeners]) {
    try { listener() } catch { /* UI listeners must not break lock state */ }
  }
}

function hexBytes(hex: string): Uint8Array {
  const out = new Uint8Array(Math.floor(hex.length / 2))
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

function bytesHex(bytes: Uint8Array): string {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

function randomHex(bytes = 16): string {
  return bytesHex(Crypto.getRandomBytes(bytes))
}

async function derivePin(pin: string, saltHex: string, iterations: number): Promise<string> {
  const derived = await pbkdf2Async(sha256, pin, hexBytes(saltHex), { c: iterations, dkLen: 32 })
  return bytesHex(derived)
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function persist(): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(stored), secureOptions)
  } catch {
    // The in-memory lock still works for this session if SecureStore is unavailable.
  }
}

export function subscribeAppLock(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function getAppLockSnapshot(): AppLockSnapshot {
  return {
    ready,
    enabled: stored.enabled,
    locked: stored.enabled && locked,
    biometrics: stored.biometrics,
    biometricsAvailable,
    autoLock: stored.autoLock,
    pinLength: stored.pinLength,
    challenge,
    lockoutUntil: stored.lockoutUntil,
    failedAttempts: stored.failedAttempts,
  }
}

export function isAppLockEnabled(): boolean {
  return stored.enabled
}

export function isAppLocked(): boolean {
  return stored.enabled && locked
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export function isAppLockoutActive(): boolean {
  return stored.lockoutUntil > Date.now()
}

export function lockoutRemainingSeconds(): number {
  return Math.max(0, Math.ceil((stored.lockoutUntil - Date.now()) / 1000))
}

export async function initializeAppLock(): Promise<void> {
  if (ready) return
  if (loading !== undefined) return loading
  loading = (async () => {
    try {
      const value = await SecureStore.getItemAsync(KEY, secureOptions)
      if (value !== null) {
        const parsed = JSON.parse(value) as Partial<StoredAppLock>
        stored = {
          ...DEFAULT_STORED,
          enabled: parsed.enabled === true,
          pinLength: typeof parsed.pinLength === 'number' ? parsed.pinLength : 0,
          salt: typeof parsed.salt === 'string' ? parsed.salt : '',
          hash: typeof parsed.hash === 'string' ? parsed.hash : '',
          iterations: typeof parsed.iterations === 'number' && parsed.iterations >= 10_000 ? parsed.iterations : ITERATIONS,
          biometrics: parsed.biometrics === true,
          autoLock: parsed.autoLock === 'immediate' || parsed.autoLock === '1m' || parsed.autoLock === '5m' || parsed.autoLock === '1h' ? parsed.autoLock : 'immediate',
          failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
          lockoutUntil: typeof parsed.lockoutUntil === 'number' ? parsed.lockoutUntil : 0,
        }
        // A damaged settings record must never silently unlock the app.
        if (stored.enabled && (stored.hash.length === 0 || stored.salt.length === 0 || stored.pinLength < 4)) {
          stored = { ...DEFAULT_STORED }
        }
      }
    } catch {
      stored = { ...DEFAULT_STORED }
    }
    try {
      const localAuth = await import('expo-local-authentication')
      const hasHardware = await localAuth.hasHardwareAsync()
      const enrolled = hasHardware ? await localAuth.isEnrolledAsync() : false
      biometricsAvailable = hasHardware && enrolled
      if (!biometricsAvailable) stored.biometrics = false
    } catch {
      biometricsAvailable = false
    }
    locked = stored.enabled
    ready = true
    loading = undefined
    emit()
  })()
  return loading
}

export function ensureReadyAppLock(): Promise<void> {
  return initializeAppLock()
}

export async function hasBiometricsAvailable(): Promise<boolean> {
  try {
    const localAuth = await import('expo-local-authentication')
    const hasHardware = await localAuth.hasHardwareAsync()
    return hasHardware && await localAuth.isEnrolledAsync()
  } catch {
    return false
  }
}

export async function authenticateWithBiometrics(promptMessage?: string): Promise<boolean> {
  if (!stored.enabled || !stored.biometrics) return false
  try {
    const available = await hasBiometricsAvailable()
    biometricsAvailable = available
    if (!available) return false
    const localAuth = await import('expo-local-authentication')
    const result = await localAuth.authenticateAsync({
      promptMessage: promptMessage ?? strings.appLock.biometricsPrompt,
      cancelLabel: strings.appLock.cancel,
      disableDeviceFallback: true,
      requireConfirmation: false,
    })
    if (!result.success) return false
    markUnlocked()
    return true
  } catch {
    return false
  }
}

function markUnlocked(): void {
  stored = { ...stored, failedAttempts: 0, lockoutUntil: 0 }
  locked = false
  unlockedAt = Date.now()
  backgroundAt = 0
  void persist()
  resolveChallenge(true)
  emit()
}

/** Rehash an old record with the current cost after a successful PIN entry. */
async function migrateIterationsIfNeeded(pin: string): Promise<void> {
  if (stored.iterations === ITERATIONS) return
  const salt = randomHex(16)
  const hash = await derivePin(pin, salt, ITERATIONS)
  stored = { ...stored, iterations: ITERATIONS, salt, hash }
  await persist()
}

async function verifyPinInternal(pin: string): Promise<boolean> {
  if (!stored.enabled || stored.hash.length === 0 || stored.salt.length === 0) return false
  if (isAppLockoutActive()) return false
  const candidate = await derivePin(pin, stored.salt, stored.iterations)
  const ok = constantTimeEqual(candidate, stored.hash)
  if (ok) return true
  const attempts = stored.failedAttempts + 1
  let lockoutUntil = stored.lockoutUntil
  if (attempts >= MAX_ATTEMPTS_BEFORE_LOCKOUT) {
    const over = Math.floor(attempts / MAX_ATTEMPTS_BEFORE_LOCKOUT) - 1
    lockoutUntil = Date.now() + Math.min(300_000, 30_000 * 2 ** Math.max(0, over))
  }
  stored = { ...stored, failedAttempts: attempts, lockoutUntil }
  void persist()
  emit()
  return false
}

/** Check a PIN without changing lock state (used for setup screens). */
export async function checkAppLockPin(pin: string): Promise<boolean> {
  if (!stored.enabled) return false
  if (isAppLockoutActive()) return false
  const candidate = await derivePin(pin, stored.salt, stored.iterations)
  return constantTimeEqual(candidate, stored.hash)
}

/** Try to unlock with the numeric PIN; returns true on success. */
export async function unlockWithPin(pin: string): Promise<boolean> {
  const ok = await verifyPinInternal(pin)
  if (ok) {
    await migrateIterationsIfNeeded(pin)
    markUnlocked()
  }
  return ok
}

export function lockAppNow(): void {
  if (!stored.enabled) return
  locked = true
  unlockedAt = 0
  backgroundAt = 0
  emit()
}

export function onAppStateChange(next: 'active' | 'background' | 'inactive' | string): void {
  if (!ready || !stored.enabled) return
  if (next === 'background') {
    if (locked) return
    backgroundAt = Date.now()
    if (stored.autoLock === 'immediate') lockAppNow()
    return
  }
  if (next === 'active' && !locked && backgroundAt > 0) {
    const elapsed = Date.now() - backgroundAt
    backgroundAt = 0
    if (elapsed >= DELAY_MS[stored.autoLock]) lockAppNow()
  }
}

/**
 * Ask for a fresh PIN/biometric confirmation before a dangerous mutation.
 * Returns true immediately when app lock is off or when the user has just
 * unlocked/confirmed within the 90-second step-up window.
 */
export async function requireSensitiveAction(reason?: string): Promise<boolean> {
  await initializeAppLock()
  if (!stored.enabled) return true
  if (locked) return false
  if (Date.now() - unlockedAt < STEP_UP_GRACE_MS) return true
  if (challenge !== undefined) {
    // Do not stack prompts: a second action waits for the existing one.
    return false
  }
  return new Promise<boolean>(resolve => {
    challenge = reason === undefined ? { mode: 'step-up' } : { mode: 'step-up', reason }
    challengeResolve = resolve
    emit()
  })
}

export function cancelAppLockChallenge(): void {
  if (challenge === undefined) return
  resolveChallenge(false)
  emit()
}

function resolveChallenge(ok: boolean): void {
  const resolve = challengeResolve
  challengeResolve = undefined
  challenge = undefined
  if (resolve !== undefined) resolve(ok)
}

export async function setAppLockPin(pin: string): Promise<boolean> {
  if (!isValidPin(pin)) return false
  const salt = randomHex(16)
  const hash = await derivePin(pin, salt, ITERATIONS)
  stored = {
    ...stored,
    enabled: true,
    pinLength: pin.length,
    salt,
    hash,
    iterations: ITERATIONS,
    failedAttempts: 0,
    lockoutUntil: 0,
  }
  locked = false
  unlockedAt = Date.now()
  backgroundAt = 0
  await persist()
  emit()
  return true
}

export async function disableAppLock(): Promise<void> {
  stored = { ...DEFAULT_STORED }
  locked = false
  unlockedAt = 0
  backgroundAt = 0
  resolveChallenge(false)
  await persist()
  emit()
}

export async function setBiometricsEnabled(enabled: boolean): Promise<boolean> {
  if (!stored.enabled) return false
  if (enabled) {
    const available = await hasBiometricsAvailable()
    biometricsAvailable = available
    if (!available) {
      emit()
      return false
    }
    try {
      const localAuth = await import('expo-local-authentication')
      const result = await localAuth.authenticateAsync({
        promptMessage: strings.appLock.biometricsPrompt,
        cancelLabel: strings.appLock.cancel,
        disableDeviceFallback: true,
        requireConfirmation: false,
      })
      if (!result.success) return false
    } catch {
      return false
    }
  }
  stored = { ...stored, biometrics: enabled }
  await persist()
  emit()
  return true
}

export async function setAutoLockDelay(delay: AutoLockDelay): Promise<void> {
  stored = { ...stored, autoLock: delay }
  await persist()
  emit()
}

/** Test-only reset of module state. */
export function resetAppLockMemoryForTesting(): void {
  stored = DEFAULT_STORED
  ready = false
  loading = undefined
  locked = false
  unlockedAt = 0
  backgroundAt = 0
  biometricsAvailable = false
  challenge = undefined
  challengeResolve = undefined
}
