import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, RefreshControl, ScrollView, StyleSheet,
  Text, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getTeamLeaderDashboard } from '../../services/teamLeaderDashboardService';
import type { TeamLeaderDashboardData } from '../../services/teamLeaderDashboard';

const C = {
  navy: '#142B4A', blue: '#356AE6', pale: '#EEF4FF',
  bg: '#F5F8FE', white: '#FFFFFF', muted: '#74839A',
  border: '#E5ECF6', green: '#159A72', amber: '#B7791F',
  red: '#D94B5B',
};

function Metric({ label, value, icon, tone = C.blue }: {
  label: string; value: number; icon: keyof typeof Ionicons.glyphMap; tone?: string;
}) {
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: `${tone}16` }]}>
        <Ionicons name={icon} size={19} color={tone} />
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function Section({ title, count, children }: {
  title: string; count?: number; children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {typeof count === 'number' && <Text style={styles.count}>{count}</Text>}
      </View>
      {children}
    </View>
  );
}

export default function TeamLeadDashboard() {
  const [data, setData] = useState<TeamLeaderDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const result = await getTeamLeaderDashboard();
      setData(result);
    } catch (e: any) {
      setError(e?.message || 'Unable to load your team dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading && !data) {
    return <View style={styles.center}><ActivityIndicator size="large" color={C.blue} /><Text style={styles.muted}>Loading team workspace…</Text></View>;
  }

  if (error && !data) {
    return <View style={styles.center}><Ionicons name="alert-circle-outline" size={34} color={C.red} /><Text style={styles.errorTitle}>Dashboard unavailable</Text><Text style={styles.muted}>{error}</Text><Text onPress={() => load()} style={styles.retry}>Try again</Text></View>;
  }

  const summary = data?.summary;
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={C.blue} />}
    >
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.eyebrow}>PROJECTHUB WORKSPACE</Text>
            <Text style={styles.greeting}>Team Lead Dashboard</Text>
            <Text style={styles.heroSub}>{data?.team_lead?.name || 'Your team workspace'}</Text>
          </View>
          <View style={styles.heroBadge}><Ionicons name="people" size={22} color="#FFFFFF" /></View>
        </View>
        <Text style={styles.heroNote}>Monitor team assignments, project delivery and employee progress in one place.</Text>
      </View>

      {error ? <Text style={styles.inlineError}>{error}</Text> : null}

      <View style={styles.metricsGrid}>
        <Metric label="Teams" value={summary?.total_teams || 0} icon="people-outline" />
        <Metric label="Members" value={summary?.total_members || 0} icon="person-outline" tone={C.green} />
        <Metric label="Projects" value={summary?.total_projects || 0} icon="briefcase-outline" tone="#8061D8" />
        <Metric label="Active Tasks" value={summary?.total_tasks || 0} icon="checkbox-outline" tone={C.amber} />
        <Metric label="Completed" value={summary?.completed_tasks || 0} icon="checkmark-circle-outline" tone={C.green} />
        <Metric label="Overdue" value={summary?.overdue_tasks || 0} icon="alert-circle-outline" tone={C.red} />
      </View>

      <Section title="My Teams" count={data?.teams?.length || 0}>
        {(data?.teams || []).length ? data!.teams.map(team => (
          <View key={team.id} style={styles.row}>
            <View style={styles.rowIcon}><Ionicons name="people-outline" size={19} color={C.blue} /></View>
            <View style={styles.rowBody}><Text style={styles.rowTitle}>{team.team_name}</Text><Text style={styles.rowSub}>{team.team_code} · {team.department_name || 'Department not set'}</Text></View>
            <Text style={styles.rowMeta}>{team.member_count} members</Text>
          </View>
        )) : <Text style={styles.empty}>No active teams are assigned to you yet.</Text>}
      </Section>

      <Section title="Assigned Projects" count={data?.projects?.length || 0}>
        {(data?.projects || []).length ? data!.projects.map(project => (
          <View key={project.id} style={styles.cardRow}>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>{project.project_name}</Text>
              <Text style={styles.rowSub}>{project.project_code} · {project.status.replace(/_/g, ' ')}</Text>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, project.progress))}%` }]} /></View>
            </View>
            <Text style={styles.progressText}>{project.progress}%</Text>
          </View>
        )) : <Text style={styles.empty}>Projects connected to your teams will appear here.</Text>}
      </Section>

      <Section title="Team Tasks" count={data?.tasks?.length || 0}>
        {(data?.tasks || []).length ? data!.tasks.map(task => (
          <View key={task.id} style={styles.row}>
            <View style={styles.rowIcon}><Ionicons name="document-text-outline" size={18} color={C.blue} /></View>
            <View style={styles.rowBody}><Text style={styles.rowTitle}>{task.title}</Text><Text style={styles.rowSub}>{task.project_name} · {task.assigned_to_name}</Text><Text style={styles.rowSub}>Due: {task.due_date || 'Not set'} · {task.status.replace(/_/g, ' ')}</Text></View>
            <Text style={styles.progressText}>{task.progress}%</Text>
          </View>
        )) : <Text style={styles.empty}>No tasks are currently assigned to your teams.</Text>}
      </Section>

      <Section title="Pending Submissions" count={data?.pending_submissions?.length || 0}>
        {(data?.pending_submissions || []).length ? data!.pending_submissions.map(item => (
          <View key={item.id} style={styles.row}>
            <View style={styles.rowIcon}><Ionicons name="cloud-upload-outline" size={18} color={C.amber} /></View>
            <View style={styles.rowBody}><Text style={styles.rowTitle}>{item.submission_title}</Text><Text style={styles.rowSub}>{item.task_title} · {item.project_name}</Text><Text style={styles.rowSub}>By {item.submitted_by_name} · {item.status.replace(/_/g, ' ')}</Text></View>
          </View>
        )) : <Text style={styles.empty}>No pending submissions.</Text>}
      </Section>
      <Text style={styles.footer}>ProjectHub · Team workspace</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 18, paddingBottom: 36, maxWidth: 900, width: '100%', alignSelf: 'center' },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  muted: { color: C.muted, textAlign: 'center', lineHeight: 21 },
  errorTitle: { color: C.navy, fontSize: 18, fontWeight: '800' },
  retry: { color: C.blue, fontWeight: '800', padding: 12 },
  inlineError: { color: C.red, marginBottom: 12 },
  hero: { backgroundColor: C.navy, borderRadius: 22, padding: 22, marginBottom: 16 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: '#B8CCF2', fontSize: 10, letterSpacing: 1.5, fontWeight: '800' },
  greeting: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginTop: 8 },
  heroSub: { color: '#D6E2F7', fontSize: 14, marginTop: 5 },
  heroBadge: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#356AE6', alignItems: 'center', justifyContent: 'center' },
  heroNote: { color: '#D6E2F7', fontSize: 13, lineHeight: 20, marginTop: 18, maxWidth: 560 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 },
  metric: { backgroundColor: C.white, borderColor: C.border, borderWidth: 1, borderRadius: 16, padding: 14, flexGrow: 1, flexBasis: '30%', minWidth: 130 },
  metricIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  metricValue: { color: C.navy, fontSize: 23, fontWeight: '900' },
  metricLabel: { color: C.muted, fontSize: 12, marginTop: 3, fontWeight: '600' },
  section: { backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 16, marginTop: 12 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { color: C.navy, fontSize: 17, fontWeight: '900' },
  count: { color: C.blue, backgroundColor: C.pale, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, fontWeight: '800', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.border },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.border },
  rowIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minWidth: 0 },
  rowTitle: { color: C.navy, fontSize: 14, fontWeight: '800' },
  rowSub: { color: C.muted, fontSize: 11, marginTop: 4 },
  rowMeta: { color: C.blue, fontSize: 11, fontWeight: '800' },
  progressTrack: { height: 6, backgroundColor: '#E8EEF8', borderRadius: 8, marginTop: 9, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: C.blue, borderRadius: 8 },
  progressText: { color: C.blue, fontSize: 12, fontWeight: '900' },
  empty: { color: C.muted, fontSize: 12, paddingVertical: 14 },
  footer: { textAlign: 'center', color: C.muted, fontSize: 11, marginTop: 22 },
});
