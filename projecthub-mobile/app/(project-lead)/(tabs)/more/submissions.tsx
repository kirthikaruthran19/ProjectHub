import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Alert, Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, StatusBadge, LoadingState, ErrorNotice, EmptyState, PL, formatDate } from '../../../../components/project-lead/ProjectLeadUI';
import { projectLeadApi, normalizeList } from '../../../../services/projectLeadService';

export default function ProjectLeadSubmissions() {
  const [items, setItems] = useState<any[]>([]);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [submitted, reviewing] = await Promise.all([projectLeadApi.getSubmissions('SUBMITTED'), projectLeadApi.getSubmissions('UNDER_REVIEW')]); setItems([...normalizeList(submitted), ...normalizeList(reviewing)]); } catch (e: any) { setError(e?.message || 'Unable to load submissions.'); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const perform = async (item: any, action: 'start' | 'approve' | 'revision' | 'reject') => {
    const note = comments[item.id] || '';
    if (['revision', 'reject'].includes(action) && !note.trim()) return Alert.alert('Review comment required', 'Add clear feedback before requesting changes or rejecting work.');
    try {
      setBusyId(item.id);
      if (action === 'start') await projectLeadApi.startReview(item.id);
      if (action === 'approve') await projectLeadApi.approve(item.id, note);
      if (action === 'revision') await projectLeadApi.requestRevision(item.id, note);
      if (action === 'reject') await projectLeadApi.reject(item.id, note);
      Alert.alert('Review updated', 'The submission status has been updated.');
      await load();
    } catch (e: any) { Alert.alert('Action failed', e?.message || 'Unable to update this submission.'); }
    finally { setBusyId(null); }
  };
  return <Page>
    <BackHeader title="Submission reviews" subtitle="Review deliverables from your assigned project teams." right={<View style={styles.count}><Text style={styles.countText}>{items.length}</Text></View>} />
    {loading ? <LoadingState label="Loading submitted workâ€¦" /> : error ? <ErrorNotice message={error} onRetry={load} /> : items.length === 0 ? <Surface><EmptyState title="No work awaiting review" message="New submissions from teams assigned to your projects will appear here." icon="document-text-outline" /></Surface> : items.map((item) => {
      const isSubmitted = item.status === 'SUBMITTED';
      const busy = busyId === item.id;
      return <Surface key={item.id} style={styles.card}>
        <View style={styles.top}><View style={styles.icon}><Ionicons name="document-text-outline" size={20} color={PL.blue} /></View><View style={{ flex: 1 }}><Text style={styles.project}>{item.project_name || 'Project'}</Text><Text style={styles.title}>{item.submission_title}</Text></View><StatusBadge value={item.status} /></View>
        <Text style={styles.task}>Task: {item.task_title || item.task_code || `#${item.task}`}</Text>
        <Text style={styles.description}>{item.description || 'No submission notes provided.'}</Text>
        <View style={styles.meta}><Text style={styles.metaText}>Submitted by {item.submitted_by_name || 'Employee'}</Text><Text style={styles.metaText}>{formatDate(item.submitted_at)}</Text></View>
        <TextInput value={comments[item.id] || ''} onChangeText={(v) => setComments((old) => ({ ...old, [item.id]: v }))} placeholder="Add review comments or revision instructionsâ€¦" placeholderTextColor="#9AA7BA" multiline style={styles.comment} />
        {isSubmitted ? <Pressable onPress={() => perform(item, 'start')} disabled={busy} style={styles.primary}><Text style={styles.primaryText}>{busy ? 'Updatingâ€¦' : 'Start review'}</Text><Ionicons name="arrow-forward" size={15} color="#FFFFFF" /></Pressable> : <View style={styles.actions}>
          <Pressable onPress={() => perform(item, 'approve')} disabled={busy} style={[styles.action, styles.approve]}><Ionicons name="checkmark" size={15} color={PL.green} /><Text style={[styles.actionText, { color: PL.green }]}>Approve</Text></Pressable>
          <Pressable onPress={() => perform(item, 'revision')} disabled={busy} style={[styles.action, styles.revision]}><Ionicons name="refresh" size={15} color={PL.amber} /><Text style={[styles.actionText, { color: PL.amber }]}>Request rework</Text></Pressable>
          <Pressable onPress={() => perform(item, 'reject')} disabled={busy} style={[styles.action, styles.reject]}><Ionicons name="close" size={15} color={PL.red} /><Text style={[styles.actionText, { color: PL.red }]}>Reject</Text></Pressable>
        </View>}
      </Surface>;
    })}
  </Page>;
}
const styles = StyleSheet.create({
  count: { width: 42, height: 42, borderRadius: 14, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, countText: { color: PL.blue, fontSize: 15, fontWeight: '900' },
  card: { gap: 10 }, top: { flexDirection: 'row', alignItems: 'center', gap: 9 }, icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, project: { color: PL.blue, fontSize: 9, fontWeight: '900' }, title: { color: PL.navy, fontSize: 13, fontWeight: '900', marginTop: 3 }, task: { color: PL.muted, fontSize: 10, fontWeight: '700' }, description: { color: PL.text, fontSize: 11, lineHeight: 17 }, meta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, metaText: { color: PL.muted, fontSize: 9, flexShrink: 1 }, comment: { minHeight: 65, backgroundColor: '#F8FAFE', borderWidth: 1, borderColor: PL.border, borderRadius: 12, padding: 11, color: PL.navy, fontSize: 11, textAlignVertical: 'top' }, primary: { backgroundColor: PL.blue, borderRadius: 12, padding: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }, primaryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' }, actions: { flexDirection: 'row', gap: 7 }, action: { flex: 1, borderRadius: 11, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }, approve: { backgroundColor: PL.greenBg }, revision: { backgroundColor: PL.amberBg }, reject: { backgroundColor: PL.redBg }, actionText: { fontSize: 9, fontWeight: '900' },
});


