import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  useWindowDimensions,
  KeyboardTypeOptions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useLocalSearchParams,
  useRouter,
  useFocusEffect,
} from 'expo-router';

import {
  employeeService,
  Employee,
  EmployeeCreateData,
  ReportingManager,
} from '../../../../services/employeeService';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  background: '#F4F6FB',
  white: '#FFFFFF',
  primary: '#3157D5',
  text: '#17213A',
  muted: '#7C879D',
  border: '#E8ECF3',
  red: '#D94A55',
  green: '#15966B',
};

// ======================================================
// OPTIONS
// ======================================================

const EMPLOYMENT_TYPES = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERN',
];

const EMPLOYMENT_STATUSES = [
  'ACTIVE',
  'INACTIVE',
  'ON_LEAVE',
  'TERMINATED',
];

// ======================================================
// FORM TYPE
// ======================================================

type EmployeeForm = Omit<EmployeeCreateData, 'password'>;

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function EditEmployeeScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{ id: string }>();

  const employeeId = Number(params.id);

  const { width } = useWindowDimensions();

  const isDesktop = width >= 900;

  const [employee, setEmployee] = useState<Employee | null>(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [availableManagers, setAvailableManagers] = useState<ReportingManager[]>([]);
  const [managersLoading, setManagersLoading] = useState(false);

  const [form, setForm] = useState<EmployeeForm>({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    employee_code: '',
    designation: 0,
    employment_type: 'FULL_TIME',
    employment_status: 'ACTIVE',
    joining_date: '',
    date_of_birth: '',
    alternate_phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    reporting_manager: null,
    notes: '',
  });

  // ====================================================
  // LOAD EMPLOYEE
  // ====================================================

  const loadEmployee = useCallback(async () => {
    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      setLoading(false);
      setErrors({ general: 'Invalid employee ID.' });
      return;
    }

    try {
      setLoading(true);

      const data = await employeeService.getEmployee(employeeId);

      setEmployee(data);

      setForm({
        username: data.username || '',
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || '',
        phone_number: data.phone_number || '',
        employee_code: data.employee_code || '',
        designation: Number(data.designation) || 0,
        employment_type: data.employment_type || 'FULL_TIME',
        employment_status: data.employment_status || 'ACTIVE',
        joining_date: data.joining_date || '',
        date_of_birth: data.date_of_birth || '',
        alternate_phone: data.alternate_phone || '',
        address: data.address || '',
        city: data.city || '',
        state: data.state || '',
        postal_code: data.postal_code || '',
        reporting_manager: data.reporting_manager ?? null,
        notes: data.notes || '',
      });

      setErrors({});

    } catch (error: any) {
      console.error('Load employee error:', error);

      setErrors({
        general: error?.message || 'Unable to load employee details.',
      });

    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useFocusEffect(
    useCallback(() => {
      loadEmployee();
    }, [loadEmployee])
  );

  // ====================================================
  // UPDATE FIELD
  // ====================================================

  const updateField = (
    field: keyof EmployeeForm,
    value: any
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: field === 'designation' ? (Number(value) || 0) : value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: '',
    }));
  };

  // ====================================================
  // VALIDATION
  // ====================================================

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!form.username.trim()) {
      newErrors.username = 'Username is required.';
    }

    if (!form.first_name.trim()) {
      newErrors.first_name = 'First name is required.';
    }

    if (!form.last_name.trim()) {
      newErrors.last_name = 'Last name is required.';
    }

    if (!form.email.trim()) {
      newErrors.email = 'Email is required.';
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      newErrors.email = 'Enter a valid email address.';
    }

    if (!form.employee_code.trim()) {
      newErrors.employee_code = 'Employee code is required.';
    }

    if (!form.designation || Number(form.designation) <= 0) {
      newErrors.designation = 'Designation is required.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ====================================================
  // SAVE EMPLOYEE
  // ====================================================

  const handleSave = async () => {
    if (saving || !employee) return;

    if (!validateForm()) return;

    try {
      setSaving(true);

      const updateData: Partial<EmployeeCreateData> = {
        username: form.username.trim(),
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone_number: form.phone_number?.trim() || '',
        employee_code: form.employee_code.trim().toUpperCase(),
        designation: Number(form.designation),
        employment_type: form.employment_type,
        employment_status: form.employment_status,
        joining_date: form.joining_date?.trim() || null,
        date_of_birth: form.date_of_birth?.trim() || null,
        alternate_phone: form.alternate_phone?.trim() || '',
        address: form.address?.trim() || '',
        city: form.city?.trim() || '',
        state: form.state?.trim() || '',
        postal_code: form.postal_code?.trim() || '',
        reporting_manager: form.reporting_manager,
        notes: form.notes?.trim() || '',
      };

      await employeeService.updateEmployee(
        employee.id,
        updateData
      );

      if (Platform.OS === 'web') {
        window.alert('Employee information updated successfully.');
      } else {
        Alert.alert(
          'Success',
          'Employee information updated successfully.'
        );
      }

      router.replace(`/(admin)/employees/${employee.id}` as any);

    } catch (error: any) {
      console.error('Update employee error:', error);

      const message =
        error?.message || 'Unable to update employee information.';

      if (Platform.OS === 'web') {
        window.alert(message);
      } else {
        Alert.alert('Update Failed', message);
      }

    } finally {
      setSaving(false);
    }
  };

  // ====================================================
  // INPUT COMPONENT
  // ====================================================

  const renderInput = (
    label: string,
    field: keyof EmployeeForm,
    placeholder: string,
    options: {
      keyboardType?: KeyboardTypeOptions;
      multiline?: boolean;
      required?: boolean;
      editable?: boolean;
    } = {}
  ) => (
    <View style={styles.inputGroup}>

      <Text style={styles.label}>
        {label}

        {options.required && (
          <Text style={styles.required}> *</Text>
        )}
      </Text>

      <View
        style={[
          styles.inputWrapper,
          options.multiline && styles.multilineWrapper,
          errors[field] && styles.inputError,
          options.editable === false && styles.disabledInput,
        ]}
      >
        <TextInput
          style={[
            styles.input,
            options.multiline && styles.multilineInput,
          ]}
          value={String(form[field] ?? '')}
          placeholder={placeholder}
          placeholderTextColor={COLORS.muted}
          onChangeText={value => updateField(field, value)}
          keyboardType={options.keyboardType || 'default'}
          multiline={options.multiline}
          editable={options.editable !== false && !saving}
          autoCapitalize={
            field === 'email' || field === 'username'
              ? 'none'
              : 'sentences'
          }
        />
      </View>

      {!!errors[field] && (
        <Text style={styles.errorText}>
          {errors[field]}
        </Text>
      )}

    </View>
  );

  // ====================================================
  // SELECT COMPONENT
  // ====================================================

  const renderSelect = (
    label: string,
    field: 'employment_type' | 'employment_status',
    options: string[]
  ) => (
    <View style={styles.inputGroup}>

      <Text style={styles.label}>{label}</Text>

      <View style={styles.optionContainer}>
        {options.map(option => {
          const selected = form[field] === option;

          return (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionButton,
                selected && styles.selectedOption,
              ]}
              onPress={() => updateField(field, option)}
              disabled={saving}
            >
              <Text
                style={[
                  styles.optionText,
                  selected && styles.selectedOptionText,
                ]}
              >
                {option.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

    </View>
  );

  // ====================================================
  // SECTION HEADER
  // ====================================================

  const sectionHeader = (
    title: string,
    subtitle: string,
    icon: keyof typeof Ionicons.glyphMap
  ) => (
    <View style={styles.sectionHeader}>

      <View style={styles.sectionIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={COLORS.primary}
        />
      </View>

      <View style={styles.sectionText}>
        <Text style={styles.sectionTitle}>{title}</Text>

        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>

    </View>
  );

  // ====================================================
  // LOADING STATE
  // ====================================================

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />

        <Text style={styles.loadingText}>
          Loading employee information...
        </Text>
      </View>
    );
  }

  // ====================================================
  // ERROR STATE
  // ====================================================

  if (!employee) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="alert-circle-outline"
          size={45}
          color={COLORS.red}
        />

        <Text style={styles.errorTitle}>
          Unable to Load Employee
        </Text>

        <Text style={styles.errorText}>
          {errors.general || 'Employee record not found.'}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={loadEmployee}
        >
          <Text style={styles.primaryButtonText}>
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ====================================================
  // MAIN UI
  // ====================================================

  return (
    <View style={styles.container}>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.desktopContent,
        ]}
      >

        {/* PAGE HEADER */}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={19}
            color={COLORS.text}
          />

          <Text style={styles.backText}>
            Back to Employee Details
          </Text>
        </TouchableOpacity>

        <Text style={styles.breadcrumb}>
          ADMIN / EMPLOYEES / EDIT EMPLOYEE
        </Text>

        <Text style={styles.heading}>
          Edit Employee
        </Text>

        <Text style={styles.subtitle}>
          Update employee profile, account and employment information.
        </Text>

        {/* ACCOUNT */}

        <View style={styles.card}>
          {sectionHeader(
            'Account Information',
            'Manage employee login details.',
            'shield-checkmark-outline'
          )}

          {renderInput(
            'Username',
            'username',
            'Enter username',
            { required: true }
          )}

          <Text style={styles.helperText}>
            Password changes are managed separately.
          </Text>
        </View>

        {/* PERSONAL */}

        <View style={styles.card}>
          {sectionHeader(
            'Personal Information',
            'Update employee personal details.',
            'person-outline'
          )}

          <View style={isDesktop ? styles.twoColumns : undefined}>
            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'First Name',
                'first_name',
                'Enter first name',
                { required: true }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Last Name',
                'last_name',
                'Enter last name',
                { required: true }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Email',
                'email',
                'employee@company.com',
                {
                  required: true,
                  keyboardType: 'email-address',
                }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Phone Number',
                'phone_number',
                'Enter phone number',
                { keyboardType: 'phone-pad' }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Date of Birth',
                'date_of_birth',
                'YYYY-MM-DD'
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Alternate Phone',
                'alternate_phone',
                'Enter alternate phone',
                { keyboardType: 'phone-pad' }
              )}
            </View>
          </View>
        </View>

        {/* EMPLOYMENT */}

        <View style={styles.card}>
          {sectionHeader(
            'Employment Information',
            'Update employee identification and employment details.',
            'briefcase-outline'
          )}

          <View style={isDesktop ? styles.twoColumns : undefined}>
            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Employee Code',
                'employee_code',
                'EMP001',
                { required: true }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Designation',
                'designation',
                'Enter designation',
                { required: true }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Joining Date',
                'joining_date',
                'YYYY-MM-DD'
              )}
            </View>
          </View>

          {renderSelect(
            'Employment Type',
            'employment_type',
            EMPLOYMENT_TYPES
          )}

          {renderSelect(
            'Employment Status',
            'employment_status',
            EMPLOYMENT_STATUSES
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Reporting Manager</Text>

            {managersLoading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <View style={styles.managerSelectList}>
                <TouchableOpacity
                  style={[
                    styles.managerSelectOption,
                    form.reporting_manager === null && styles.managerSelectOptionActive,
                  ]}
                  onPress={() => updateField('reporting_manager', null)}
                  disabled={saving}
                >
                  <Text style={[
                    styles.managerSelectText,
                    form.reporting_manager === null && styles.managerSelectTextActive,
                  ]}>
                    No reporting manager
                  </Text>
                  {form.reporting_manager === null && (
                    <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                  )}
                </TouchableOpacity>

                {availableManagers.map(manager => {
                  const selected = form.reporting_manager === manager.id;

                  return (
                    <TouchableOpacity
                      key={manager.id}
                      style={[
                        styles.managerSelectOption,
                        selected && styles.managerSelectOptionActive,
                      ]}
                      onPress={() => updateField('reporting_manager', manager.id)}
                      disabled={saving}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[
                          styles.managerSelectText,
                          selected && styles.managerSelectTextActive,
                        ]}>
                          {manager.full_name}
                        </Text>
                        <Text style={styles.managerSelectMeta}>
                          {manager.email} · {manager.role.replace(/_/g, ' ')}
                        </Text>
                      </View>
                      {selected && (
                        <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })}

                {availableManagers.length === 0 && (
                  <Text style={styles.managerEmptyText}>
                    No active Team Leads or Project Managers are available.
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* ADDRESS */}

        <View style={styles.card}>
          {sectionHeader(
            'Address Information',
            'Update employee contact address.',
            'location-outline'
          )}

          {renderInput(
            'Address',
            'address',
            'Enter full address',
            { multiline: true }
          )}

          <View style={isDesktop ? styles.twoColumns : undefined}>
            <View style={isDesktop ? styles.column : undefined}>
              {renderInput('City', 'city', 'Enter city')}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput('State', 'state', 'Enter state')}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Postal Code',
                'postal_code',
                'Enter postal code',
                { keyboardType: 'numeric' }
              )}
            </View>
          </View>
        </View>

        {/* ADDITIONAL */}

        <View style={styles.card}>
          {sectionHeader(
            'Additional Information',
            'Maintain internal administrative notes.',
            'document-text-outline'
          )}

          {renderInput(
            'Notes',
            'notes',
            'Enter additional notes...',
            { multiline: true }
          )}
        </View>

        {/* ACTIONS */}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelText}>
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="save-outline"
                  size={18}
                  color={COLORS.white}
                />

                <Text style={styles.saveText}>
                  Save Changes
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    minWidth: 0,
  },

  scrollContent: {
    width: '100%',
    padding: 17,
    paddingBottom: 55,
  },

  desktopContent: {
    maxWidth: 1050,
    width: '100%',
    alignSelf: 'center',
    padding: 30,
  },

  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: COLORS.muted,
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 15,
  },

  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 9,
    marginTop: 20,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '800',
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 20,
  },

  backText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  breadcrumb: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 9,
  },

  heading: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '900',
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 23,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
    width: '100%',
    minWidth: 0,
    overflow: 'hidden',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 22,
    width: '100%',
    minWidth: 0,
  },

  sectionIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  sectionText: {
    flex: 1,
    minWidth: 0,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },

  sectionSubtitle: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.muted,
    marginTop: 4,
  },

  twoColumns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },

  column: {
    flexBasis: '47%',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },

  inputGroup: {
    marginBottom: 17,
    width: '100%',
    minWidth: 0,
  },

  label: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 9,
  },

  required: {
    color: COLORS.red,
  },

  inputWrapper: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFE',
    borderRadius: 9,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    minWidth: 0,
  },

  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    color: COLORS.text,
    paddingVertical: 12,
    outlineStyle: 'none',
  } as any,

  multilineWrapper: {
    minHeight: 95,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },

  multilineInput: {
    minHeight: 75,
    textAlignVertical: 'top',
  },

  disabledInput: {
    backgroundColor: '#F0F2F6',
  },

  inputError: {
    borderColor: COLORS.red,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 10,
    marginTop: 5,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: -5,
  },

  managerSelectList: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.white,
  },

  managerSelectOption: {
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  managerSelectOptionActive: {
    backgroundColor: '#EEF2FF',
  },

  managerSelectText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },

  managerSelectTextActive: {
    color: COLORS.primary,
  },

  managerSelectMeta: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  managerEmptyText: {
    color: COLORS.muted,
    fontSize: 11,
    padding: 12,
    lineHeight: 17,
  },

  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  optionButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },

  selectedOption: {
    backgroundColor: '#EEF2FF',
    borderColor: COLORS.primary,
  },

  optionText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },

  selectedOptionText: {
    color: COLORS.primary,
  },

  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 5,
    marginBottom: 25,
  },

  cancelButton: {
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },

  cancelText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  saveButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 10,
    minWidth: 165,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  saveText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

});