import React, { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Animated,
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
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { forgotPassword } from '../../services/authService';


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


export default function ForgotPasswordScreen() {

  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);

  const [identifierError, setIdentifierError] = useState('');
  const [formError, setFormError] = useState('');

  const [focused, setFocused] = useState(false);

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
  // VALIDATION
  // ========================================================

  const validateIdentifier = (value: string) => {

    const trimmed = value.trim();

    if (!trimmed) {
      return 'Enter your work email or username.';
    }

    if (trimmed.length > 254) {
      return 'Email or username is too long.';
    }

    if (
      trimmed.includes('@') &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
    ) {
      return 'Enter a valid email address.';
    }

    return '';
  };


  // ========================================================
  // FORGOT PASSWORD API
  // ========================================================

  const handleForgotPassword = async () => {

    if (loading) return;

    setFormError('');

    const validationError = validateIdentifier(identifier);

    setIdentifierError(validationError);

    if (validationError) return;

    setLoading(true);

    try {

      const response = await forgotPassword(identifier.trim());

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to process your request.'
        );
      }

      router.push({
        pathname: '/(auth)/verify-reset-otp',
        params: {
          identifier: identifier.trim(),
        },
      });

    } catch (error: any) {

      console.error('Forgot password error:', error);

      setFormError(
        error?.message ||
        'Unable to send the verification code. Please try again.'
      );

    } finally {

      setLoading(false);

    }

  };


  // ========================================================
  // NAVIGATION
  // ========================================================

  const handleBackToLogin = () => {
    router.replace('/(auth)/login');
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

                {/* HEADER */}

                <View style={styles.iconContainer}>

                  <LinearGradient
                    colors={['#EAF1FF', '#DCE8FF']}
                    style={styles.iconGradient}
                  >

                    <Ionicons
                      name="lock-open-outline"
                      size={34}
                      color={C.primary}
                    />

                  </LinearGradient>

                </View>


                <Text style={styles.eyebrow}>
                  ACCOUNT RECOVERY
                </Text>

                <Text style={styles.heading}>
                  Forgot Password?
                </Text>

                <Text style={styles.description}>
                  Don't worry. Enter your registered work email or
                  username. We'll send you a verification code
                  to securely reset your password.
                </Text>


                {/* ERROR MESSAGE */}

                {!!formError && (

                  <View style={styles.messageError}>

                    <Ionicons
                      name="alert-circle"
                      size={19}
                      color={C.danger}
                    />

                    <Text style={styles.messageTextError}>
                      {formError}
                    </Text>

                    <Pressable
                      onPress={() => setFormError('')}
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


                {/* IDENTIFIER INPUT */}

                <Text style={styles.label}>
                  Work email or username
                </Text>

                <View
                  style={[
                    styles.inputWrap,
                    focused && styles.inputFocused,
                    !!identifierError && styles.inputInvalid,
                  ]}
                >

                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={focused ? C.primary : C.muted}
                  />

                  <TextInput
                    style={styles.input}
                    value={identifier}
                    onChangeText={(value) => {
                      setIdentifier(value);
                      setIdentifierError('');
                      setFormError('');
                    }}
                    placeholder="Enter your work email or username"
                    placeholderTextColor="#A5AFBE"
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                    keyboardType="email-address"
                    textContentType="username"
                    onFocus={() => setFocused(true)}
                    onBlur={() => {
                      setFocused(false);
                      setIdentifierError(
                        validateIdentifier(identifier)
                      );
                    }}
                    returnKeyType="done"
                    maxLength={254}
                    onSubmitEditing={handleForgotPassword}
                  />

                  {!!identifier && !identifierError && (

                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={C.success}
                    />

                  )}

                </View>


                {!!identifierError && (

                  <View style={styles.fieldError}>

                    <Ionicons
                      name="alert-circle-outline"
                      size={14}
                      color={C.danger}
                    />

                    <Text style={styles.fieldErrorText}>
                      {identifierError}
                    </Text>

                  </View>

                )}


                {/* SECURITY INFORMATION */}

                <View style={styles.securityNote}>

                  <Ionicons
                    name="shield-checkmark-outline"
                    size={19}
                    color={C.primary}
                  />

                  <Text style={styles.securityText}>
                    Your password reset request is protected.
                    The verification code will be sent to your
                    registered email address if your account exists.
                  </Text>

                </View>


                {/* SUBMIT BUTTON */}

                <TouchableOpacity
                  onPress={handleForgotPassword}
                  disabled={loading}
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
                          Send Verification Code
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


                {/* BACK TO LOGIN */}

                <TouchableOpacity
                  style={styles.backButton}
                  onPress={handleBackToLogin}
                  activeOpacity={0.75}
                >

                  <Ionicons
                    name="arrow-back"
                    size={17}
                    color={C.primary}
                  />

                  <Text style={styles.backText}>
                    Back to Sign In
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
    overflow: 'hidden',
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 32,
  },

  wrapper: {
    width: '100%',
    maxWidth: 470,
    alignItems: 'center',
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

  card: {
    width: '100%',
    padding: 25,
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
    marginBottom: 24,
    fontSize: 12,
    lineHeight: 20,
    color: C.muted,
    textAlign: 'center',
  },

  label: {
    fontSize: 11,
    fontWeight: '800',
    color: C.text,
    marginBottom: 8,
  },

  inputWrap: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    backgroundColor: C.white,
  },

  inputFocused: {
    borderColor: C.primary,
    backgroundColor: '#FCFDFF',
  },

  inputInvalid: {
    borderColor: C.danger,
    backgroundColor: '#FFFAFA',
  },

  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: C.navy,
    fontSize: 13,
    outlineStyle: 'none' as any,
  },

  fieldError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7,
  },

  fieldErrorText: {
    color: C.danger,
    fontSize: 10,
    flexShrink: 1,
  },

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

  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    marginTop: 20,
    marginBottom: 21,
    borderRadius: 11,
    backgroundColor: C.paleBlue,
  },

  securityText: {
    flex: 1,
    color: '#60769B',
    fontSize: 10,
    lineHeight: 17,
  },

  buttonOuter: {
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
    fontSize: 13,
    fontWeight: '900',
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 23,
    paddingVertical: 8,
  },

  backText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '800',
  },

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