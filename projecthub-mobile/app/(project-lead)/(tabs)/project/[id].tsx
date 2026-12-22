import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Alert, AlertButton, Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, StatusBadge, ProgressBar, LoadingState, ErrorNotice, RowItem, PL, formatDate } from '../../../../components/project-lead/ProjectLeadUI';
import { projectLeadApi, normalizeList } from '../../../../services/projectLeadService';

const STATUSES = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
export default function ProjectLeadProjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [progress, setProgress] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [p, t] = await Promise.all([projectLeadApi.getProject(Number(id)), projectLeadApi.getTasks(Number(id))]); setProject(p); setProgress(String(p.progress ?? 0)); setTasks(normalizeList(t)); } catch (e: any) { setError(e?.message || 'Unable to load project details.'); } finally { setLoading(false); } }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const changeStatus = () => Alert.alert('Update project status', 'Choose the new status.', [...STATUSES.map((s) => ({ text: s.replaceAll('_', ' '), onPress: async () => { try { setSaving(true); await projectLeadApi.updateProjectStatus(Number(id), s); await load(); } catch (e: any) { Alert.alert('Update failed', e?.message || 'Unable to update status.'); } finally { setSaving(false); } } })), { text: 'Cancel', style: 'cancel' }]);
  const saveProgress = async () => { const value = Number(progress); if (!Number.isInteger(value) || value < 0 || value > 100) { Alert.alert('Invalid progress', 'Enter a whole number between 0 and 100.'); return; } try { setSaving(true); await projectLeadApi.updateProjectProgress(Number(id), value); await load(); Alert.alert('Updated', 'Project progress has been updated.'); } catch (e: any) { Alert.alert('Update failed', e?.message || 'Unable to update progress.'); } finally { setSaving(false); } };
  if (loading) return <Page><LoadingState label="Loading project detailsâ€¦" /></Page>;
  if (error || !project) return <Page><BackHeader title="Project details" /><ErrorNotice message={error || 'Project not found.'} onRetry={load} /></Page>;
  return <Page>
    <BackHeader eyebrow={project.project_code} title={project.project_name} subtitle={project.client_name || 'Client not specified'} />
    <Surface style={styles.hero}><View style={styles.heroTop}><Text style={styles.heroLabel}>PROJECT STATUS</Text><StatusBadge value={project.status} /></View><Text style={styles.progressBig}>{project.progress || 0}%</Text><ProgressBar value={project.progress || 0} height={10} /><Text style={styles.heroHint}>Overall delivery progress</Text></Surface>
    <Surface>
      <Text style={styles.sectionTitle}>Project information</Text>
      <RowItem icon="calendar-outline" title="Start date" subtitle={formatDate(project.start_date)} />
      <RowItem icon="flag-outline" title="Target completion" subtitle={formatDate(project.end_date)} />
      <RowItem icon="speedometer-outline" title="Priority" subtitle={project.priority || 'MEDIUM'} />
      <RowItem icon="person-outline" title="Project Lead" subtitle={project.project_manager_name || 'You'} />
      <Text style={styles.description}>{project.description || 'No project brief has been provided.'}</Text>
    </Surface>
    <Surface>
      <Text style={styles.sectionTitle}>Project controls</Text>
      <Text style={styles.fieldLabel}>Update progress (0â€“100)</Text>
      <View style={styles.progressInputRow}><TextInput value={progress} onChangeText={setProgress} keyboardType="number-pad" style={styles.input} /><Pressable onPress={saveProgress} disabled={saving} style={styles.saveButton}><Text style={styles.saveText}>{saving ? 'Savingâ€¦' : 'Save progress'}</Text></Pressable></View>
      <Pressable onPress={changeStatus} disabled={saving} style={styles.statusButton}><Ionicons name="swap-horizontal" size={17} color={PL.blue} /><Text style={styles.statusButtonText}>Change project status</Text></Pressable>
    </Surface>
    <Surface>
      <View style={styles.taskHeader}><Text style={styles.sectionTitle}>Project tasks</Text><Text style={styles.taskCount}>{tasks.length} tasks</Text></View>
      {tasks.length === 0 ? <Text style={styles.emptyText}>No tasks are currently linked to this project.</Text> : tasks.map((task) => <Pressable key={task.id} onPress={() => router.push({ pathname: '/(project-lead)/(tabs)/task/[id]' as any, params: { id: String(task.id) } })} style={styles.taskRow}><View style={{ flex: 1 }}><Text style={styles.taskTitle}>{task.title}</Text><Text style={styles.taskMeta}>{task.employee_name || 'Unassigned'} Â· {formatDate(task.due_date)}</Text></View><StatusBadge value={task.status} /></Pressable>)}
    </Surface>
  </Page>;
}
const styles = StyleSheet.create({
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: PL.border },
  hero: { backgroundColor: '#173A76', borderColor: '#173A76', gap: 12 }, heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, heroLabel: { color: '#C9D9FF', fontSize: 9, fontWeight: '900', letterSpacing: 1.3 }, progressBig: { color: '#FFFFFF', fontSize: 35, fontWeight: '900' }, heroHint: { color: '#D1DEFF', fontSize: 10 },
  sectionTitle: { color: PL.navy, fontSize: 14, fontWeight: '900', marginBottom: 7 }, description: { color: PL.muted, fontSize: 11, lineHeight: 18, marginTop: 12 }, fieldLabel: { color: PL.muted, fontSize: 10, fontWeight: '800', marginBottom: 8 }, progressInputRow: { flexDirection: 'row', gap: 8 }, input: { flex: 1, height: 43, borderRadius: 12, backgroundColor: '#F7FAFF', borderWidth: 1, borderColor: PL.border, paddingHorizontal: 12, color: PL.navy, fontSize: 13 }, saveButton: { backgroundColor: PL.blue, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' }, saveText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' }, statusButton: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#D9E5FF', backgroundColor: PL.pale, borderRadius: 12, padding: 12 }, statusButtonText: { color: PL.blue, fontSize: 11, fontWeight: '900' }, taskHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, taskCount: { color: PL.muted, fontSize: 10, fontWeight: '800' }, emptyText: { color: PL.muted, fontSize: 11, paddingVertical: 10 }, taskRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 11, borderTopWidth: 1, borderTopColor: '#EEF2F8' }, taskTitle: { color: PL.navy, fontSize: 12, fontWeight: '800' }, taskMeta: { color: PL.muted, fontSize: 10, marginTop: 3 },
});




