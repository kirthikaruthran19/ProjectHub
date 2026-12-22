import React, { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  forgotPassword,
  verifyResetOTP,
} from '../../services/authService';

// ==========================================================
// THEME
// ==========================================================

const C = {
  primary: '#4776E6',
  primaryDark: '#315BCB',
  navy: '#172B4D',
  background: '#F3F7FF',
  white: '#FFFFFF',
  text: '#243653',
  muted: '#8793A8',
  border: '#E4EAF4',
  danger: '#D94B5B',
  success: '#159A72',
  paleBlue: '#EDF3FF',
};

// ==========================================================
// SCREEN
// ==========================================================

export default function VerifyResetOTPScreen() {
  const router = useRouter();

  const { width } = useWindowDimensions();

  const isSmallScreen = width <= 360;

  const params = useLocalSearchParams<{
    identifier?: string;
  }>();

  const identifier = String(params.identifier || '');

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [countdown, setCountdown] = useState(60);

  const otpInputRef =
    useRef<React.ComponentRef<typeof TextInput>>(null);

  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(22)).current;

  // ========================================================
  // SCREEN ANIMATION
  // ========================================================

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 650,
        useNativeDriver: Platform.OS !== 'web',
      }),

      Animated.spring(rise, {
        toValue: 0,
        tension: 48,
        friction: 9,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [fade, rise]);

  // ========================================================
  // RESEND COUNTDOWN
  // ========================================================

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown(previous => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  // ========================================================
  // OTP INPUT
  // ========================================================

  const handleOTPChange = (value: string) => {
    const numericValue = value.replace(/\D/g, '').slice(0, 6);

    setOtp(numericValue);
    setError('');
    setNotice('');
  };

  // ========================================================
  // VERIFY OTP API
  // ========================================================

  const handleVerifyOTP = async () => {
    if (loading || resending) return;

    setError('');
    setNotice('');

    if (!identifier) {
      setError(
        'Username or email is missing. Please restart password recovery.'
      );
      return;
    }

    if (otp.length !== 6) {
      setError(
        'Please enter the complete 6-digit verification code.'
      );
      return;
    }

    setLoading(true);

    Keyboard.dismiss();

    try {
      const response = await verifyResetOTP(identifier, otp);

      if (!response.success || !response.reset_token) {
        throw new Error(
          response.message || 'OTP verification failed.'
        );
      }

      router.replace({
        pathname: '/(auth)/reset-password' as any,
        params: {
          identifier,
          reset_token: response.reset_token,
        },
      });

    } catch (error: any) {
      console.error('Reset OTP verification error:', error);

      setError(
        error?.message || 'Invalid OTP. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  // ========================================================
  // RESEND OTP API
  // ========================================================

  const handleResendOTP = async () => {
    if (resending || loading || countdown > 0) return;

    if (!identifier) {
      setError('Username or email is missing.');
      return;
    }

    setError('');
    setNotice('');
    setOtp('');

    setResending(true);

    try {
      const response = await forgotPassword(identifier);

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to resend verification code.'
        );
      }

      setCountdown(60);

      setNotice(
        'If your account exists, a new verification code has been sent to your registered email.'
      );

    } catch (error: any) {
      console.error('Resend reset OTP error:', error);

      setError(
        error?.message || 'Unable to resend OTP. Please try again.'
      );

    } finally {
      setResending(false);
    }
  };

  // ========================================================
  // BACK NAVIGATION
  // ========================================================

  const handleBack = () => {
    router.replace('/(auth)/forgot-password' as any);
  };

  // ========================================================
  // MASK EMAIL / IDENTIFIER
  // ========================================================

  const getMaskedIdentifier = () => {
    if (!identifier) return '';

    if (!identifier.includes('@')) {
      return identifier;
    }

    const [name, domain] = identifier.split('@');

    const maskedName =
      name.length > 2
        ? `${name.slice(0, 2)}${'*'.repeat(
            Math.min(name.length - 2, 6)
          )}`
        : `${name[0]}*`;

    return `${maskedName}@${domain}`;
  };

  // ========================================================
  // UI
  // ========================================================

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <LinearGradient
        colors={['#F6F8FF', '#EDF3FF', '#F9FBFF']}
        style={styles.background}
      >
        <View pointerEvents="none" style={styles.orbTop} />
        <View pointerEvents="none" style={styles.orbBottom} />

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              style={[
                styles.wrapper,
                {
                  opacity: fade,
                  transform: [{ translateY: rise }],
                },
              ]}
            >
              {/* BRANDING */}

              <View style={styles.brand}>
                <LinearGradient
                  colors={['#5B8DF5', '#315BCB']}
                  style={styles.logo}
                >
                  <Text style={styles.logoText}>P</Text>
                </LinearGradient>

                <Text style={styles.brandName}>
                  PROJECT
                  <Text style={styles.brandAccent}>HUB</Text>
                </Text>

                <Text style={styles.tagline}>
                  ONE WORKSPACE. EVERY TEAM.
                </Text>
              </View>

              {/* MAIN CARD */}

              <View style={styles.card}>
                {/* ICON */}

                <View style={styles.iconContainer}>
                  <LinearGradient
                    colors={['#EAF1FF', '#DCE8FF']}
                    style={styles.iconGradient}
                  >
                    <Ionicons
                      name="mail-open-outline"
                      size={34}
                      color={C.primary}
                    />
                  </LinearGradient>
                </View>

                <Text style={styles.eyebrow}>
                  EMAIL VERIFICATION
                </Text>

                <Text style={styles.heading}>
                  Verify Your Code
                </Text>

                <Text style={styles.description}>
                  We've sent a 6-digit verification code to your
                  registered email address.
                </Text>

                {/* EMAIL DETAILS */}

                <View style={styles.emailInfo}>
                  <Ionicons
                    name="mail-outline"
                    size={19}
                    color={C.primary}
                  />

                  <View style={styles.emailInfoContent}>
                    <Text style={styles.emailLabel}>
                      VERIFICATION ACCOUNT
                    </Text>

                    <Text
                      style={styles.emailValue}
                      numberOfLines={1}
                    >
                      {getMaskedIdentifier() ||
                        'Your registered account'}
                    </Text>
                  </View>

                  <Ionicons
                    name="shield-checkmark"
                    size={19}
                    color={C.success}
                  />
                </View>

                {/* ERROR MESSAGE */}

                {!!error && (
                  <View style={styles.messageError}>
                    <Ionicons
                      name="alert-circle"
                      size={19}
                      color={C.danger}
                    />

                    <Text style={styles.messageTextError}>
                      {error}
                    </Text>

                    <Pressable
                      onPress={() => setError('')}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={C.danger}
                      />
                    </Pressable>
                  </View>
                )}

                {/* INFORMATION MESSAGE */}

                {!!notice && (
                  <View style={styles.messageInfo}>
                    <Ionicons
                      name="information-circle"
                      size={19}
                      color={C.primary}
                    />

                    <Text style={styles.messageTextInfo}>
                      {notice}
                    </Text>
                  </View>
                )}

                {/* OTP INPUT */}

                <Text style={styles.label}>
                  Enter Verification Code
                </Text>

                <Pressable
                  style={styles.otpContainer}
                  onPress={() => otpInputRef.current?.focus()}
                  accessibilityRole="button"
                  accessibilityLabel="Enter six digit verification code"
                >
                  {Array.from({ length: 6 }).map((_, index) => {
                    const digit = otp[index] || '';

                    const active =
                      index === otp.length && otp.length < 6;

                    return (
                      <View
                        key={index}
                        style={[
                          styles.otpBox,
                          isSmallScreen && styles.otpBoxSmall,
                          active && styles.otpBoxActive,
                          !!error && styles.otpBoxError,
                        ]}
                      >
                        <Text style={styles.otpDigit}>
                          {digit}
                        </Text>
                      </View>
                    );
                  })}
                </Pressable>

                <TextInput
                  ref={otpInputRef}
                  value={otp}
                  onChangeText={handleOTPChange}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  style={styles.hiddenInput}
                  caretHidden
                  editable={!loading && !resending}
                />

                <Text style={styles.otpHint}>
                  Enter the code sent to your registered email.
                </Text>

                {/* VERIFY BUTTON */}

                <TouchableOpacity
                  onPress={handleVerifyOTP}
                  disabled={loading || resending}
                  activeOpacity={0.88}
                  style={styles.buttonOuter}
                >
                  <LinearGradient
                    colors={
                      loading
                        ? ['#91A8D8', '#91A8D8']
                        : ['#5688F2', '#315BCB']
                    }
                    style={styles.button}
                  >
                    {loading ? (
                      <ActivityIndicator color={C.white} />
                    ) : (
                      <>
                        <Text style={styles.buttonText}>
                          Verify Code
                        </Text>

                        <Ionicons
                          name="arrow-forward"
                          size={20}
                          color={C.white}
                        />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* RESEND OTP */}

                <View style={styles.resendContainer}>
                  <Text style={styles.resendLabel}>
                    Didn't receive the code?
                  </Text>

                  {countdown > 0 ? (
                    <Text style={styles.countdownText}>
                      Resend available in {countdown}s
                    </Text>
                  ) : (
                    <TouchableOpacity
                      onPress={handleResendOTP}
                      disabled={resending || loading}
                      activeOpacity={0.7}
                    >
                      {resending ? (
                        <ActivityIndicator
                          size="small"
                          color={C.primary}
                        />
                      ) : (
                        <Text style={styles.resendButton}>
                          Resend Code
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                {/* BACK BUTTON */}

                <TouchableOpacity
                  style={styles.backButton}
                  onPress={handleBack}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name="arrow-back"
                    size={17}
                    color={C.primary}
                  />

                  <Text style={styles.backText}>
                    Back
                  </Text>
                </TouchableOpacity>
              </View>

              {/* FOOTER */}

              <View style={styles.footerRow}>
                <Ionicons
                  name="lock-closed-outline"
                  size={14}
                  color={C.muted}
                />

                <Text style={styles.footerText}>
                  SECURE ACCESS TO YOUR ORGANIZATION WORKSPACE
                </Text>
              </View>

              <Text style={styles.version}>
                PROJECTHUB · VERSION 1.0
              </Text>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}

// ==========================================================
// RESPONSIVE STYLES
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
    overflow: 'hidden',
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 30,
  },

  wrapper: {
    width: '100%',
    maxWidth: 470,
    alignItems: 'center',
    alignSelf: 'center',
  },

  orbTop: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(71,118,230,0.055)',
    top: -110,
    right: -130,
  },

  orbBottom: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(71,118,230,0.045)',
    bottom: -90,
    left: -120,
  },

  // BRANDING

  brand: {
    alignItems: 'center',
    marginBottom: 25,
  },

  logo: {
    width: 62,
    height: 62,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.primary,
    shadowOffset: {
      width: 0,
      height: 7,
    },
    shadowOpacity: 0.22,
    shadowRadius: 13,
    elevation: 6,
  },

  logoText: {
    fontSize: 40,
    fontWeight: '900',
    color: C.white,
  },

  brandName: {
    marginTop: 13,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1.4,
    color: C.navy,
  },

  brandAccent: {
    color: C.primary,
  },

  tagline: {
    marginTop: 6,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.1,
    color: C.muted,
  },

  // CARD

  card: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 25,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    shadowColor: '#6C83B4',
    shadowOffset: {
      width: 0,
      height: 13,
    },
    shadowOpacity: 0.11,
    shadowRadius: 26,
    elevation: 6,
  },

  iconContainer: {
    alignItems: 'center',
    marginBottom: 19,
  },

  iconGradient: {
    width: 76,
    height: 76,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
    color: C.primary,
    textAlign: 'center',
    marginBottom: 8,
  },

  heading: {
    fontSize: 27,
    lineHeight: 35,
    fontWeight: '900',
    color: C.navy,
    textAlign: 'center',
  },

  description: {
    marginTop: 11,
    marginBottom: 22,
    fontSize: 12,
    lineHeight: 20,
    color: C.muted,
    textAlign: 'center',
  },

  // EMAIL INFORMATION

  emailInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 13,
    borderRadius: 12,
    backgroundColor: C.paleBlue,
    marginBottom: 24,
  },

  emailInfoContent: {
    flex: 1,
    minWidth: 0,
  },

  emailLabel: {
    color: C.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },

  emailValue: {
    marginTop: 4,
    color: C.navy,
    fontSize: 12,
    fontWeight: '800',
  },

  // MESSAGES

  messageError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    marginBottom: 16,
    borderRadius: 10,
    backgroundColor: '#FFF0F1',
    borderWidth: 1,
    borderColor: '#F7D4D8',
  },

  messageTextError: {
    flex: 1,
    color: '#B83245',
    fontSize: 11,
    lineHeight: 16,
  },

  messageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    marginBottom: 16,
    borderRadius: 10,
    backgroundColor: '#EDF4FF',
  },

  messageTextInfo: {
    flex: 1,
    color: '#315BCB',
    fontSize: 10,
    lineHeight: 16,
  },

  // OTP

  label: {
    fontSize: 11,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
    marginBottom: 17,
  },

  otpContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 7,
  },

  otpBox: {
    flex: 1,
    minWidth: 0,
    maxWidth: 52,
    height: 54,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  otpBoxSmall: {
    height: 50,
    borderRadius: 9,
  },

  otpBoxActive: {
    borderColor: C.primary,
    backgroundColor: '#F5F8FF',
  },

  otpBoxError: {
    borderColor: C.danger,
  },

  otpDigit: {
    color: C.navy,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    includeFontPadding: false,
  },

  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: -100,
  },

  otpHint: {
    textAlign: 'center',
    color: C.muted,
    fontSize: 10,
    marginTop: 13,
    marginBottom: 23,
  },

  // VERIFY BUTTON

  buttonOuter: {
    width: '100%',
    borderRadius: 13,
    overflow: 'hidden',
    shadowColor: C.primary,
    shadowOffset: {
      width: 0,
      height: 7,
    },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 5,
  },

  button: {
    height: 55,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  buttonText: {
    color: C.white,
    fontSize: 14,
    fontWeight: '900',
  },

  // RESEND

  resendContainer: {
    alignItems: 'center',
    marginTop: 23,
    gap: 8,
  },

  resendLabel: {
    fontSize: 11,
    color: C.muted,
  },

  countdownText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.primary,
  },

  resendButton: {
    fontSize: 12,
    fontWeight: '900',
    color: C.primary,
  },

  // BACK BUTTON

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    paddingVertical: 8,
  },

  backText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  // FOOTER

  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 22,
  },

  footerText: {
    color: C.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
    textAlign: 'center',
  },

  version: {
    marginTop: 9,
    color: '#AAB4C4',
    fontSize: 8,
    letterSpacing: 1,
  },
});