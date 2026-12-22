import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Animated, KeyboardAvoidingView, Platform,
  Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const API_ROOT = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');

const C = {
  primary: '#4776E6', primaryDark: '#315BCB', navy: '#172B4D',
  background: '#F3F7FF', white: '#FFFFFF', text: '#243653',
  muted: '#8793A8', border: '#E4EAF4', danger: '#D94B5B',
  success: '#159A72', warning: '#B7791F', paleBlue: '#EDF3FF',
};

function notify(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

function getApiError(data: any, fallback: string) {
  if (typeof data?.message === 'string') return data.message;
  if (typeof data?.detail === 'string') return data.detail;
  if (data && typeof data === 'object') {
    const first = Object.values(data).flat()[0];
    if (typeof first === 'string') return first;
  }
  return fallback;
}

export default function LoginScreen() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [identifierError, setIdentifierError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [identifierFocused, setIdentifierFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(22)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: Platform.OS !== 'web', }),
      Animated.spring(rise, { toValue: 0, tension: 48, friction: 9, useNativeDriver: Platform.OS !== 'web', }),
    ]).start();

    const loadRemembered = async () => {
      try {
        if (Platform.OS === 'web') {
          const saved = localStorage.getItem('projecthub_remembered_identifier');
          if (saved) setIdentifier(saved);
          setRememberMe(localStorage.getItem('projecthub_remember_me') !== 'false');
        } else {
          const saved = await SecureStore.getItemAsync('projecthub_remembered_identifier');
          if (saved) setIdentifier(saved);
          const choice = await SecureStore.getItemAsync('projecthub_remember_me');
          setRememberMe(choice !== 'false');
        }
      } catch (e) {
        console.warn('Unable to load remembered login preference.', e);
      }
    };
    loadRemembered();
  }, [fade, rise]);

  const validateIdentifier = (value: string) => {
    const v = value.trim();
    if (!v) return 'Enter your work email or username.';
    if (v.length > 254) return 'Email or username is too long.';
    if (v.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email address.';
    return '';
  };

  const validatePassword = (value: string) => {
    if (!value) return 'Password is required.';
    if (value.length < 8) return 'Password must contain at least 8 characters.';
    if (value.length > 128) return 'Password cannot exceed 128 characters.';
    return '';
  };

  const handleLogin = async () => {
    if (loading) return;
    setFormError('');
    setNotice('');

    const idError = validateIdentifier(identifier);
    const passError = validatePassword(password);
    setIdentifierError(idError);
    setPasswordError(passError);
    if (idError || passError) return;

    if (!API_ROOT) {
      setFormError('API configuration is missing. Add EXPO_PUBLIC_API_URL to your mobile .env file and restart Expo.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_ROOT}/api/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(getApiError(data, response.status === 401 ? 'Incorrect login details.' : 'Unable to sign in. Please try again.'));
      }
      if (data?.success !== true) {
        throw new Error(data?.message || 'The server could not complete your login.');
      }

      const access = data.tokens?.access || data.access || data.access_token;
      const refresh = data.tokens?.refresh || data.refresh || data.refresh_token;
      if (!access || !refresh) {
        throw new Error('The server did not return authentication tokens. Please contact your administrator.');
      }

      const roleValue = String(data.user?.role || data.role || '').trim().toUpperCase();
      const role = roleValue === 'TEAM_LEADER' ? 'TEAM_LEAD' : roleValue;
      const allowedRoles = ['ADMIN', 'TEAM_LEAD', 'PROJECT_MANAGER', 'PROJECT_LEAD', 'EMPLOYEE'];
      if (!allowedRoles.includes(role)) {
        throw new Error('Your account role could not be identified. Please contact your administrator.');
      }

      if (Platform.OS === 'web') {
        sessionStorage.setItem('projecthub_access_token', access);
        sessionStorage.setItem('projecthub_refresh_token', refresh);
        sessionStorage.setItem('projecthub_remember_me', rememberMe ? 'true' : 'false');
      } else {
        await SecureStore.setItemAsync('projecthub_access_token', access);
        await SecureStore.setItemAsync('projecthub_refresh_token', refresh);
        await SecureStore.setItemAsync('projecthub_remember_me', rememberMe ? 'true' : 'false');
      }

      if (rememberMe) {
        if (Platform.OS === 'web') localStorage.setItem('projecthub_remembered_identifier', identifier.trim());
        else await SecureStore.setItemAsync('projecthub_remembered_identifier', identifier.trim());
      } else {
        if (Platform.OS === 'web') localStorage.removeItem('projecthub_remembered_identifier');
        else await SecureStore.deleteItemAsync('projecthub_remembered_identifier');
      }

      const firstName = String(data.user?.first_name || '');
      const lastName = String(data.user?.last_name || '');
      const profileImage = String(data.user?.profile_image_url || data.user?.profile_image || data.user?.avatar_url || '');
      const userData = {
        id: data.user?.id || '',
        username: data.user?.username || data.username || identifier.trim(),
        email: data.user?.email || data.email || '',
        first_name: firstName,
        last_name: lastName,
        full_name: String(data.user?.full_name || [firstName, lastName].filter(Boolean).join(' ') || data.user?.username || identifier.trim()),
        profile_image: profileImage,
        profile_image_url: profileImage,
        avatar_url: profileImage,
        role,
        is_first_login: Boolean(data.user?.is_first_login ?? data.is_first_login ?? false),
      };

      const serializedUser = JSON.stringify(userData);
      if (Platform.OS === 'web') sessionStorage.setItem('projecthub_user', serializedUser);
      else await SecureStore.setItemAsync('projecthub_user', serializedUser);

      if (userData.is_first_login) {
        router.replace({
          pathname: '/(auth)/change-initial-password' as any,
          params: { username: userData.username, role },
        });
        return;
      }

      switch (role) {
        case 'ADMIN': router.replace('/(admin)/dashboard' as any); break;
        case 'TEAM_LEAD': router.replace('/(team-lead)' as any); break;
        case 'PROJECT_MANAGER': router.replace('/(project-manager)' as any); break;
        case 'PROJECT_LEAD': router.replace('/(project-lead)/(tabs)/dashboard' as any); break;
        case 'EMPLOYEE': router.replace('/(employee)' as any); break;
      }
    } catch (error: any) {
      console.error('ProjectHub sign-in error:', error);
      setFormError(error?.message || 'Unable to connect to ProjectHub. Check your network and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    router.push('/(auth)/forgot-password' as any);
  };

  const handleContactAdmin = () => {
    notify('Contact your administrator', 'ProjectHub accounts are created by your organization administrator. Please contact your Admin or HR team to reset your access or request an account.');
  };

  const clearFormMessages = () => {
    if (formError) setFormError('');
    if (notice) setNotice('');
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#F6F8FF', '#EDF3FF', '#F9FBFF']} style={styles.background}>
        <View pointerEvents="none" style={styles.orbTop} />
        <View pointerEvents="none" style={styles.orbBottom} />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Animated.View style={[styles.wrapper, { opacity: fade, transform: [{ translateY: rise }] }]}>
              <View style={styles.brand}>
                <LinearGradient colors={['#5B8DF5', '#315BCB']} style={styles.logo}>
                  <Text style={styles.logoText}>P</Text>
                </LinearGradient>
                <Text style={styles.brandName}>PROJECT<Text style={styles.brandAccent}>HUB</Text></Text>
                <Text style={styles.tagline}>ONE WORKSPACE. EVERY TEAM.</Text>
              </View>

              <View style={styles.card}>
                <View style={styles.cardTopRow}>
                  <View>
                    <Text style={styles.eyebrow}>WELCOME BACK</Text>
                    <Text style={styles.heading}>Sign in to continue</Text>
                  </View>
                  <View style={styles.secureBadge}>
                    <Ionicons name="shield-checkmark" size={17} color={C.success} />
                    <Text style={styles.secureBadgeText}>SECURE</Text>
                  </View>
                </View>
                <Text style={styles.description}>
                  Access your workspace using the account provided by your organization.
                </Text>

                {!!formError && (
                  <View style={styles.messageError}>
                    <Ionicons name="alert-circle" size={19} color={C.danger} />
                    <Text style={styles.messageTextError}>{formError}</Text>
                    <Pressable onPress={() => setFormError('')} hitSlop={8}>
                      <Ionicons name="close" size={18} color={C.danger} />
                    </Pressable>
                  </View>
                )}
                {!!notice && (
                  <View style={styles.messageInfo}>
                    <Ionicons name="information-circle" size={19} color={C.primary} />
                    <Text style={styles.messageTextInfo}>{notice}</Text>
                  </View>
                )}

                <Text style={styles.label}>Work email or username</Text>
                <View style={[styles.inputWrap, identifierFocused && styles.inputFocused, !!identifierError && styles.inputInvalid]}>
                  <Ionicons name="person-outline" size={20} color={identifierFocused ? C.primary : C.muted} />
                  <TextInput
                    style={styles.input}
                    value={identifier}
                    onChangeText={v => { setIdentifier(v); setIdentifierError(''); clearFormMessages(); }}
                    placeholder="Enter your work email or username"
                    placeholderTextColor="#A5AFBE"
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                    keyboardType="email-address"
                    textContentType="username"
                    onFocus={() => setIdentifierFocused(true)}
                    onBlur={() => { setIdentifierFocused(false); setIdentifierError(validateIdentifier(identifier)); }}
                    returnKeyType="next"
                    maxLength={254}
                  />
                  {!!identifier && !identifierError && <Ionicons name="checkmark-circle" size={18} color={C.success} />}
                </View>
                {!!identifierError && <FieldError text={identifierError} />}

                <View style={styles.passwordLabelRow}>
                  <Text style={styles.label}>Password</Text>
                  <TouchableOpacity onPress={handleForgotPassword} activeOpacity={0.7}>
                    <Text style={styles.forgotText}>Forgot password?</Text>
                  </TouchableOpacity>
                </View>
                <View style={[styles.inputWrap, passwordFocused && styles.inputFocused, !!passwordError && styles.inputInvalid]}>
                  <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? C.primary : C.muted} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={v => { setPassword(v); setPasswordError(''); clearFormMessages(); }}
                    placeholder="Enter your password"
                    placeholderTextColor="#A5AFBE"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => { setPasswordFocused(false); setPasswordError(validatePassword(password)); }}
                    onSubmitEditing={handleLogin}
                    returnKeyType="done"
                    maxLength={128}
                  />
                  <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(v => !v)} accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={21} color={C.muted} />
                  </TouchableOpacity>
                </View>
                {!!passwordError && <FieldError text={passwordError} />}

                <View style={styles.optionsRow}>
                  <TouchableOpacity style={styles.rememberRow} onPress={() => setRememberMe(v => !v)} activeOpacity={0.75}>
                    <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                      {rememberMe && <Ionicons name="checkmark" size={14} color={C.white} />}
                    </View>
                    <Text style={styles.rememberText}>Remember me</Text>
                  </TouchableOpacity>
                  <Text style={styles.rememberHint}>This device</Text>
                </View>

                <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.88} style={styles.buttonOuter}>
                  <LinearGradient colors={loading ? ['#91A8D8', '#91A8D8'] : ['#5688F2', '#315BCB']} style={styles.button}>
                    {loading ? <ActivityIndicator color={C.white} /> : (
                      <>
                        <Text style={styles.buttonText}>Sign In</Text>
                        <Ionicons name="arrow-forward" size={20} color={C.white} />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                

                <View style={styles.dividerRow}>
                  <View style={styles.divider} />
                  <Text style={styles.dividerText}>ACCOUNT ACCESS</Text>
                  <View style={styles.divider} />
                </View>
                <View style={styles.contactRow}>
                  <Text style={styles.contactText}>Need an account or password help?</Text>
                  <TouchableOpacity onPress={handleContactAdmin}>
                    <Text style={styles.contactLink}>Contact Admin</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.rolesRow}>
                <RoleChip icon="shield-outline" label="Admin" />
                <RoleChip icon="people-outline" label="Team Lead" />
                <RoleChip icon="briefcase-outline" label="Project Lead" />
                <RoleChip icon="person-outline" label="Employee" />
              </View>
              <View style={styles.footerRow}>
                <Ionicons name="lock-closed-outline" size={14} color={C.muted} />
                <Text style={styles.footerText}>SECURE ACCESS TO YOUR ORGANIZATION WORKSPACE</Text>
              </View>
              <Text style={styles.version}>PROJECTHUB · VERSION 1.0</Text>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}

