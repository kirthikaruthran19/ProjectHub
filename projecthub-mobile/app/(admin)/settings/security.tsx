import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';

import {
  getSecuritySettings,
  updateSecuritySettings,
} from '../../../services/systemSettingsService';

import { SecuritySettings } from '../../../types/systemSettings';
import { useToast } from '../../../components/ToastProvider';

type SecurityForm = {
  min_password_length: number;
  require_uppercase: boolean;
  require_lowercase: boolean;
  require_numbers: boolean;
  require_special_characters: boolean;
  password_expiry_days: number;
  max_login_attempts: number;
  lockout_duration_minutes: number;
  session_timeout_minutes: number;
};

const INITIAL_FORM: SecurityForm = {
  min_password_length: 8,
  require_uppercase: true,
  require_lowercase: true,
  require_numbers: true,
  require_special_characters: true,
  password_expiry_days: 90,
  max_login_attempts: 5,
  lockout_duration_minutes: 15,
  session_timeout_minutes: 30,
};

interface ToggleRowProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export default function SecuritySettingsScreen() {
  const { showToast } = useToast();

  const [form, setForm] = useState<SecurityForm>(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getSecuritySettings();
      const data: SecuritySettings = response.data;

      setForm({
        min_password_length: data.min_password_length,
        require_uppercase: data.require_uppercase,
        require_lowercase: data.require_lowercase,
        require_numbers: data.require_numbers,
        require_special_characters: data.require_special_characters,
        password_expiry_days: data.password_expiry_days,
        max_login_attempts: data.max_login_attempts,
        lockout_duration_minutes: data.lockout_duration_minutes,
        session_timeout_minutes: data.session_timeout_minutes,
      });
    } catch {
      showToast('Unable to load security settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const updateField = <K extends keyof SecurityForm>(
    field: K,
    value: SecurityForm[K]
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    const {
      min_password_length,
      password_expiry_days,
      max_login_attempts,
      lockout_duration_minutes,
      session_timeout_minutes,
    } = form;

    if (
      !Number.isInteger(min_password_length) ||
      min_password_length < 8 ||
      min_password_length > 128
    ) {
      showToast('Password length must be between 8 and 128.', 'error');
      return false;
    }

    if (
      !Number.isInteger(password_expiry_days) ||
      password_expiry_days < 0 ||
      password_expiry_days > 3650
    ) {
      showToast('Password expiry must be between 0 and 3650 days.', 'error');
      return false;
    }

    if (
      !Number.isInteger(max_login_attempts) ||
      max_login_attempts < 1 ||
      max_login_attempts > 20
    ) {
      showToast('Login attempts must be between 1 and 20.', 'error');
      return false;
    }

    if (
      !Number.isInteger(lockout_duration_minutes) ||
      lockout_duration_minutes < 1 ||
      lockout_duration_minutes > 1440
    ) {
      showToast('Lockout duration must be between 1 and 1440 minutes.', 'error');
      return false;
    }

    if (
      !Number.isInteger(session_timeout_minutes) ||
      session_timeout_minutes < 1 ||
      session_timeout_minutes > 1440
    ) {
      showToast('Session timeout must be between 1 and 1440 minutes.', 'error');
      return false;
    }

    if (
      !form.require_uppercase &&
      !form.require_lowercase &&
      !form.require_numbers &&
      !form.require_special_characters
    ) {
      showToast('Enable at least one password character requirement.', 'error');
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);

      await updateSecuritySettings(form);

      showToast('Security settings updated successfully.', 'success');

      await loadSettings();
    } catch {
      showToast('Unable to update security settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderNumberInput = (
    title: string,
    description: string,
    field: keyof SecurityForm,
    suffix: string,
    minimum: number,
    maximum: number
  ) => (
    <View style={styles.numberRow}>
      <View style={styles.numberInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>

      <View style={styles.numberControl}>
        <TouchableOpacity
          style={styles.stepButton}
          onPress={() =>
            updateField(
              field,
              Math.max(minimum, Number(form[field]) - 1) as never
            )
          }
        >
          <Ionicons name="remove" size={17} color="#356AE6" />
        </TouchableOpacity>

        <TextInput
          style={styles.numberInput}
          value={String(form[field])}
          onChangeText={value => {
            if (value === '') {
              updateField(field, 0 as never);
              return;
            }

            if (/^\d+$/.test(value)) {
              updateField(field, Number(value) as never);
            }
          }}
          keyboardType="number-pad"
          selectTextOnFocus
        />

        <TouchableOpacity
          style={styles.stepButton}
          onPress={() =>
            updateField(
              field,
              Math.min(maximum, Number(form[field]) + 1) as never
            )
          }
        >
          <Ionicons name="add" size={17} color="#356AE6" />
        </TouchableOpacity>
      </View>

      <Text style={styles.unitText}>{suffix}</Text>
    </View>
  );

  const renderToggle = ({
    title,
    description,
    value,
    onValueChange,
  }: ToggleRowProps) => (
    <View style={styles.toggleRow}>
      <View style={styles.toggleInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: '#D7DFEA',
          true: '#A9C4FF',
        }}
        thumbColor={value ? '#356AE6' : '#FFFFFF'}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#356AE6" />
        <Text style={styles.loadingText}>
          Loading security settings...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* PAGE HEADER */}

        <View style={styles.pageHeader}>
          <View style={styles.headerIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={24}
              color="#159B78"
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Security Settings</Text>
            <Text style={styles.pageSubtitle}>
              Configure password policies and account protection.
            </Text>
          </View>
        </View>

        {/* SECURITY STATUS */}

        <View style={styles.securityBanner}>
          <View style={styles.bannerIcon}>
            <Ionicons
              name="shield-checkmark"
              size={25}
              color="#FFFFFF"
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>
              Account Security Configuration
            </Text>
            <Text style={styles.bannerDescription}>
              Define the security requirements for ProjectHub accounts.
            </Text>
          </View>
        </View>

        {/* PASSWORD POLICY */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="key-outline"
                size={19}
                color="#356AE6"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Password Policy</Text>
              <Text style={styles.sectionDescription}>
                Set minimum password requirements.
              </Text>
            </View>
          </View>

          {renderNumberInput(
            'Minimum Password Length',
            'Minimum number of characters required.',
            'min_password_length',
            'chars',
            8,
            128
          )}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Require Uppercase',
            description: 'At least one uppercase letter (A–Z).',
            value: form.require_uppercase,
            onValueChange: value =>
              updateField('require_uppercase', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Require Lowercase',
            description: 'At least one lowercase letter (a–z).',
            value: form.require_lowercase,
            onValueChange: value =>
              updateField('require_lowercase', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Require Numbers',
            description: 'At least one numeric character (0–9).',
            value: form.require_numbers,
            onValueChange: value =>
              updateField('require_numbers', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Require Special Characters',
            description: 'At least one special character.',
            value: form.require_special_characters,
            onValueChange: value =>
              updateField('require_special_characters', value),
          })}

          <View style={styles.divider} />

          {renderNumberInput(
            'Password Expiry',
            'Set 0 to disable password expiry.',
            'password_expiry_days',
            'days',
            0,
            3650
          )}
        </View>

        {/* LOGIN PROTECTION */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, styles.loginIcon]}>
              <Ionicons
                name="lock-closed-outline"
                size={19}
                color="#D97706"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Login Protection</Text>
              <Text style={styles.sectionDescription}>
                Configure failed login attempt protection.
              </Text>
            </View>
          </View>

          {renderNumberInput(
            'Maximum Login Attempts',
            'Failed attempts before account lockout.',
            'max_login_attempts',
            'attempts',
            1,
            20
          )}

          <View style={styles.divider} />

          {renderNumberInput(
            'Lockout Duration',
            'How long an account remains locked.',
            'lockout_duration_minutes',
            'minutes',
            1,
            1440
          )}
        </View>

        {/* SESSION SECURITY */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, styles.sessionIcon]}>
              <Ionicons
                name="timer-outline"
                size={19}
                color="#8B5CE5"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Session Security</Text>
              <Text style={styles.sectionDescription}>
                Configure session expiration.
              </Text>
            </View>
          </View>

          {renderNumberInput(
            'Session Timeout',
            'Session duration before automatic expiration.',
            'session_timeout_minutes',
            'minutes',
            1,
            1440
          )}

          <View style={styles.securityNote}>
            <Ionicons
              name="information-circle-outline"
              size={17}
              color="#356AE6"
            />

            <Text style={styles.securityNoteText}>
              These settings must also be enforced by your Django
              authentication and session logic. Saving them here
              alone does not change login behavior.
            </Text>
          </View>
        </View>

        {/* SAVE BUTTON */}

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name="save-outline"
                size={19}
                color="#FFFFFF"
              />
              <Text style={styles.saveButtonText}>
                Save Security Settings
              </Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.bottomNote}>
          <Ionicons
            name="shield-checkmark-outline"
            size={15}
            color="#8794A8"
          />

          <Text style={styles.bottomNoteText}>
            Configuration changes are recorded in activity history.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FE',
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 45,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FE',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#718096',
  },

  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  headerIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#E7F8F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  pageTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#172B4D',
  },

  pageSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: '#8290A5',
    marginTop: 4,
  },

  securityBanner: {
    backgroundColor: '#244E9B',
    borderRadius: 17,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 18,
  },

  bannerIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  bannerDescription: {
    color: '#DCE8FF',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#EAF0F8',
    shadowColor: '#183153',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 2,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 18,
  },

  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EAF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loginIcon: {
    backgroundColor: '#FFF4E5',
  },

  sessionIcon: {
    backgroundColor: '#F1EAFF',
  },

  sectionTitle: {
    color: '#1D3557',
    fontSize: 15,
    fontWeight: '800',
  },

  sectionDescription: {
    color: '#8A97AA',
    fontSize: 11,
    marginTop: 4,
  },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },

  toggleInfo: {
    flex: 1,
  },

  settingTitle: {
    color: '#304563',
    fontSize: 12,
    fontWeight: '700',
  },

  settingDescription: {
    color: '#8A97AA',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: '#EDF1F7',
  },

  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 8,
  },

  numberInfo: {
    flex: 1,
  },

  numberControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F7FC',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E3EAF4',
  },

  stepButton: {
    width: 29,
    height: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },

  numberInput: {
    width: 42,
    height: 35,
    color: '#243B5C',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    padding: 0,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E3EAF4',
  },

  unitText: {
    minWidth: 48,
    color: '#8794A8',
    fontSize: 10,
  },

  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#EDF4FF',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
  },

  securityNoteText: {
    flex: 1,
    color: '#49658E',
    fontSize: 10,
    lineHeight: 16,
  },

  saveButton: {
    height: 52,
    backgroundColor: '#356AE6',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 5,
    shadowColor: '#356AE6',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.17,
    shadowRadius: 8,
    elevation: 4,
  },

  saveButtonDisabled: {
    opacity: 0.65,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  bottomNote: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 18,
  },

  bottomNoteText: {
    color: '#8794A8',
    fontSize: 10,
    textAlign: 'center',
  },
});