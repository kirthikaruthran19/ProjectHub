import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, StatusBadge, ProgressBar, LoadingState, ErrorNotice, EmptyState, PL, formatDate } from '../../../../components/project-lead/ProjectLeadUI';
import { getProjectLeadUser, projectLeadApi, normalizeList } from '../../../../services/projectLeadService';
import { getProjectWorkflows, getWorkflowStageExecutions } from '../../../../services/workflowService';

export default function ProjectLeadWorkflows() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const user = await getProjectLeadUser();
      if (!user?.id) throw new Error('Project Lead profile not found.');
      const projects = normalizeList(await projectLeadApi.getProjects(user.id));
      const workflowGroups = await Promise.all(projects.map(async (project: any) => normalizeList(await getProjectWorkflows('', project.id))));
      const workflows = workflowGroups.flat();
      const enriched = await Promise.all(workflows.map(async (workflow: any) => ({ ...workflow, stages: await getWorkflowStageExecutions(workflow.id).catch(() => []) })));
      setItems(enriched);
    } catch (e: any) { setError(e?.message || 'Unable to load project workflows.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return <Page>
    <BackHeader title="Workflow & stages" subtitle="Track cross-team delivery stages and dependencies." />
    {loading ? <LoadingState label="Loading project workflowsâ€¦" /> : error ? <ErrorNotice message={error} onRetry={load} /> : items.length === 0 ? <Surface><EmptyState title="No workflows available" message="Configured workflows for your assigned projects will appear here." icon="git-network-outline" /></Surface> : items.map((workflow) => <Surface key={workflow.id} style={styles.card}>
      <View style={styles.top}><View style={styles.icon}><Ionicons name="git-network-outline" size={20} color={PL.blue} /></View><View style={{ flex: 1 }}><Text style={styles.project}>{workflow.project_code || 'PROJECT'}</Text><Text style={styles.title}>{workflow.title}</Text><Text style={styles.projectName}>{workflow.project_name}</Text></View><StatusBadge value={workflow.status} /></View>
      <View style={styles.progressRow}><Text style={styles.label}>Workflow completion</Text><Text style={styles.percent}>{workflow.overall_progress ?? 0}%</Text></View><ProgressBar value={workflow.overall_progress || 0} />
      <View style={styles.dateRow}><Text style={styles.date}>Start: {formatDate(workflow.start_date)}</Text><Text style={styles.date}>Target: {formatDate(workflow.target_end_date)}</Text></View>
      <Text style={styles.stageHeading}>Delivery stages ({workflow.stages?.length || 0})</Text>
      {(workflow.stages || []).map((stage: any, index: number) => <View key={stage.id} style={styles.stage}><View style={[styles.stageNumber, stage.status === 'COMPLETED' || stage.status === 'APPROVED' ? styles.stageDone : null]}><Text style={[styles.stageNumberText, stage.status === 'COMPLETED' || stage.status === 'APPROVED' ? { color: '#FFFFFF' } : null]}>{index + 1}</Text></View><View style={{ flex: 1 }}><Text style={styles.stageName}>{stage.stage_name}</Text><Text style={styles.stageMeta}>{stage.department_name || stage.team_name || 'Department pending'} Â· Due {formatDate(stage.due_date)}</Text></View><StatusBadge value={stage.status} /></View>)}
    </Surface>)}
    <Text style={styles.note}>Workflow stage visibility and updates depend on Project Lead permissions configured in the backend.</Text>
  </Page>;
}
const styles = StyleSheet.create({ card: { gap: 11 }, top: { flexDirection: 'row', alignItems: 'center', gap: 9 }, icon: { width: 41, height: 41, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, project: { color: PL.blue, fontSize: 9, fontWeight: '900' }, title: { color: PL.navy, fontSize: 13, fontWeight: '900', marginTop: 2 }, projectName: { color: PL.muted, fontSize: 10, marginTop: 2 }, progressRow: { flexDirection: 'row', justifyContent: 'space-between' }, label: { color: PL.muted, fontSize: 10, fontWeight: '700' }, percent: { color: PL.blue, fontSize: 11, fontWeight: '900' }, dateRow: { flexDirection: 'row', justifyContent: 'space-between' }, date: { color: PL.muted, fontSize: 9 }, stageHeading: { color: PL.navy, fontSize: 11, fontWeight: '900', marginTop: 5 }, stage: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#EEF2F8' }, stageNumber: { width: 25, height: 25, borderRadius: 9, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, stageDone: { backgroundColor: PL.green }, stageNumberText: { color: PL.blue, fontSize: 10, fontWeight: '900' }, stageName: { color: PL.navy, fontSize: 10, fontWeight: '900' }, stageMeta: { color: PL.muted, fontSize: 8, marginTop: 3 }, note: { color: '#8A98AE', fontSize: 10, lineHeight: 16, textAlign: 'center' }, });


