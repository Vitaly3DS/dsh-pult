import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useColorTheme } from './theme'
import { useLanguage } from './i18n'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { colorTheme, toggleColorTheme } = useColorTheme()
  const { t } = useLanguage()
  const nextTheme = colorTheme === 'light' ? 'dark' : 'light'
  const label = t(nextTheme === 'dark' ? 'switchToDark' : 'switchToLight')
  return <Button
    type="text"
    className={`theme-toggle ${className}`}
    icon={nextTheme === 'dark' ? <MoonOutlined /> : <SunOutlined />}
    aria-label={label}
    title={label}
    onClick={toggleColorTheme}
  />
}
