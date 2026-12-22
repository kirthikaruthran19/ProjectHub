import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Alert, Pressable, Text, TextInput, View, StyleSheet, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, LoadingState, ErrorNotice, PL } from '../../../../components/project-lead/ProjectLeadUI';
import { getProjectLeadUser, projectLeadApi, normalizeList } from '../../../../services/projectLeadService';

const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export default function ProjectLeadCreateTask() {
  const router = useRouter();
  const [projects, setProjects] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ task_code: '', title: '', description: '', project: '', team: '', assigned_to: '', start_date: '', due_date: '', priority: 'MEDIUM', estimated_hours: '0' });
  const set = (key: string, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const load = useCallback(async () => { setLoading(true); setLoadError(''); try { const user = await getProjectLeadUser(); if (!user?.id) throw new Error('Project Lead profile not found.'); const [p, t] = await Promise.all([projectLeadApi.getProjects(user.id), projectLeadApi.getTeams()]); setProjects(normalizeList(p)); setTeams(normalizeList(t)); } catch (e: any) { setLoadError(e?.message || 'Unable to load project and team options.'); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const submit = async () => {
    if (!form.task_code.trim() || !form.title.trim() || !form.project || !form.assigned_to.trim() || !form.due_date.trim()) return Alert.alert('Required fields', 'Enter task code, title, project, employee ID and due date.');
    const projectId = Number(form.project), assignedTo = Number(form.assigned_to), teamId = form.team ? Number(form.team) : null;
    if (![projectId, assignedTo].every(Number.isInteger) || (form.team && !Number.isInteger(teamId))) return Alert.alert('Invalid IDs', 'Project, team and employee IDs must be numeric.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.due_date)) return Alert.alert('Invalid due date', 'Use YYYY-MM-DD format.');
    try { setSaving(true); await projectLeadApi.createTask({ task_code: form.task_code.trim(), title: form.title.trim(), description: form.description.trim(), project: projectId, team: teamId, assigned_to: assignedTo, start_date: form.start_date || null, due_date: form.due_date, priority: form.priority, status: 'TODO', progress: 0, estimated_hours: Number(form.estimated_hours) || 0, actual_hours: 0 }); Alert.alert('Task created', 'The task has been created and assigned.', [{ text: 'OK', onPress: () => router.back() }]); }
    catch (e: any) { Alert.alert('Unable to create task', e?.message || 'Please try again.'); }
    finally { setSaving(false); }
  };
  if (loading) return <Page><LoadingState label="Preparing task assignmentâ€¦" /></Page>;
  return <Page>
    <BackHeader title="Create task" subtitle="Assign focused work to an employee within your project." />
    {loadError ? <ErrorNotice message={loadError} onRetry={load} /> : null}
    <Surface>
      <Text style={styles.section}>Task information</Text>
      <Field label="Task code *" value={form.task_code} onChangeText={(v) => set('task_code', v)} placeholder="e.g. WEB-TSK-024" />
      <Field label="Task title *" value={form.title} onChangeText={(v) => set('title', v)} placeholder="Enter a clear task title" />
      <Field label="Description" value={form.description} onChangeText={(v) => set('description', v)} placeholder="Describe expected work and deliverables" multiline />
    </Surface>
    <Surface>
      <Text style={styles.section}>Project and ownership</Text>
      <Text style={styles.label}>Choose project *</Text>
      {projects.length ? <View style={styles.choiceList}>{projects.map((p) => <Pressable key={p.id} onPress={() => set('project', String(p.id))} style={[styles.choice, form.project === String(p.id) && styles.choiceActive]}><Text style={[styles.choiceText, form.project === String(p.id) && styles.choiceTextActive]}>{p.project_name}</Text><Text style={[styles.choiceMeta, form.project === String(p.id) && styles.choiceTextActive]}>{p.project_code} Â· ID {p.id}</Text></Pressable>)}</View> : <Field label="Project ID *" value={form.project} onChangeText={(v) => set('project', v)} placeholder="Project ID" keyboardType="number-pad" />}
      <Text style={styles.label}>Team (optional)</Text>
      {teams.length ? <View style={styles.choiceList}>{teams.map((t) => <Pressable key={t.id} onPress={() => set('team', form.team === String(t.id) ? '' : String(t.id))} style={[styles.choice, form.team === String(t.id) && styles.choiceActive]}><Text style={[styles.choiceText, form.team === String(t.id) && styles.choiceTextActive]}>{t.team_name}</Text><Text style={[styles.choiceMeta, form.team === String(t.id) && styles.choiceTextActive]}>ID {t.id} Â· {t.department_name || 'Team'}</Text></Pressable>)}</View> : <Field label="Team ID (optional)" value={form.team} onChangeText={(v) => set('team', v)} placeholder="Team ID" keyboardType="number-pad" />}
      <Field label="Assigned employee ID *" value={form.assigned_to} onChangeText={(v) => set('assigned_to', v)} placeholder="Enter employee record ID" keyboardType="number-pad" />
      <Text style={styles.hint}>Use the Employee record ID from Admin â†’ Employees. The backend validates that the employee belongs to an eligible project team.</Text>
    </Surface>
    <Surface>
      <Text style={styles.section}>Schedule and priority</Text>
      <Field label="Start date" value={form.start_date} onChangeText={(v) => set('start_date', v)} placeholder="YYYY-MM-DD" />
      <Field label="Due date *" value={form.due_date} onChangeText={(v) => set('due_date', v)} placeholder="YYYY-MM-DD" />
      <Text style={styles.label}>Priority</Text>
      <View style={styles.priorityRow}>{priorities.map((p) => <Pressable key={p} onPress={() => set('priority', p)} style={[styles.priority, form.priority === p && styles.priorityActive]}><Text style={[styles.priorityText, form.priority === p && styles.priorityTextActive]}>{p}</Text></Pressable>)}</View>
      <Field label="Estimated hours" value={form.estimated_hours} onChangeText={(v) => set('estimated_hours', v)} placeholder="0" keyboardType="decimal-pad" />
    </Surface>
    <Pressable style={[styles.submit, saving && { opacity: 0.6 }]} onPress={submit} disabled={saving}><Text style={styles.submitText}>{saving ? 'Creating taskâ€¦' : 'Create and assign task'}</Text><Ionicons name="arrow-forward" size={17} color="#FFFFFF" /></Pressable>
  </Page>;
}
function Field({ label, value, onChangeText, placeholder, multiline, keyboardType }: { label: string; value: string; onChangeText: (v: string) => void; placeholder: string; multiline?: boolean; keyboardType?: any }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9AA7BA" multiline={multiline} keyboardType={keyboardType || 'default'} style={[styles.input, multiline && styles.multiline]} textAlignVertical={multiline ? 'top' : 'center'} /></View>;
}
const styles = StyleSheet.create({ close: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: PL.border }, section: { color: PL.navy, fontSize: 14, fontWeight: '900', marginBottom: 12 }, field: { marginBottom: 12 }, label: { color: PL.muted, fontSize: 10, fontWeight: '900', marginBottom: 6 }, input: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: PL.border, backgroundColor: '#F8FAFE', paddingHorizontal: 12, color: PL.navy, fontSize: 11 }, multiline: { minHeight: 82, paddingTop: 11 }, choiceList: { gap: 7, marginBottom: 12 }, choice: { borderWidth: 1, borderColor: PL.border, borderRadius: 12, padding: 11, backgroundColor: '#FFFFFF' }, choiceActive: { borderColor: PL.blue, backgroundColor: PL.pale }, choiceText: { color: PL.navy, fontSize: 11, fontWeight: '900' }, choiceMeta: { color: PL.muted, fontSize: 9, marginTop: 3 }, choiceTextActive: { color: PL.blue }, hint: { color: '#8B98AC', fontSize: 9, lineHeight: 14, marginTop: -4, marginBottom: 8 }, priorityRow: { flexDirection: 'row', gap: 6, marginBottom: 13, flexWrap: 'wrap' }, priority: { flex: 1, minWidth: 65, alignItems: 'center', paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: PL.border, backgroundColor: '#FFFFFF' }, priorityActive: { backgroundColor: PL.navy, borderColor: PL.navy }, priorityText: { color: PL.muted, fontSize: 9, fontWeight: '900' }, priorityTextActive: { color: '#FFFFFF' }, submit: { backgroundColor: PL.blue, borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, submitText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' }, });


