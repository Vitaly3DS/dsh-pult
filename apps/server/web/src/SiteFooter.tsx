import { GithubOutlined, HistoryOutlined, HomeOutlined, MobileOutlined } from '@ant-design/icons'
import { useLanguage } from './i18n'

const REPOSITORY = 'https://github.com/Vitaly3DS/dsh-pult'
const CHANGELOG_URL = `${REPOSITORY}/blob/main/docs/CHANGELOG.md`
const DOWNLOAD_URL = `${REPOSITORY}/releases/latest`

export function SiteFooter() {
  const { t } = useLanguage()
  return <footer className="site-footer app-footer">
    <span>© ПУЛЬТ · MIT</span>
    <div className="site-footer-links">
      <a href="/" className="site-footer-link" aria-label={t('home')}><HomeOutlined aria-hidden="true" /><span>{t('home')}</span></a>
      <a href={REPOSITORY} target="_blank" rel="noreferrer" className="site-footer-link" aria-label="GitHub repository"><GithubOutlined aria-hidden="true" /><span>{t('github')}</span></a>
      <a href={CHANGELOG_URL} target="_blank" rel="noreferrer" className="site-footer-link" aria-label={t('changelog')}><HistoryOutlined aria-hidden="true" /><span>{t('changelog')}</span></a>
      <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className="site-footer-link" aria-label={t('releases')}><MobileOutlined aria-hidden="true" /><span>{t('releases')}</span></a>
    </div>
  </footer>
}
