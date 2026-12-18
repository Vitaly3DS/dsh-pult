// Password-only subset of upstream components/LoginPanel.tsx; layout/classes preserved and localized.
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { GithubOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { api, type Account } from './api'
import { ThemeToggle } from './ThemeToggle'
import { SiteFooter } from './SiteFooter'
import { LanguageToggle, errorMessage, useLanguage } from './i18n'

const REPOSITORY = 'https://github.com/Vitaly3DS/dsh-pult'

export function LoginPanel({ onAuthSuccess, initialError }: { onAuthSuccess: (account: Account) => void; initialError?: string }) {
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError ?? '')
  const [form] = Form.useForm<{ email: string; password: string }>()

  async function submit(values: { email: string; password: string }) {
    setLoading(true)
    setError('')
    try {
      const result = await api<Account>('/auth/login', { email: values.email.trim(), password: values.password })
      form.resetFields(['password'])
      onAuthSuccess(result)
    } catch (err) {
      setError(errorMessage(err, t, 'loginFailed'))
    } finally {
      setLoading(false)
    }
  }

  return <>
    <main className="auth-page">
      <div className="auth-language-menu">
        <a className="auth-github-link" href={REPOSITORY} target="_blank" rel="noreferrer"><GithubOutlined /> {t('github')}</a>
        <LanguageToggle className="auth-theme-toggle" />
        <ThemeToggle className="auth-theme-toggle" />
      </div>
      <section className="auth-content">
        <div className="auth-logo-stack">
          <a className="auth-home-link" href="/" aria-label={t('brandHomeAria')}>
            <img className="auth-brand-icon" src="/icon.png" alt="" width="48" height="48" />
            <Typography.Title>ПУЛЬТ</Typography.Title>
          </a>
        </div>
        <Card className="auth-panel">
          <div className="auth-intro">
            <Typography.Title level={3} className="auth-title">{t('loginTitle')}</Typography.Title>
            <Typography.Paragraph>{t('loginIntro')}</Typography.Paragraph>
          </div>
          {error && <Alert className="selfhost-auth-error" type="error" showIcon message={error} />}
          <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} className="auth-form">
            <Form.Item
              name="email"
              label={t('accountLabel')}
              rules={[
                { required: true, whitespace: true, message: t('accountRequired') },
                { max: 254, message: t('accountMax') },
              ]}
            >
              <Input size="large" placeholder={t('accountPlaceholder')} autoComplete="username" />
            </Form.Item>
            <Form.Item
              name="password"
              label={t('passwordLabel')}
              rules={[
                { required: true, message: t('passwordRequired') },
                { max: 1024, message: t('passwordMax') },
              ]}
            >
              <Input.Password size="large" placeholder={t('passwordPlaceholder')} autoComplete="current-password" />
            </Form.Item>
            <Form.Item className="auth-submit-item">
              <Button loading={loading} block type="primary" size="large" htmlType="submit">{t('signIn')}</Button>
            </Form.Item>
          </Form>
        </Card>
      </section>
    </main>
    <SiteFooter />
  </>
}
