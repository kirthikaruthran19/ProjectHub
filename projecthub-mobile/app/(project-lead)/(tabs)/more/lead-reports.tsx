import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Page, Surface, StatCard, ProgressBar, LoadingState, ErrorNotice, EmptyState, PL } from '../../../../components/project-lead/ProjectLeadUI';
import { getProjectLeadUser, projectLeadApi, normalizeList } from '../../../../services/projectLeadService';

export default function ProjectLeadReports() {
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const user = await getProjectLeadUser(); if (!user?.id) throw new Error('Project Lead profile not found.'); const [p, t] = await Promise.all([projectLeadApi.getProjects(user.id), projectLeadApi.getTasks()]); setProjects(normalizeList(p)); setTasks(normalizeList(t)); } catch (e: any) { setError(e?.message || 'Unable to generate reports.'); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const done = tasks.filter((t) => t.status === 'COMPLETED').length;
  const active = tasks.filter((t) => !['COMPLETED', 'CANCELLED'].includes(t.status)).length;
  const late = tasks.filter((t) => t.due_date && new Date(t.due_date) < new Date() && !['COMPLETED', 'CANCELLED'].includes(t.status)).length;
  const avg = projects.length ? Math.round(projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) / projects.length) : 0;
  if (loading) return <Page><LoadingState label="Preparing delivery reportsâ€¦" /></Page>;
  return <Page>
    <BackHeader title="Delivery reports" subtitle="A live summary calculated from your assigned project data." />
    {error ? <ErrorNotice message={error} onRetry={load} /> : projects.length === 0 && tasks.length === 0 ? <Surface><EmptyState title="Report data is not available" message="Once your assigned projects and tasks are available, delivery insights will appear here." icon="bar-chart-outline" /></Surface> : <>
      <View style={styles.grid}><StatCard label="Projects" value={projects.length} icon="briefcase-outline" /><StatCard label="Tasks completed" value={done} icon="checkmark-done-outline" tone="green" /><StatCard label="Open tasks" value={active} icon="time-outline" tone="purple" /><StatCard label="Overdue" value={late} icon="alert-circle-outline" tone="amber" /></View>
      <Surface><Text style={styles.section}>Portfolio health</Text><Text style={styles.average}>{avg}%</Text><Text style={styles.muted}>Average project progress</Text><ProgressBar value={avg} height={10} /><View style={styles.legend}><Text style={styles.muted}>Projects reporting progress</Text><Text style={styles.strong}>{projects.length}</Text></View></Surface>
      <Surface><Text style={styles.section}>Project performance</Text>{projects.map((p) => <View key={p.id} style={styles.project}><View style={styles.projectTop}><View style={{ flex: 1 }}><Text style={styles.projectName}>{p.project_name}</Text><Text style={styles.projectCode}>{p.project_code}</Text></View><Text style={styles.percent}>{p.progress || 0}%</Text></View><ProgressBar value={p.progress || 0} /><Text style={styles.projectStatus}>{p.status?.replaceAll('_', ' ')}</Text></View>)}</Surface>
    </>}
    <Text style={styles.note}>These insights are calculated on-device from the API records currently available to your account.</Text>
  </Page>;
}
const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, section: { color: PL.navy, fontSize: 14, fontWeight: '900', marginBottom: 12 }, average: { color: PL.blue, fontSize: 34, fontWeight: '900' }, muted: { color: PL.muted, fontSize: 10, marginTop: 3 }, legend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }, strong: { color: PL.navy, fontWeight: '900', fontSize: 11 }, project: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#EEF2F8', gap: 8 }, projectTop: { flexDirection: 'row', alignItems: 'center' }, projectName: { color: PL.navy, fontSize: 12, fontWeight: '900' }, projectCode: { color: PL.muted, fontSize: 9, marginTop: 3 }, percent: { color: PL.blue, fontSize: 13, fontWeight: '900' }, projectStatus: { color: PL.muted, fontSize: 9, fontWeight: '800' }, note: { color: '#8A98AE', fontSize: 10, textAlign: 'center', lineHeight: 16 }, });


