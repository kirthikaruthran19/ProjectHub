import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { createClient } from '../../../services/clientService';
import { ClientPayload } from '../../../types/client';
import { useToast } from '../../../components/ToastProvider';

const COLORS = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  background: '#F5F8FF',
  white: '#FFFFFF',
  navy: '#172B4D',
  text: '#334155',
  muted: '#64748B',
  border: '#E2E8F0',
  danger: '#DC2626',
  success: '#16A34A',
};

interface FormData {
  client_code: string;
  company_name: string;
  industry: string;
  website: string;
  contact_person: string;
  email: string;
  phone_number: string;
  alternate_phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  status: 'ACTIVE' | 'INACTIVE';
  notes: string;
}

const INITIAL_FORM: FormData = {
  client_code: '',
  company_name: '',
  industry: '',
  website: '',
  contact_person: '',
  email: '',
  phone_number: '',
  alternate_phone: '',
  address: '',
  city: '',
  state: '',
  country: 'India',
  postal_code: '',
  status: 'ACTIVE',
  notes: '',
};

export default function AddClientScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormData, string>>
  >({});

  const [submitting, setSubmitting] = useState(false);

  const updateField = (
    field: keyof FormData,
    value: string
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: undefined,
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<
      Record<keyof FormData, string>
    > = {};

    if (!form.client_code.trim()) {
      newErrors.client_code = 'Client code is required.';
    }

    if (!form.company_name.trim()) {
      newErrors.company_name = 'Company name is required.';
    }

    if (!form.contact_person.trim()) {
      newErrors.contact_person = 'Contact person is required.';
    }

    if (!form.phone_number.trim()) {
      newErrors.phone_number = 'Phone number is required.';
    } else if (
      !/^\+?[\d\s-]{7,20}$/.test(form.phone_number.trim())
    ) {
      newErrors.phone_number = 'Enter a valid phone number.';
    }

    if (
      form.alternate_phone.trim() &&
      !/^\+?[\d\s-]{7,20}$/.test(form.alternate_phone.trim())
    ) {
      newErrors.alternate_phone = 'Enter a valid alternate phone number.';
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      newErrors.email = 'Enter a valid email address.';
    }

    if (form.website.trim()) {
      try {
        const url = new URL(form.website.trim());

        if (!['http:', 'https:'].includes(url.protocol)) {
          newErrors.website = 'Enter a valid website URL.';
        }
      } catch {
        newErrors.website =
          'Enter a valid URL, including https://.';
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      showToast(
        'Please correct the highlighted fields.',
        'error'
      );
      return;
    }

    const payload: ClientPayload = {
      client_code: form.client_code.trim().toUpperCase(),
      company_name: form.company_name.trim(),
      industry: form.industry.trim(),
      website: form.website.trim(),
      contact_person: form.contact_person.trim(),
      email: form.email.trim().toLowerCase(),
      phone_number: form.phone_number.trim(),
      alternate_phone: form.alternate_phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      country: form.country.trim() || 'India',
      postal_code: form.postal_code.trim(),
      status: form.status,
      notes: form.notes.trim(),
    };

    try {
      setSubmitting(true);

      await createClient(payload);

      showToast(
        'Client created successfully.',
        'success'
      );

      router.replace('/(admin)/clients' as any);
    } catch (error: any) {
      const responseData = error?.response?.data;

      if (responseData && typeof responseData === 'object') {
        const backendErrors: Partial<
          Record<keyof FormData, string>
        > = {};

        Object.entries(responseData).forEach(
          ([field, messages]) => {
            if (field in INITIAL_FORM) {
              const message = Array.isArray(messages)
                ? messages[0]
                : messages;

              backendErrors[field as keyof FormData] =
                String(message);
            }
          }
        );

        if (Object.keys(backendErrors).length > 0) {
          setErrors(backendErrors);
        }
      }

      showToast(
        error?.message || 'Unable to create client. Please try again.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderInput = ({
    label,
    field,
    placeholder,
    required = false,
    multiline = false,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
  }: {
    label: string;
    field: keyof FormData;
    placeholder: string;
    required?: boolean;
    multiline?: boolean;
    keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'url';
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  }) => {
    const hasError = !!errors[field];

    return (
      <View style={styles.fieldContainer}>
        <Text style={styles.fieldLabel}>
          {label}
          {required && (
            <Text style={styles.required}> *</Text>
          )}
        </Text>

        <TextInput
          value={String(form[field])}
          onChangeText={value => updateField(field, value)}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            hasError && styles.inputError,
          ]}
        />

        {hasError && (
          <Text style={styles.errorText}>
            {errors[field]}
          </Text>
        )}
      </View>
    );
  };

  const renderSectionHeader = (
    title: string,
    subtitle: string,
    icon: keyof typeof Ionicons.glyphMap
  ) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Ionicons
          name={icon}
          size={19}
          color={COLORS.primary}
        />
      </View>

      <View>
        <Text style={styles.sectionTitle}>
          {title}
        </Text>

        <Text style={styles.sectionSubtitle}>
          {subtitle}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* HEADER */}

          <View style={styles.pageHeader}>
            <View style={styles.headingLeft}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
              >
                <Ionicons
                  name="arrow-back"
                  size={21}
                  color={COLORS.navy}
                />
              </TouchableOpacity>

              <View>
                <Text style={styles.pageTitle}>
                  Add New Client
                </Text>

                <Text style={styles.pageSubtitle}>
                  Create and manage a new client profile.
                </Text>
              </View>
            </View>
          </View>

          {/* COMPANY INFORMATION */}

          <View style={styles.formCard}>
            {renderSectionHeader(
              'Company Information',
              'Enter the basic company details.',
              'business-outline'
            )}

            <View style={styles.divider} />

            <View style={styles.formGrid}>
              {renderInput({
                label: 'Client Code',
                field: 'client_code',
                placeholder: 'Example: CLT001',
                required: true,
                autoCapitalize: 'characters',
              })}

              {renderInput({
                label: 'Company Name',
                field: 'company_name',
                placeholder: 'Enter company name',
                required: true,
              })}

              {renderInput({
                label: 'Industry',
                field: 'industry',
                placeholder: 'Example: Information Technology',
              })}

              {renderInput({
                label: 'Website',
                field: 'website',
                placeholder: 'https://example.com',
                keyboardType: 'url',
                autoCapitalize: 'none',
              })}
            </View>
          </View>

          {/* CONTACT INFORMATION */}

          <View style={styles.formCard}>
            {renderSectionHeader(
              'Contact Information',
              'Provide the primary contact details.',
              'person-outline'
            )}

            <View style={styles.divider} />

            <View style={styles.formGrid}>
              {renderInput({
                label: 'Contact Person',
                field: 'contact_person',
                placeholder: 'Enter contact person name',
                required: true,
              })}

              {renderInput({
                label: 'Email Address',
                field: 'email',
                placeholder: 'contact@company.com',
                keyboardType: 'email-address',
                autoCapitalize: 'none',
              })}

              {renderInput({
                label: 'Phone Number',
                field: 'phone_number',
                placeholder: 'Enter phone number',
                required: true,
                keyboardType: 'phone-pad',
              })}

              {renderInput({
                label: 'Alternate Phone',
                field: 'alternate_phone',
                placeholder: 'Enter alternate phone',
                keyboardType: 'phone-pad',
              })}
            </View>
          </View>

          {/* ADDRESS INFORMATION */}

          <View style={styles.formCard}>
            {renderSectionHeader(
              'Address Information',
              'Enter the company location details.',
              'location-outline'
            )}

            <View style={styles.divider} />

            {renderInput({
              label: 'Address',
              field: 'address',
              placeholder: 'Enter complete address',
              multiline: true,
            })}

            <View style={styles.formGrid}>
              {renderInput({
                label: 'City',
                field: 'city',
                placeholder: 'Enter city',
              })}

              {renderInput({
                label: 'State',
                field: 'state',
                placeholder: 'Enter state',
              })}

              {renderInput({
                label: 'Country',
                field: 'country',
                placeholder: 'Enter country',
              })}

              {renderInput({
                label: 'Postal Code',
                field: 'postal_code',
                placeholder: 'Enter postal code',
              })}
            </View>
          </View>

          {/* ADDITIONAL INFORMATION */}

          <View style={styles.formCard}>
            {renderSectionHeader(
              'Additional Information',
              'Set client status and add internal notes.',
              'document-text-outline'
            )}

            <View style={styles.divider} />

            <Text style={styles.fieldLabel}>
              Client Status
            </Text>

            <View style={styles.statusRow}>
              {(['ACTIVE', 'INACTIVE'] as const).map(item => {
                const selected = form.status === item;

                return (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.statusOption,
                      selected && styles.statusOptionActive,
                    ]}
                    onPress={() => updateField('status', item)}
                  >
                    <Ionicons
                      name={
                        item === 'ACTIVE'
                          ? 'checkmark-circle-outline'
                          : 'pause-circle-outline'
                      }
                      size={19}
                      color={
                        selected
                          ? COLORS.primary
                          : COLORS.muted
                      }
                    />

                    <Text
                      style={[
                        styles.statusOptionText,
                        selected && styles.statusOptionTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {renderInput({
              label: 'Internal Notes',
              field: 'notes',
              placeholder: 'Add additional client information...',
              multiline: true,
            })}
          </View>

          {/* FORM ACTIONS */}

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelButton}
              disabled={submitting}
              onPress={() => router.back()}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitButton,
                submitting && styles.disabledButton,
              ]}
              disabled={submitting}
              onPress={handleSubmit}
            >
              {submitting ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.white}
                />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={19}
                    color={COLORS.white}
                  />

                  <Text style={styles.submitButtonText}>
                    Create Client
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    padding: 24,
    paddingBottom: 55,
  },

  pageHeader: {
    marginBottom: 25,
  },

  headingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 23,
    marginBottom: 19,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },

  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 17,
  },

  fieldContainer: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 230,
    marginBottom: 5,
  },

  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 9,
  },

  required: {
    color: COLORS.danger,
  },

  input: {
    width: '100%',
    height: 47,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFDFF',
    paddingHorizontal: 13,
    fontSize: 13,
    color: COLORS.navy,
    outlineStyle: 'none',
  } as any,

  multilineInput: {
    height: 105,
    paddingTop: 13,
  },

  inputError: {
    borderColor: COLORS.danger,
  },

  errorText: {
    color: COLORS.danger,
    fontSize: 11,
    marginTop: 5,
  },

  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 22,
  },

  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    backgroundColor: COLORS.white,
  },

  statusOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#EFF6FF',
  },

  statusOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },

  statusOptionTextActive: {
    color: COLORS.primary,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 5,
  },

  cancelButton: {
    minWidth: 110,
    height: 47,
    paddingHorizontal: 20,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  submitButton: {
    minWidth: 155,
    height: 47,
    paddingHorizontal: 20,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
  },

  submitButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },

  disabledButton: {
    opacity: 0.65,
  },
});