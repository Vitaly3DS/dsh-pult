import {
  DEFAULT_ONBOARDING_STATE,
  loadOnboardingState,
  saveOnboardingState,
  type OnboardingState,
} from './storage'

export type { OnboardingState }

let cached: OnboardingState | undefined
let pending: Promise<OnboardingState> | undefined
let loaded = false
let replayToken = 0
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of [...listeners]) {
    try { listener() } catch { /* a listener must never break persistence */ }
  }
}

export function getOnboardingStateSnapshot(): OnboardingState {
  return cached ?? DEFAULT_ONBOARDING_STATE
}

export function isOnboardingLoaded(): boolean {
  return loaded
}

export function getOnboardingReplayToken(): number {
  return replayToken
}

export function subscribeOnboarding(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Load the flags once per app process; repeated calls share one SecureStore read. */
export function ensureOnboardingState(): Promise<OnboardingState> {
  if (cached !== undefined) return Promise.resolve(cached)
  if (pending !== undefined) return pending
  pending = loadOnboardingState()
    .then(state => {
      cached = state
      loaded = true
      pending = undefined
      emit()
      return state
    })
    .catch(() => {
      // SecureStore being temporarily unavailable must not block the app or the tour.
      cached = { ...DEFAULT_ONBOARDING_STATE }
      loaded = true
      pending = undefined
      emit()
      return cached
    })
  return pending
}

export async function markOnboardingSeen(key: keyof OnboardingState): Promise<void> {
  const current = cached ?? await ensureOnboardingState()
  if (current[key] === true) return
  cached = { ...current, [key]: true }
  emit()
  try {
    await saveOnboardingState(cached)
  } catch {
    // Best effort: the in-memory flag still hides the hint for this session.
  }
}

/** Re-open the welcome tour from «О приложении» or settings without resetting other hints. */
export function requestOnboardingTourReplay(): void {
  replayToken += 1
  emit()
}

/** Test-only reset of the module cache. */
export function resetOnboardingMemoryForTesting(): void {
  cached = undefined
  pending = undefined
  loaded = false
  replayToken = 0
}
