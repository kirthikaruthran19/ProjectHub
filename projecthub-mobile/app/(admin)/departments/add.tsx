import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import departmentService from '../../../services/departmentService';

import employeeService, {
  ReportingManager,
} from '../../../services/employeeService';

import { useToast } from '../../../components/ToastProvider';

// ==========================================================
// THEME
// ==========================================================

const COLORS = {
  background: '#F5F8FF',
  white: '#FFFFFF',
  navy: '#142B4A',
  text: '#263B57',
  muted: '#8291A5',
  primary: '#3157D5',
  primaryLight: '#EAF0FF',
  border: '#E5EBF4',
  green: '#15966B',
  greenLight: '#E8F7F0',
  red: '#DC4655',
};

// ==========================================================
// SCREEN
// ==========================================================

export default function AddDepartmentScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  // Form fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Department Head
  const [managers, setManagers] = useState<ReportingManager[]>([]);
  const [selectedManager, setSelectedManager] =
    useState<ReportingManager | null>(null);

  const [managerModalVisible, setManagerModalVisible] =
    useState(false);

  const [loadingManagers, setLoadingManagers] = useState(false);

  // UI states
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ========================================================
  // FETCH AVAILABLE MANAGERS
  // ========================================================

  const fetchManagers = useCallback(async () => {
    try {
      setLoadingManagers(true);

      const response = await employeeService.getAvailableManagers();

      setManagers(response || []);
    } catch (error) {
      console.error('Manager loading error:', error);

      showToast(
        'Unable to load available department heads.',
        'error'
      );
    } finally {
      setLoadingManagers(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchManagers();
  }, [fetchManagers]);

  // ========================================================
  // VALIDATION
  // ========================================================

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Department name is required.';
    } else if (name.trim().length < 2) {
      newErrors.name =
        'Department name must contain at least 2 characters.';
    }

    if (!code.trim()) {
      newErrors.code = 'Department code is required.';
    } else if (!/^[A-Za-z0-9_-]+$/.test(code.trim())) {
      newErrors.code =
        'Use only letters, numbers, hyphens or underscores.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ========================================================
  // SAVE DEPARTMENT
  // ========================================================

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);

      await departmentService.createDepartment({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim(),
        department_head: selectedManager?.id ?? null,
        status: isActive ? 'ACTIVE' : 'INACTIVE',
      });

      showToast(
        'Department created successfully.',
        'success'
      );

      router.back();

    } catch (error: any) {
      console.error('Create department error:', error);

      const backendErrors: Record<string, string> = {};

      if (error && typeof error === 'object') {
        Object.keys(error).forEach(key => {
          const value = error[key];

          if (Array.isArray(value)) {
            backendErrors[key] = value.join(' ');
          } else if (typeof value === 'string') {
            backendErrors[key] = value;
          }
        });
      }

      if (Object.keys(backendErrors).length > 0) {
        setErrors(previous => ({
          ...previous,
          ...backendErrors,
        }));

        showToast(
          'Please check the entered department details.',
          'error'
        );
      } else {
        showToast(
          'Unable to create department. Please try again.',
          'error'
        );
      }

    } finally {
      setSaving(false);
    }
  };

  // ========================================================
  // REUSABLE INPUT FIELD
  // ========================================================

  const renderInput = ({
    label,
    placeholder,
    value,
    onChangeText,
    error,
    multiline = false,
    maxLength,
    autoCapitalize = 'sentences',
  }: {
    label: string;
    placeholder: string;
    value: string;
    onChangeText: (value: string) => void;
    error?: string;
    multiline?: boolean;
    maxLength?: number;
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  }) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>
        {label}
        <Text style={styles.required}> *</Text>
      </Text>

      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
          error ? styles.inputError : null,
        ]}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        textAlignVertical={multiline ? 'top' : 'center'}
        editable={!saving}
      />

      {error ? (
        <Text style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );

  // ========================================================
  // MAIN UI
  // ========================================================

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >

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

            <View style={styles.headerText}>
              <Text style={styles.pageTitle}>
                Add Department
              </Text>

              <Text style={styles.pageSubtitle}>
                Create a new organizational department
              </Text>
            </View>
          </View>

          {/* FORM CARD */}

          <View style={styles.formCard}>

            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name="business-outline"
                  size={21}
                  color={COLORS.primary}
                />
              </View>

              <View>
                <Text style={styles.sectionTitle}>
                  Department Information
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Enter the department details below
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* DEPARTMENT NAME */}

            {renderInput({
              label: 'Department Name',
              placeholder: 'e.g. Software Development',
              value: name,
              onChangeText: value => {
                setName(value);

                setErrors(previous => ({
                  ...previous,
                  name: '',
                }));
              },
              error: errors.name,
              maxLength: 150,
            })}

            {/* DEPARTMENT CODE */}

            {renderInput({
              label: 'Department Code',
              placeholder: 'e.g. DEV',
              value: code,
              onChangeText: value => {
                setCode(value.toUpperCase());

                setErrors(previous => ({
                  ...previous,
                  code: '',
                }));
              },
              error: errors.code,
              maxLength: 30,
              autoCapitalize: 'characters',
            })}

            <Text style={styles.helperText}>
              Use a unique short code to identify this department.
            </Text>

            {/* DESCRIPTION */}

            {renderInput({
              label: 'Description',
              placeholder: 'Enter department description...',
              value: description,
              onChangeText: setDescription,
              multiline: true,
              maxLength: 1000,
            })}

            {/* DEPARTMENT HEAD */}

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Department Head
              </Text>

              <Pressable
                style={styles.managerSelector}
                onPress={() => setManagerModalVisible(true)}
                disabled={saving}
              >
                <Ionicons
                  name="person-circle-outline"
                  size={22}
                  color={COLORS.primary}
                />

                <Text
                  style={[
                    styles.managerSelectorText,
                    !selectedManager && styles.managerPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {selectedManager
                    ? selectedManager.full_name ||
                      selectedManager.username
                    : 'Select Department Head'}
                </Text>

                <Ionicons
                  name="chevron-down"
                  size={19}
                  color={COLORS.muted}
                />
              </Pressable>

              {selectedManager && (
                <Pressable
                  style={styles.removeManagerButton}
                  onPress={() => setSelectedManager(null)}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={15}
                    color={COLORS.red}
                  />

                  <Text style={styles.removeManagerText}>
                    Remove selection
                  </Text>
                </Pressable>
              )}

              <Text style={styles.managerHelperText}>
                Assign an active Admin, Team Lead or Project Lead.
              </Text>
            </View>

            {/* DEPARTMENT STATUS */}

            <View style={styles.statusSection}>
              <View style={styles.statusInformation}>
                <View style={styles.statusTitleRow}>
                  <Ionicons
                    name="toggle-outline"
                    size={20}
                    color={COLORS.primary}
                  />

                  <Text style={styles.statusTitle}>
                    Department Status
                  </Text>
                </View>

                <Text style={styles.statusDescription}>
                  {isActive
                    ? 'This department will be active.'
                    : 'This department will be inactive.'}
                </Text>
              </View>

              <View style={styles.statusControl}>
                <Text
                  style={[
                    styles.statusLabel,
                    {
                      color: isActive
                        ? COLORS.green
                        : COLORS.muted,
                    },
                  ]}
                >
                  {isActive ? 'Active' : 'Inactive'}
                </Text>

                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  disabled={saving}
                  trackColor={{
                    false: '#D5DDE8',
                    true: '#A7DCC8',
                  }}
                  thumbColor={
                    isActive ? COLORS.green : '#FFFFFF'
                  }
                />
              </View>
            </View>

          </View>

          {/* ACTION BUTTONS */}

          <View style={styles.buttonContainer}>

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
                styles.saveButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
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

                  <Text style={styles.saveButtonText}>
                    Create Department
                  </Text>
                </>
              )}
            </Pressable>

          </View>

          <View style={styles.bottomSpace} />

        </ScrollView>
      </KeyboardAvoidingView>

      {/* DEPARTMENT HEAD MODAL */}

      <Modal
        visible={managerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setManagerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.managerModal}>

            <View style={styles.managerModalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Select Department Head
                </Text>

                <Text style={styles.modalSubtitle}>
                  Choose an available manager
                </Text>
              </View>

              <Pressable
                style={styles.modalCloseButton}
                onPress={() => setManagerModalVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={COLORS.navy}
                />
              </Pressable>
            </View>

            <View style={styles.modalDivider} />

            {loadingManagers ? (
              <View style={styles.managerLoading}>
                <ActivityIndicator
                  size="large"
                  color={COLORS.primary}
                />

                <Text style={styles.loadingText}>
                  Loading available managers...
                </Text>
              </View>
            ) : managers.length === 0 ? (
              <View style={styles.emptyManagerContainer}>
                <Ionicons
                  name="people-outline"
                  size={38}
                  color={COLORS.muted}
                />

                <Text style={styles.emptyManagerTitle}>
                  No Managers Available
                </Text>

                <Text style={styles.emptyManagerText}>
                  No eligible managers were returned by the server.
                </Text>

                <Pressable
                  style={styles.retryButton}
                  onPress={fetchManagers}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={16}
                    color={COLORS.white}
                  />

                  <Text style={styles.retryButtonText}>
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                style={styles.managerList}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {managers.map(manager => {
                  const isSelected =
                    selectedManager?.id === manager.id;

                  return (
                    <Pressable
                      key={manager.id}
                      style={[
                        styles.managerItem,
                        isSelected && styles.managerItemSelected,
                      ]}
                      onPress={() => {
                        setSelectedManager(manager);
                        setManagerModalVisible(false);
                      }}
                    >
                      <View style={styles.managerAvatar}>
                        <Ionicons
                          name="person-outline"
                          size={19}
                          color={COLORS.primary}
                        />
                      </View>

                      <View style={styles.managerDetails}>
                        <Text style={styles.managerName}>
                          {manager.full_name || manager.username}
                        </Text>

                        <Text style={styles.managerEmail}>
                          {manager.email}
                        </Text>

                        <Text style={styles.managerRole}>
                          {manager.role.replace(/_/g, ' ')}
                        </Text>
                      </View>

                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={COLORS.primary}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <Pressable
              style={styles.clearManagerButton}
              onPress={() => {
                setSelectedManager(null);
                setManagerModalVisible(false);
              }}
            >
              <Ionicons
                name="person-remove-outline"
                size={17}
                color={COLORS.red}
              />

              <Text style={styles.clearManagerText}>
                Continue Without Department Head
              </Text>
            </Pressable>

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

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 22,
    gap: 13,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  formCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 17,
    padding: 20,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      web: {
        boxShadow: '0px 3px 12px rgba(25, 48, 85, 0.05)',
      },
      default: {
        elevation: 2,
      },
    }),
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },

  fieldContainer: {
    marginBottom: 17,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 9,
  },

  required: {
    color: COLORS.red,
  },

  input: {
    height: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 13,
    color: COLORS.navy,
    backgroundColor: COLORS.white,
    outlineStyle: 'none',
  } as any,

  multilineInput: {
    height: 110,
    paddingTop: 13,
  },

  inputError: {
    borderColor: COLORS.red,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 11,
    marginTop: 6,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: -10,
    marginBottom: 17,
  },

  // DEPARTMENT HEAD SELECTOR

  managerSelector: {
    minHeight: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
  },

  managerSelectorText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 13,
  },

  managerPlaceholder: {
    color: COLORS.muted,
  },

  removeManagerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-end',
    marginTop: 8,
  },

  removeManagerText: {
    fontSize: 11,
    color: COLORS.red,
    fontWeight: '600',
  },

  managerHelperText: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 8,
  },

  // STATUS

  statusSection: {
    backgroundColor: '#F8FAFE',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 15,
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  statusInformation: {
    flex: 1,
  },

  statusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  statusTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },

  statusDescription: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 6,
    lineHeight: 17,
  },

  statusControl: {
    alignItems: 'center',
    gap: 4,
  },

  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
  },

  // ACTION BUTTONS

  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 17,
    marginTop: 22,
  },

  cancelButton: {
    flex: 1,
    height: 49,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  saveButton: {
    flex: 1.6,
    height: 49,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  disabledButton: {
    opacity: 0.7,
  },

  saveButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  bottomSpace: {
    height: 25,
  },

  // MANAGER MODAL

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 25, 45, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  managerModal: {
    width: '100%',
    maxWidth: 450,
    maxHeight: '78%',
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 20,
  },

  managerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },

  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },

  modalSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  modalCloseButton: {
    width: 35,
    height: 35,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 10,
  },

  managerLoading: {
    paddingVertical: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 12,
    color: COLORS.muted,
  },

  emptyManagerContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 15,
  },

  emptyManagerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 12,
  },

  emptyManagerText: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 18,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
    marginTop: 17,
  },

  retryButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  managerList: {
    flexGrow: 0,
  },

  managerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
    borderRadius: 10,
  },

  managerItemSelected: {
    backgroundColor: COLORS.primaryLight,
  },

  managerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  managerDetails: {
    flex: 1,
  },

  managerName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },

  managerEmail: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  managerRole: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 4,
  },

  clearManagerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  clearManagerText: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: '700',
  },

});