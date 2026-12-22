import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { apiRequest } from '../../../services/api';
import designationService from '../../../services/designationService';

import {
  Designation,
  DesignationDepartment,
  DesignationStatus,
} from '../../../types/designation';

import { useToast } from '../../../components/ToastProvider';

// ==========================================================
// THEME
// ==========================================================

const COLORS = {
  background: '#F4F6FB',
  white: '#FFFFFF',
  navy: '#172B4D',
  text: '#263B57',
  muted: '#8290A5',
  primary: '#3157D5',
  primaryLight: '#EAF0FF',
  border: '#E4EAF3',
  green: '#15966B',
  greenLight: '#E8F7F0',
  red: '#D94A55',
};

// ==========================================================
// SCREEN
// ==========================================================

export default function EditDesignationScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const { id } = useLocalSearchParams<{ id: string }>();

  const designationId = Number(id);

  // --------------------------------------------------------
  // FORM STATES
  // --------------------------------------------------------

  const [designation, setDesignation] =
    useState<Designation | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');

  const [department, setDepartment] =
    useState<DesignationDepartment | null>(null);

  const [status, setStatus] =
    useState<DesignationStatus>('ACTIVE');

  // --------------------------------------------------------
  // DEPARTMENTS
  // --------------------------------------------------------

  const [departments, setDepartments] =
    useState<DesignationDepartment[]>([]);

  const [showDepartmentModal, setShowDepartmentModal] =
    useState(false);

  // --------------------------------------------------------
  // SCREEN STATES
  // --------------------------------------------------------

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [errors, setErrors] =
    useState<Record<string, string>>({});

  // ========================================================
  // LOAD DESIGNATION AND DEPARTMENTS
  // ========================================================

  const loadData = useCallback(async () => {
    if (!Number.isInteger(designationId) || designationId <= 0) {
      showToast('Invalid designation ID.', 'error');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const [designationResponse, departmentResponse] =
        await Promise.all([
          designationService.getDesignation(designationId),

          apiRequest<
            DesignationDepartment[] |
            { results: DesignationDepartment[] }
          >('/departments/', 'GET'),
        ]);

      const departmentRecords = Array.isArray(departmentResponse)
        ? departmentResponse
        : departmentResponse.results || [];

      setDesignation(designationResponse);

      setName(designationResponse.name || '');
      setCode(designationResponse.code || '');
      setDescription(designationResponse.description || '');
      setStatus(designationResponse.status);

      setDepartments(
        departmentRecords.filter(
          item =>
            item.status === 'ACTIVE' ||
            item.id === designationResponse.department
        )
      );

      const selectedDepartment = departmentRecords.find(
        item => item.id === designationResponse.department
      );

      setDepartment(selectedDepartment || null);

    } catch (error: any) {
      console.error('Edit designation loading error:', error);

      showToast(
        error?.message || 'Unable to load designation details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [designationId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ========================================================
  // VALIDATION
  // ========================================================

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Designation name is required.';
    }

    if (!code.trim()) {
      newErrors.code = 'Designation code is required.';
    } else if (!/^[A-Za-z0-9_-]+$/.test(code.trim())) {
      newErrors.code =
        'Use only letters, numbers, hyphens and underscores.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ========================================================
  // UPDATE DESIGNATION
  // ========================================================

  const handleUpdate = async () => {
    if (!designation || saving) return;

    if (!validateForm()) {
      showToast(
        'Please correct the highlighted fields.',
        'warning'
      );
      return;
    }

    try {
      setSaving(true);

      await designationService.updateDesignation(
        designation.id,
        {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          department: department?.id ?? null,
          description: description.trim(),
          status,
        }
      );

      showToast(
        'Designation updated successfully.',
        'success'
      );

      router.back();

    } catch (error: any) {
      console.error('Update designation error:', error);

      showToast(
        error?.message || 'Unable to update designation.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================================
  // INPUT FIELD
  // ========================================================

  const renderInput = (
    label: string,
    value: string,
    onChangeText: (value: string) => void,
    placeholder: string,
    error?: string,
    multiline = false
  ) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          error ? styles.inputError : null,
        ]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        editable={!saving}
        autoCapitalize="none"
      />

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );

  // ========================================================
  // LOADING SCREEN
  // ========================================================

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.loadingText}>
            Loading designation details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!designation) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={42}
            color={COLORS.red}
          />

          <Text style={styles.loadingText}>
            Designation details could not be loaded.
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={loadData}
          >
            <Text style={styles.retryButtonText}>
              Try Again
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ========================================================
  // MAIN UI
  // ========================================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>

        {/* HEADER */}

        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Ionicons
              name="arrow-back"
              size={21}
              color={COLORS.navy}
            />
          </Pressable>

          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>
              Edit Designation
            </Text>

            <Text style={styles.headerSubtitle}>
              Update designation information
            </Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >

          {/* FORM CARD */}

          <View style={styles.formCard}>

            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name="briefcase-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </View>

              <View>
                <Text style={styles.sectionTitle}>
                  Designation Information
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Update the designation details below.
                </Text>
              </View>
            </View>

            {/* NAME */}

            {renderInput(
              'Designation Name *',
              name,
              setName,
              'Enter designation name',
              errors.name
            )}

            {/* CODE */}

            {renderInput(
              'Designation Code *',
              code,
              value => setCode(value.toUpperCase()),
              'Enter designation code',
              errors.code
            )}

            {/* DEPARTMENT */}

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Department
              </Text>

              <Pressable
                style={styles.dropdown}
                onPress={() => setShowDepartmentModal(true)}
                disabled={saving}
              >
                <View style={styles.dropdownContent}>
                  <Ionicons
                    name="business-outline"
                    size={19}
                    color={COLORS.muted}
                  />

                  <Text
                    style={[
                      styles.dropdownText,
                      !department && styles.placeholderText,
                    ]}
                  >
                    {department
                      ? department.name
                      : 'Select department'}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-down"
                  size={19}
                  color={COLORS.muted}
                />
              </Pressable>

              <Text style={styles.helperText}>
                Department selection is optional.
              </Text>
            </View>

            {/* DESCRIPTION */}

            {renderInput(
              'Description',
              description,
              setDescription,
              'Enter designation responsibilities...',
              undefined,
              true
            )}

            {/* STATUS */}

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Status</Text>

              <View style={styles.statusContainer}>
                {(['ACTIVE', 'INACTIVE'] as DesignationStatus[]).map(
                  item => {
                    const selected = status === item;
                    const active = item === 'ACTIVE';

                    return (
                      <Pressable
                        key={item}
                        onPress={() => setStatus(item)}
                        disabled={saving}
                        style={[
                          styles.statusOption,
                          selected && {
                            backgroundColor: active
                              ? COLORS.greenLight
                              : '#FFF0F1',
                            borderColor: active
                              ? COLORS.green
                              : COLORS.red,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            active
                              ? 'checkmark-circle-outline'
                              : 'close-circle-outline'
                          }
                          size={18}
                          color={
                            active ? COLORS.green : COLORS.red
                          }
                        />

                        <Text
                          style={[
                            styles.statusOptionText,
                            {
                              color: active
                                ? COLORS.green
                                : COLORS.red,
                            },
                          ]}
                        >
                          {item}
                        </Text>
                      </Pressable>
                    );
                  }
                )}
              </View>
            </View>

          </View>

          {/* ACTION BUTTONS */}

          <View style={styles.actions}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => router.back()}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.submitButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleUpdate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator
                  color={COLORS.white}
                  size="small"
                />
              ) : (
                <>
                  <Ionicons
                    name="save-outline"
                    size={19}
                    color={COLORS.white}
                  />

                  <Text style={styles.submitButtonText}>
                    Save Changes
                  </Text>
                </>
              )}
            </Pressable>
          </View>

        </ScrollView>
      </View>

      {/* DEPARTMENT MODAL */}

      <Modal
        visible={showDepartmentModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDepartmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowDepartmentModal(false)}
          />

          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select Department
              </Text>

              <Pressable
                onPress={() => setShowDepartmentModal(false)}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color={COLORS.muted}
                />
              </Pressable>
            </View>

            <ScrollView style={styles.departmentList}>
              <Pressable
                style={styles.departmentOption}
                onPress={() => {
                  setDepartment(null);
                  setShowDepartmentModal(false);
                }}
              >
                <Text style={styles.departmentName}>
                  No Department
                </Text>

                {!department && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={COLORS.primary}
                  />
                )}
              </Pressable>

              {departments.map(item => (
                <Pressable
                  key={item.id}
                  style={styles.departmentOption}
                  onPress={() => {
                    setDepartment(item);
                    setShowDepartmentModal(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.departmentName}>
                      {item.name}
                    </Text>

                    <Text style={styles.departmentCode}>
                      {item.code}
                    </Text>
                  </View>

                  {department?.id === item.id && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={COLORS.primary}
                    />
                  )}
                </Pressable>
              ))}

              {!departments.length && (
                <Text style={styles.noDepartments}>
                  No departments available.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// ==========================================================
// STYLES
// ==========================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 13,
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  scrollContent: {
    paddingBottom: 35,
  },

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },

  sectionIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  fieldContainer: {
    marginBottom: 20,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 9,
  },

  input: {
    height: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    color: COLORS.text,
    backgroundColor: COLORS.white,
    fontSize: 14,
  },

  inputError: {
    borderColor: COLORS.red,
  },

  multilineInput: {
    height: 105,
    paddingTop: 13,
  },

  errorText: {
    fontSize: 11,
    color: COLORS.red,
    marginTop: 6,
  },

  helperText: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 7,
  },

  dropdown: {
    height: 50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  dropdownContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },

  dropdownText: {
    fontSize: 14,
    color: COLORS.text,
  },

  placeholderText: {
    color: COLORS.muted,
  },

  statusContainer: {
    flexDirection: 'row',
    gap: 12,
  },

  statusOption: {
    flex: 1,
    height: 45,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
  },

  statusOptionText: {
    fontSize: 12,
    fontWeight: '700',
  },

  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },

  cancelButton: {
    paddingHorizontal: 22,
    height: 49,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  submitButton: {
    flex: 1,
    height: 49,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  disabledButton: {
    opacity: 0.65,
  },

  submitButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 14,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 18,
  },

  retryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },

  modalBackdrop: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  backgroundColor: 'rgba(16, 32, 55, 0.45)',
},
  modalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '75%',
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 19,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },

  departmentList: {
    maxHeight: 420,
  },

  departmentOption: {
    minHeight: 58,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },

  departmentName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },

  departmentCode: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  noDepartments: {
    textAlign: 'center',
    color: COLORS.muted,
    paddingVertical: 25,
    fontSize: 13,
  },
});