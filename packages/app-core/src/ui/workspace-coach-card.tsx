import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { ArrowUpRight, FolderOpen, Sparkles } from 'lucide-react-native'
import { strings } from '../locales/i18n'
import { radius, spacing, type } from './theme'
import { useTheme, type ThemeColors } from './theme-context'
import { useReduceMotion } from './use-reduce-motion'
import { useThemedStyles } from './use-themed-styles'

/**
 * One-time coach mark shown above the workspace list on the home screen:
 * explains that a workspace row is a project folder whose sessions open on tap.
 */
export function WorkspaceCoachCard({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const reduceMotion = useReduceMotion()
  const enter = useRef(new Animated.Value(0)).current
  const bounce = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!visible) return
    enter.setValue(0)
    const animation = Animated.timing(enter, {
      toValue: 1,
      duration: reduceMotion ? 140 : 340,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    })
    animation.start()
    return () => animation.stop()
  }, [visible, enter, reduceMotion])

  useEffect(() => {
    if (!visible || reduceMotion) {
      bounce.setValue(0)
      return
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bounce, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bounce, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.delay(1400),
    ]))
    loop.start()
    return () => loop.stop()
  }, [visible, bounce, reduceMotion])

  if (!visible) return null

  return (
    <Animated.View
      accessibilityRole="summary"
      style={[
        styles.wrap,
        {
          opacity: enter,
          transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }],
        },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.iconBubble}>
          <Animated.View style={{ transform: [{ translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [1.5, -1.5] }) }] }}>
            <Sparkles size={18} color={colors.primary} strokeWidth={2.1} />
          </Animated.View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{strings.onboarding.coachWorkspaceTitle}</Text>
          <Text style={styles.body}>{strings.onboarding.coachWorkspaceBody}</Text>
          <View style={styles.footerRow}>
            <View style={styles.tipIcon}>
              <FolderOpen size={13} color={colors.primary} strokeWidth={2} />
              <Text style={styles.tipText}>DSH · 20</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.onboarding.coachWorkspaceAction}
              onPress={onDismiss}
              hitSlop={8}
              style={({ pressed }) => [styles.action, pressed && { opacity: 0.65 }]}
            >
              <Text style={styles.actionText}>{strings.onboarding.coachWorkspaceAction}</Text>
              <ArrowUpRight size={13} color={colors.primary} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>
      </View>
    </Animated.View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrap: { paddingHorizontal: spacing.sm, paddingTop: spacing.xs, paddingBottom: spacing.xxs },
    card: {
      flexDirection: 'row',
      gap: spacing.sm,
      padding: spacing.sm + 2,
      borderRadius: radius.xl,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
      ...(colors.shadow ? {} : {}),
    },
    iconBubble: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.border,
    },
    title: { ...type.smallStrong, fontSize: 14, lineHeight: 19, color: colors.ink },
    body: { ...type.caption, fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 3 },
    footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs },
    tipIcon: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceStrong,
    },
    tipText: { ...type.caption, fontSize: 11.5, fontWeight: '700', color: colors.primary },
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      minHeight: 30,
      paddingHorizontal: 8,
    },
    actionText: { ...type.smallStrong, fontSize: 13, color: colors.primary },
  })
}
