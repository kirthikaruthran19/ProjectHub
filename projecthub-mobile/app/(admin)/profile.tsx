import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';

const API_ROOT = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');

const C = {
  navy: '#172B4D',
  primary: '#4776E6',
  primaryDark: '#315BCB',
  white: '#FFFFFF',
  background: '#F3F6FC',
  muted: '#8290A8',
  border: '#E4EAF4',
  pale: '#EDF3FF',
  success: '#168A68',
  danger: '#C84455',
};

type Profile = {
  id?: number;
  username?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  profile_image?: string | null;
  role?: string;
  email_verified?: boolean;
  is_first_login?: boolean;
  date_joined?: string;
};

type PickedPhoto = {
  uri: string;
  name: string;
  type: string;
  file?: File;
};

function getMessage(data: any, fallback: string) {
  if (typeof data?.message === 'string') return data.message;
  if (typeof data?.detail === 'string') return data.detail;
  if (data?.email) return Array.isArray(data.email) ? data.email[0] : data.email;
  if (data?.profile_image) return Array.isArray(data.profile_image) ? data.profile_image[0] : data.profile_image;
  return fallback;
}

export default function AdminProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const getToken = async () => {
    if (Platform.OS === 'web') {
      return typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem('projecthub_access_token')
        : null;
    }
    return SecureStore.getItemAsync('projecthub_access_token');
  };

  const requestProfile = useCallback(async () => {
    if (!API_ROOT) throw new Error('API configuration is missing. Check EXPO_PUBLIC_API_URL.');
    const token = await getToken();
    if (!token) throw new Error('Your session has expired. Please sign in again.');
    const response = await fetch(`${API_ROOT}/api/auth/profile/`, {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(getMessage(data, 'Unable to load your profile.'));
    const item: Profile = data.profile || data;
    setProfile(item);
    setFirstName(item.first_name || '');
    setLastName(item.last_name || '');
    setEmail(item.email || '');
    setPhone(item.phone_number || '');
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await requestProfile();
      } catch (error: any) {
        if (active) {
          setMessage(error?.message || 'Unable to load profile.');
          setMessageType('error');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [requestProfile]);

  const choosePhoto = async () => {
    setMessage('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setMessage('Allow photo library access to choose a profile picture.');
      setMessageType('error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    const name = asset.fileName || `profile-${Date.now()}.jpg`;
    const type = asset.mimeType || 'image/jpeg';
    setPhoto({ uri: asset.uri, name, type, file: (asset as any).file });
  };

  const saveProfile = async () => {
    setMessage('');
    if (!firstName.trim() || !lastName.trim()) {
      setMessage('Please enter your first name and last name.');
      setMessageType('error');
      return;
    }
    if (!email.trim()) {
      setMessage('Please enter your email address.');
      setMessageType('error');
      return;
    }
    const token = await getToken();
    if (!token) {
      setMessage('Your session has expired. Please sign in again.');
      setMessageType('error');
      return;
    }

    const form = new FormData();
    form.append('first_name', firstName.trim());
    form.append('last_name', lastName.trim());
    form.append('email', email.trim());
    form.append('phone_number', phone.trim());
    if (photo) {
      if (Platform.OS === 'web' && photo.file) {
        form.append('profile_image', photo.file, photo.name);
      } else {
        form.append('profile_image', {
          uri: photo.uri,
          name: photo.name,
          type: photo.type,
        } as any);
      }
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_ROOT}/api/auth/profile/`, {
        method: 'PATCH',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(getMessage(data, 'Unable to save profile changes.'));
      const updated: Profile = data.profile || data;
      setProfile(updated);
      setPhoto(null);
      setFirstName(updated.first_name || '');
      setLastName(updated.last_name || '');
      setEmail(updated.email || '');
      setPhone(updated.phone_number || '');

      const cachedUser = {
        ...(profile || {}),
        ...updated,
        full_name: `${updated.first_name || ''} ${updated.last_name || ''}`.trim(),
        profile_image_url: updated.profile_image || null,
        avatar_url: updated.profile_image || null,
      };
      if (Platform.OS === 'web') {
        sessionStorage.setItem('projecthub_user', JSON.stringify(cachedUser));
      } else {
        await SecureStore.setItemAsync('projecthub_user', JSON.stringify(cachedUser));
      }
      setMessage(data.message || 'Your profile has been updated successfully.');
      setMessageType('success');
    } catch (error: any) {
      setMessage(error?.message || 'Unable to save profile changes.');
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  const avatarUri = photo?.uri || profile?.profile_image || undefined;
  const displayName = `${firstName} ${lastName}`.trim() || profile?.username || 'Administrator';
  const initials = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.trim().toUpperCase() || 'A';

  if (loading) {
    return (
      <View style={styles.loadingPage}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.eyebrow}>ACCOUNT</Text>
            <Text style={styles.pageTitle}>My Profile</Text>
            <Text style={styles.pageSubtitle}>Manage your personal information and profile photo.</Text>
          </View>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={19} color={C.navy} />
          </TouchableOpacity>
        </View>

        {message ? (
          <View style={[styles.messageBox, messageType === 'error' && styles.errorBox]}>
            <Ionicons name={messageType === 'error' ? 'alert-circle-outline' : 'checkmark-circle-outline'} size={18} color={messageType === 'error' ? C.danger : C.success} />
            <Text style={[styles.messageText, messageType === 'error' && styles.errorText]}>{message}</Text>
            <TouchableOpacity onPress={() => setMessage('')}><Ionicons name="close" size={18} color={C.muted} /></TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.heroCard}>
          <LinearGradient colors={['#EDF3FF', '#FFFFFF']} style={styles.heroGradient}>
            <View style={styles.avatarWrap}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}><Text style={styles.avatarInitials}>{initials}</Text></View>
              )}
              <TouchableOpacity style={styles.cameraButton} onPress={choosePhoto} activeOpacity={0.85}>
                <Ionicons name="camera" size={17} color={C.white} />
              </TouchableOpacity>
            </View>
            <Text style={styles.heroName}>{displayName}</Text>
            <Text style={styles.heroRole}>Administrator</Text>
            <TouchableOpacity style={styles.changePhotoButton} onPress={choosePhoto} activeOpacity={0.8}>
              <Ionicons name="image-outline" size={16} color={C.primary} />
              <Text style={styles.changePhotoText}>Change profile photo</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionIcon}><Ionicons name="person-outline" size={19} color={C.primary} /></View>
            <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.sectionTitle}>Personal Information</Text><Text style={styles.sectionSubtitle}>Update the details associated with your account.</Text></View>
          </View>

          <Field label="First name" icon="person-outline" value={firstName} onChangeText={setFirstName} placeholder="Enter first name" />
          <Field label="Last name" icon="person-outline" value={lastName} onChangeText={setLastName} placeholder="Enter last name" />
          <Field label="Work email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="name@company.com" keyboardType="email-address" autoCapitalize="none" />
          <Field label="Phone number" icon="call-outline" value={phone} onChangeText={setPhone} placeholder="Enter phone number" keyboardType="phone-pad" />
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionIcon}><Ionicons name="shield-checkmark-outline" size={19} color={C.primary} /></View>
            <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.sectionTitle}>Account Information</Text><Text style={styles.sectionSubtitle}>Some account details are managed by your administrator.</Text></View>
          </View>
          <InfoRow label="Username" value={profile?.username || '—'} />
          <InfoRow label="Role" value="Administrator" />
          <InfoRow label="Email verification" value={profile?.email_verified ? 'Verified' : 'Not verified'} />
          <InfoRow label="Account ID" value={profile?.id ? `#${profile.id}` : '—'} last />
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()} disabled={saving}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={saveProfile} disabled={saving} activeOpacity={0.85}>
            <LinearGradient colors={[C.primary, C.primaryDark]} style={styles.saveGradient}>
              {saving ? <ActivityIndicator color={C.white} /> : <Ionicons name="save-outline" size={18} color={C.white} />}
              <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, icon, value, onChangeText, placeholder, keyboardType, autoCapitalize }: any) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputWrap}>
        <Ionicons name={icon} size={18} color={C.muted} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A7B1C2"
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize || 'words'}
          autoCorrect={false}
          selectionColor={C.primary}
          underlineColorAndroid="transparent"
          style={styles.input}
        />
      </View>
    </View>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.background },
  // Keep the scroll container full-width and put the padded content in a separate wrapper.
  // This avoids the 100% width + horizontal padding overflow on React Native Web.
  scrollContent: { flexGrow: 1, width: '100%', alignItems: 'center', paddingHorizontal: 0, paddingBottom: 32 },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16 },
  loadingPage: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background, gap: 12 },
  loadingText: { color: C.muted, fontSize: 14, fontWeight: '600' },
  topRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 22 },
  eyebrow: { color: C.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 5 },
  pageTitle: { color: C.navy, fontSize: 28, fontWeight: '800' },
  pageSubtitle: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 5, flexShrink: 1 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  messageBox: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#EAF8F2', borderColor: '#CBEBDD', borderWidth: 1, padding: 12, borderRadius: 12, marginBottom: 16 },
  errorBox: { backgroundColor: '#FFF1F2', borderColor: '#F4D1D5' },
  messageText: { flex: 1, color: C.success, fontSize: 13, fontWeight: '600' },
  errorText: { color: C.danger },
  heroCard: { width: '100%', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.border, marginBottom: 18, backgroundColor: C.white },
  heroGradient: { alignItems: 'center', paddingVertical: 26, paddingHorizontal: 20 },
  avatarWrap: { position: 'relative', marginBottom: 12 },
  avatar: { width: 94, height: 94, borderRadius: 47, borderWidth: 4, borderColor: C.white },
  avatarFallback: { width: 94, height: 94, borderRadius: 47, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: C.white },
  avatarInitials: { color: C.white, fontSize: 30, fontWeight: '800' },
  cameraButton: { position: 'absolute', right: -2, bottom: 1, width: 32, height: 32, borderRadius: 16, backgroundColor: C.primary, borderWidth: 3, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
  heroName: { color: C.navy, fontSize: 20, fontWeight: '800' },
  heroRole: { color: C.muted, fontSize: 13, marginTop: 4 },
  changePhotoButton: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 20, backgroundColor: C.white, borderWidth: 1, borderColor: '#DCE6FB' },
  changePhotoText: { color: C.primary, fontSize: 12, fontWeight: '700' },
  card: { width: '100%', backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 22, marginBottom: 18 },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 20 },
  sectionIcon: { flexShrink: 0, width: 40, height: 40, borderRadius: 13, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { color: C.navy, fontSize: 16, lineHeight: 22, fontWeight: '800', flexShrink: 1 },
  sectionSubtitle: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 3, flexShrink: 1 },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { color: C.navy, fontSize: 12, fontWeight: '700', marginBottom: 7 },
  inputWrap: { width: '100%', minWidth: 0, minHeight: 48, borderRadius: 11, borderWidth: 1, borderColor: C.border, backgroundColor: '#FBFCFF', paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, minWidth: 0, color: C.navy, fontSize: 14, paddingVertical: 11 },
  infoRow: { minWidth: 0, minHeight: 43, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EEF1F6' },
  infoRowLast: { borderBottomWidth: 0 },
  infoLabel: { color: C.muted, fontSize: 13 },
  infoValue: { color: C.navy, fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  actions: { width: '100%', flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 12, marginTop: 2 },
  cancelButton: { flexGrow: 1, flexBasis: 100, minWidth: 0, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: C.navy, fontSize: 13, fontWeight: '700' },
  saveButton: { flexGrow: 1, flexBasis: 160, minWidth: 0, borderRadius: 12, overflow: 'hidden' },
  saveGradient: { minHeight: 48, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  saveText: { color: C.white, fontSize: 13, fontWeight: '800' },
});
