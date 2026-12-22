import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Alert, AlertButton, Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, StatusBadge, LoadingState, ErrorNotice, RowItem, PL, formatDate } from '../../../../components/project-lead/ProjectLeadUI';
import { projectLeadApi } from '../../../../services/projectLeadService';
import { getTaskComments, addTaskComment } from '../../../../services/taskCollaborationService';

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'COMPLETED', 'CANCELLED'];
export default function ProjectLeadTaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [task, setTask] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [comment, setComment] = useState('');
  const [progress, setProgress] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [t, c] = await Promise.all([projectLeadApi.getTask(Number(id)), getTaskComments(Number(id))]); setTask(t); setProgress(String(t.progress ?? 0)); setComments(c); } catch (e: any) { setError(e?.message || 'Unable to load task.'); } finally { setLoading(false); } }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const updateStatus = () => Alert.alert('Update task status', 'Select a status for this task.', [...STATUSES.map((s) => ({ text: s.replaceAll('_', ' '), onPress: async () => { try { setSaving(true); await projectLeadApi.updateTaskStatus(Number(id), s); await load(); } catch (e: any) { Alert.alert('Update failed', e?.message || 'Unable to update task.'); } finally { setSaving(false); } } })), { text: 'Cancel', style: 'cancel' }]);
  const saveProgress = async () => { const value = Number(progress); if (!Number.isInteger(value) || value < 0 || value > 100) return Alert.alert('Invalid progress', 'Enter a whole number from 0 to 100.'); try { setSaving(true); await projectLeadApi.updateTaskProgress(Number(id), value); await load(); } catch (e: any) { Alert.alert('Update failed', e?.message || 'Unable to save progress.'); } finally { setSaving(false); } };
  const sendComment = async () => { if (!comment.trim()) return; try { setSaving(true); await addTaskComment(Number(id), { comment: comment.trim() }); setComment(''); setComments(await getTaskComments(Number(id))); } catch (e: any) { Alert.alert('Comment failed', e?.message || 'Unable to add comment.'); } finally { setSaving(false); } };
  if (loading) return <Page><LoadingState label="Loading task workspaceâ€¦" /></Page>;
  if (error || !task) return <Page><BackHeader title="Task details" /><ErrorNotice message={error || 'Task not found.'} onRetry={load} /></Page>;
  return <Page>
    <BackHeader eyebrow={task.task_code} title={task.title} subtitle={task.project_name || 'Project task'} />
    <Surface style={styles.hero}><View style={styles.heroTop}><Text style={styles.heroLabel}>TASK STATUS</Text><StatusBadge value={task.status} /></View><Text style={styles.progressValue}>{task.progress || 0}%</Text><View style={styles.track}><View style={[styles.fill, { width: `${Math.max(0, Math.min(100, Number(task.progress) || 0))}%` }]} /></View><Text style={styles.heroSub}>Completion progress</Text></Surface>
    <Surface>
      <Text style={styles.sectionTitle}>Assignment details</Text>
      <RowItem icon="person-outline" title="Assigned employee" subtitle={task.employee_name || 'Unassigned'} />
      <RowItem icon="people-outline" title="Team" subtitle={task.team_name || 'Not assigned'} />
      <RowItem icon="calendar-outline" title="Start date" subtitle={formatDate(task.start_date)} />
      <RowItem icon="flag-outline" title="Due date" subtitle={formatDate(task.due_date)} />
      <RowItem icon="alert-circle-outline" title="Priority" subtitle={task.priority || 'MEDIUM'} />
      <Text style={styles.description}>{task.description || 'No task description provided.'}</Text>
    </Surface>
    <Surface>
      <Text style={styles.sectionTitle}>Task controls</Text>
      <Pressable style={styles.actionButton} onPress={updateStatus} disabled={saving}><Ionicons name="swap-horizontal" size={17} color={PL.blue} /><Text style={styles.actionText}>Change status</Text></Pressable>
      <Text style={styles.fieldLabel}>Progress (0â€“100)</Text>
      <View style={styles.inputRow}><TextInput value={progress} onChangeText={setProgress} keyboardType="number-pad" style={styles.input} /><Pressable style={styles.saveButton} onPress={saveProgress} disabled={saving}><Text style={styles.saveText}>Save</Text></Pressable></View>
    </Surface>
    <Surface>
      <Text style={styles.sectionTitle}>Discussion ({comments.length})</Text>
      {comments.map((item) => <View key={item.id} style={styles.comment}><Text style={styles.commentName}>{item.user_name || 'ProjectHub user'}</Text><Text style={styles.commentText}>{item.comment}</Text><Text style={styles.commentDate}>{formatDate(item.created_at)}</Text></View>)}
      <TextInput value={comment} onChangeText={setComment} placeholder="Write a task update or commentâ€¦" placeholderTextColor="#9AA7BA" multiline style={styles.commentInput} />
      <Pressable style={styles.sendButton} onPress={sendComment} disabled={saving || !comment.trim()}><Text style={styles.sendText}>{saving ? 'Sendingâ€¦' : 'Post comment'}</Text><Ionicons name="send" size={14} color="#FFFFFF" /></Pressable>
    </Surface>
  </Page>;
}
const styles = StyleSheet.create({
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: PL.border }, hero: { backgroundColor: '#173A76', borderColor: '#173A76', gap: 11 }, heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, heroLabel: { color: '#C9D9FF', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 }, progressValue: { color: '#FFFFFF', fontSize: 34, fontWeight: '900' }, track: { height: 9, backgroundColor: '#41639B', borderRadius: 99, overflow: 'hidden' }, fill: { height: 9, backgroundColor: '#9BB8FF', borderRadius: 99 }, heroSub: { color: '#D1DEFF', fontSize: 10 }, sectionTitle: { color: PL.navy, fontSize: 14, fontWeight: '900', marginBottom: 8 }, description: { color: PL.muted, fontSize: 11, lineHeight: 18, marginTop: 12 }, actionButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: PL.pale, borderRadius: 12, padding: 12, marginBottom: 13 }, actionText: { color: PL.blue, fontSize: 11, fontWeight: '900' }, fieldLabel: { color: PL.muted, fontSize: 10, fontWeight: '800', marginBottom: 7 }, inputRow: { flexDirection: 'row', gap: 8 }, input: { flex: 1, height: 43, borderRadius: 12, backgroundColor: '#F7FAFF', borderWidth: 1, borderColor: PL.border, paddingHorizontal: 12, color: PL.navy }, saveButton: { backgroundColor: PL.blue, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' }, saveText: { color: '#FFFFFF', fontWeight: '900', fontSize: 11 }, comment: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#EEF2F8' }, commentName: { color: PL.navy, fontSize: 11, fontWeight: '900' }, commentText: { color: PL.text, fontSize: 11, lineHeight: 17, marginTop: 4 }, commentDate: { color: PL.muted, fontSize: 9, marginTop: 4 }, commentInput: { minHeight: 78, borderWidth: 1, borderColor: PL.border, backgroundColor: '#F8FAFE', borderRadius: 13, padding: 12, color: PL.navy, fontSize: 11, textAlignVertical: 'top', marginTop: 12 }, sendButton: { marginTop: 9, backgroundColor: PL.blue, borderRadius: 12, padding: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }, sendText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
});




