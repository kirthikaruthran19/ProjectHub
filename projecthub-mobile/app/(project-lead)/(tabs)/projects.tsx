import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, PageHeader, Surface, StatusBadge, ProgressBar, LoadingState, ErrorNotice, EmptyState, PL, formatDate } from '../../../components/project-lead/ProjectLeadUI';
import { getProjectLeadUser, projectLeadApi, normalizeList } from '../../../services/projectLeadService';

const FILTERS = ['ALL', 'ACTIVE', 'PLANNING', 'ON_HOLD', 'COMPLETED'];
export default function ProjectLeadProjects() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const user = await getProjectLeadUser();
      if (!user?.id) throw new Error('Your Project Lead profile could not be found. Please sign in again.');
      setItems(normalizeList(await projectLeadApi.getProjects(user.id, filter === 'ALL' ? '' : filter)));
    } catch (e: any) { setError(e?.message || 'Unable to load projects.'); }
    finally { setLoading(false); }
  }, [filter]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const filtered = useMemo(() => items.filter((p) => `${p.project_name} ${p.project_code} ${p.client_name || ''}`.toLowerCase().includes(search.toLowerCase())), [items, search]);

  return <Page>
    <PageHeader title="My projects" subtitle="Your assigned portfolio and delivery status." right={<View style={styles.count}><Text style={styles.countText}>{items.length}</Text></View>} />
    <View style={styles.search}><Ionicons name="search-outline" size={18} color={PL.muted} /><TextInput value={search} onChangeText={setSearch} placeholder="Search project or client" placeholderTextColor="#9AA7BA" style={styles.searchInput} /></View>
    <View style={styles.filters}>{FILTERS.map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filter, filter === item && styles.filterActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item.replace('_', ' ')}</Text></Pressable>)}</View>
    {loading ? <LoadingState label="Loading assigned projects…" /> : error ? <ErrorNotice message={error} onRetry={load} /> : filtered.length === 0 ? <Surface><EmptyState title="No projects found" message={search ? 'Try another search term.' : 'Projects assigned to you will appear here.'} icon="briefcase-outline" /></Surface> : filtered.map((p) => <Pressable key={p.id} onPress={() => router.push({ pathname: '/(project-lead)/(tabs)/project/[id]' as any, params: { id: String(p.id) } })}>
      <Surface style={styles.projectCard}>
        <View style={styles.cardTop}><View style={styles.projectIcon}><Ionicons name="cube-outline" size={20} color={PL.blue} /></View><View style={{ flex: 1 }}><Text style={styles.code}>{p.project_code}</Text><Text style={styles.name}>{p.project_name}</Text></View><StatusBadge value={p.status} /></View>
        <Text style={styles.description} numberOfLines={2}>{p.description || 'No project description has been added.'}</Text>
        <View style={styles.progressRow}><Text style={styles.metaLabel}>Delivery progress</Text><Text style={styles.progressValue}>{p.progress || 0}%</Text></View>
        <ProgressBar value={p.progress || 0} height={8} />
        <View style={styles.cardFooter}><View style={styles.footerItem}><Ionicons name="business-outline" size={14} color={PL.muted} /><Text style={styles.footerText}>{p.client_name || 'Client not set'}</Text></View><View style={styles.footerItem}><Ionicons name="calendar-outline" size={14} color={PL.muted} /><Text style={styles.footerText}>Due {formatDate(p.end_date)}</Text></View></View>
      </Surface>
    </Pressable>)}
  </Page>;
}
const styles = StyleSheet.create({
  count: { width: 42, height: 42, borderRadius: 14, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, countText: { color: PL.blue, fontSize: 15, fontWeight: '900' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: PL.border, borderRadius: 15, paddingHorizontal: 13, height: 48 }, searchInput: { flex: 1, color: PL.navy, fontSize: 12 },
  filters: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' }, filter: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: PL.border }, filterActive: { backgroundColor: PL.navy, borderColor: PL.navy }, filterText: { color: PL.muted, fontSize: 9, fontWeight: '800' }, filterTextActive: { color: '#FFFFFF' },
  projectCard: { gap: 12 }, cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 }, projectIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, code: { color: PL.blue, fontSize: 9, fontWeight: '900', letterSpacing: 1 }, name: { color: PL.navy, fontSize: 14, fontWeight: '900', marginTop: 3 }, description: { color: PL.muted, fontSize: 11, lineHeight: 17 }, progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, metaLabel: { color: PL.muted, fontSize: 10, fontWeight: '700' }, progressValue: { color: PL.blue, fontSize: 11, fontWeight: '900' }, cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2, gap: 8 }, footerItem: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }, footerText: { color: PL.muted, fontSize: 10, flexShrink: 1 },
});
