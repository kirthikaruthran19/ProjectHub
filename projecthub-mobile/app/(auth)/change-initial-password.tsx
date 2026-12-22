import React, { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

import { apiRequest } from '../../services/api';

const C = {
  navy: '#172B4D',
  primary: '#4776E6',
  primaryDark: '#315BCB',
  white: '#FFFFFF',
  background: '#F5F8FF',
  muted: '#8290A8',
  border: '#E4EAF4',
  danger: '#D94B5B',
  success: '#159A72',
};

function normalizeRole(value: string) {
  const role = value.trim().toUpperCase();
  return role === 'TEAM_LEADER' ? 'TEAM_LEAD' : role;
}

function navigateByRole(router: ReturnType<typeof useRouter>, value: string) {
  switch (normalizeRole(value)) {
    case 'ADMIN':
      router.replace('/(admin)/dashboard' as any);
      break;
    case 'TEAM_LEAD':
      router.replace('/(team-lead)' as any);
      break;
    case 'PROJECT_MANAGER':
      router.replace('/(project-manager)' as any);
      break;
    case 'PROJECT_LEAD':
      router.replace('/(project-lead)/(tabs)/dashboard' as any);
      break;
    case 'EMPLOYEE':
      router.replace('/(employee)' as any);
      break;
    default:
      router.replace('/(auth)/login' as any);
  }
}

export default function ChangeInitialPasswordScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    username?: string;
    role?: string;
  }>();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');

  const username =
    typeof params.username === 'string' ? params.username : '';

  const role =
    typeof params.role === 'string' ? params.role : '';

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleChangePassword = async () => {
    if (loading) return;

    setError('');

    if (!username) {
      setError('Your login session is missing. Please sign in again.');
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please complete all password fields.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Your new password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setError('Your new password must be different from the temporary password.');
      return;
    }

    setLoading(true);

    try {
      await apiRequest(
        '/auth/change-initial-password/',
        'POST',
        {
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
        true
      );

      const updatedUser = {
        username,
        role: normalizeRole(role),
        is_first_login: false,
      };

      if (Platform.OS === 'web') {
        const stored = sessionStorage.getItem('projecthub_user');
        const previous = stored ? JSON.parse(stored) : {};
        sessionStorage.setItem(
          'projecthub_user',
          JSON.stringify({
            ...previous,
            ...updatedUser,
            is_first_login: false,
          })
        );
      } else {
        const stored = await SecureStore.getItemAsync('projecthub_user');
        const previous = stored ? JSON.parse(stored) : {};
        await SecureStore.setItemAsync(
          'projecthub_user',
          JSON.stringify({
            ...previous,
            ...updatedUser,
            is_first_login: false,
          })
        );
      }

      notify(
        'Password updated',
        'Your password has been changed successfully.'
      );

      navigateByRole(router, role);
    } catch (e: any) {
      console.error('Initial password change error:', e);
      setError(
        e?.message || 'Unable to change your password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <LinearGradient
        colors={['#F5F8FF', '#EDF3FF', '#F8FAFF']}
        style={styles.background}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.card}>
              <LinearGradient
                colors={['#172B4D', '#253F70']}
                style={styles.icon}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={36}
                  color="#D6B46A"
                />
              </LinearGradient>

              <Text style={styles.brand}>
                PROJECT<Text style={styles.brandAccent}>HUB</Text>
              </Text>

              <Text style={styles.eyebrow}>ACCOUNT SECURITY</Text>

              <Text style={styles.title}>Create Your Password</Text>

              <Text style={styles.subtitle}>
                This is your first login. Change your temporary password
                before accessing your dashboard.
              </Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color={C.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Text style={styles.label}>Temporary Password</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter temporary password"
                  placeholderTextColor="#A5AFBE"
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry={!showCurrent}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowCurrent(!showCurrent)}>
                  <Ionicons
                    name={showCurrent ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={C.muted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>New Password</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  style={styles.input}
                  placeholder="Create a new password"
                  placeholderTextColor="#A5AFBE"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNew}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowNew(!showNew)}>
                  <Ionicons
                    name={showNew ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={C.muted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Confirm New Password</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  style={styles.input}
                  placeholder="Confirm your new password"
                  placeholderTextColor="#A5AFBE"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirm}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
                  <Ionicons
                    name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={C.muted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.hintBox}>
                <Ionicons name="shield-checkmark-outline" size={17} color={C.primary} />
                <Text style={styles.hint}>
                  Use at least 8 characters and choose a password you have
                  not used before.
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleChangePassword}
                disabled={loading}
                activeOpacity={0.85}
                style={styles.buttonOuter}
              >
                <LinearGradient
                  colors={['#416FF0', '#214BC5']}
                  style={styles.button}
                >
                  {loading ? (
                    <ActivityIndicator color={C.white} />
                  ) : (
                    <>
                      <Text style={styles.buttonText}>Update Password</Text>
                      <Ionicons name="arrow-forward" size={19} color={C.white} />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.footer}>
                <Ionicons name="lock-closed-outline" size={13} color={C.muted} />
                <Text style={styles.footerText}>SECURE ORGANIZATION ACCESS</Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  background: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: C.white,
    borderRadius: 26,
    padding: 28,
    alignItems: 'stretch',
    shadowColor: '#243B64',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.09,
    shadowRadius: 28,
    elevation: 6,
  },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  brand: {
    textAlign: 'center',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: C.navy,
  },
  brandAccent: { color: C.primary },
  eyebrow: {
    textAlign: 'center',
    color: C.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 9,
  },
  title: {
    color: C.navy,
    fontSize: 25,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 25,
  },
  subtitle: {
    color: '#697891',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 25,
  },
  label: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 17,
  },
  inputWrap: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBFCFF',
  },
  input: {
    flex: 1,
    minHeight: 52,
    color: C.navy,
    fontSize: 14,
    outlineStyle: 'none' as any,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#F0F5FF',
    borderRadius: 12,
    padding: 13,
    marginTop: 20,
  },
  hint: {
    flex: 1,
    color: '#60718D',
    fontSize: 12,
    lineHeight: 19,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFF1F2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  errorText: {
    flex: 1,
    color: C.danger,
    fontSize: 12,
    lineHeight: 18,
  },
  buttonOuter: { marginTop: 25 },
  button: {
    minHeight: 54,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 27,
  },
  footerText: {
    color: C.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
});

