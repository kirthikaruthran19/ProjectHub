import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import * as SecureStore from 'expo-secure-store';

// ==========================================================
// CONFIGURATION
// ==========================================================

const API_ROOT = (
  process.env.EXPO_PUBLIC_API_URL || ''
).replace(/\/+$/, '');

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

// ==========================================================
// HELPER FUNCTIONS
// ==========================================================

function notify(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function getErrorMessage(data: any, fallback: string): string {
  if (typeof data?.message === 'string') {
    return data.message;
  }

  if (typeof data?.detail === 'string') {
    return data.detail;
  }

  if (typeof data?.error === 'string') {
    return data.error;
  }

  if (data && typeof data === 'object') {
    const firstValue = Object.values(data)[0];

    if (typeof firstValue === 'string') {
      return firstValue;
    }

    if (Array.isArray(firstValue) && typeof firstValue[0] === 'string') {
      return firstValue[0];
    }
  }

  return fallback;
}

function normalizeRole(role: string): string {
  const normalized = role.trim().toUpperCase();

  if (normalized === 'TEAM_LEADER') {
    return 'TEAM_LEAD';
  }

  return normalized;
}

// ==========================================================
// OTP VERIFICATION SCREEN
// ==========================================================

export default function VerifyOTPScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    username?: string;
    email?: string;
    role?: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    profileImage?: string;
    rememberMe?: string;
  }>();

  const username =
    typeof params.username === 'string'
      ? params.username
      : '';

  const email =
    typeof params.email === 'string'
      ? params.email
      : '';

  const rememberMe = params.rememberMe === 'true';

  const [otp, setOtp] = useState('');

  const [loading, setLoading] = useState(false);

  const [resending, setResending] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(30);

  const [error, setError] = useState('');

  // ========================================================
  // COUNTDOWN TIMER
  // ========================================================

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft(previous => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  // ========================================================
  // SAVE AUTHENTICATION TOKENS
  // ========================================================

  const saveTokens = async (
    access: string,
    refresh: string
  ) => {
    if (Platform.OS === 'web') {
      sessionStorage.setItem(
        'projecthub_access_token',
        access
      );

      sessionStorage.setItem(
        'projecthub_refresh_token',
        refresh
      );

      localStorage.setItem(
        'projecthub_remember_me',
        rememberMe ? 'true' : 'false'
      );

    } else {
      await SecureStore.setItemAsync(
        'projecthub_access_token',
        access
      );

      await SecureStore.setItemAsync(
        'projecthub_refresh_token',
        refresh
      );

      await SecureStore.setItemAsync(
        'projecthub_remember_me',
        rememberMe ? 'true' : 'false'
      );
    }
  };

  // ========================================================
  // ROLE-BASED DASHBOARD NAVIGATION
  // ========================================================

  const navigateToDashboard = (roleValue: string) => {
    const role = normalizeRole(roleValue);

    switch (role) {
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
        setError(
          'Your account role could not be identified. Please contact your administrator.'
        );
    }
  };

  // ========================================================
  // VERIFY OTP API
  // ========================================================

  const handleVerify = async () => {
    if (loading || resending) return;

    setError('');

    if (!username) {
      setError(
        'Your login session is missing. Go back and sign in again.'
      );
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError(
        'Enter all 6 digits of the verification code.'
      );
      return;
    }

    if (!API_ROOT) {
      setError(
        'API configuration is missing. Set EXPO_PUBLIC_API_URL in your .env file.'
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_ROOT}/api/auth/verify-otp/`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },

          body: JSON.stringify({
            username,
            otp,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data,
            'The verification code is incorrect or expired.'
          )
        );
      }

      // ----------------------------------------------------
      // EXTRACT JWT TOKENS
      // ----------------------------------------------------

      const access =
        data.tokens?.access ||
        data.access ||
        data.access_token;

      const refresh =
        data.tokens?.refresh ||
        data.refresh ||
        data.refresh_token;

      if (!access || !refresh) {
        throw new Error(
          'The server did not return authentication tokens. Please check the Django OTP verification response.'
        );
      }

      // ----------------------------------------------------
      // EXTRACT USER ROLE
      // ----------------------------------------------------

      const roleValue =
        data.user?.role ||
        data.role ||
        params.role ||
        '';

      const role = normalizeRole(String(roleValue));

      if (
        ![
          'ADMIN',
          'TEAM_LEAD',
          'PROJECT_MANAGER',
          'PROJECT_LEAD',
          'EMPLOYEE',
        ].includes(role)
      ) {
        throw new Error(
          'The server did not return a valid user role. Please contact your administrator.'
        );
      }

      // ----------------------------------------------------
      // SAVE TOKENS
      // ----------------------------------------------------

      await saveTokens(access, refresh);

      // ----------------------------------------------------
      // SAVE USER INFORMATION
      // ----------------------------------------------------

      // The OTP verification response is the primary source for profile
      // details. Values passed from the password step are safe fallbacks
      // when the verification endpoint returns only tokens and role.
      const firstName = String(
        data.user?.first_name ||
        data.first_name ||
        params.firstName ||
        ''
      ).trim();

      const lastName = String(
        data.user?.last_name ||
        data.last_name ||
        params.lastName ||
        ''
      ).trim();

      const fullName = String(
        data.user?.full_name ||
        data.user?.name ||
        data.full_name ||
        params.fullName ||
        [firstName, lastName].filter(Boolean).join(' ') ||
        data.user?.username ||
        data.username ||
        username
      ).trim();

      const profileImage = String(
        data.user?.profile_image_url ||
        data.user?.profile_image ||
        data.user?.avatar_url ||
        data.profile_image_url ||
        data.profile_image ||
        params.profileImage ||
        ''
      ).trim();

      const isFirstLogin = Boolean(
        data.user?.is_first_login ??
        data.is_first_login ??
        false
      );

      const userData = {
        id: data.user?.id || data.user_id || '',
        username: data.user?.username || data.username || username,
        email: data.user?.email || data.email || email,
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
        profile_image: profileImage,
        profile_image_url: profileImage,
        avatar_url: profileImage,
        role,
        is_first_login: isFirstLogin,
      };

      if (Platform.OS === 'web') {
        sessionStorage.setItem(
          'projecthub_user',
          JSON.stringify(userData)
        );
      } else {
        await SecureStore.setItemAsync(
          'projecthub_user',
          JSON.stringify(userData)
        );
      }

      console.log(
        'ProjectHub authentication successful. Role:',
        role
      );

      // ----------------------------------------------------
      // REDIRECT TO ROLE DASHBOARD
      // ----------------------------------------------------

      if (isFirstLogin) {
        router.replace({
          pathname: '/(auth)/change-initial-password' as any,
          params: {
            username: userData.username,
            role,
          },
        });
        return;
      }

      navigateToDashboard(role);

    } catch (e: any) {
      console.error(
        'ProjectHub OTP verification error:',
        e
      );

      setError(
        e?.message ||
        'Unable to verify your code. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  // ========================================================
  // RESEND OTP API
  // ========================================================

  const handleResend = async () => {
    if (resending || loading || secondsLeft > 0) {
      return;
    }

    if (!username || !API_ROOT) {
      setError(
        'Unable to resend. Return to login and try again.'
      );
      return;
    }

    setError('');
    setResending(true);

    try {
      const response = await fetch(
        `${API_ROOT}/api/auth/resend-otp/`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },

          body: JSON.stringify({
            username,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data,
            'Unable to resend the verification code.'
          )
        );
      }

      setOtp('');
      setSecondsLeft(30);

      notify(
        'Verification code sent',
        data.message ||
          'A new OTP has been sent to your registered email.'
      );

    } catch (e: any) {
      console.error('OTP resend error:', e);

      setError(
        e?.message ||
        'Unable to resend the verification code.'
      );

    } finally {
      setResending(false);
    }
  };

  // ========================================================
  // BACK TO LOGIN
  // ========================================================

  const handleBackToLogin = () => {
    router.replace('/(auth)/login' as any);
  };

  // ========================================================
  // UI
  // ========================================================

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <LinearGradient
        colors={['#F5F8FF', '#EDF3FF', '#F8FAFF']}
        style={styles.background}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={
            Platform.OS === 'ios' ? 'padding' : undefined
          }
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.card}>

              {/* BRAND ICON */}

              <LinearGradient
                colors={['#172B4D', '#253F70']}
                style={styles.icon}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={38}
                  color="#D6B46A"
                />
              </LinearGradient>

              <Text style={styles.brand}>
                PROJECT
                <Text style={styles.brandAccent}>HUB</Text>
              </Text>

              <Text style={styles.eyebrow}>
                PROJECTHUB SECURITY
              </Text>

              <Text style={styles.title}>
                Verify Your Email
              </Text>

              <Text style={styles.subtitle}>
                Enter the 6-digit verification code sent to{' '}
                {email || 'your registered email address'}.
              </Text>

              {/* ERROR MESSAGE */}

              {!!error && (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle"
                    size={18}
                    color={C.danger}
                  />

                  <Text style={styles.errorText}>
                    {error}
                  </Text>
                </View>
              )}

              {/* OTP INPUT */}

              <Text style={styles.label}>
                Verification Code
              </Text>

              <TextInput
                style={[
                  styles.otpInput,
                  !!error && styles.otpInputError,
                ]}
                placeholder="000000"
                placeholderTextColor="#A5AFBE"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChangeText={value => {
                  setOtp(
                    value.replace(/\D/g, '').slice(0, 6)
                  );
                  setError('');
                }}
                textAlign="center"
                selectionColor={C.primary}
                underlineColorAndroid="transparent"
                editable={!loading && !resending}
              />

              <Text style={styles.otpHint}>
                Enter the verification code to continue securely.
              </Text>

              {/* VERIFY BUTTON */}

              <TouchableOpacity
                onPress={handleVerify}
                disabled={loading || resending}
                activeOpacity={0.85}
                style={styles.buttonOuter}
              >
                <LinearGradient
                  colors={
                    loading
                      ? ['#829DD9', '#829DD9']
                      : ['#416FF0', '#214BC5']
                  }
                  style={styles.button}
                >
                  {loading ? (
                    <ActivityIndicator color={C.white} />
                  ) : (
                    <>
                      <Text style={styles.buttonText}>
                        Verify & Continue
                      </Text>

                      <Ionicons
                        name="arrow-forward"
                        size={19}
                        color={C.white}
                      />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* RESEND OTP */}

              <View style={styles.resendRow}>
                <Text style={styles.resendHint}>
                  Didn't receive the code?
                </Text>

                <TouchableOpacity
                  onPress={handleResend}
                  disabled={
                    resending ||
                    loading ||
                    secondsLeft > 0
                  }
                >
                  <Text
                    style={[
                      styles.resendText,
                      (resending || secondsLeft > 0) &&
                        styles.disabledText,
                    ]}
                  >
                    {resending
                      ? 'Sending...'
                      : secondsLeft > 0
                        ? `Resend in ${secondsLeft}s`
                        : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* BACK TO LOGIN */}

              <TouchableOpacity
                onPress={handleBackToLogin}
                style={styles.backButton}
                disabled={loading}
              >
                <Ionicons
                  name="arrow-back"
                  size={17}
                  color={C.primaryDark}
                />

                <Text style={styles.back}>
                  Back to Login
                </Text>
              </TouchableOpacity>

              {/* SECURITY FOOTER */}

              <View style={styles.footer}>
                <Ionicons
                  name="lock-closed-outline"
                  size={13}
                  color={C.muted}
                />

                <Text style={styles.footerText}>
                  SECURE ORGANIZATION ACCESS
                </Text>
              </View>

            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}

// ==========================================================
// STYLES
// ==========================================================

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.background,
  },

  flex: {
    flex: 1,
  },

  background: {
    flex: 1,
    justifyContent: 'center',
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 30,
  },

  card: {
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    backgroundColor: C.white,
    borderRadius: 25,
    padding: 26,
    borderWidth: 1,
    borderColor: '#E8EDF6',
    shadowColor: '#6C83B4',
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.09,
    shadowRadius: 25,
    elevation: 5,
  },

  icon: {
    width: 75,
    height: 75,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  brand: {
    color: C.navy,
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 20,
  },

  brandAccent: {
    color: C.primary,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
    color: C.primary,
    marginBottom: 9,
  },

  title: {
    fontSize: 27,
    fontWeight: '900',
    color: C.navy,
  },

  subtitle: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 22,
    marginTop: 12,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF0F1',
    borderColor: '#F7D4D8',
    borderWidth: 1,
    padding: 11,
    borderRadius: 10,
    marginTop: 18,
  },

  errorText: {
    color: '#B83245',
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },

  label: {
    color: '#243451',
    fontWeight: '800',
    fontSize: 12,
    marginTop: 28,
    marginBottom: 12,
  },

  otpInput: {
    height: 65,
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D6B46A',
    fontSize: 25,
    letterSpacing: 12,
    color: C.navy,
    paddingHorizontal: 12,
    outlineStyle: 'none' as any,
  },

  otpInputError: {
    borderColor: C.danger,
  },

  otpHint: {
    color: C.muted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 10,
  },

  buttonOuter: {
    borderRadius: 13,
    overflow: 'hidden',
    marginTop: 26,
  },

  button: {
    height: 55,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },

  buttonText: {
    color: C.white,
    fontWeight: '900',
    fontSize: 14,
  },

  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 23,
  },

  resendHint: {
    color: C.muted,
    fontSize: 12,
  },

  resendText: {
    color: C.primaryDark,
    fontWeight: '800',
    fontSize: 12,
  },

  disabledText: {
    color: '#AAB4C4',
  },

  backButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 27,
  },

  back: {
    color: C.primaryDark,
    fontWeight: '800',
    fontSize: 13,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 28,
  },

  footerText: {
    color: C.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
