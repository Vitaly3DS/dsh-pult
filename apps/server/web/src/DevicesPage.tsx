// Simplified upstream HostsPage + product AppHeader. No remote/open/admin actions; RU/EN localized.
import { Alert, Button, Card, Empty, Input, Layout, Popconfirm, Space, Table, Tag, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, GithubOutlined } from '@ant-design/icons'
import type { TableColumnsType } from 'antd'
import { useCallback, useEffect, useState } from 'react'
import { api, RequestError, type Device, type DeviceList } from './api'
import { ThemeToggle } from './ThemeToggle'
import { SiteFooter } from './SiteFooter'
import { LanguageToggle, errorMessage, formatMessage, useLanguage } from './i18n'

const { Paragraph, Text, Title } = Typography
const REPOSITORY = 'https://github.com/Vitaly3DS/dsh-pult'

export function DevicesPage({ account, onSignedOut }: { account: string; onSignedOut: () => void }) {
  const { language, t } = useLanguage()
  const [result, setResult] = useState<DeviceList>()
  const [loading, setLoading] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState('')
  const [renaming, setRenaming] = useState<Device>()
  const [newName, setNewName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [removing, setRemoving] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api<DeviceList>('/account/devices')
      setResult(data)
      setUpdated(new Date().toLocaleTimeString(language === 'ru' ? 'ru-RU' : 'en-US'))
    } catch (err) {
      if (err instanceof RequestError && err.status === 401) onSignedOut()
      else setError(errorMessage(err, t, 'loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [language, onSignedOut, t])

  async function submitRename() {
    if (!renaming) return
    const name = newName.trim()
    if (!name) { setError(t('nameEmpty')); return }
    setSavingName(true)
    setError('')
    try {
      await api(`/devices/${encodeURIComponent(renaming.deviceId)}/name`, { name })
      setRenaming(undefined)
      await load()
    } catch (err) {
      setError(errorMessage(err, t, 'renameFailed'))
    } finally {
      setSavingName(false)
    }
  }

  async function removeDevice(device: Device) {
    setRemoving(device.deviceId)
    setError('')
    try {
      await api(`/account/devices/${encodeURIComponent(device.deviceId)}`, undefined, 'DELETE')
      if (renaming?.deviceId === device.deviceId) setRenaming(undefined)
      await load()
    } catch (err) {
      if (err instanceof RequestError && err.status === 401) onSignedOut()
      else setError(errorMessage(err, t, 'removeFailed'))
    } finally {
      setRemoving('')
    }
  }

  useEffect(() => { void load() }, [load])

  async function logout() {
    setLoggingOut(true)
    try {
      await api('/auth/logout', {})
      onSignedOut()
    } catch (err) {
      setError(errorMessage(err, t, 'logoutFailed'))
    } finally {
      setLoggingOut(false)
    }
  }

  const devices = [...(result?.items ?? [])].sort((a, b) => Number(b.online) - Number(a.online))
  const columns: TableColumnsType<Device> = [
    {
      title: t('colName'), dataIndex: 'name', key: 'name',
      render: (name: string, d) => renaming?.deviceId === d.deviceId
        ? <Space size={6}>
          <Input
            size="small"
            value={newName}
            autoFocus
            maxLength={80}
            style={{ width: 200 }}
            onChange={event => setNewName(event.target.value)}
            onPressEnter={() => void submitRename()}
            onKeyDown={event => { if (event.key === 'Escape') setRenaming(undefined) }}
          />
          <Button size="small" type="primary" loading={savingName} onClick={() => void submitRename()}>{t('save')}</Button>
          <Button size="small" onClick={() => setRenaming(undefined)}>{t('cancel')}</Button>
        </Space>
        : <Space size={10}>
          <span className={`host-status-dot ${d.online ? 'is-online' : ''}`} />
          <Text strong className="selfhost-device-name">{name}</Text>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            aria-label={t('editNameAria')}
            onClick={() => { setRenaming(d); setNewName(d.name) }}
          />
        </Space>,
    },
    {
      title: t('colStatus'), dataIndex: 'online', key: 'online',
      render: (online: boolean) => online ? <Tag color="green">{t('statusOnline')}</Tag> : <Tag>{t('statusOffline')}</Tag>,
    },
    { title: t('colRole'), dataIndex: 'role', key: 'role', render: (role: string) => role === 'host' ? t('roleHost') : t('roleClient') },
    {
      title: t('colPlatform'), dataIndex: 'platform', key: 'platform',
      render: (platform: string) => ({ darwin: 'macOS', win32: 'Windows', linux: 'Linux', android: 'Android' })[platform] ?? platform,
    },
    { title: t('colPluginVersion'), dataIndex: 'clientVersion', key: 'clientVersion' },
    { title: t('colHarnessVersion'), dataIndex: 'harnessVersion', key: 'harnessVersion', render: (value?: string) => value || '—' },
    {
      title: t('colActions'), key: 'actions',
      render: (_: unknown, d) => <Popconfirm
        title={t('deleteConfirmTitle')}
        description={formatMessage(t('deleteConfirmDescription'), { name: d.name })}
        okText={t('deleteOk')}
        cancelText={t('deleteCancel')}
        okButtonProps={{ danger: true }}
        onConfirm={() => removeDevice(d)}
      >
        <Button
          type="text"
          size="small"
          danger
          icon={<DeleteOutlined />}
          loading={removing === d.deviceId}
          disabled={Boolean(removing) && removing !== d.deviceId}
          aria-label={formatMessage(t('deleteDeviceAria'), { name: d.name })}
        >{t('delete')}</Button>
      </Popconfirm>,
    },
  ]

  return <>
    <Layout.Header className="topbar product-topbar">
      <div className="topbar-inner">
        <div className="topbar-brand-group is-product">
          <a className="topbar-brand" href="/" aria-label={t('brandHomeAria')}>
            <img className="topbar-brand-mark" src="/icon.png" alt="" width="40" height="40" />
            <span className="topbar-brand-copy"><Title level={3}>ПУЛЬТ</Title><small>{t('appSubtitle')}</small></span>
          </a>
        </div>
        <div className="topbar-actions">
          <a className="topbar-github-link product-github-link" href={REPOSITORY} target="_blank" rel="noreferrer" aria-label="GitHub"><GithubOutlined /> GitHub</a>
          <LanguageToggle />
          <ThemeToggle />
          <Button type="text" loading={loggingOut} onClick={() => void logout()}>{t('logout')}</Button>
        </div>
      </div>
    </Layout.Header>
    <Layout.Content className="product-content selfhost-content" id="main-content">
      <div className="app-area"><div className="workspace-view"><div className="hosts-page">
        <header className="workspace-page-header">
          <div><Title level={2}>{t('devicesTitle')}</Title><Paragraph className="selfhost-account">{account}</Paragraph></div>
          <Space className="workspace-page-actions" wrap>
            <Button onClick={() => void load()} loading={loading}>{t('refresh')}</Button>
          </Space>
        </header>
        {error && <Alert className="selfhost-error" type="error" showIcon message={error} />}
        <Card className="page-card selfhost-connection" title={t('serviceAddressTitle')}>
          <Paragraph><Text code className="selfhost-address">{result?.serverUrl ?? t('loading')}</Text></Paragraph>
          <Paragraph>{t('serviceAddressHint')}</Paragraph>
        </Card>
        <Card
          className="page-card hosts-list-card"
          title={t('devicesStatusTitle')}
          extra={result ? <Text type="secondary">{formatMessage(t('onlineCount'), { online: devices.filter(d => d.online).length, total: devices.length })}</Text> : undefined}
        >
          {!error && !loading && !devices.length
            ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('noDevices')} />
            : <Table<Device> rowKey="deviceId" columns={columns} dataSource={devices} loading={loading} pagination={false} scroll={{ x: 'max-content' }} />}
        </Card>
        {updated && <Paragraph className="selfhost-caption" type="secondary">{formatMessage(t('updatedAt'), { time: updated })}</Paragraph>}
      </div></div></div>
    </Layout.Content>
    <SiteFooter />
  </>
}
