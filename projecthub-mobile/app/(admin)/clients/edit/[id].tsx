import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  getClientById,
  updateClient,
} from '../../../../services/clientService';

import { useToast } from '../../../../components/ToastProvider';

import {
  Client,
  ClientPayload,
  ClientStatus,
} from '../../../../types/client';

// --------------------------------------------------
// COLORS
// --------------------------------------------------

const COLORS = {
  primary: '#4776E6',
  primaryLight: '#EAF1FF',
  navy: '#172B4D',
  muted: '#8793A8',
  background: '#F3F6FC',
  white: '#FFFFFF',
  border: '#E7ECF4',
  green: '#16A36A',
  red: '#D64545',
  inputBackground: '#FBFCFF',
};

// --------------------------------------------------
// FORM TYPES
// --------------------------------------------------

type ClientForm = {
  [K in keyof ClientPayload]-?: K extends 'status'
    ? ClientStatus
    : string;
};

type ClientTextField = Exclude<keyof ClientForm, 'status'>;

// --------------------------------------------------
// INITIAL FORM
// --------------------------------------------------

const INITIAL_FORM: ClientForm = {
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

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function EditClientScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const { showToast } = useToast();

  const clientId = Array.isArray(id) ? id[0] : id;

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<ClientForm>({
    ...INITIAL_FORM,
  });

  const [client, setClient] = useState<Client | null>(null);

  // --------------------------------------------------
  // LOAD CLIENT
  // --------------------------------------------------

  const loadClient = useCallback(async () => {
    if (!clientId || !Number.isInteger(Number(clientId))) {
      showToast('Invalid client ID.', 'error');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const response = await getClientById(Number(clientId));

      setClient(response);

      setForm({
        client_code: response.client_code || '',
        company_name: response.company_name || '',
        industry: response.industry || '',
        website: response.website || '',
        contact_person: response.contact_person || '',
        email: response.email || '',
        phone_number: response.phone_number || '',
        alternate_phone: response.alternate_phone || '',
        address: response.address || '',
        city: response.city || '',
        state: response.state || '',
        country: response.country || 'India',
        postal_code: response.postal_code || '',
        status: response.status || 'ACTIVE',
        notes: response.notes || '',
      });
    } catch (error: any) {
      console.error('Load client error:', error);

      showToast(
        error?.message || 'Unable to load client details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [clientId, showToast]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  // --------------------------------------------------
  // UPDATE FORM FIELD
  // --------------------------------------------------

  const updateField = (
    field: ClientTextField,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // --------------------------------------------------
  // VALIDATION
  // --------------------------------------------------

  const validateForm = (): boolean => {
    if (!form.client_code.trim()) {
      showToast('Client code is required.', 'error');
      return false;
    }

    if (!form.company_name.trim()) {
      showToast('Company name is required.', 'error');
      return false;
    }

    if (!form.contact_person.trim()) {
      showToast('Contact person is required.', 'error');
      return false;
    }

    if (!form.phone_number.trim()) {
      showToast('Phone number is required.', 'error');
      return false;
    }

    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;

    if (!phoneRegex.test(form.phone_number.trim())) {
      showToast('Enter a valid phone number.', 'error');
      return false;
    }

    if (
      form.alternate_phone.trim() &&
      !phoneRegex.test(form.alternate_phone.trim())
    ) {
      showToast('Enter a valid alternate phone number.', 'error');
      return false;
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      showToast('Enter a valid email address.', 'error');
      return false;
    }

    if (form.website.trim()) {
      try {
        const url = new URL(form.website.trim());

        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Invalid protocol');
        }
      } catch {
        showToast('Enter a valid website URL.', 'error');
        return false;
      }
    }

    return true;
  };

  // --------------------------------------------------
  // UPDATE CLIENT
  // --------------------------------------------------

  const handleUpdate = async () => {
    if (!validateForm()) {
      return;
    }

    if (!clientId) {
      showToast('Client ID is missing.', 'error');
      return;
    }

    try {
      setSaving(true);

      const payload: ClientPayload = {
        client_code: form.client_code.trim(),
        company_name: form.company_name.trim(),
        industry: form.industry.trim(),
        website: form.website.trim(),
        contact_person: form.contact_person.trim(),
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        alternate_phone: form.alternate_phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim(),
        postal_code: form.postal_code.trim(),
        status: form.status,
        notes: form.notes.trim(),
      };

      await updateClient(Number(clientId), payload);

      showToast(
        'Client updated successfully.',
        'success'
      );

      router.replace(`/(admin)/clients/${clientId}` as any);

    } catch (error: any) {
      console.error('Update client error:', error);

      showToast(
        error?.message || 'Unable to update client.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // INPUT COMPONENT
  // --------------------------------------------------

  const renderInput = (
    label: string,
    field: ClientTextField,
    options: {
      required?: boolean;
      multiline?: boolean;
      keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'url';
      autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    } = {}
  ) => {
    return (
      <View style={styles.field} key={field}>
        <Text style={styles.label}>
          {label}

          {options.required && (
            <Text style={styles.required}> *</Text>
          )}
        </Text>

        <TextInput
          value={form[field]}
          onChangeText={(value) => updateField(field, value)}
          placeholder={`Enter ${label.toLowerCase()}`}
          placeholderTextColor={COLORS.muted}
          editable={!saving}
          multiline={options.multiline}
          keyboardType={options.keyboardType || 'default'}
          autoCapitalize={
            options.autoCapitalize ||
            (options.keyboardType === 'email-address' ||
            options.keyboardType === 'url'
              ? 'none'
              : 'sentences')
          }
          style={[
            styles.input,
            options.multiline && styles.multilineInput,
          ]}
        />
      </View>
    );
  };

  // --------------------------------------------------
  // STATUS SELECTOR
  // --------------------------------------------------

  const renderStatusButton = (
    value: ClientStatus,
    label: string
  ) => {
    const selected = form.status === value;

    return (
      <TouchableOpacity
        key={value}
        activeOpacity={0.8}
        disabled={saving}
        style={[
          styles.statusButton,
          selected && styles.selectedStatusButton,
        ]}
        onPress={() => {
          setForm((previous) => ({
            ...previous,
            status: value,
          }));
        }}
      >
        <Ionicons
          name={
            value === 'ACTIVE'
              ? 'checkmark-circle-outline'
              : 'pause-circle-outline'
          }
          size={18}
          color={
            selected
              ? COLORS.primary
              : COLORS.muted
          }
        />

        <Text
          style={[
            styles.statusText,
            selected && styles.selectedStatusText,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading client details...
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // ERROR SCREEN
  // --------------------------------------------------

  if (!client) {
    return (
      <View style={styles.loader}>
        <Ionicons
          name="alert-circle-outline"
          size={42}
          color={COLORS.red}
        />

        <Text style={styles.errorTitle}>
          Client not found
        </Text>

        <Text style={styles.loadingText}>
          Unable to retrieve the requested client.
        </Text>

        <TouchableOpacity
          style={styles.backToClientsButton}
          onPress={() => router.replace('/(admin)/clients' as any)}
        >
          <Text style={styles.backToClientsText}>
            Back to Clients
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --------------------------------------------------
  // MAIN SCREEN
  // --------------------------------------------------

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={21}
              color={COLORS.navy}
            />
          </TouchableOpacity>

          <View style={styles.headerText}>
            <Text style={styles.title}>
              Edit Client
            </Text>

            <Text style={styles.subtitle}>
              Update client information and details
            </Text>
          </View>
        </View>

        {/* CLIENT SUMMARY */}

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons
              name="business-outline"
              size={25}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.summaryContent}>
            <Text style={styles.summaryName}>
              {client.company_name}
            </Text>

            <Text style={styles.summaryCode}>
              Client ID: {client.client_code}
            </Text>
          </View>

          <View
            style={[
              styles.summaryStatus,
              client.status === 'ACTIVE'
                ? styles.activeBadge
                : styles.inactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.summaryStatusText,
                {
                  color:
                    client.status === 'ACTIVE'
                      ? COLORS.green
                      : COLORS.red,
                },
              ]}
            >
              {client.status}
            </Text>
          </View>
        </View>

        {/* COMPANY INFORMATION */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="business-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>

            <View>
              <Text style={styles.sectionTitle}>
                Company Information
              </Text>

              <Text style={styles.sectionSubtitle}>
                Basic details about the client
              </Text>
            </View>
          </View>

          {renderInput('Client Code', 'client_code', {
            required: true,
            autoCapitalize: 'characters',
          })}

          {renderInput('Company Name', 'company_name', {
            required: true,
          })}

          {renderInput('Industry', 'industry')}

          {renderInput('Website', 'website', {
            keyboardType: 'url',
          })}
        </View>

        {/* CONTACT INFORMATION */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="person-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>

            <View>
              <Text style={styles.sectionTitle}>
                Contact Information
              </Text>

              <Text style={styles.sectionSubtitle}>
                Client representative details
              </Text>
            </View>
          </View>

          {renderInput('Contact Person', 'contact_person', {
            required: true,
          })}

          {renderInput('Email Address', 'email', {
            keyboardType: 'email-address',
          })}

          {renderInput('Phone Number', 'phone_number', {
            required: true,
            keyboardType: 'phone-pad',
          })}

          {renderInput('Alternate Phone', 'alternate_phone', {
            keyboardType: 'phone-pad',
          })}
        </View>

        {/* ADDRESS INFORMATION */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="location-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>

            <View>
              <Text style={styles.sectionTitle}>
                Address Information
              </Text>

              <Text style={styles.sectionSubtitle}>
                Client office and location details
              </Text>
            </View>
          </View>

          {renderInput('Address', 'address', {
            multiline: true,
          })}

          {renderInput('City', 'city')}

          {renderInput('State', 'state')}

          {renderInput('Country', 'country')}

          {renderInput('Postal Code', 'postal_code', {
            keyboardType: 'default',
          })}
        </View>

        {/* ADDITIONAL INFORMATION */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>

            <View>
              <Text style={styles.sectionTitle}>
                Additional Information
              </Text>

              <Text style={styles.sectionSubtitle}>
                Status and internal notes
              </Text>
            </View>
          </View>

          <Text style={styles.label}>
            Client Status
          </Text>

          <View style={styles.statusRow}>
            {renderStatusButton('ACTIVE', 'Active')}

            {renderStatusButton('INACTIVE', 'Inactive')}
          </View>

          {renderInput('Notes', 'notes', {
            multiline: true,
          })}
        </View>

        {/* ACTION BUTTONS */}

        <View style={styles.buttonRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelText}>
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.saveButton,
              saving && styles.disabledButton,
            ]}
            onPress={handleUpdate}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="save-outline"
                  size={19}
                  color={COLORS.white}
                />

                <Text style={styles.saveText}>
                  Save Changes
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.footerText}>
          Make sure all client information is correct before saving.
        </Text>
      </ScrollView>
    </View>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    padding: 22,
    paddingBottom: 45,
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
  },

  loader: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
  },

  errorTitle: {
    marginTop: 15,
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.navy,
  },

  backToClientsButton: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 10,
  },

  backToClientsText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 23,
  },

  backButton: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.white,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  headerText: {
    marginLeft: 13,
    flex: 1,
  },

  title: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  subtitle: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.muted,
  },

  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 17,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
  },

  summaryIcon: {
    width: 48,
    height: 48,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  summaryContent: {
    flex: 1,
    marginLeft: 13,
  },

  summaryName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },

  summaryCode: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  summaryStatus: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  activeBadge: {
    backgroundColor: '#E8F8F0',
  },

  inactiveBadge: {
    backgroundColor: '#FFF0F0',
  },

  summaryStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 20,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 21,
  },

  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },

  field: {
    marginBottom: 16,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 8,
  },

  required: {
    color: COLORS.red,
  },

  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: COLORS.navy,
    fontSize: 13,
    backgroundColor: COLORS.inputBackground,
    outlineStyle: 'none' as any,
  },

  multilineInput: {
    minHeight: 90,
    textAlignVertical: 'top',
  },

  statusRow: {
    flexDirection: 'row',
    gap: 11,
    marginBottom: 20,
    marginTop: 3,
  },

  statusButton: {
    flex: 1,
    minHeight: 45,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.white,
  },

  selectedStatusButton: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },

  statusText: {
    color: COLORS.muted,
    fontWeight: '700',
    fontSize: 12,
  },

  selectedStatusText: {
    color: COLORS.primary,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 5,
  },

  cancelButton: {
    flex: 1,
    height: 50,
    backgroundColor: COLORS.white,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cancelText: {
    color: COLORS.navy,
    fontWeight: '700',
    fontSize: 13,
  },

  saveButton: {
    flex: 1.5,
    height: 50,
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },

  saveText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },

  disabledButton: {
    opacity: 0.6,
  },

  footerText: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 18,
  },
});