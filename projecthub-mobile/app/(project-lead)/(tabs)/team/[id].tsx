import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, StatusBadge, LoadingState, ErrorNotice, EmptyState, PL } from '../../../../components/project-lead/ProjectLeadUI';
import { projectLeadApi, normalizeList } from '../../../../services/projectLeadService';

export default function ProjectLeadTeamDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [t, m] = await Promise.all([projectLeadApi.getTeam(Number(id)), projectLeadApi.getTeamMembers(Number(id))]); setTeam(t); setMembers(normalizeList(m)); } catch (e: any) { setError(e?.message || 'Unable to load team details.'); } finally { setLoading(false); } }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (loading) return <Page><LoadingState label="Loading team detailsâ€¦" /></Page>;
  if (error || !team) return <Page><BackHeader title="Team details" /><ErrorNotice message={error || 'Team not found.'} onRetry={load} /></Page>;
  return <Page>
    <BackHeader eyebrow={team.team_code} title={team.team_name} subtitle={team.department_name || 'Department'} />
    <Surface style={styles.hero}><View style={styles.heroIcon}><Ionicons name="people" size={25} color="#FFFFFF" /></View><Text style={styles.memberTotal}>{members.length}</Text><Text style={styles.heroLabel}>TEAM MEMBERS</Text><StatusBadge value={team.status} /></Surface>
    <Surface><Text style={styles.section}>Team lead</Text><View style={styles.person}><View style={styles.avatar}><Text style={styles.avatarText}>{(team.team_leader_name || 'TL').split(' ').map((x: string) => x[0]).slice(0, 2).join('').toUpperCase()}</Text></View><View style={{ flex: 1 }}><Text style={styles.personName}>{team.team_leader_name || 'No Team Lead assigned'}</Text><Text style={styles.personMeta}>{team.team_leader_email || 'Team lead contact not available'}</Text></View></View><Text style={styles.description}>{team.description || 'No team description provided.'}</Text></Surface>
    <Surface><Text style={styles.section}>Team members ({members.length})</Text>{members.length === 0 ? <EmptyState title="No active members" message="There are no active members listed for this team." icon="person-outline" /> : members.map((m) => <View key={m.id} style={styles.person}><View style={styles.avatar}><Text style={styles.avatarText}>{(m.employee_name || 'EM').split(' ').map((x: string) => x[0]).slice(0, 2).join('').toUpperCase()}</Text></View><View style={{ flex: 1 }}><Text style={styles.personName}>{m.employee_name || 'Employee'}</Text><Text style={styles.personMeta}>{m.employee_code || 'Employee'} Â· {m.department_name || team.department_name}</Text></View><StatusBadge value={m.status} /></View>)}</Surface>
  </Page>;
}
const styles = StyleSheet.create({ back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: PL.border }, hero: { backgroundColor: '#173A76', borderColor: '#173A76', alignItems: 'center', paddingVertical: 22, gap: 7 }, heroIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#4778E7', alignItems: 'center', justifyContent: 'center' }, memberTotal: { color: '#FFFFFF', fontSize: 30, fontWeight: '900' }, heroLabel: { color: '#C7D7FF', fontSize: 9, fontWeight: '900', letterSpacing: 1.3 }, section: { color: PL.navy, fontSize: 14, fontWeight: '900', marginBottom: 10 }, person: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#EEF2F8' }, avatar: { width: 38, height: 38, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: PL.blue, fontSize: 10, fontWeight: '900' }, personName: { color: PL.navy, fontSize: 11, fontWeight: '900' }, personMeta: { color: PL.muted, fontSize: 9, marginTop: 3 }, description: { color: PL.muted, fontSize: 10, lineHeight: 16, marginTop: 10 }, });




