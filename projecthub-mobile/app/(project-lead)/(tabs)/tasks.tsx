import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, PageHeader, Surface, StatusBadge, LoadingState, ErrorNotice, EmptyState, PL, formatDate } from '../../../components/project-lead/ProjectLeadUI';
import { projectLeadApi, normalizeList } from '../../../services/projectLeadService';

const FILTERS = ['ALL', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED'];
export default function ProjectLeadTasks() {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setTasks(normalizeList(await projectLeadApi.getTasks(undefined, filter === 'ALL' ? '' : filter))); } catch (e: any) { setError(e?.message || 'Unable to load tasks.'); } finally { setLoading(false); } }, [filter]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const filtered = useMemo(() => tasks.filter((t) => `${t.title} ${t.task_code} ${t.project_name || ''} ${t.employee_name || ''}`.toLowerCase().includes(search.toLowerCase())), [tasks, search]);
  return <Page>
    <PageHeader title="Task control" subtitle="Monitor assignments, delivery status and upcoming deadlines." right={<Pressable onPress={() => router.push('/(project-lead)/(tabs)/more/create-task' as any)} style={styles.add}><Ionicons name="add" size={22} color="#FFFFFF" /></Pressable>} />
    <View style={styles.search}><Ionicons name="search-outline" size={18} color={PL.muted} /><TextInput value={search} onChangeText={setSearch} placeholder="Search task, project or assignee" placeholderTextColor="#9AA7BA" style={styles.searchInput} /></View>
    <View style={styles.filters}>{FILTERS.map((f) => <Pressable key={f} onPress={() => setFilter(f)} style={[styles.filter, filter === f && styles.active]}><Text style={[styles.filterText, filter === f && styles.activeText]}>{f.replaceAll('_', ' ')}</Text></Pressable>)}</View>
    {loading ? <LoadingState label="Loading project tasks…" /> : error ? <ErrorNotice message={error} onRetry={load} /> : filtered.length === 0 ? <Surface><EmptyState title="No tasks found" message="Tasks from your assigned projects will appear here." icon="checkbox-outline" /></Surface> : filtered.map((task) => {
      const overdue = task.due_date && new Date(task.due_date) < new Date() && !['COMPLETED', 'CANCELLED'].includes(task.status);
      return <Pressable key={task.id} onPress={() => router.push({ pathname: '/(project-lead)/(tabs)/task/[id]' as any, params: { id: String(task.id) } })}>
        <Surface style={styles.card}>
          <View style={styles.cardTop}><View style={styles.taskIcon}><Ionicons name="clipboard-outline" size={19} color={PL.blue} /></View><View style={{ flex: 1 }}><Text style={styles.code}>{task.task_code}</Text><Text style={styles.title}>{task.title}</Text></View><StatusBadge value={overdue ? 'OVERDUE' : task.status} /></View>
          <Text style={styles.project}>{task.project_name || `Project #${task.project}`}</Text>
          <View style={styles.metaRow}><View style={styles.meta}><Ionicons name="person-outline" size={13} color={PL.muted} /><Text style={styles.metaText}>{task.employee_name || 'Unassigned'}</Text></View><View style={styles.meta}><Ionicons name="calendar-outline" size={13} color={overdue ? PL.red : PL.muted} /><Text style={[styles.metaText, overdue && { color: PL.red }]}>Due {formatDate(task.due_date)}</Text></View></View>
          <View style={styles.bottom}><Text style={styles.priority}>Priority: {task.priority || 'MEDIUM'}</Text><Text style={styles.progress}>{task.progress || 0}% complete</Text></View>
        </Surface>
      </Pressable>;
    })}
  </Page>;
}
const styles = StyleSheet.create({
  add: { width: 43, height: 43, borderRadius: 14, backgroundColor: PL.blue, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: PL.border, borderRadius: 15, paddingHorizontal: 13, height: 48 }, searchInput: { flex: 1, color: PL.navy, fontSize: 12 },
  filters: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' }, filter: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: PL.border }, active: { backgroundColor: PL.navy, borderColor: PL.navy }, filterText: { color: PL.muted, fontSize: 9, fontWeight: '800' }, activeText: { color: '#FFFFFF' },
  card: { gap: 10 }, cardTop: { flexDirection: 'row', alignItems: 'center', gap: 9 }, taskIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, code: { color: PL.blue, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 }, title: { color: PL.navy, fontSize: 13, fontWeight: '900', marginTop: 2 }, project: { color: PL.muted, fontSize: 10 }, metaRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, meta: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }, metaText: { color: PL.muted, fontSize: 10, flexShrink: 1 }, bottom: { borderTopWidth: 1, borderTopColor: '#EEF2F8', paddingTop: 9, flexDirection: 'row', justifyContent: 'space-between' }, priority: { color: PL.muted, fontSize: 10, fontWeight: '700' }, progress: { color: PL.blue, fontSize: 10, fontWeight: '900' },
});
