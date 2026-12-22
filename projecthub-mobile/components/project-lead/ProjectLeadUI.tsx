import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export const PL = {
  navy: '#10264A',
  navy2: '#1C3762',
  blue: '#356AE6',
  blue2: '#5D8BFA',
  pale: '#EDF4FF',
  canvas: '#F5F8FE',
  white: '#FFFFFF',
  text: '#172B4D',
  muted: '#71819B',
  border: '#E4EBF5',
  green: '#159A73',
  greenBg: '#E8F7F1',
  amber: '#C98719',
  amberBg: '#FFF5E2',
  red: '#D64B5B',
  redBg: '#FFF0F1',
  purple: '#7657C8',
  purpleBg: '#F1EDFF',
};

export function Page({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : <View style={styles.page}>{children}</View>}
    </SafeAreaView>
  );
}

export function PageHeader({
  eyebrow = 'PROJECTHUB WORKSPACE', title, subtitle, right,
}: { eyebrow?: string; title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

export function Surface({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.surface, style]}>{children}</View>;
}

export function SectionTitle({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!action && <Pressable onPress={onPress}><Text style={styles.action}>{action}</Text></Pressable>}
    </View>
  );
}

export function StatCard({ label, value, icon, tone = 'blue', detail }: {
  label: string; value: string | number; icon: keyof typeof Ionicons.glyphMap;
  tone?: 'blue' | 'green' | 'amber' | 'purple'; detail?: string;
}) {
  const palette = {
    blue: [PL.pale, PL.blue],
    green: [PL.greenBg, PL.green],
    amber: [PL.amberBg, PL.amber],
    purple: [PL.purpleBg, PL.purple],
  }[tone];

  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: palette[0] }]}>
        <Ionicons name={icon} size={20} color={palette[1]} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {!!detail && <Text style={styles.statDetail}>{detail}</Text>}
    </View>
  );
}

export function StatusBadge({ value }: { value?: string | null }) {
  const status = (value || 'UNKNOWN').toUpperCase();
  let bg = PL.pale, color = PL.blue;
  if (['COMPLETED', 'APPROVED', 'ACTIVE'].includes(status)) { bg = PL.greenBg; color = PL.green; }
  else if (['ON_HOLD', 'PENDING', 'TODO', 'IN_REVIEW', 'UNDER_REVIEW'].includes(status)) { bg = PL.amberBg; color = PL.amber; }
  else if (['BLOCKED', 'REJECTED', 'CANCELLED', 'OVERDUE'].includes(status)) { bg = PL.redBg; color = PL.red; }
  else if (['REVISION_REQUIRED', 'IN_PROGRESS'].includes(status)) { bg = PL.purpleBg; color = PL.purple; }
  const label = status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase());
  return <View style={[styles.badge, { backgroundColor: bg }]}><Text style={[styles.badgeText, { color }]}>{label}</Text></View>;
}

export function ProgressBar({ value, height = 7 }: { value: number; height?: number }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  return <View style={[styles.progressTrack, { height }]}><View style={[styles.progressFill, { width: `${safe}%`, height }]} /></View>;
}

export function IconButton({ icon, onPress, label }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.iconButton}><Ionicons name={icon} size={20} color={PL.navy} /></Pressable>;
}

export function EmptyState({ title, message, icon = 'file-tray-outline' }: { title: string; message: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name={icon} size={25} color={PL.blue} /></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyMessage}>{message}</Text></View>;
}

export function LoadingState({ label = 'Loading your workspaceâ€¦' }: { label?: string }) {
  return <View style={styles.loading}><ActivityIndicator color={PL.blue} size="large" /><Text style={styles.loadingText}>{label}</Text></View>;
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={20} color={PL.red} /><View style={{ flex: 1 }}><Text style={styles.errorTitle}>Could not load this section</Text><Text style={styles.errorText}>{message}</Text>{!!onRetry && <Pressable onPress={onRetry} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable>}</View></View>;
}

export function RowItem({ icon, title, subtitle, right, onPress }: {
  icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void;
}) {
  return <Pressable disabled={!onPress} onPress={onPress} style={styles.rowItem}><View style={styles.rowIcon}><Ionicons name={icon} size={19} color={PL.blue} /></View><View style={{ flex: 1 }}><Text style={styles.rowTitle}>{title}</Text>{!!subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}</View>{right || (onPress ? <Ionicons name="chevron-forward" size={17} color={PL.muted} /> : null)}</Pressable>;
}

export function formatDate(value?: string | null) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getErrorText(error: any) {
  return error?.message || 'Something went wrong. Please try again.';
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PL.canvas },
  page: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 2 },
  eyebrow: { color: PL.blue, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 6 },
  title: { color: PL.navy, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { color: PL.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  surface: { backgroundColor: PL.white, borderRadius: 21, padding: 16, borderWidth: 1, borderColor: '#EAF0F8', shadowColor: '#1B3765', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.055, shadowRadius: 16, elevation: 2 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 },
  sectionTitle: { color: PL.navy, fontSize: 16, fontWeight: '800' },
  action: { color: PL.blue, fontSize: 12, fontWeight: '800' },

  // Fixed 2-column metric card: 48% width leaves room for a balanced gap.
  statCard: {
    width: '48%',
    flexBasis: '48%',
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: PL.white,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E7EDF7',
    minHeight: 148,
    shadowColor: '#1B3765',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  statIcon: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { color: PL.navy, fontSize: 27, lineHeight: 32, fontWeight: '900' },
  statLabel: { color: PL.navy2, fontSize: 12, lineHeight: 17, fontWeight: '800', marginTop: 3 },
  statDetail: { color: PL.muted, fontSize: 10, lineHeight: 14, marginTop: 5 },

  badge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  progressTrack: { width: '100%', backgroundColor: '#EAF0F8', borderRadius: 99, overflow: 'hidden' },
  progressFill: { backgroundColor: PL.blue, borderRadius: 99 },
  iconButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: PL.white, borderWidth: 1, borderColor: PL.border, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 22 },
  emptyIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { color: PL.navy, fontWeight: '800', fontSize: 15 },
  emptyMessage: { color: PL.muted, textAlign: 'center', lineHeight: 19, fontSize: 12, marginTop: 6 },
  loading: { paddingVertical: 42, alignItems: 'center', gap: 12 },
  loadingText: { color: PL.muted, fontSize: 12, fontWeight: '600' },
  errorBox: { flexDirection: 'row', gap: 11, backgroundColor: PL.redBg, borderColor: '#F8DADD', borderWidth: 1, borderRadius: 16, padding: 14 },
  errorTitle: { color: PL.red, fontWeight: '800', fontSize: 13 },
  errorText: { color: '#8B4B53', fontSize: 11, lineHeight: 17, marginTop: 4 },
  retry: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  retryText: { color: PL.red, fontWeight: '800', fontSize: 11 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EEF2F8' },
  rowIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: PL.navy, fontSize: 13, fontWeight: '800' },
  rowSubtitle: { color: PL.muted, fontSize: 11, marginTop: 3 },
});

