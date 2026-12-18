import { Linking } from 'react-native'
import { Alert } from '../ui/alert'
import { strings as zhCN } from '../locales/i18n'

/** Neutral default server placeholder for self-hosted ПУЛЬТ; override with EXPO_PUBLIC_DSH_REMOTE_SERVER. */
export const DEFAULT_SERVER_URL = 'https://remote.example.com'

export async function openSettingsUrl(url: string) {
  try {
    await Linking.openURL(url)
  } catch {
    Alert.alert(zhCN.settings.linkFailedTitle, zhCN.settings.linkFailedBody)
  }
}