function FieldError({ text }: { text: string }) {
  return (
    <View style={styles.fieldError}>
      <Ionicons name="alert-circle-outline" size={14} color={C.danger} />
      <Text style={styles.fieldErrorText}>{text}</Text>
    </View>
  );
}

function RoleChip({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.roleChip}>
      <Ionicons name={icon} size={13} color={C.primary} />
      <Text style={styles.roleText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  flex: { flex: 1 },
  background: { flex: 1, overflow: 'hidden' },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 32 },
  wrapper: { width: '100%', maxWidth: 470, alignItems: 'center' },
  orbTop: { position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(71,118,230,0.055)', top: -110, right: -130 },
  orbBottom: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(71,118,230,0.045)', bottom: -90, left: -120 },
  brand: { alignItems: 'center', marginBottom: 25 },
  logo: { width: 62, height: 62, borderRadius: 19, alignItems: 'center', justifyContent: 'center', shadowColor: C.primary, shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.22, shadowRadius: 13, elevation: 6 },
  logoText: { fontSize: 40, fontWeight: '900', color: C.white },
  brandName: { marginTop: 13, fontSize: 28, fontWeight: '900', letterSpacing: 1.4, color: C.navy },
  brandAccent: { color: C.primary },
  tagline: { marginTop: 6, fontSize: 9, fontWeight: '900', letterSpacing: 2.1, color: C.muted },
  card: { width: '100%', padding: 25, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.97)', borderWidth: 1, borderColor: '#FFFFFF', shadowColor: '#6C83B4', shadowOffset: { width: 0, height: 13 }, shadowOpacity: 0.11, shadowRadius: 26, elevation: 6 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.8, color: C.primary, marginBottom: 8 },
  heading: { fontSize: 25, lineHeight: 32, fontWeight: '900', color: C.navy },
  secureBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EAF8F3', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20 },
  secureBadgeText: { fontSize: 8, fontWeight: '900', letterSpacing: 0.7, color: C.success },
  description: { marginTop: 9, marginBottom: 22, fontSize: 12, lineHeight: 19, color: C.muted },
  label: { fontSize: 11, fontWeight: '800', color: C.text, marginBottom: 8 },
  inputWrap: { height: 55, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, borderWidth: 1, borderColor: C.border, borderRadius: 13, backgroundColor: C.white },
  inputFocused: { borderColor: C.primary, backgroundColor: '#FCFDFF' },
  inputInvalid: { borderColor: C.danger, backgroundColor: '#FFFAFA' },
  input: { flex: 1, minWidth: 0, height: '100%', color: C.navy, fontSize: 13, outlineStyle: 'none' as any },
  fieldError: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, marginBottom: 9 },
  fieldErrorText: { color: C.danger, fontSize: 10, flexShrink: 1 },
  passwordLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
  forgotText: { fontSize: 11, fontWeight: '800', color: C.primary, marginBottom: 8 },
  eyeButton: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 17, marginBottom: 21 },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  checkbox: { width: 19, height: 19, borderRadius: 5, borderWidth: 1.2, borderColor: '#C8D2E2', alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  checkboxChecked: { backgroundColor: C.primary, borderColor: C.primary },
  rememberText: { color: C.text, fontSize: 11, fontWeight: '700' },
  rememberHint: { color: '#A0AABC', fontSize: 10 },
  buttonOuter: { borderRadius: 13, overflow: 'hidden', shadowColor: C.primary, shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.22, shadowRadius: 12, elevation: 5 },
  button: { height: 55, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  buttonText: { color: C.white, fontSize: 14, fontWeight: '900' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 23 },
  divider: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontSize: 8, fontWeight: '900', letterSpacing: 1.2, color: '#A0AABC' },
  contactRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginTop: 17 },
  contactText: { fontSize: 10, color: C.muted },
  contactLink: { fontSize: 10, fontWeight: '900', color: C.primary },
  messageError: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, marginBottom: 16, borderRadius: 10, backgroundColor: '#FFF0F1', borderWidth: 1, borderColor: '#F7D4D8' },
  messageTextError: { flex: 1, color: '#B83245', fontSize: 11, lineHeight: 16 },
  messageInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, marginBottom: 16, borderRadius: 10, backgroundColor: '#EDF4FF' },
  messageTextInfo: { flex: 1, color: '#315BCB', fontSize: 11, lineHeight: 16 },
  rolesRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 19 },
  roleChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6ECF7' },
  roleText: { color: '#60708B', fontSize: 9, fontWeight: '700' },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 22 },
  footerText: { color: C.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.8, textAlign: 'center' },
  version: { marginTop: 9, color: '#AAB4C4', fontSize: 8, letterSpacing: 1 },
});
