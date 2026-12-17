export interface Account { account: string }
export interface Device {
  deviceId: string; name: string; role: 'host' | 'client'; platform: string;
  clientVersion: string; harnessVersion?: string; online: boolean; lastSeenAt?: number;
}
export interface DeviceList { items: Device[]; serverUrl: string; transport: string }

/** A request failure identified by a stable code; UI copy is localized in i18n.tsx. */
export class RequestError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code)
    this.name = 'RequestError'
  }
}

export async function api<T>(path: string, body?: unknown, method?: 'GET' | 'POST' | 'DELETE'): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new RequestError('NETWORK', 0)
  }
  let data: { error?: { code?: string } } & T
  try {
    data = await response.json()
  } catch {
    throw new RequestError('UNKNOWN', response.status)
  }
  if (!response.ok) {
    throw new RequestError(typeof data.error?.code === 'string' ? data.error.code : 'UNKNOWN', response.status)
  }
  return data as T
}
