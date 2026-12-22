import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';

import {
  getGeneralSettings,
  updateGeneralSettings,
} from '../../../services/systemSettingsService';

import { GeneralSettings } from '../../../types/systemSettings';
import { useToast } from '../../../components/ToastProvider';

interface FormState {
  company_name: string;
  application_name: string;
  company_email: string;
  phone: string;
  website: string;
  address: string;
  timezone: string;
  date_format: string;
  language: string;
  maintenance_mode: boolean;
}

const INITIAL_FORM: FormState = {
  company_name: '',
  application_name: 'ProjectHub',
  company_email: '',
  phone: '',
  website: '',
  address: '',
  timezone: 'Asia/Kolkata',
  date_format: 'DD/MM/YYYY',
  language: 'en',
  maintenance_mode: false,
};

export default function GeneralSettingsScreen() {
  const { showToast } = useToast();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [logo, setLogo] = useState<string | null>(null);
  const [selectedLogo, setSelectedLogo] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getGeneralSettings();
      const data: GeneralSettings = response.data;

      setForm({
        company_name: data.company_name || '',
        application_name: data.application_name || '',
        company_email: data.company_email || '',
        phone: data.phone || '',
        website: data.website || '',
        address: data.address || '',
        timezone: data.timezone || 'Asia/Kolkata',
        date_format: data.date_format || 'DD/MM/YYYY',
        language: data.language || 'en',
        maintenance_mode: data.maintenance_mode ?? false,
      });

      setLogo(data.logo || null);
      setSelectedLogo(null);
    } catch {
      showToast('Unable to load general settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K]
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  };

  const pickLogo = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        showToast('Gallery permission is required.', 'error');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedLogo(result.assets[0].uri);
      }
    } catch {
      showToast('Unable to select company logo.', 'error');
    }
  };

  const validateForm = (): boolean => {
    if (!form.company_name.trim()) {
      showToast('Company name is required.', 'error');
      return false;
    }

    if (!form.application_name.trim()) {
      showToast('Application name is required.', 'error');
      return false;
    }

    if (
      form.company_email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.company_email.trim())
    ) {
      showToast('Enter a valid company email address.', 'error');
      return false;
    }

    if (form.website.trim()) {
      try {
        const normalized = /^https?:\/\//i.test(form.website.trim())
          ? form.website.trim()
          : `https://${form.website.trim()}`;

        new URL(normalized);
      } catch {
        showToast('Enter a valid website URL.', 'error');
        return false;
      }
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);

      if (selectedLogo) {
        const formData = new FormData();

        Object.entries(form).forEach(([key, value]) => {
          formData.append(key, String(value));
        });

        const filename = selectedLogo.split('/').pop() || 'company-logo.jpg';
        const extension = filename.split('.').pop()?.toLowerCase();

        const mimeType =
          extension === 'png'
            ? 'image/png'
            : extension === 'webp'
              ? 'image/webp'
              : 'image/jpeg';

        formData.append(
          'logo',
          {
            uri: selectedLogo,
            name: filename,
            type: mimeType,
          } as any
        );

        await updateGeneralSettings(formData);
      } else {
        await updateGeneralSettings(form);
      }

      showToast('General settings updated successfully.', 'success');

      await loadSettings();
    } catch (error) {
      showToast('Unable to save general settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderInput = (
    label: string,
    field: keyof FormState,
    placeholder: string,
    options?: {
      keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'url';
      multiline?: boolean;
      autoCapitalize?: 'none' | 'sentences' | 'words';
    }
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        style={[
          styles.input,
          options?.multiline && styles.textArea,
        ]}
        value={String(form[field])}
        onChangeText={value => updateField(field, value as never)}
        placeholder={placeholder}
        placeholderTextColor="#A0AABC"
        keyboardType={options?.keyboardType || 'default'}
        multiline={options?.multiline}
        autoCapitalize={options?.autoCapitalize || 'sentences'}
        textAlignVertical={options?.multiline ? 'top' : 'center'}
      />
    </View>
  );

  const renderOptionField = (
    label: string,
    field: 'timezone' | 'date_format' | 'language',
    options: string[]
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.optionContainer}>
        {options.map(option => {
          const active = form[field] === option;

          return (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionButton,
                active && styles.optionButtonActive,
              ]}
              onPress={() => updateField(field, option)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.optionText,
                  active && styles.optionTextActive,
                ]}
              >
                {option}
              </Text>

              {active && (
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color="#356AE6"
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#356AE6" />
        <Text style={styles.loadingText}>
          Loading general settings...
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
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* INTRODUCTION */}

        <View style={styles.pageHeader}>
          <View style={styles.headerIcon}>
            <Ionicons
              name="business-outline"
              size={24}
              color="#356AE6"
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>General Settings</Text>
            <Text style={styles.pageSubtitle}>
              Manage organization information and application preferences.
            </Text>
          </View>
        </View>

        {/* ORGANIZATION BRANDING */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Organization Branding</Text>
          <Text style={styles.sectionDescription}>
            Configure your company identity.
          </Text>

          <View style={styles.logoSection}>
            <View style={styles.logoPreview}>
              {selectedLogo || logo ? (
                <Image
                  source={{ uri: selectedLogo || logo || undefined }}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons
                  name="business-outline"
                  size={35}
                  color="#8CA4CD"
                />
              )}
            </View>

            <View style={styles.logoDetails}>
              <Text style={styles.logoTitle}>Company Logo</Text>
              <Text style={styles.logoSubtitle}>
                Upload your organization logo.
              </Text>

              <TouchableOpacity
                style={styles.uploadButton}
                onPress={pickLogo}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="cloud-upload-outline"
                  size={16}
                  color="#FFFFFF"
                />
                <Text style={styles.uploadButtonText}>
                  Choose Image
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {renderInput(
            'Company Name',
            'company_name',
            'Enter company name'
          )}

          {renderInput(
            'Application Name',
            'application_name',
            'Enter application name'
          )}
        </View>

        {/* CONTACT DETAILS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <Text style={styles.sectionDescription}>
            Organization contact details.
          </Text>

          {renderInput(
            'Company Email',
            'company_email',
            'company@example.com',
            { keyboardType: 'email-address', autoCapitalize: 'none' }
          )}

          {renderInput(
            'Phone Number',
            'phone',
            'Enter contact number',
            { keyboardType: 'phone-pad' }
          )}

          {renderInput(
            'Website',
            'website',
            'www.example.com',
            { keyboardType: 'url', autoCapitalize: 'none' }
          )}

          {renderInput(
            'Company Address',
            'address',
            'Enter complete company address',
            { multiline: true }
          )}
        </View>

        {/* REGIONAL PREFERENCES */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Regional Preferences</Text>
          <Text style={styles.sectionDescription}>
            Configure date, language and timezone preferences.
          </Text>

          {renderOptionField(
            'Timezone',
            'timezone',
            [
              'Asia/Kolkata',
              'Asia/Dubai',
              'Asia/Singapore',
              'Europe/London',
              'America/New_York',
            ]
          )}

          {renderOptionField(
            'Date Format',
            'date_format',
            [
              'DD/MM/YYYY',
              'MM/DD/YYYY',
              'YYYY-MM-DD',
            ]
          )}

          {renderOptionField(
            'Language',
            'language',
            ['en', 'ta'],
          )}
        </View>

        {/* MAINTENANCE MODE */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>System Availability</Text>

          <View style={styles.maintenanceRow}>
            <View style={styles.maintenanceIcon}>
              <Ionicons
                name="construct-outline"
                size={22}
                color="#D97706"
              />
            </View>

            <View style={styles.maintenanceContent}>
              <Text style={styles.maintenanceTitle}>
                Maintenance Mode
              </Text>

              <Text style={styles.maintenanceDescription}>
                Enable maintenance mode when the application
                needs scheduled maintenance.
              </Text>
            </View>

            <Switch
              value={form.maintenance_mode}
              onValueChange={value =>
                updateField('maintenance_mode', value)
              }
              trackColor={{
                false: '#D7DFEA',
                true: '#A9C4FF',
              }}
              thumbColor={
                form.maintenance_mode ? '#356AE6' : '#FFFFFF'
              }
            />
          </View>

          {form.maintenance_mode && (
            <View style={styles.warningBox}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color="#B7791F"
              />

              <Text style={styles.warningText}>
                Maintenance mode is enabled in settings. Confirm that
                your backend actually enforces this flag before relying
                on it to restrict application access.
              </Text>
            </View>
          )}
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
                Save Changes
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
            Changes are recorded in Settings Activity History.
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
    backgroundColor: '#EAF1FF',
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

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 19,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#EAF0F8',
    shadowColor: '#183153',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 2,
  },

  sectionTitle: {
    color: '#1D3557',
    fontSize: 16,
    fontWeight: '800',
  },

  sectionDescription: {
    color: '#8A97AA',
    fontSize: 11,
    marginTop: 5,
    marginBottom: 20,
  },

  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 15,
  },

  logoPreview: {
    width: 85,
    height: 85,
    borderRadius: 17,
    backgroundColor: '#F0F5FF',
    borderWidth: 1,
    borderColor: '#DCE7FA',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  logoImage: {
    width: '100%',
    height: '100%',
  },

  logoDetails: {
    flex: 1,
  },

  logoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#243B5C',
  },

  logoSubtitle: {
    color: '#8794A8',
    fontSize: 11,
    marginTop: 5,
    marginBottom: 10,
  },

  uploadButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#356AE6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },

  uploadButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  inputGroup: {
    marginBottom: 17,
  },

  label: {
    fontSize: 12,
    color: '#40536F',
    fontWeight: '700',
    marginBottom: 8,
  },

  input: {
    height: 48,
    backgroundColor: '#F8FAFD',
    borderWidth: 1,
    borderColor: '#E3EAF4',
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 13,
    color: '#243B5C',
  },

  textArea: {
    height: 95,
    paddingTop: 13,
  },

  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  optionButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E3EAF4',
    backgroundColor: '#F8FAFD',
  },

  optionButtonActive: {
    borderColor: '#356AE6',
    backgroundColor: '#EDF3FF',
  },

  optionText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },

  optionTextActive: {
    color: '#356AE6',
    fontWeight: '800',
  },

  maintenanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  maintenanceIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: '#FFF4E5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  maintenanceContent: {
    flex: 1,
  },

  maintenanceTitle: {
    color: '#243B5C',
    fontSize: 13,
    fontWeight: '800',
  },

  maintenanceDescription: {
    color: '#8794A8',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFF8E9',
    borderRadius: 10,
    padding: 11,
    marginTop: 15,
  },

  warningText: {
    flex: 1,
    color: '#986B23',
    fontSize: 11,
    lineHeight: 17,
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
  },
});