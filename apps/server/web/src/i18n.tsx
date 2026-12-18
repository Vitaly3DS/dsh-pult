import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button } from 'antd'
import { RequestError } from './api'

const STORAGE_KEY = 'pult.server.lang'

const ru = {
  brandHomeAria: 'ПУЛЬТ — главная',
  appSubtitle: 'Безопасный удалённый доступ',
  home: 'Главная',
  github: 'GitHub',
  changelog: 'Изменения',
  releases: 'Релизы',
  switchLanguage: 'Switch interface language / Переключить язык интерфейса',
  switchToDark: 'Включить тёмную тему',
  switchToLight: 'Включить светлую тему',
  copy: 'Копировать',
  copied: 'Скопировано',
  getStarted: 'Начать',
  heroTitle: 'DeepSeek Harness — всегда под рукой.',
  heroSubtitle: 'ПУЛЬТ безопасно соединяет телефон или другой компьютер с DeepSeek Harness на вашей машине: смотрите прогресс, отвечайте на запросы и продолжайте работу.',
  learnMore: 'О проекте',
  viewGithub: 'Проект на GitHub',
  heroNote: 'Self-hosted: сервер и данные остаются под вашим контролем.',
  pluginAsideAria: 'Установка плагина и подключение',
  tabInstall: 'Установить плагин',
  tabConnect: 'Подключить компьютер',
  previewStatus: 'Предварительная версия · v0.6.11',
  installHeading: 'Хост-плагин для DeepSeek Harness',
  installDescription: 'Пакет dsh-pult-host готовится к публикации в npm. После релиза установите его в нужный профиль DSH одной командой.',
  schemeLabel: 'Команда',
  schemeHeading: 'Установка из npm',
  schemeHint: 'Для Desktop используйте --profile desktop',
  commandLabel: 'Команда DSH',
  connectMeta: 'Плагин уже установлен?',
  connectHeading: 'Подключите ваш компьютер',
  connectDescription: 'Запустите DeepSeek Harness на компьютере и укажите адрес вашего self-hosted сервера в настройках плагина.',
  connectStep1: 'Запустите DeepSeek Harness на рабочем компьютере',
  connectStep2: 'Установите и включите плагин ПУЛЬТ',
  connectStep3: 'Войдите в аккаунт вашего сервера и подключитесь с телефона',
  openLogin: 'Открыть страницу входа',
  securityTitle: 'Безопасное соединение. Код остаётся на вашем компьютере.',
  securitySubtitle: 'Сессии идут через сквозное шифрование, а сервер пересылает только шифротекст.',
  security1Title: 'Рабочие файлы не покидают компьютер',
  security1Text: 'Исходники и рабочая область остаются на хосте.',
  security2Title: 'Устройства под контролем',
  security2Text: 'Список авторизованных устройств и их статус видны в этом интерфейсе.',
  security3Title: 'Сквозное шифрование',
  security3Text: 'Доступ к сессиям есть только у доверенных устройств.',
  loginTitle: 'Вход',
  loginIntro: 'Войдите в аккаунт вашего self-hosted сервера ПУЛЬТ.',
  accountLabel: 'Аккаунт',
  accountPlaceholder: 'Введите аккаунт',
  accountRequired: 'Введите аккаунт',
  accountMax: 'Аккаунт не должен превышать 254 символа',
  passwordLabel: 'Пароль',
  passwordPlaceholder: 'Введите пароль',
  passwordRequired: 'Введите пароль',
  passwordMax: 'Пароль не должен превышать 1024 символа',
  signIn: 'Войти',
  loginFailed: 'Не удалось войти. Попробуйте ещё раз.',
  devicesTitle: 'Мои устройства',
  refresh: 'Обновить',
  serviceAddressTitle: 'Адрес сервера',
  loading: 'Загрузка…',
  serviceAddressHint: 'Хост и клиенты должны использовать этот адрес.',
  devicesStatusTitle: 'Статус устройств',
  onlineCount: '{online} из {total} в сети',
  noDevices: 'Устройств пока нет',
  updatedAt: 'Обновлено в {time}',
  logout: 'Выйти',
  logoutFailed: 'Не удалось выйти. Попробуйте ещё раз.',
  loadFailed: 'Не удалось загрузить данные. Попробуйте ещё раз.',
  renameFailed: 'Не удалось переименовать устройство. Попробуйте ещё раз.',
  removeFailed: 'Не удалось удалить устройство. Попробуйте ещё раз.',
  nameEmpty: 'Имя устройства не может быть пустым',
  save: 'Сохранить',
  cancel: 'Отмена',
  editNameAria: 'Переименовать устройство',
  delete: 'Удалить',
  deleteDeviceAria: 'Удалить устройство {name}',
  deleteConfirmTitle: 'Удалить устройство?',
  deleteConfirmDescription: 'После удаления устройству «{name}» потребуется повторный вход, чтобы снова подключиться. Удалить?',
  deleteOk: 'Удалить',
  deleteCancel: 'Отмена',
  colName: 'Имя устройства',
  colStatus: 'Статус',
  colRole: 'Роль',
  colPlatform: 'Система',
  colPluginVersion: 'Версия плагина',
  colHarnessVersion: 'Версия Harness',
  colActions: 'Действия',
  statusOnline: 'В сети',
  statusOffline: 'Не в сети',
  roleHost: 'Хост',
  roleClient: 'Клиент',
  checkingSession: 'Проверяем состояние входа…',
  errNetwork: 'Не удалось подключиться к серверу. Попробуйте ещё раз.',
  errAuthInvalid: 'Неверный аккаунт или пароль. Попробуйте ещё раз.',
  errSessionExpired: 'Сессия истекла. Войдите снова.',
  errRateLimited: 'Слишком много запросов. Попробуйте позже.',
  errDeviceNotFound: 'Устройство не найдено. Обновите список и попробуйте снова.',
  errDeviceRevoked: 'Устройство было отозвано. Войдите снова.',
  errRequest: 'Не удалось выполнить запрос. Попробуйте позже.',
} as const

