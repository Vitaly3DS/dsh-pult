import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Check, ChevronRight, Pencil, Plus, Server, ShieldCheck, Trash2, X } from 'lucide-react-native'
import { strings } from '../locales/i18n'
import {
  ensureServerProfiles,
  removeServerProfile,
  renameServerProfile,
  saveServerProfile,
  suggestedProfileName,
  type ServerProfile,
} from '../services/server-profiles'
import { useAppStore } from '../state/store'
import { IconButton } from '../ui/components'
import { SheetModal } from '../ui/sheet'
import { radius, spacing, type } from '../ui/theme'
import { useTheme, type ThemeColors } from '../ui/theme-context'
import { useThemedStyles } from '../ui/use-themed-styles'

type Mode = 'list' | 'add' | 'edit' | 'confirm-switch' | 'confirm-delete'

/**
 * Phone-side Server manager: saved profiles (URLs only on this device),
 * switching with a clear re-auth warning and adding a new self-hosted server.
 */
export function ServerProfilesModal({
  visible,
  onClose,
  onActivated,
}: {
  visible: boolean
  onClose: () => void
  onActivated?: (url: string) => void
}) {
  const styles = useThemedStyles(createStyles)
  const { colors } = useTheme()
  const config = useAppStore(state => state.config)
  const account = useAppStore(state => state.account)
  const selectServer = useAppStore(state => state.selectServer)
  const [profiles, setProfiles] = useState<ServerProfile[] | undefined>(undefined)
  const [activeId, setActiveId] = useState<string>()
  const [mode, setMode] = useState<Mode>('list')
  const [editingId, setEditingId] = useState<string>()
  const [pending, setPending] = useState<ServerProfile>()
  const [nameDraft, setNameDraft] = useState('')
  const [urlDraft, setUrlDraft] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [busyId, setBusyId] = useState<string>()

  const reload = useCallback(async () => {
    const result = await ensureServerProfiles(config?.baseUrl, account)
    setProfiles(result.profiles)
    setActiveId(result.activeId)
  }, [config?.baseUrl, account])

  useEffect(() => {
    if (!visible) return
    setMode('list')
    setEditingId(undefined)
    setPending(undefined)
    setNameDraft('')
    setUrlDraft('')
    setError(undefined)
    setBusy(false)
    setBusyId(undefined)
    void reload()
  }, [visible, reload])

  const close = () => {
    if (busy) return
    onClose()
  }

  const fail = (message?: string) => {
    setError(message ?? useAppStore.getState().error ?? strings.tools.failed)
  }

  const activate = async (profile: ServerProfile) => {
    if (busy) return
    setBusyId(profile.id)
    setError(undefined)
    try {
      const saved = await selectServer(profile.url)
      if (saved === undefined) {
        fail()
        return
      }
      await saveServerProfile({ name: profile.name, url: saved })
      onActivated?.(saved)
      onClose()
    } finally {
      setBusyId(undefined)
    }
  }

  const askSwitch = (profile: ServerProfile) => {
    setPending(profile)
    setError(undefined)
    setMode('confirm-switch')
  }

  const submitAdd = async () => {
    if (busy) return
    setError(undefined)
    const url = urlDraft.trim()
    if (url.length === 0) {
      setError(strings.serverProfiles.errorRequired)
      return
    }
    if (/^http:\/\//i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url)) {
      // selectServer performs the authoritative private/HTTPS validation; keep
      // the hint here for immediate feedback without blocking valid LAN hosts.
      setError(strings.onboarding.httpWarning)
      return
    }
    setBusy(true)
    try {
      const saved = await selectServer(url)
      if (saved === undefined) {
        fail()
        return
      }
      const profile = await saveServerProfile({ name: nameDraft.trim() || undefined, url: saved })
      if (profile === undefined) {
        setError(strings.serverProfiles.limitReached)
        return
      }
      onActivated?.(saved)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  const submitRename = async () => {
    if (busy || editingId === undefined) return
    setBusy(true)
    setError(undefined)
    try {
      const ok = await renameServerProfile(editingId, nameDraft)
      if (!ok) {
        setError(strings.serverProfiles.errorName)
        return
      }
      await reload()
      setMode('list')
      setEditingId(undefined)
    } finally {
      setBusy(false)
    }
  }

  const askDelete = (profile: ServerProfile) => {
    setPending(profile)
    setError(undefined)
    setMode('confirm-delete')
  }

  const confirmDelete = async () => {
    if (busy || pending === undefined) return
    setBusy(true)
    setError(undefined)
    try {
      await removeServerProfile(pending.id)
      await reload()
      setPending(undefined)
      setMode('list')
    } finally {
      setBusy(false)
    }
  }

  const startEdit = (profile: ServerProfile) => {
    setEditingId(profile.id)
    setNameDraft(profile.name)
    setError(undefined)
    setMode('edit')
  }

  const active = profiles?.find(item => item.id === activeId)
  const others = (profiles ?? []).filter(item => item.id !== activeId)

  const Header = (
    <View style={styles.header}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
        <View style={styles.headerIcon}><Server size={19} color={colors.primary} strokeWidth={2.1} /></View>
        <Text style={styles.title} accessibilityRole="header">
          {mode === 'add' ? strings.serverProfiles.addTitle
            : mode === 'edit' ? strings.serverProfiles.editTitle
              : mode === 'confirm-switch' ? strings.serverProfiles.switchTitle
                : mode === 'confirm-delete' ? strings.serverProfiles.deleteTitle
                  : strings.serverProfiles.title}
        </Text>
      </View>
      <IconButton label={mode === 'list' ? strings.common.close : strings.serverProfiles.cancel} icon={X} onPress={() => {
        if (busy) return
        if (mode === 'list') close()
        else { setMode('list'); setError(undefined); setEditingId(undefined) }
      }} dense />
    </View>
  )

  return (
    <SheetModal visible={visible} onClose={close} sheetStyle={{ maxHeight: '90%' }}>
      {Header}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {mode === 'list' && (
          <>
            <View style={styles.infoCard}>
              <ShieldCheck size={18} color={colors.primary} strokeWidth={2} style={{ marginTop: 1 }} />
              <Text style={styles.infoText}>{strings.serverProfiles.intro}</Text>
            </View>

            {profiles === undefined ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.xl }} />
            ) : (
              <>
                {active !== undefined && (
                  <>
                    <Text style={styles.sectionLabel}>{strings.serverProfiles.current}</Text>
                    <View style={styles.activeCard}>
                      <View style={styles.activeTop}>
                        <View style={styles.activeIcon}><Server size={20} color={colors.onPrimary ?? colors.white} strokeWidth={2.1} /></View>
                        <View style={{ flex: 1, minWidth: 0, flexShrink: 1 }}>
                          <Text style={styles.activeName} numberOfLines={2}>{active.name}</Text>
                          <Text style={styles.activeUrl} numberOfLines={2}>{active.url}</Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${strings.serverProfiles.rename} ${active.name}`}
                          hitSlop={8}
                          onPress={() => startEdit(active)}
                          style={({ pressed }) => [styles.smallIconBtn, pressed && { opacity: 0.6 }]}
                        >
                          <Pencil size={17} color={colors.onPrimary ?? colors.white} strokeWidth={2} />
                        </Pressable>
                      </View>
                      <View style={styles.activeMetaRow}>
                        <Check size={14} color={colors.success} strokeWidth={2.4} />
                        <Text style={styles.activeMeta} numberOfLines={1}>
                          {account ?? active.account ?? strings.serverProfiles.notSignedIn}
                        </Text>
                      </View>
                    </View>
                  </>
                )}

                <Text style={styles.sectionLabel}>{strings.serverProfiles.listTitle}</Text>
                {others.length === 0 ? (
                  <Text style={styles.emptyText}>{strings.serverProfiles.noOthers}</Text>
                ) : others.map(profile => (
                  <View key={profile.id} style={styles.rowCard}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${strings.serverProfiles.connect} — ${profile.name}`}
                      onPress={() => askSwitch(profile)}
                      disabled={busy}
                      style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}
                    >
                      <View style={styles.rowGlyph}><Server size={18} color={colors.primary} strokeWidth={2} /></View>
                      <View style={{ flex: 1, minWidth: 0, flexShrink: 1 }}>
                        <Text style={styles.rowName} numberOfLines={2}>{profile.name}</Text>
                        <Text style={styles.rowUrl} numberOfLines={2}>{profile.url}</Text>
                        {profile.account !== undefined && (
                          <Text style={styles.rowAccount} numberOfLines={1}>
                            {strings.serverProfiles.lastAccount}: {profile.account}
                          </Text>
                        )}
                      </View>
                      {busyId === profile.id
                        ? <ActivityIndicator size="small" color={colors.primary} />
                        : <ChevronRight size={18} color={colors.muted} strokeWidth={2} />}
                    </Pressable>
                    <View style={styles.rowActions}>
                      <Pressable accessibilityRole="button" accessibilityLabel={`${strings.serverProfiles.rename} ${profile.name}`} hitSlop={8} disabled={busy} onPress={() => startEdit(profile)} style={styles.iconHit}>
                        <Pencil size={17} color={colors.muted} strokeWidth={2} />
                      </Pressable>
                      <Pressable accessibilityRole="button" accessibilityLabel={`${strings.serverProfiles.remove} ${profile.name}`} hitSlop={8} disabled={busy} onPress={() => askDelete(profile)} style={styles.iconHit}>
                        <Trash2 size={17} color={colors.danger} strokeWidth={2} />
                      </Pressable>
                    </View>
                  </View>
                ))}

                {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={strings.serverProfiles.add}
                  onPress={() => { setNameDraft(''); setUrlDraft(''); setError(undefined); setMode('add') }}
                  disabled={busy}
                  style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.85 }]}
                >
                  <Plus size={18} color={colors.onPrimary ?? colors.white} strokeWidth={2.3} />
                  <Text style={styles.primaryButtonText}>{strings.serverProfiles.add}</Text>
                </Pressable>
                <Text style={styles.footnote}>{strings.serverProfiles.footnote}</Text>
              </>
            )}
          </>
        )}

        {mode === 'add' && (
          <>
            <Text style={styles.lead}>{strings.serverProfiles.addLead}</Text>
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>{strings.serverProfiles.nameLabel}</Text>
              <TextInput
                style={styles.input}
                value={nameDraft}
                onChangeText={setNameDraft}
                placeholder={suggestedProfileName(urlDraft.trim() || 'https://server')}
                placeholderTextColor={colors.muted}
                maxLength={60}
                accessibilityLabel={strings.serverProfiles.nameLabel}
                editable={!busy}
              />
            </View>
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>{strings.serverProfiles.urlLabel}</Text>
              <TextInput
                style={styles.input}
                value={urlDraft}
                onChangeText={value => { setUrlDraft(value); setError(undefined) }}
                placeholder={strings.serverProfiles.urlPlaceholder}
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                accessibilityLabel={strings.serverProfiles.urlLabel}
                editable={!busy}
              />
            </View>
            <Text style={styles.hint}>{strings.serverProfiles.urlHint}</Text>
            {/^http:\/\//i.test(urlDraft.trim()) && <Text style={styles.warn}>{strings.onboarding.httpWarning}</Text>}
            {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.serverProfiles.saveAndConnect}
              disabled={busy}
              onPress={() => void submitAdd()}
              style={({ pressed }) => [styles.primaryButton, busy && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}
            >
              {busy ? <ActivityIndicator color={colors.onPrimary ?? colors.white} /> : (
                <>
                  <Plus size={18} color={colors.onPrimary ?? colors.white} strokeWidth={2.3} />
                  <Text style={styles.primaryButtonText}>{strings.serverProfiles.saveAndConnect}</Text>
                </>
              )}
            </Pressable>
            <Text style={styles.hint}>{strings.serverProfiles.switchBody}</Text>
            <Pressable accessibilityRole="button" onPress={() => { setMode('list'); setError(undefined) }} disabled={busy} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>{strings.serverProfiles.cancel}</Text>
            </Pressable>
          </>
        )}

        {mode === 'edit' && (
          <>
            {profiles?.find(item => item.id === editingId) !== undefined && (
              <Text style={styles.hint} numberOfLines={2}>{profiles.find(item => item.id === editingId)?.url}</Text>
            )}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>{strings.serverProfiles.nameLabel}</Text>
              <TextInput
                style={styles.input}
                value={nameDraft}
                onChangeText={value => { setNameDraft(value); setError(undefined) }}
                placeholder={strings.serverProfiles.namePlaceholder}
                placeholderTextColor={colors.muted}
                maxLength={60}
                accessibilityLabel={strings.serverProfiles.nameLabel}
                editable={!busy}
                autoFocus
              />
            </View>
            {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.serverProfiles.saveName}
              disabled={busy}
              onPress={() => void submitRename()}
              style={({ pressed }) => [styles.primaryButton, busy && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}
            >
              {busy ? <ActivityIndicator color={colors.onPrimary ?? colors.white} /> : <Text style={styles.primaryButtonText}>{strings.serverProfiles.saveName}</Text>}
            </Pressable>
          </>
        )}

        {mode === 'confirm-switch' && pending !== undefined && (
          <>
            <View style={styles.confirmCard}>
              <Text style={styles.confirmName} numberOfLines={2}>{pending.name}</Text>
              <Text style={styles.confirmUrl} numberOfLines={2}>{pending.url}</Text>
            </View>
            <Text style={styles.lead}>{strings.serverProfiles.switchBody}</Text>
            {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${strings.serverProfiles.connect} — ${pending.name}`}
              disabled={busy}
              onPress={() => void activate(pending)}
              style={({ pressed }) => [styles.primaryButton, busy && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}
            >
              {busy || busyId === pending.id ? <ActivityIndicator color={colors.onPrimary ?? colors.white} /> : <Text style={styles.primaryButtonText}>{strings.serverProfiles.connect}</Text>}
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setPending(undefined); setError(undefined); setMode('list') }} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>{strings.serverProfiles.cancel}</Text>
            </Pressable>
          </>
        )}

        {mode === 'confirm-delete' && pending !== undefined && (
          <>
            <View style={styles.confirmCard}>
              <Text style={styles.confirmName} numberOfLines={2}>{pending.name}</Text>
              <Text style={styles.confirmUrl} numberOfLines={2}>{pending.url}</Text>
            </View>
            <Text style={styles.lead}>{strings.serverProfiles.deleteBody}</Text>
            {error !== undefined && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${strings.serverProfiles.remove} — ${pending.name}`}
              disabled={busy}
              onPress={() => void confirmDelete()}
              style={({ pressed }) => [styles.dangerButton, busy && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}
            >
              {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.dangerButtonText}>{strings.serverProfiles.remove}</Text>}
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setPending(undefined); setError(undefined); setMode('list') }} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>{strings.serverProfiles.cancel}</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SheetModal>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
    headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
    title: { ...type.heading, color: colors.ink, flex: 1 },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
    infoCard: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radius.xl, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border },
    infoText: { ...type.caption, fontSize: 12.5, lineHeight: 18, color: colors.ink, flex: 1 },
    sectionLabel: { ...type.caption, color: colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 2 },
    activeCard: { alignSelf: 'stretch', width: '100%', borderRadius: radius.xl, padding: spacing.md, backgroundColor: colors.primary, gap: spacing.sm },
    activeTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    activeIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
    activeName: { ...type.smallStrong, fontSize: 16, color: colors.onPrimary ?? colors.white },
    activeUrl: { ...type.caption, fontSize: 12, lineHeight: 16, color: colors.onPrimary ?? colors.white, opacity: 0.85 },
    activeMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, paddingHorizontal: spacing.sm, paddingVertical: 7 },
    activeMeta: { ...type.caption, fontSize: 12, color: colors.onPrimary ?? colors.white, flex: 1 },
    smallIconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    emptyText: { ...type.small, color: colors.muted, paddingVertical: spacing.xs },
    rowCard: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', width: '100%', borderRadius: radius.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingLeft: spacing.sm },
    rowMain: { flex: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm + 2, paddingRight: spacing.xs, minHeight: 62, minWidth: 0 },
    rowGlyph: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceStrong, flexShrink: 0 },
    rowName: { ...type.smallStrong, fontSize: 14.5, color: colors.ink },
    rowUrl: { ...type.caption, fontSize: 12, lineHeight: 16, color: colors.muted, marginTop: 1 },
    rowAccount: { ...type.caption, fontSize: 11, lineHeight: 15, color: colors.muted, marginTop: 1, opacity: 0.9 },
    rowActions: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.xs, flexShrink: 0 },
    iconHit: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
    primaryButton: { minHeight: 50, borderRadius: radius.lg, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: spacing.lg },
    primaryButtonText: { ...type.smallStrong, fontSize: 15, color: colors.onPrimary ?? colors.white },
    dangerButton: { minHeight: 50, borderRadius: radius.lg, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
    dangerButtonText: { ...type.smallStrong, fontSize: 15, color: colors.white },
    confirmCard: { alignSelf: 'stretch', width: '100%', borderRadius: radius.xl, padding: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 4 },
    confirmName: { ...type.smallStrong, fontSize: 16, color: colors.ink },
    confirmUrl: { ...type.caption, fontSize: 12.5, lineHeight: 17, color: colors.muted },
    footnote: { ...type.caption, fontSize: 11.5, lineHeight: 16, color: colors.muted, textAlign: 'center' },
    lead: { ...type.small, color: colors.ink, lineHeight: 20 },
    fieldBlock: { gap: 6 },
    fieldLabel: { ...type.caption, color: colors.muted, fontWeight: '600' },
    input: { minHeight: 50, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: spacing.md, paddingVertical: 8, color: colors.ink, fontSize: 15 },
    hint: { ...type.caption, fontSize: 12, lineHeight: 17, color: colors.muted },
    warn: { ...type.caption, fontSize: 12, lineHeight: 17, color: colors.danger, fontWeight: '600' },
    error: { ...type.caption, fontSize: 12.5, lineHeight: 18, color: colors.danger, fontWeight: '600' },
    cancelLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    cancelLinkText: { ...type.small, color: colors.muted, fontWeight: '600' },
  })
}
