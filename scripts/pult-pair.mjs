#!/usr/bin/env node
// One-time QR onboarding: log in to the self-hosted ПУЛЬТ server with the owner
// account, request a short-lived pairing code and print the QR that the Android
// app scans. Password never leaves this process except to the configured server.
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'
import QRCode from 'qrcode'

function parseEnvFile(path) {
  const result = {}
  if (!existsSync(path)) return result
  for (const raw of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const index = line.indexOf('=')
    if (index <= 0) continue
    let value = line.slice(index + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
    result[line.slice(0, index).trim()] = value
  }
  return result
}

function arg(name) {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : undefined
}

const envArg = arg('--env-file') ?? arg('-e')
const envPath = resolve(envArg ?? 'deploy/selfhosted/.env')
const pngArg = arg('--png')
const writePng = !process.argv.includes('--no-png')
const openPng = process.argv.includes('--open')
const pngPath = resolve(pngArg ?? 'pult-pair-qr.png')
const fromFile = parseEnvFile(envPath)
const env = { ...process.env, ...fromFile }
const account = env.DSH_SERVER_ACCOUNT?.trim()
const password = env.DSH_SERVER_PASSWORD
const publicUrl = (env.DSH_SERVER_PUBLIC_URL ?? '').trim().replace(/\/+$/, '')
if (!account || !password || !publicUrl) {
  console.error('Не заданы DSH_SERVER_ACCOUNT / DSH_SERVER_PASSWORD / DSH_SERVER_PUBLIC_URL.')
  console.error(`Укажите их в ${envPath} (см. deploy/selfhosted/.env.example) или передайте --env-file <путь>.`)
  process.exit(2)
}
if (!/^https?:\/\//i.test(publicUrl)) {
  console.error('DSH_SERVER_PUBLIC_URL должен начинаться с http:// или https://')
  process.exit(2)
}

async function request(path, options) {
  const response = await fetch(`${publicUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
  })
  // Keep response bodies out of logs if the account/credentials are wrong.
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const code = data?.error?.code ?? `HTTP_${response.status}`
    throw new Error(`${path} → ${code}`)
  }
  return data
}

let login
try {
  login = await request('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: account, password }),
  })
} catch (error) {
  console.error(`Не удалось войти на ${publicUrl}: ${error.message}`)
  console.error('Проверьте DSH_SERVER_ACCOUNT, DSH_SERVER_PASSWORD и доступность сервера.')
  process.exit(1)
}
if (typeof login?.token !== 'string' || login.token.length < 16) {
  console.error('Сервер не вернул токен входа.')
  process.exit(1)
}

let pairing
try {
  pairing = await request('/api/v1/pairing/code', {
    method: 'POST',
    headers: { Authorization: `Bearer ${login.token}` },
    body: '{}',
  })
} catch (error) {
  console.error(`Не удалось создать QR-код сопряжения: ${error.message}`)
  console.error('Проверьте, что на сервере установлена версия с поддержкой QR-сопряжения (0.6.14-pult.1+).')
  process.exit(1)
}
if (typeof pairing?.payload !== 'string' || typeof pairing?.code !== 'string') {
  console.error('Сервер вернул неполный ответ сопряжения.')
  process.exit(1)
}

let onlineHosts = []
try {
  const devices = await request('/api/v1/account/devices', {
    headers: { Authorization: `Bearer ${login.token}` },
  })
  onlineHosts = Array.isArray(devices?.items)
    ? devices.items.filter(item => item?.role === 'host' && item?.online === true).map(item => item?.name ?? 'DSH Host')
    : []
} catch {
  // Older servers may not expose the account device list to this token; the pairing code still works.
  onlineHosts = []
}

const seconds = Number.isFinite(pairing.ttlSeconds) ? pairing.ttlSeconds : 300
console.log('')
console.log('ПУЛЬТ — подключение телефона по QR')
console.log('1. Установите APK ПУЛЬТ из GitHub Releases на телефон.')
console.log('2. Нажмите в приложении «Сканировать QR с компьютера» и разрешите камеру.')
console.log('3. Наведите камеру на код ниже. Код одноразовый, действует ' + Math.round(seconds / 60) + ' мин.')
if (onlineHosts.length > 0) {
  console.log('Хост DSH online: ' + onlineHosts.join(', ') + ' — после сканирования он появится в приложении.')
} else {
  console.log('ВНИМАНИЕ: на сервере сейчас нет online-хоста DSH. Установите плагин dsh-pult-host в DSH на компьютере')
  console.log('и войдите в тот же аккаунт в настройках Remote-плагина, затем запустите команду снова.')
}
console.log('')
console.log(await QRCode.toString(pairing.payload, { type: 'terminal', small: true }))
if (writePng) {
  await QRCode.toFile(pngPath, pairing.payload, {
    width: 720,
    margin: 2,
    color: { dark: '#0C1112', light: '#FFFFFF' },
  })
}
console.log(`Сервер: ${pairing.serverUrl ?? publicUrl}`)
console.log(`Код: ${pairing.code} (действует до ${new Date(pairing.expiresAt).toLocaleTimeString('ru-RU')})`)
console.log(`Ссылка для QR: ${pairing.payload}`)
if (writePng) console.log(`QR-картинка: ${pngPath}${openPng ? ' (открываю…)' : ''}`)
console.log('')
console.log('Сервер ПУЛЬТ уже работает; для входа в DSH нужен online-хост из строки выше.')
if (writePng && openPng) {
  if (process.platform === 'win32') spawn('cmd.exe', ['/c', 'start', '', pngPath], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
  else if (process.platform === 'darwin') spawn('open', [pngPath], { detached: true, stdio: 'ignore' }).unref()
  else spawn('xdg-open', [pngPath], { detached: true, stdio: 'ignore' }).unref()
}
