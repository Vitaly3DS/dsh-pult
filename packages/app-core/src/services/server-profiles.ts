import * as SecureStore from 'expo-secure-store'

/**
 * Locally saved ПУЛЬТ Remote Server profiles. Adresy and account labels stay
 * in Keystore-backed SecureStore on this phone only: they are never bundled
 * into the app, sent to other servers or logged. Switching profiles still
 * clears the old server's tokens, pinned hosts and device credentials, so
 * two servers never share auth material.
 */
export interface ServerProfile {
  id: string
  name: string
  url: string
  account?: string
  lastUsedAt: number
}

const KEY = 'dshremote.server-profiles.v1'
const MAX_PROFILES = 12
const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

function newId(): string {
  return `srv-${Date.now().toString(36)}-${Math.floor(Math.random() * 0x100000).toString(36)}`
}

export function suggestedProfileName(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.port.length > 0 ? `${parsed.hostname}:${parsed.port}` : parsed.hostname
  } catch {
    return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
  }
}

function normalizeStored(value: unknown): ServerProfile[] {
  if (!Array.isArray(value)) return []
  const out: ServerProfile[] = []
  for (const raw of value) {
    if (typeof raw !== 'object' || raw === null) continue
    const item = raw as Partial<ServerProfile>
    if (typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.url !== 'string') continue
    if (item.url.length === 0 || item.name.trim().length === 0) continue
    out.push({
      id: item.id,
      name: item.name.trim().slice(0, 60),
      url: item.url,
      ...(typeof item.account === 'string' && item.account.length > 0 ? { account: item.account } : {}),
      lastUsedAt: typeof item.lastUsedAt === 'number' ? item.lastUsedAt : 0,
    })
  }
  return out.slice(0, MAX_PROFILES)
}

export async function loadServerProfiles(): Promise<ServerProfile[]> {
  try {
    const raw = await SecureStore.getItemAsync(KEY, secureOptions)
    if (raw === null) return []
    return normalizeStored(JSON.parse(raw) as unknown)
  } catch {
    return []
  }
}

async function persist(profiles: ServerProfile[]): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(profiles.slice(0, MAX_PROFILES)), secureOptions)
  } catch {
    // Keep the in-memory list usable; persistence is retried on the next edit.
  }
}

export interface EnsureProfilesResult {
  profiles: ServerProfile[]
  activeId?: string
}

/**
 * Load saved profiles and make sure the currently configured server is in the
 * list. This is also the migration path for installations that predate saved
 * profiles. Never renames an existing profile automatically.
 */
export async function ensureServerProfiles(activeUrl?: string, account?: string): Promise<EnsureProfilesResult> {
  let profiles = await loadServerProfiles()
  let activeId = activeUrl === undefined ? undefined : profiles.find(item => item.url === activeUrl)?.id
  if (activeUrl !== undefined) {
    if (activeId === undefined) {
      if (profiles.length >= MAX_PROFILES) return { profiles, activeId }
      const profile: ServerProfile = {
        id: newId(),
        name: suggestedProfileName(activeUrl),
        url: activeUrl,
        ...(account === undefined ? {} : { account }),
        lastUsedAt: Date.now(),
      }
      profiles = [...profiles, profile]
      activeId = profile.id
      await persist(profiles)
    } else if (account !== undefined) {
      profiles = profiles.map(item => item.id === activeId ? { ...item, account, lastUsedAt: Date.now() } : item)
      await persist(profiles)
    }
  }
  return { profiles, activeId }
}

/** Insert or update by URL and mark it as the most recently used profile. */
export async function saveServerProfile(input: { name?: string; url: string; account?: string; activate?: boolean }): Promise<ServerProfile | undefined> {
  const existing = await loadServerProfiles()
  const same = existing.find(item => item.url === input.url)
  if (same === undefined && existing.length >= MAX_PROFILES) return undefined
  const now = Date.now()
  const profile: ServerProfile = same === undefined
    ? {
        id: newId(),
        name: (input.name?.trim() || suggestedProfileName(input.url)).slice(0, 60),
        url: input.url,
        ...(input.account === undefined ? {} : { account: input.account }),
        lastUsedAt: now,
      }
    : {
        ...same,
        ...(input.name?.trim() ? { name: input.name.trim().slice(0, 60) } : {}),
        ...(input.account === undefined ? {} : { account: input.account }),
        lastUsedAt: now,
      }
  const next = [profile, ...existing.filter(item => item.id !== profile.id)].slice(0, MAX_PROFILES)
  await persist(next)
  return profile
}

/** Rename a profile; returns false if the name is empty or the profile vanished. */
export async function renameServerProfile(id: string, name: string): Promise<boolean> {
  const trimmed = name.trim().slice(0, 60)
  if (trimmed.length === 0) return false
  const existing = await loadServerProfiles()
  if (!existing.some(item => item.id === id)) return false
  await persist(existing.map(item => item.id === id ? { ...item, name: trimmed } : item))
  return true
}

export async function removeServerProfile(id: string): Promise<void> {
  const existing = await loadServerProfiles()
  await persist(existing.filter(item => item.id !== id))
}

export async function touchServerProfileAccount(id: string, account?: string): Promise<void> {
  if (account === undefined) return
  const existing = await loadServerProfiles()
  await persist(existing.map(item => item.id === id ? { ...item, account } : item))
}
