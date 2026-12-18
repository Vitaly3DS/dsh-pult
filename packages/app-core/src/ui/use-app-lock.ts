import { useEffect, useState } from 'react'
import {
  ensureReadyAppLock,
  getAppLockSnapshot,
  subscribeAppLock,
  type AppLockSnapshot,
} from '../services/app-lock'

/** Subscribe a component to the local app lock state. */
export function useAppLock(): AppLockSnapshot {
  const [, setVersion] = useState(0)
  useEffect(() => {
    const unsubscribe = subscribeAppLock(() => setVersion(value => value + 1))
    void ensureReadyAppLock()
    return unsubscribe
  }, [])
  return getAppLockSnapshot()
}
