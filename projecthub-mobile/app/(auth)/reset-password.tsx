import React, { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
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
import { useLocalSearchParams, useRouter } from 'expo-router';

import { resetPassword } from '../../services/authService';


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


export default function ResetPasswordScreen() {

  const router = useRouter();

  const params = useLocalSearchParams<{
    identifier?: string;
    reset_token?: string;
  }>();

  const identifier = String(params.identifier || '');
  const resetToken = String(params.reset_token || '');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [formError, setFormError] = useState('');

  const [success, setSuccess] = useState(false);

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
  // PASSWORD VALIDATION
  // ========================================================

  const validatePassword = (value: string) => {

    if (!value) {
      return 'Enter your new password.';
    }

    if (value.length < 8) {
      return 'Password must contain at least 8 characters.';
    }

    if (value.length > 128) {
      return 'Password cannot exceed 128 characters.';
    }

    return '';
  };


  const validateConfirmPassword = (value: string) => {

    if (!value) {
      return 'Please confirm your new password.';
    }

    if (value !== newPassword) {
      return 'Passwords do not match.';
    }

    return '';
  };


  // ========================================================
  // RESET PASSWORD API
  // ========================================================

  const handleResetPassword = async () => {

    if (loading) return;

    setFormError('');

    const passError = validatePassword(newPassword);
    const confirmPassError = validateConfirmPassword(confirmPassword);

    setPasswordError(passError);
    setConfirmError(confirmPassError);

    if (passError || confirmPassError) return;

    if (!identifier || !resetToken) {
      setFormError(
        'Your password reset session is invalid or expired. Please start again.'
      );
      return;
    }

    setLoading(true);

    try {

      const response = await resetPassword(
        identifier,
        resetToken,
        newPassword,
        confirmPassword
      );

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to reset your password.'
        );
      }

      setSuccess(true);

    } catch (error: any) {

      console.error('ProjectHub password reset error:', error);

      setFormError(
        error?.message ||
        'Unable to reset your password. Please try again.'
      );

    } finally {

      setLoading(false);

    }

  };


  // ========================================================
  // NAVIGATION
  // ========================================================

  const handleBackToLogin = () => {

    router.replace('/(auth)/login' as any);

  };


  // ========================================================
  // INPUT CHANGE
  // ========================================================

  const handlePasswordChange = (value: string) => {

    setNewPassword(value);
    setPasswordError('');
    setConfirmError('');
    setFormError('');

  };


  const handleConfirmPasswordChange = (value: string) => {

    setConfirmPassword(value);
    setConfirmError('');
    setFormError('');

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

                {/* HEADER ICON */}

                <View style={styles.iconContainer}>

                  <LinearGradient
                    colors={['#EAF1FF', '#DCE8FF']}
                    style={styles.iconGradient}
                  >

                    <Ionicons
                      name={success ? 'checkmark-circle-outline' : 'lock-closed-outline'}
                      size={35}
                      color={success ? C.success : C.primary}
                    />

                  </LinearGradient>

                </View>


                <Text style={styles.eyebrow}>
                  {success ? 'PASSWORD UPDATED' : 'ACCOUNT SECURITY'}
                </Text>

                <Text style={styles.heading}>
                  {success ? 'All Set!' : 'Create New Password'}
                </Text>

                <Text style={styles.description}>
                  {success
                    ? 'Your ProjectHub password has been updated successfully. You can now sign in using your new password.'
                    : 'Create a strong password for your account. Make sure your new password is secure and easy for you to remember.'
                  }
                </Text>


                {!success && (

                  <>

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


                    {/* NEW PASSWORD */}

                    <Text style={styles.label}>
                      New Password
                    </Text>

                    <View
                      style={[
                        styles.inputWrap,
                        !!passwordError && styles.inputInvalid,
                      ]}
                    >

                      <Ionicons
                        name="lock-closed-outline"
                        size={20}
                        color={C.muted}
                      />

                      <TextInput
                        style={styles.input}
                        value={newPassword}
                        onChangeText={handlePasswordChange}
                        placeholder="Enter new password"
                        placeholderTextColor="#A5AFBE"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        textContentType="newPassword"
                        maxLength={128}
                        editable={!loading}
                      />

                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() => setShowPassword(value => !value)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >

                        <Ionicons
                          name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={21}
                          color={C.muted}
                        />

                      </TouchableOpacity>

                    </View>


                    {!!passwordError && (

                      <Text style={styles.errorText}>
                        {passwordError}
                      </Text>

                    )}


                    {/* CONFIRM PASSWORD */}

                    <Text style={[styles.label, styles.secondLabel]}>
                      Confirm New Password
                    </Text>

                    <View
                      style={[
                        styles.inputWrap,
                        !!confirmError && styles.inputInvalid,
                      ]}
                    >

                      <Ionicons
                        name="shield-checkmark-outline"
                        size={20}
                        color={C.muted}
                      />

                      <TextInput
                        style={styles.input}
                        value={confirmPassword}
                        onChangeText={handleConfirmPasswordChange}
                        placeholder="Re-enter new password"
                        placeholderTextColor="#A5AFBE"
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        textContentType="newPassword"
                        maxLength={128}
                        editable={!loading}
                      />

                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() => setShowConfirmPassword(value => !value)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                      >

                        <Ionicons
                          name={
                            showConfirmPassword
                              ? 'eye-off-outline'
                              : 'eye-outline'
                          }
                          size={21}
                          color={C.muted}
                        />

                      </TouchableOpacity>

                    </View>


                    {!!confirmError && (

                      <Text style={styles.errorText}>
                        {confirmError}
                      </Text>

                    )}


                    {/* PASSWORD INFORMATION */}

                    <View style={styles.securityNote}>

                      <Ionicons
                        name="shield-checkmark-outline"
                        size={19}
                        color={C.primary}
                      />

                      <View style={styles.securityContent}>

                        <Text style={styles.securityTitle}>
                          Password Security
                        </Text>

                        <Text style={styles.securityText}>
                          Use at least 8 characters. Avoid passwords
                          that are easy to guess. Your password is
                          validated securely by the backend.
                        </Text>

                      </View>

                    </View>


                    {/* SUBMIT BUTTON */}

                    <TouchableOpacity
                      onPress={handleResetPassword}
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
                              Reset Password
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

                  </>

                )}


                {/* SUCCESS BUTTON */}

                {success && (

                  <View style={styles.successBox}>

                    <View style={styles.successIcon}>

                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={C.success}
                      />

                    </View>

                    <Text style={styles.successText}>
                      Your password has been changed successfully.
                    </Text>

                    <TouchableOpacity
                      onPress={handleBackToLogin}
                      activeOpacity={0.88}
                      style={styles.buttonOuter}
                    >

                      <LinearGradient
                        colors={['#5688F2', '#315BCB']}
                        style={styles.button}
                      >

                        <Text style={styles.buttonText}>
                          Continue to Sign In
                        </Text>

                        <Ionicons
                          name="arrow-forward"
                          size={20}
                          color={C.white}
                        />

                      </LinearGradient>

                    </TouchableOpacity>

                  </View>

                )}


                {!success && (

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

                )}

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

  secondLabel: {
    marginTop: 19,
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

  eyeButton: {
    width: 38,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorText: {
    color: C.danger,
    fontSize: 10,
    marginTop: 6,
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
    marginTop: 21,
    marginBottom: 22,
    borderRadius: 11,
    backgroundColor: C.paleBlue,
  },

  securityContent: {
    flex: 1,
  },

  securityTitle: {
    color: C.navy,
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 5,
  },

  securityText: {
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
    fontSize: 14,
    fontWeight: '900',
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingVertical: 8,
  },

  backText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  successBox: {
    gap: 17,
  },

  successIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E5F7EF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },

  successText: {
    color: C.success,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 19,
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