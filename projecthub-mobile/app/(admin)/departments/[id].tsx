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
import { useLocalSearchParams, useRouter } from 'expo-router';

import departmentService from '../../../services/departmentService';

import employeeService, {
  ReportingManager,
} from '../../../services/employeeService';

import { Department } from '../../../types/department';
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

export default function DepartmentDetailsScreen() {
  const router = useRouter();

  const { id, mode } = useLocalSearchParams<{
    id: string;
    mode?: string;
  }>();

  const { showToast } = useToast();

  const isEditMode = mode === 'edit';

  const [department, setDepartment] = useState<Department | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Department Head
  const [managers, setManagers] = useState<ReportingManager[]>([]);
  const [selectedManager, setSelectedManager] =
    useState<ReportingManager | null>(null);

  const [managerModalVisible, setManagerModalVisible] = useState(false);
  const [loadingManagers, setLoadingManagers] = useState(false);

  // UI states
  const [loading, setLoading] = useState(true);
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
        'Unable to load available managers.',
        'error'
      );
    } finally {
      setLoadingManagers(false);
    }
  }, [showToast]);

  // ========================================================
  // FETCH DEPARTMENT
  // ========================================================

  const fetchDepartment = useCallback(async () => {
    if (!id || !/^\d+$/.test(id)) {
      setLoading(false);

      showToast('Invalid department ID.', 'error');
      return;
    }

    try {
      setLoading(true);

      const response = await departmentService.getDepartment(
        Number(id)
      );

      setDepartment(response);

      setName(response.name || '');
      setCode(response.code || '');
      setDescription(response.description || '');
      setIsActive(response.status === 'ACTIVE');

      // Resolve the selected department head
      if (response.department_head) {
        try {
          const availableManagers =
            await employeeService.getAvailableManagers();

          setManagers(availableManagers || []);

          const assignedManager = availableManagers.find(
            manager => manager.id === response.department_head
          );

          setSelectedManager(assignedManager || null);

        } catch (managerError) {
          console.error(
            'Department head loading error:',
            managerError
          );
        }
      } else {
        setSelectedManager(null);
      }

    } catch (error) {
      console.error('Department details error:', error);

      showToast(
        'Unable to load department details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    fetchDepartment();
  }, [fetchDepartment]);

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
  // UPDATE DEPARTMENT
  // ========================================================

  const handleUpdate = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);

      const updated = await departmentService.updateDepartment(
        Number(id),
        {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          department_head: selectedManager?.id ?? null,
          status: isActive ? 'ACTIVE' : 'INACTIVE',
        }
      );

      setDepartment(updated);

      showToast(
        'Department updated successfully.',
        'success'
      );

      router.back();

    } catch (error: any) {
      console.error('Department update error:', error);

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
          'Please check the department details.',
          'error'
        );
      } else {
        showToast(
          'Unable to update department.',
          'error'
        );
      }

    } finally {
      setSaving(false);
    }
  };

  // ========================================================
  // INPUT FIELD
  // ========================================================

  const renderInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    error,
    multiline = false,
    editable = true,
    autoCapitalize = 'sentences',
  }: {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    placeholder: string;
    error?: string;
    multiline?: boolean;
    editable?: boolean;
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  }) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
          error && styles.inputError,
          !editable && styles.readOnlyInput,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        multiline={multiline}
        editable={editable && !saving}
        autoCapitalize={autoCapitalize}
        textAlignVertical={multiline ? 'top' : 'center'}
      />

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );

  // ========================================================
  // LOADING
  // ========================================================

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />

        <Text style={styles.loadingText}>
          Loading department details...
        </Text>
      </SafeAreaView>
    );
  }

  // ========================================================
  // NOT FOUND
  // ========================================================

  if (!department) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFoundContainer}>
          <Ionicons
            name="business-outline"
            size={45}
            color={COLORS.muted}
          />

          <Text style={styles.notFoundTitle}>
            Department Not Found
          </Text>

          <Text style={styles.notFoundDescription}>
            The requested department could not be loaded.
          </Text>

          <Pressable
            style={styles.backAction}
            onPress={() => router.back()}
          >
            <Text style={styles.backActionText}>
              Go Back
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
                {isEditMode
                  ? 'Edit Department'
                  : 'Department Details'}
              </Text>

              <Text style={styles.pageSubtitle}>
                {department.name}
              </Text>
            </View>

            {!isEditMode && (
              <Pressable
                style={styles.headerEditButton}
                onPress={() => {
                  fetchManagers();
                  router.setParams({ mode: 'edit' });
                }}
              >
                <Ionicons
                  name="create-outline"
                  size={18}
                  color={COLORS.primary}
                />

                <Text style={styles.headerEditText}>
                  Edit
                </Text>
              </Pressable>
            )}
          </View>

          {/* OVERVIEW */}

          <View style={styles.overviewCard}>
            <View style={styles.overviewIcon}>
              <Ionicons
                name="business-outline"
                size={30}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.overviewName}>
              {department.name}
            </Text>

            <Text style={styles.overviewCode}>
              {department.code}
            </Text>

            <View
              style={[
                styles.statusBadge,
                department.status === 'ACTIVE'
                  ? styles.activeBadge
                  : styles.inactiveBadge,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      department.status === 'ACTIVE'
                        ? COLORS.green
                        : COLORS.red,
                  },
                ]}
              />

              <Text
                style={[
                  styles.statusText,
                  {
                    color:
                      department.status === 'ACTIVE'
                        ? COLORS.green
                        : COLORS.red,
                  },
                ]}
              >
                {department.status}
              </Text>
            </View>
          </View>

          {/* DEPARTMENT FORM */}

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Department Information
              </Text>

              <Text style={styles.sectionSubtitle}>
                {isEditMode
                  ? 'Update department information.'
                  : 'Department profile information.'}
              </Text>
            </View>

            <View style={styles.divider} />

            {renderInput({
              label: 'Department Name',
              value: name,
              onChangeText: value => {
                setName(value);
                setErrors(previous => ({
                  ...previous,
                  name: '',
                }));
              },
              placeholder: 'Enter department name',
              error: errors.name,
              editable: isEditMode,
            })}

            {renderInput({
              label: 'Department Code',
              value: code,
              onChangeText: value => {
                setCode(value.toUpperCase());
                setErrors(previous => ({
                  ...previous,
                  code: '',
                }));
              },
              placeholder: 'Enter department code',
              error: errors.code,
              editable: isEditMode,
              autoCapitalize: 'characters',
            })}

            {renderInput({
              label: 'Description',
              value: description,
              onChangeText: setDescription,
              placeholder: 'Enter description',
              multiline: true,
              editable: isEditMode,
            })}

            {/* DEPARTMENT HEAD */}

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Department Head
              </Text>

              {isEditMode ? (
                <>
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
                </>
              ) : (
                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons
                      name="person-outline"
                      size={19}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.detailContent}>
                    <Text style={styles.detailValue}>
                      {department.department_head_name ||
                        selectedManager?.full_name ||
                        'Not assigned'}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* EMPLOYEE COUNT */}

            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons
                  name="people-outline"
                  size={19}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>
                  Total Employees
                </Text>

                <Text style={styles.detailValue}>
                  {department.employee_count ?? 0}
                </Text>
              </View>
            </View>

            {/* STATUS */}

            <View style={styles.statusSection}>
              <View style={{ flex: 1 }}>
                <Text style={styles.statusHeading}>
                  Department Status
                </Text>

                <Text style={styles.statusDescription}>
                  {isActive
                    ? 'Department is currently active.'
                    : 'Department is currently inactive.'}
                </Text>
              </View>

              <View style={styles.statusControl}>
                <Text
                  style={{
                    color: isActive
                      ? COLORS.green
                      : COLORS.muted,
                    fontSize: 11,
                    fontWeight: '700',
                  }}
                >
                  {isActive ? 'Active' : 'Inactive'}
                </Text>

                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  disabled={!isEditMode || saving}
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

            {/* DATES */}

            <View style={styles.dateSection}>
              <Text style={styles.dateLabel}>Created</Text>

              <Text style={styles.dateValue}>
                {new Date(
                  department.created_at
                ).toLocaleDateString()}
              </Text>
            </View>

            <View style={styles.dateSection}>
              <Text style={styles.dateLabel}>Last Updated</Text>

              <Text style={styles.dateValue}>
                {new Date(
                  department.updated_at
                ).toLocaleDateString()}
              </Text>
            </View>
          </View>

          {/* SAVE / CANCEL */}

          {isEditMode && (
            <View style={styles.buttonContainer}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setName(department.name);
                  setCode(department.code);
                  setDescription(department.description || '');
                  setIsActive(department.status === 'ACTIVE');

                  setErrors({});

                  router.setParams({ mode: '' });
                }}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={styles.saveButton}
                onPress={handleUpdate}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={19}
                      color={COLORS.white}
                    />

                    <Text style={styles.saveButtonText}>
                      Save Changes
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          )}

          <View style={{ height: 30 }} />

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
                  Loading managers...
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
                  <Text style={styles.retryButtonText}>
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                style={styles.managerList}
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
                Remove Department Head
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

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 13,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    gap: 12,
  },

  backButton: {
    width: 42,
    height: 42,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  headerEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
  },

  headerEditText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '700',
  },

  overviewCard: {
    marginHorizontal: 17,
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    paddingVertical: 25,
  },

  overviewIcon: {
    width: 65,
    height: 65,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  overviewName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
  },

  overviewCode: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 14,
  },

  activeBadge: {
    backgroundColor: COLORS.greenLight,
  },

  inactiveBadge: {
    backgroundColor: '#FFF0F1',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  formCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 17,
    marginTop: 17,
    padding: 20,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  sectionHeader: {
    marginBottom: 5,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },

  fieldContainer: {
    marginBottom: 17,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },

  input: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    color: COLORS.navy,
    fontSize: 13,
    backgroundColor: COLORS.white,
    outlineStyle: 'none',
  } as any,

  multilineInput: {
    height: 95,
    paddingTop: 12,
  },

  inputError: {
    borderColor: COLORS.red,
  },

  readOnlyInput: {
    backgroundColor: '#F8FAFE',
    color: COLORS.text,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 11,
    marginTop: 5,
  },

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

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  detailIcon: {
    width: 38,
    height: 38,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  detailContent: {
    flex: 1,
  },

  detailLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },

  detailValue: {
    fontSize: 13,
    color: COLORS.navy,
    fontWeight: '700',
    marginTop: 4,
  },

  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFE',
    borderRadius: 11,
    padding: 14,
    marginTop: 15,
    gap: 10,
  },

  statusHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },

  statusDescription: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  statusControl: {
    alignItems: 'center',
    gap: 3,
  },

  dateSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 15,
    marginTop: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  dateLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },

  dateValue: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },

  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 17,
    marginTop: 20,
  },

  cancelButton: {
    flex: 1,
    height: 49,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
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
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  saveButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  notFoundTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 15,
  },

  notFoundDescription: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },

  backAction: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },

  backActionText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  // MODAL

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
  },

  emptyManagerContainer: {
    alignItems: 'center',
    paddingVertical: 30,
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
  },

  retryButton: {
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