type MessageKey = keyof typeof ru

const en: Record<MessageKey, string> = {
  brandHomeAria: 'ПУЛЬТ — home',
  appSubtitle: 'Secure remote access',
  home: 'Home',
  github: 'GitHub',
  changelog: 'Changelog',
  releases: 'Releases',
  switchLanguage: 'Switch interface language / Переключить язык интерфейса',
  switchToDark: 'Switch to dark theme',
  switchToLight: 'Switch to light theme',
  copy: 'Copy',
  copied: 'Copied',
  getStarted: 'Get started',
  heroTitle: 'Your DeepSeek Harness, always within reach.',
  heroSubtitle: 'ПУЛЬТ securely connects your phone or another computer to DeepSeek Harness on your machine: follow progress, answer prompts and continue work.',
  learnMore: 'About the project',
  viewGithub: 'View the project on GitHub',
  heroNote: 'Self-hosted: the server and your data stay under your control.',
  pluginAsideAria: 'Plugin installation and connection',
  tabInstall: 'Install plugin',
  tabConnect: 'Connect computer',
  previewStatus: 'Developer preview · v0.6.11',
  installHeading: 'Host plugin for DeepSeek Harness',
  installDescription: 'The dsh-pult-host package is being prepared for npm publication. Once released, install it into the DSH profile you use with one command.',
  schemeLabel: 'Command',
  schemeHeading: 'Install from npm',
  schemeHint: 'For Desktop use --profile desktop',
  commandLabel: 'DSH command',
  connectMeta: 'Plugin already installed?',
  connectHeading: 'Connect your computer',
  connectDescription: 'Start DeepSeek Harness on the computer and point it at your self-hosted server address in the plugin settings.',
  connectStep1: 'Start DeepSeek Harness on your work computer',
  connectStep2: 'Install and enable the ПУЛЬТ plugin',
  connectStep3: 'Sign in with your server account and connect from your phone',
  openLogin: 'Open the sign-in page',
  securityTitle: 'Secure connection. Code stays on your computer.',
  securitySubtitle: 'Sessions use end-to-end encryption; the server only relays ciphertext.',
  security1Title: 'Workspace files stay on the computer',
  security1Text: 'Source code and workspace files remain on the host.',
  security2Title: 'Devices in plain sight',
  security2Text: 'Authorized devices and their status are listed in this interface.',
  security3Title: 'End-to-end encryption',
  security3Text: 'Only trusted devices can access your sessions.',
  loginTitle: 'Sign in',
  loginIntro: 'Sign in with the account of your self-hosted ПУЛЬТ server.',
  accountLabel: 'Account',
  accountPlaceholder: 'Enter your account',
  accountRequired: 'Enter your account',
  accountMax: 'Account must not exceed 254 characters',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  passwordRequired: 'Enter your password',
  passwordMax: 'Password must not exceed 1024 characters',
  signIn: 'Sign in',
  loginFailed: 'Sign-in failed. Please try again.',
  devicesTitle: 'My devices',
  refresh: 'Refresh',
  serviceAddressTitle: 'Server address',
  loading: 'Loading…',
  serviceAddressHint: 'Host and clients must use this address.',
  devicesStatusTitle: 'Device status',
  onlineCount: '{online} of {total} online',
  noDevices: 'No devices yet',
  updatedAt: 'Updated at {time}',
  logout: 'Sign out',
  logoutFailed: 'Sign-out failed. Please try again.',
  loadFailed: 'Could not load data. Please try again.',
  renameFailed: 'Could not rename the device. Please try again.',
  removeFailed: 'Could not remove the device. Please try again.',
  nameEmpty: 'Device name cannot be empty',
  save: 'Save',
  cancel: 'Cancel',
  editNameAria: 'Rename device',
  delete: 'Delete',
  deleteDeviceAria: 'Delete device {name}',
  deleteConfirmTitle: 'Delete device?',
  deleteConfirmDescription: 'After removal, “{name}” will have to sign in again to reconnect. Delete it?',
  deleteOk: 'Delete',
  deleteCancel: 'Cancel',
  colName: 'Device name',
  colStatus: 'Status',
  colRole: 'Role',
  colPlatform: 'Platform',
  colPluginVersion: 'Plugin version',
  colHarnessVersion: 'Harness version',
  colActions: 'Actions',
  statusOnline: 'Online',
  statusOffline: 'Offline',
  roleHost: 'Host',
  roleClient: 'Client',
  checkingSession: 'Checking your session…',
  errNetwork: 'Could not connect to the server. Please try again.',
  errAuthInvalid: 'Incorrect account or password. Please try again.',
  errSessionExpired: 'Your session has expired. Please sign in again.',
  errRateLimited: 'Too many requests. Please try again later.',
  errDeviceNotFound: 'Device not found. Refresh the list and try again.',
  errDeviceRevoked: 'This device has been revoked. Please sign in again.',
  errRequest: 'The request failed. Please try again later.',
}

