import React, { useEffect, useState } from 'react';
import BackHeader from '../../BackHeader';
import { Alert, Pressable, Text, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Page, Surface, RowItem, PL } from '../../../../components/project-lead/ProjectLeadUI';
import { getProjectLeadUser } from '../../../../services/projectLeadService';
import { clearAuthStorage } from '../../../../services/api';

export default function ProjectLeadProfile() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  useEffect(() => { getProjectLeadUser().then(setUser); }, []);
  const name = user?.full_name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username || 'Project Lead';
  const signOut = () => Alert.alert('Sign out', 'Are you sure you want to sign out of ProjectHub?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: async () => { await clearAuthStorage(); router.replace('/(auth)/login' as any); } }]);
  return <Page>
    <BackHeader title="My profile" subtitle="Your ProjectHub account information." />
    <View style={styles.hero}><View style={styles.avatar}><Text style={styles.avatarText}>{name.split(' ').map((x: string) => x[0]).slice(0, 2).join('').toUpperCase()}</Text></View><Text style={styles.name}>{name}</Text><Text style={styles.role}>PROJECT LEAD</Text></View>
    <Surface><Text style={styles.section}>Personal information</Text><RowItem icon="person-outline" title="Full name" subtitle={name} /><RowItem icon="mail-outline" title="Email address" subtitle={user?.email || 'Not available'} /><RowItem icon="at-outline" title="Username" subtitle={user?.username || 'Not available'} /><RowItem icon="shield-checkmark-outline" title="Role" subtitle="Project Lead" /></Surface>
    <Pressable style={styles.signOut} onPress={signOut}><Ionicons name="log-out-outline" size={18} color={PL.red} /><Text style={styles.signOutText}>Sign out</Text></Pressable>
  </Page>;
}
const styles = StyleSheet.create({ hero: { alignItems: 'center', paddingVertical: 25, backgroundColor: '#173A76', borderRadius: 22 }, avatar: { width: 72, height: 72, borderRadius: 25, backgroundColor: '#4778E7', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }, avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' }, name: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' }, role: { color: '#C7D7FF', fontSize: 9, fontWeight: '900', letterSpacing: 1.4, marginTop: 5 }, section: { color: PL.navy, fontSize: 14, fontWeight: '900', marginBottom: 7 }, signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#F4D5D8', backgroundColor: '#FFF6F6', borderRadius: 14, padding: 14 }, signOutText: { color: PL.red, fontSize: 12, fontWeight: '900' }, });


