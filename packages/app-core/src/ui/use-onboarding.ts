import { useEffect, useState } from 'react'
import {
  ensureOnboardingState,
  getOnboardingReplayToken,
  getOnboardingStateSnapshot,
  isOnboardingLoaded,
  markOnboardingSeen,
  subscribeOnboarding,
  type OnboardingState,
} from '../services/onboarding'

export interface OnboardingController {
  state: OnboardingState
  ready: boolean
  markSeen: (key: keyof OnboardingState) => Promise<void>
  replayToken: number
}

/** Subscribe a screen to the persisted onboarding flags (welcome tour + coach marks). */
export function useOnboarding(): OnboardingController {
  const [, setVersion] = useState(0)
  useEffect(() => {
    const unsubscribe = subscribeOnboarding(() => setVersion(value => value + 1))
    void ensureOnboardingState()
    return unsubscribe
  }, [])
  return {
    state: getOnboardingStateSnapshot(),
    ready: isOnboardingLoaded(),
    markSeen: markOnboardingSeen,
    replayToken: getOnboardingReplayToken(),
  }
}