export type Language = 'ru' | 'en'
export type Translate = (key: MessageKey) => string

const dictionaries: Record<Language, Record<MessageKey, string>> = { ru, en }

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  toggleLanguage: () => void
  t: Translate
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

function isLanguage(value: string | null): value is Language {
  return value === 'ru' || value === 'en'
}

function initialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // Storage is optional; fall back to the browser language.
  }
  return window.navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && isLanguage(event.newValue)) setLanguageState(event.newValue)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Switching still works when storage is unavailable.
    }
  }, [])

  const toggleLanguage = useCallback(() => {
    setLanguageState(current => {
      const next: Language = current === 'ru' ? 'en' : 'ru'
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Switching still works when storage is unavailable.
      }
      return next
    })
  }, [])

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    toggleLanguage,
    t: (key: MessageKey) => dictionaries[language][key],
  }), [language, setLanguage, toggleLanguage])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used within LanguageProvider')
  return context
}

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { language, toggleLanguage, t } = useLanguage()
  return <Button
    type="text"
    className={`theme-toggle lang-toggle ${className}`}
    aria-label={t('switchLanguage')}
    title={t('switchLanguage')}
    onClick={toggleLanguage}
  >{language === 'ru' ? 'EN' : 'RU'}</Button>
}

const ERROR_KEYS: Record<string, MessageKey> = {
  NETWORK: 'errNetwork',
  AUTH_INVALID: 'errAuthInvalid',
  ACCOUNT_AUTH_REQUIRED: 'errSessionExpired',
  RATE_LIMITED: 'errRateLimited',
  DEVICE_NOT_FOUND: 'errDeviceNotFound',
  DEVICE_REVOKED: 'errDeviceRevoked',
}

export function errorMessage(error: unknown, t: Translate, fallback: MessageKey = 'errRequest'): string {
  if (error instanceof RequestError) {
    const key = ERROR_KEYS[error.code]
    if (key) return t(key)
  }
  return t(fallback)
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), template)
}
