import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, PageHeader, Surface, LoadingState, ErrorNotice, EmptyState, PL, StatusBadge } from '../../../components/project-lead/ProjectLeadUI';
import { projectLeadApi, normalizeList } from '../../../services/projectLeadService';

export default function ProjectLeadTeams() {
  const router = useRouter();
  const [teams, setTeams] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setTeams(normalizeList(await projectLeadApi.getTeams())); } catch (e: any) { setError(e?.message || 'Unable to load teams.'); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const filtered = useMemo(() => teams.filter((t) => `${t.team_name} ${t.team_code} ${t.department_name || ''} ${t.team_leader_name || ''}`.toLowerCase().includes(search.toLowerCase())), [teams, search]);
  return <Page>
    <PageHeader title="Project teams" subtitle="Team structure, leads and capacity across your delivery work." />
    <View style={styles.summary}><View style={styles.summaryIcon}><Ionicons name="people" size={22} color="#FFFFFF" /></View><View style={{ flex: 1 }}><Text style={styles.summaryValue}>{teams.length} teams</Text><Text style={styles.summaryText}>Active teams returned by your workspace</Text></View></View>
    <View style={styles.search}><Ionicons name="search-outline" size={18} color={PL.muted} /><TextInput value={search} onChangeText={setSearch} placeholder="Search team, department or lead" placeholderTextColor="#9AA7BA" style={styles.searchInput} /></View>
    {loading ? <LoadingState label="Loading project teams…" /> : error ? <ErrorNotice message={error} onRetry={load} /> : filtered.length === 0 ? <Surface><EmptyState title="No teams available" message="Teams connected to your assigned projects will appear here." icon="people-outline" /></Surface> : filtered.map((team) => <Pressable key={team.id} onPress={() => router.push({ pathname: '/(project-lead)/(tabs)/team/[id]' as any, params: { id: String(team.id) } })}><Surface style={styles.teamCard}>
      <View style={styles.top}><View style={styles.teamIcon}><Ionicons name="people-outline" size={21} color={PL.blue} /></View><View style={{ flex: 1 }}><Text style={styles.teamCode}>{team.team_code}</Text><Text style={styles.teamName}>{team.team_name}</Text><Text style={styles.department}>{team.department_name || 'Department not assigned'}</Text></View><StatusBadge value={team.status} /></View>
      <View style={styles.divider} />
      <View style={styles.bottom}><View style={styles.lead}><View style={styles.avatar}><Text style={styles.avatarText}>{(team.team_leader_name || 'TL').split(' ').map((x: string) => x[0]).slice(0, 2).join('').toUpperCase()}</Text></View><View><Text style={styles.leadLabel}>TEAM LEAD</Text><Text style={styles.leadName}>{team.team_leader_name || 'Not assigned'}</Text></View></View><View style={styles.memberCount}><Text style={styles.memberValue}>{team.member_count ?? 0}</Text><Text style={styles.memberLabel}>Members</Text></View></View>
    </Surface></Pressable>)}
    <Text style={styles.note}>Team access is limited to teams connected to projects assigned to your account by the backend.</Text>
  </Page>;
}
const styles = StyleSheet.create({
  summary: { backgroundColor: '#173A76', borderRadius: 20, padding: 17, flexDirection: 'row', alignItems: 'center', gap: 12 }, summaryIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: '#4778E7', alignItems: 'center', justifyContent: 'center' }, summaryValue: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' }, summaryText: { color: '#D3E0FF', fontSize: 10, marginTop: 3 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: PL.border, borderRadius: 15, paddingHorizontal: 13, height: 48 }, searchInput: { flex: 1, color: PL.navy, fontSize: 12 },
  teamCard: { gap: 13 }, top: { flexDirection: 'row', alignItems: 'center', gap: 10 }, teamIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, teamCode: { color: PL.blue, fontSize: 9, fontWeight: '900', letterSpacing: 1 }, teamName: { color: PL.navy, fontSize: 14, fontWeight: '900', marginTop: 2 }, department: { color: PL.muted, fontSize: 10, marginTop: 3 }, divider: { height: 1, backgroundColor: '#EEF2F8' }, bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, lead: { flexDirection: 'row', alignItems: 'center', gap: 9 }, avatar: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#E9F0FF', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: PL.blue, fontSize: 10, fontWeight: '900' }, leadLabel: { color: PL.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1 }, leadName: { color: PL.navy, fontSize: 11, fontWeight: '800', marginTop: 3 }, memberCount: { alignItems: 'flex-end' }, memberValue: { color: PL.navy, fontSize: 16, fontWeight: '900' }, memberLabel: { color: PL.muted, fontSize: 9, marginTop: 1 }, note: { color: '#8A98AE', fontSize: 10, lineHeight: 16, textAlign: 'center', paddingHorizontal: 8 },
});
