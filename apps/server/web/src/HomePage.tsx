import { ApiOutlined, CheckCircleOutlined, CopyOutlined, GithubOutlined, LinkOutlined, RightOutlined } from '@ant-design/icons'
import { Layout } from 'antd'
import { useState } from 'react'
import { navigate } from './main'
import { SiteFooter } from './SiteFooter'
import { ThemeToggle } from './ThemeToggle'
import { LanguageToggle, useLanguage } from './i18n'

const REPOSITORY = 'https://github.com/Vitaly3DS/dsh-pult'
const DSH_COMMAND = 'dsh plugin --profile web add -w dsh-pult-host'

function internal(event: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate(path)
}

function InstallCommand({ value }: { value: string }) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)
  return <div className="plugin-install-command">
    <code>{value}</code>
    <button
      type="button"
      aria-label={copied ? t('copied') : t('copy')}
      title={copied ? t('copied') : t('copy')}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1800)
        })
      }}
    >{copied ? <CheckCircleOutlined /> : <CopyOutlined />}</button>
  </div>
}

export function HomePage() {
  const { t } = useLanguage()
  const [panel, setPanel] = useState<'install' | 'pair'>('install')
  const install = panel === 'install'
  return <div className="site-shell landing-shell">
    <Layout.Header className="topbar marketing-topbar site-topbar">
      <div className="topbar-inner">
        <div className="topbar-brand-group">
          <a className="topbar-brand" href="/" aria-label={t('brandHomeAria')}>
            <img className="topbar-brand-mark" src="/icon.png" alt="" width="40" height="40" />
            <span className="topbar-brand-word">ПУЛЬТ</span>
          </a>
          <div className="topbar-public-links">
            <a className="topbar-github-link" href={REPOSITORY} target="_blank" rel="noreferrer">{t('github')}</a>
            <a className="topbar-primary-action" href="/app/login" onClick={event => internal(event, '/app/login')}>{t('getStarted')}</a>
          </div>
        </div>
        <div className="topbar-actions"><LanguageToggle /><ThemeToggle /></div>
      </div>
    </Layout.Header>
    <Layout.Content className="home-content">
      <main className="home-page">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-inner">
            <div className="landing-hero-copy">
              <h1 id="landing-title">{t('heroTitle')}</h1>
              <p className="landing-hero-sub">{t('heroSubtitle')}</p>
              <div className="landing-hero-actions">
                <a className="landing-action landing-action-primary" href="/app/login" onClick={event => internal(event, '/app/login')}>{t('getStarted')}</a>
                <a className="landing-action landing-action-secondary" href={REPOSITORY} target="_blank" rel="noreferrer">{t('learnMore')}</a>
              </div>
              <a className="landing-hero-repository" href={REPOSITORY} target="_blank" rel="noreferrer">
                <GithubOutlined /><span>{t('viewGithub')}</span><RightOutlined />
              </a>
              <p className="landing-hero-workspace-note">{t('heroNote')}</p>
            </div>
            <aside className="landing-plugin" aria-label={t('pluginAsideAria')}>
              <div className="landing-plugin-tabs" role="tablist">
                <button type="button" className={install ? 'is-active' : ''} onClick={() => setPanel('install')}>{t('tabInstall')}</button>
                <button type="button" className={!install ? 'is-active' : ''} onClick={() => setPanel('pair')}>{t('tabConnect')}</button>
              </div>
              <div className="landing-plugin-panel">
                {install
                  ? <section className="landing-plugin-pane is-active">
                    <div className="landing-plugin-heading">
                      <div className="landing-plugin-meta"><ApiOutlined /><span className="landing-plugin-status">{t('previewStatus')}</span></div>
                      <h2>{t('installHeading')}</h2>
                    </div>
                    <p className="landing-plugin-description">{t('installDescription')}</p>
                    <div className="plugin-install-schemes">
                      <section className="plugin-install-scheme is-recommended">
                        <div className="plugin-install-scheme-heading">
                          <span className="plugin-install-scheme-label">{t('schemeLabel')}</span>
                          <div><h3>{t('schemeHeading')}</h3><span>{t('schemeHint')}</span></div>
                        </div>
                        <div className="plugin-install-methods">
                          <div className="plugin-install-method">
                            <div className="plugin-install-method-heading"><span>{t('commandLabel')}</span></div>
                            <InstallCommand value={DSH_COMMAND} />
                          </div>
                        </div>
                      </section>
                    </div>
                  </section>
                  : <section className="landing-plugin-pane is-active">
                    <div className="landing-plugin-heading">
                      <div className="landing-plugin-meta"><LinkOutlined /><span className="landing-plugin-status">{t('connectMeta')}</span></div>
                      <h2>{t('connectHeading')}</h2>
                    </div>
                    <p className="landing-plugin-description">{t('connectDescription')}</p>
                    <ol className="landing-plugin-steps">
                      <li><CheckCircleOutlined />{t('connectStep1')}</li>
                      <li><CheckCircleOutlined />{t('connectStep2')}</li>
                      <li><CheckCircleOutlined />{t('connectStep3')}</li>
                    </ol>
                    <a className="landing-plugin-action" href="/app/login" onClick={event => internal(event, '/app/login')}>{t('openLogin')} <RightOutlined /></a>
                  </section>}
              </div>
            </aside>
          </div>
        </section>
        <section className="landing-security" aria-labelledby="security-title">
          <div className="landing-security-inner">
            <div className="landing-security-heading">
              <h2 id="security-title">{t('securityTitle')}</h2>
              <p>{t('securitySubtitle')}</p>
            </div>
            <dl className="landing-security-list">
              <div><dt>{t('security1Title')}</dt><dd>{t('security1Text')}</dd></div>
              <div><dt>{t('security2Title')}</dt><dd>{t('security2Text')}</dd></div>
              <div><dt>{t('security3Title')}</dt><dd>{t('security3Text')}</dd></div>
            </dl>
          </div>
        </section>
      </main>
    </Layout.Content>
    <SiteFooter />
  </div>
}
