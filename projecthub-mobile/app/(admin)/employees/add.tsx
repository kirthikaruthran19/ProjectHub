import React, { useCallback, useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
  type KeyboardTypeOptions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import {
  employeeService,
  EmployeeCreateData,
} from '../../../services/employeeService';

import { designationService } from '../../../services/designationService';
import type { Designation } from '../../../types/designation';

import { useToast } from '../../../components/ToastProvider';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  background: '#F4F6FB',
  white: '#FFFFFF',
  primary: '#3157D5',
  navy: '#080F25',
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
// MAIN COMPONENT
// ======================================================

export default function AddEmployeeScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  // ====================================================
  // FORM STATE
  // ====================================================

  const [form, setForm] = useState<EmployeeCreateData>({
    username: '',
    password: '',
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

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [employeeCodePreview, setEmployeeCodePreview] = useState('Loading...');

  const [errors, setErrors] = useState<Record<string, string>>({});

  // ====================================================
  // DESIGNATION STATE
  // ====================================================

  const [designations, setDesignations] = useState<Designation[]>([]);
  const [designationLoading, setDesignationLoading] = useState(true);
  const [designationDropdownOpen, setDesignationDropdownOpen] =
    useState(false);

  // ====================================================
  // LOAD DESIGNATIONS
  // ====================================================

  const loadDesignations = useCallback(async () => {
    try {
      setDesignationLoading(true);

      const records = await designationService.getActiveDesignations();
      const activeDesignations = records.filter(
        item => item.status === 'ACTIVE'
      );

      setDesignations(activeDesignations);
    } catch (error: any) {
      console.error('Load designations error:', error);

      showToast(
        error?.message || 'Unable to load designations.',
        'error',
        5000
      );

      setDesignations([]);
    } finally {
      setDesignationLoading(false);
    }
  }, [showToast]);

  const loadNextEmployeeCode = useCallback(async () => {
    try {
      const nextCode = await employeeService.getNextEmployeeCode();
      setEmployeeCodePreview(nextCode);
    } catch (error) {
      console.error('Load next employee code error:', error);
      setEmployeeCodePreview('Generated automatically when saved');
    }
  }, []);


  useEffect(() => {
    loadDesignations();
    loadNextEmployeeCode();
  }, [loadDesignations, loadNextEmployeeCode]);

  // ====================================================
  // UPDATE FORM
  // ====================================================

  const updateField = (
    field: keyof EmployeeCreateData,
    value: any
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: '',
    }));
  };

  // ====================================================
  // SELECT DESIGNATION
  // ====================================================

  const selectDesignation = (designation: Designation) => {
    updateField('designation', Number(designation.id));
    setDesignationDropdownOpen(false);
  };

  const selectedDesignation = designations.find(
    item => Number(item.id) === Number(form.designation)
  );

  // ====================================================
  // VALIDATION
  // ====================================================

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!form.username.trim()) {
      newErrors.username = 'Username is required.';
    }

    if (!form.password.trim()) {
      newErrors.password = 'Temporary password is required.';
    } else if (form.password.length < 8) {
      newErrors.password =
        'Password must contain at least 8 characters.';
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

    if (!form.designation || Number(form.designation) <= 0) {
      newErrors.designation = 'Please select a designation.';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstError = Object.values(newErrors)[0];
      showToast(firstError, 'warning', 4500);
      return false;
    }

    return true;
  };

  // ====================================================
  // SUBMIT EMPLOYEE
  // ====================================================

  const handleSubmit = async () => {
    if (loading) return;

    if (!validateForm()) return;

    try {
      setLoading(true);

      const employeeData: EmployeeCreateData = {
        ...form,

        username: form.username.trim(),
        password: form.password,

        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),

        email: form.email.trim().toLowerCase(),

        // Employee code is generated and validated by the backend.
        employee_code: '',

        // Submit the selected designation primary key.
        designation: Number(form.designation),

        phone_number: form.phone_number?.trim() || '',

        joining_date: form.joining_date?.trim() || null,
        date_of_birth: form.date_of_birth?.trim() || null,

        alternate_phone: form.alternate_phone?.trim() || '',
        address: form.address?.trim() || '',
        city: form.city?.trim() || '',
        state: form.state?.trim() || '',
        postal_code: form.postal_code?.trim() || '',
        notes: form.notes?.trim() || '',
      };

      const createdEmployee =
        await employeeService.createEmployee(employeeData);

      setEmployeeCodePreview(createdEmployee.employee_code || employeeCodePreview);
      showToast(
        `Employee ${createdEmployee.employee_code || ''} created successfully.`,
        'success',
        4000
      );

      setTimeout(() => {
        router.replace('/(admin)/employees' as any);
      }, 900);

    } catch (error: any) {
      console.error('Create employee error:', error);

      const message =
        error?.message ||
        'Unable to create employee. Please try again.';

      showToast(message, 'error', 5500);

    } finally {
      setLoading(false);
    }
  };

  // ====================================================
  // FORM INPUT
  // ====================================================

  const renderInput = (
    label: string,
    field: keyof EmployeeCreateData,
    placeholder: string,
    options: {
      required?: boolean;
      keyboardType?: KeyboardTypeOptions;
      multiline?: boolean;
    } = {}
  ) => {
    const isPassword = field === 'password';

    return (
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
          ]}
        >
          <TextInput
            style={[
              styles.input,
              options.multiline && styles.multilineInput,
            ]}
            placeholder={placeholder}
            placeholderTextColor={COLORS.muted}
            value={String(form[field] ?? '')}
            onChangeText={value => updateField(field, value)}
            keyboardType={options.keyboardType || 'default'}
            multiline={options.multiline}
            secureTextEntry={isPassword && !showPassword}
            autoCapitalize={
              field === 'email' ? 'none' : 'sentences'
            }
            autoCorrect={!isPassword && field !== 'email'}
          />

          {isPassword && (
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.passwordToggle}
            >
              <Ionicons
                name={
                  showPassword
                    ? 'eye-off-outline'
                    : 'eye-outline'
                }
                size={20}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          )}
        </View>

        {!!errors[field] && (
          <Text style={styles.errorText}>
            {errors[field]}
          </Text>
        )}
      </View>
    );
  };

  // ====================================================
  // DESIGNATION DROPDOWN
  // ====================================================

  const renderDesignationDropdown = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>
        Designation
        <Text style={styles.required}> *</Text>
      </Text>

      <TouchableOpacity
        style={[
          styles.dropdownButton,
          errors.designation && styles.inputError,
          designationDropdownOpen && styles.dropdownButtonActive,
        ]}
        onPress={() => {
          if (!designationLoading && designations.length > 0) {
            setDesignationDropdownOpen(previous => !previous);
          }
        }}
        activeOpacity={0.75}
        disabled={designationLoading}
      >
        <Text
          style={[
            styles.dropdownText,
            !selectedDesignation && styles.dropdownPlaceholder,
          ]}
        >
          {designationLoading
            ? 'Loading designations...'
            : selectedDesignation?.name ||
              (designations.length === 0
                ? 'No designations available'
                : 'Select designation')}
        </Text>

        {designationLoading ? (
          <ActivityIndicator
            size="small"
            color={COLORS.primary}
          />
        ) : (
          <Ionicons
            name={
              designationDropdownOpen
                ? 'chevron-up'
                : 'chevron-down'
            }
            size={19}
            color={COLORS.muted}
          />
        )}
      </TouchableOpacity>

      {designationDropdownOpen && (
        <View style={styles.dropdownList}>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={styles.dropdownScroll}
          >
            {designations.map(item => {
              const selected =
                Number(form.designation) === Number(item.id);

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.dropdownItem,
                    selected && styles.dropdownItemSelected,
                  ]}
                  onPress={() => selectDesignation(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.dropdownItemContent}>
                    <Text
                      style={[
                        styles.dropdownItemText,
                        selected && styles.dropdownItemTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>

                    {!!item.code && (
                      <Text style={styles.dropdownItemCode}>
                        {item.code}
                      </Text>
                    )}
                  </View>

                  {selected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={19}
                      color={COLORS.primary}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {!!errors.designation && (
        <Text style={styles.errorText}>
          {errors.designation}
        </Text>
      )}

      {!designationLoading && designations.length === 0 && (
        <TouchableOpacity
          style={styles.retryButton}
          onPress={loadDesignations}
        >
          <Ionicons
            name="refresh-outline"
            size={15}
            color={COLORS.primary}
          />
          <Text style={styles.retryText}>
            Retry loading designations
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ====================================================
  // SELECT INPUT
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
              activeOpacity={0.75}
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

      <View style={styles.sectionTextContainer}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );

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

        <View style={styles.header}>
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
              Back to Employees
            </Text>
          </TouchableOpacity>

          <Text style={styles.breadcrumb}>
            ADMIN / EMPLOYEES / ADD EMPLOYEE
          </Text>

          <Text style={styles.heading}>
            Add New Employee
          </Text>

          <Text style={styles.subtitle}>
            Create an employee account and maintain employment information.
          </Text>
        </View>

        {/* ACCOUNT INFORMATION */}

        <View style={styles.formCard}>
          {sectionHeader(
            'Account Information',
            'Create login credentials for the employee.',
            'shield-checkmark-outline'
          )}

          <View style={isDesktop ? styles.twoColumns : undefined}>
            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Username',
                'username',
                'Enter username',
                { required: true }
              )}
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderInput(
                'Temporary Password',
                'password',
                'Enter temporary password',
                { required: true }
              )}
            </View>
          </View>

          <Text style={styles.helperText}>
            The employee should change the temporary password after their first login.
          </Text>
        </View>

        {/* PERSONAL INFORMATION */}

        <View style={styles.formCard}>
          {sectionHeader(
            'Personal Information',
            'Enter the employee’s basic details.',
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
                'Work Email',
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

        {/* EMPLOYMENT INFORMATION */}

        <View style={styles.formCard}>
          {sectionHeader(
            'Employment Information',
            'Configure employee identification and employment status.',
            'briefcase-outline'
          )}

          <View style={isDesktop ? styles.twoColumns : undefined}>
            <View style={isDesktop ? styles.column : undefined}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Employee ID</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="id-card-outline"
                    size={18}
                    color={COLORS.primary}
                    style={{ marginRight: 9 }}
                  />
                  <Text style={[styles.input, { paddingVertical: 14, fontWeight: '800' }]}>
                    {employeeCodePreview}
                  </Text>
                  <Ionicons
                    name="lock-closed-outline"
                    size={15}
                    color={COLORS.muted}
                  />
                </View>
                <Text style={styles.helperText}>
                  Automatically generated when the employee is created.
                </Text>
              </View>
            </View>

            <View style={isDesktop ? styles.column : undefined}>
              {renderDesignationDropdown()}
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
        </View>

        {/* ADDRESS INFORMATION */}

        <View style={styles.formCard}>
          {sectionHeader(
            'Address Information',
            'Enter the employee’s contact address.',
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

        {/* ADDITIONAL INFORMATION */}

        <View style={styles.formCard}>
          {sectionHeader(
            'Additional Information',
            'Add internal notes for administrative reference.',
            'document-text-outline'
          )}

          {renderInput(
            'Notes',
            'notes',
            'Enter additional notes...',
            { multiline: true }
          )}
        </View>

        {/* ACTION BUTTONS */}

        <View
          style={[
            styles.actions,
            width < 380 && styles.actionsSmall,
          ]}
        >
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={loading}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={loading || designationLoading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="person-add-outline"
                  size={18}
                  color={COLORS.white}
                />

                <Text style={styles.submitText}>
                  Create Employee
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
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 55,
    width: '100%',
    alignItems: 'stretch',
  },

  desktopContent: {
    maxWidth: 1050,
    alignSelf: 'center',
    paddingHorizontal: 35,
    paddingTop: 30,
  },

  header: {
    marginBottom: 24,
    width: '100%',
    minWidth: 0,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 22,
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
    letterSpacing: 1.3,
    marginBottom: 9,
  },

  heading: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '900',
    flexShrink: 1,
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 7,
    lineHeight: 20,
    flexShrink: 1,
  },

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 17,
    width: '100%',
    minWidth: 0,
    alignSelf: 'stretch',
    overflow: 'visible',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 23,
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

  sectionTextContainer: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
    flexShrink: 1,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    lineHeight: 17,
    flexShrink: 1,
  },

  twoColumns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    width: '100%',
    minWidth: 0,
  },

  column: {
    flexBasis: '47%',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },

  inputGroup: {
    marginBottom: 18,
    width: '100%',
    minWidth: 0,
  },

  label: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 9,
    flexShrink: 1,
  },

  required: {
    color: COLORS.red,
  },

  inputWrapper: {
    minHeight: 48,
    width: '100%',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFE',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    minWidth: 0,
  },

  input: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 12,
    outlineStyle: 'none',
  } as any,

  multilineWrapper: {
    minHeight: 90,
    alignItems: 'flex-start',
    paddingVertical: 12,
  },

  multilineInput: {
    minHeight: 65,
    textAlignVertical: 'top',
  },

  inputError: {
    borderColor: COLORS.red,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 10,
    marginTop: 5,
  },

  passwordToggle: {
    padding: 5,
    flexShrink: 0,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: -5,
    marginBottom: 5,
    flexShrink: 1,
  },

  // DESIGNATION DROPDOWN

  dropdownButton: {
    minHeight: 48,
    width: '100%',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFE',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  dropdownButtonActive: {
    borderColor: COLORS.primary,
  },

  dropdownText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
  },

  dropdownPlaceholder: {
    color: COLORS.muted,
  },

  dropdownList: {
    marginTop: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    zIndex: 20,
  },

  dropdownScroll: {
    maxHeight: 210,
  },

  dropdownItem: {
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  dropdownItemSelected: {
    backgroundColor: '#EEF2FF',
  },

  dropdownItemContent: {
    flex: 1,
    minWidth: 0,
  },

  dropdownItemText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  dropdownItemTextSelected: {
    color: COLORS.primary,
  },

  dropdownItemCode: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 9,
    alignSelf: 'flex-start',
  },

  retryText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '700',
  },

  // SELECT OPTIONS

  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
    width: '100%',
  },

  optionButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    maxWidth: '100%',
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

  // ACTION BUTTONS

  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 5,
    marginBottom: 25,
    width: '100%',
  },

  actionsSmall: {
    justifyContent: 'flex-start',
    alignItems: 'stretch',
  },

  cancelButton: {
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  submitButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minWidth: 175,
    flexShrink: 1,
  },

  submitText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
});