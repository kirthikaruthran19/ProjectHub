import React, { useCallback, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, LoadingState, ErrorNotice, EmptyState, PL, formatDate } from '../../../../components/project-lead/ProjectLeadUI';
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../../../../services/notificationService';

export default function ProjectLeadNotifications() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const response: any = await getNotifications(); setItems(Array.isArray(response) ? response : response?.results || []); } catch (e: any) { setError(e?.message || 'Unable to load notifications.'); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const markAll = async () => { try { await markAllNotificationsAsRead(); await load(); } catch (e: any) { setError(e?.message || 'Unable to update notifications.'); } };
  const markOne = async (id: number) => { try { await markNotificationAsRead(id); setItems((old) => old.map((n) => n.id === id ? { ...n, is_read: true } : n)); } catch (e: any) { setError(e?.message || 'Unable to update notification.'); } };
  return <Page>
    <BackHeader title="Notifications" subtitle="Keep up with project, task and review updates." right={<Pressable onPress={markAll} style={styles.markAll}><Text style={styles.markText}>Mark all read</Text></Pressable>} />
    {loading ? <LoadingState label="Loading notificationsâ€¦" /> : error ? <ErrorNotice message={error} onRetry={load} /> : items.length === 0 ? <Surface><EmptyState title="You're all caught up" message="New project updates and reminders will appear here." icon="notifications-outline" /></Surface> : items.map((item) => <Pressable key={item.id} onPress={() => !item.is_read && markOne(item.id)}><Surface style={[styles.card, !item.is_read && styles.unread]}><View style={styles.row}><View style={styles.icon}><Ionicons name={item.notification_type === 'URGENT' ? 'alert-circle-outline' : 'notifications-outline'} size={19} color={item.notification_type === 'URGENT' ? PL.red : PL.blue} /></View><View style={{ flex: 1 }}><View style={styles.titleRow}><Text style={styles.title}>{item.title}</Text>{!item.is_read && <View style={styles.dot} />}</View><Text style={styles.message}>{item.message}</Text><Text style={styles.date}>{formatDate(item.created_at)}</Text></View></View></Surface></Pressable>)}
  </Page>;
}
const styles = StyleSheet.create({ markAll: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: PL.pale }, markText: { color: PL.blue, fontSize: 9, fontWeight: '900' }, card: { padding: 14 }, unread: { borderColor: '#C9D9FF', backgroundColor: '#FBFDFF' }, row: { flexDirection: 'row', gap: 10 }, icon: { width: 38, height: 38, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' }, titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 }, title: { color: PL.navy, fontSize: 12, fontWeight: '900', flex: 1 }, dot: { width: 7, height: 7, borderRadius: 5, backgroundColor: PL.blue }, message: { color: PL.muted, fontSize: 10, lineHeight: 16, marginTop: 5 }, date: { color: '#9AA7BA', fontSize: 9, marginTop: 7 }, });


