import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import {
  ArrowLeft,
  Building2,
  Check,
  ChevronDown,
  Layers,
  Save,
  Users,
  X,
} from 'lucide-react-native';

import { apiRequest } from '../../../services/api';
import { createTeam } from '../../../services/teamService';
import { TeamPayload } from '../../../types/team';
import { useToast } from '../../../components/ToastProvider';

interface Department {
  id: number;
  name: string;
  code: string;
  status: string;
}

type DepartmentResponse = Department[] | {
  results?: Department[];
};

export default function AddTeamScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [teamCode, setTeamCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [description, setDescription] = useState('');

  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [teamLeaderId, setTeamLeaderId] = useState('');

  const [departments, setDepartments] = useState<Department[]>([]);

  const [departmentModal, setDepartmentModal] = useState(false);

  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [saving, setSaving] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      setLoadingDepartments(true);

      const response = await apiRequest<DepartmentResponse>(
        '/departments/?status=ACTIVE',
        'GET'
      );

      const results = Array.isArray(response)
        ? response
        : response.results ?? [];

      setDepartments(results);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load departments.',
        'error'
      );
    } finally {
      setLoadingDepartments(false);
    }
  };

  const selectedDepartment = departments.find(
    (department) => department.id === departmentId
  );

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!teamCode.trim()) {
      newErrors.teamCode = 'Team code is required.';
    } else if (!/^[A-Za-z0-9_-]+$/.test(teamCode.trim())) {
      newErrors.teamCode = 'Use letters, numbers, hyphens or underscores only.';
    }

    if (!teamName.trim()) {
      newErrors.teamName = 'Team name is required.';
    } else if (teamName.trim().length < 3) {
      newErrors.teamName = 'Team name must contain at least 3 characters.';
    }

    if (!departmentId) {
      newErrors.department = 'Please select a department.';
    }

    if (
      teamLeaderId.trim() &&
      (!/^\d+$/.test(teamLeaderId.trim()) ||
        Number(teamLeaderId) <= 0)
    ) {
      newErrors.teamLeader = 'Enter a valid Team Leader user ID.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleCreateTeam = async () => {
    if (!validateForm()) {
      showToast('Please correct the highlighted fields.', 'error');
      return;
    }

    const payload: TeamPayload = {
      team_code: teamCode.trim().toUpperCase(),
      team_name: teamName.trim(),
      description: description.trim(),
      department: departmentId!,
      status: 'ACTIVE',
    };

    if (teamLeaderId.trim()) {
      payload.team_leader = Number(teamLeaderId);
    }

    try {
      setSaving(true);

      await createTeam(payload);

      showToast('Team created successfully.', 'success');

      router.replace('/(admin)/teams' as any);

    } catch (error: any) {
      const message =
        error?.response?.data?.team_code?.[0] ||
        error?.response?.data?.team_name?.[0] ||
        error?.response?.data?.department?.[0] ||
        error?.response?.data?.team_leader?.[0] ||
        error?.response?.data?.detail ||
        error?.message ||
        'Unable to create team.';

      showToast(message, 'error');

    } finally {
      setSaving(false);
    }
  };

  const renderInput = (
    label: string,
    value: string,
    onChangeText: (value: string) => void,
    placeholder: string,
    required = false,
    error?: string,
    multiline = false
  ) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>

      <TextInput
        style={[
          styles.input,
          multiline && styles.textArea,
          error && styles.inputError,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        autoCapitalize="none"
      />

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={20} color="#172554" />
          </TouchableOpacity>

          <View style={styles.headerText}>
            <Text style={styles.pageTitle}>Create Team</Text>
            <Text style={styles.pageSubtitle}>
              Set up a new team and its organizational details.
            </Text>
          </View>
        </View>

        {/* TEAM DETAILS */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Users size={19} color="#2563EB" />
            </View>

            <View>
              <Text style={styles.sectionTitle}>Team Information</Text>
              <Text style={styles.sectionSubtitle}>
                Enter the basic team details.
              </Text>
            </View>
          </View>

          {renderInput(
            'Team Code',
            teamCode,
            setTeamCode,
            'Example: DEV-TEAM',
            true,
            errors.teamCode
          )}

          {renderInput(
            'Team Name',
            teamName,
            setTeamName,
            'Enter team name',
            true,
            errors.teamName
          )}

          {renderInput(
            'Description',
            description,
            setDescription,
            'Describe the purpose of this team',
            false,
            undefined,
            true
          )}
        </View>

        {/* DEPARTMENT */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Building2 size={19} color="#2563EB" />
            </View>

            <View>
              <Text style={styles.sectionTitle}>Department Assignment</Text>
              <Text style={styles.sectionSubtitle}>
                Select the department for this team.
              </Text>
            </View>
          </View>

          <Text style={styles.label}>
            Department <Text style={styles.required}>*</Text>
          </Text>

          <TouchableOpacity
            style={[
              styles.dropdown,
              errors.department && styles.inputError,
            ]}
            onPress={() => setDepartmentModal(true)}
            disabled={loadingDepartments}
          >
            <Text
              style={[
                styles.dropdownText,
                !selectedDepartment && styles.placeholder,
              ]}
            >
              {loadingDepartments
                ? 'Loading departments...'
                : selectedDepartment?.name || 'Select department'}
            </Text>

            {loadingDepartments ? (
              <ActivityIndicator size="small" color="#2563EB" />
            ) : (
              <ChevronDown size={19} color="#64748B" />
            )}
          </TouchableOpacity>

          {errors.department ? (
            <Text style={styles.errorText}>{errors.department}</Text>
          ) : null}

          {departments.length === 0 && !loadingDepartments ? (
            <Text style={styles.helperText}>
              No active departments found. Create or activate a department first.
            </Text>
          ) : null}
        </View>

        {/* TEAM LEADER */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Layers size={19} color="#2563EB" />
            </View>

            <View>
              <Text style={styles.sectionTitle}>Team Leadership</Text>
              <Text style={styles.sectionSubtitle}>
                Assign a Team Leader to manage this team.
              </Text>
            </View>
          </View>

          {renderInput(
            'Team Leader User ID',
            teamLeaderId,
            setTeamLeaderId,
            'Enter active TEAM_LEAD user ID',
            false,
            errors.teamLeader
          )}

          <Text style={styles.helperText}>
            Optional. Only an active user with the TEAM_LEAD role can be assigned.
            You can assign a leader later from Team Details.
          </Text>
        </View>

        {/* ACTIONS */}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.saveButton,
              saving && styles.disabledButton,
            ]}
            onPress={handleCreateTeam}
            disabled={saving || loadingDepartments}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Save size={17} color="#FFFFFF" />
            )}

            <Text style={styles.saveButtonText}>
              {saving ? 'Creating...' : 'Create Team'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* DEPARTMENT SELECTOR */}

      <Modal
        visible={departmentModal}
        transparent
        animationType="fade"
        onRequestClose={() => setDepartmentModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select Department
              </Text>

              <TouchableOpacity
                onPress={() => setDepartmentModal(false)}
              >
                <X size={21} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.departmentList}
              showsVerticalScrollIndicator={false}
            >
              {departments.map((department) => {
                const selected = department.id === departmentId;

                return (
                  <TouchableOpacity
                    key={department.id}
                    style={[
                      styles.departmentOption,
                      selected && styles.selectedDepartmentOption,
                    ]}
                    onPress={() => {
                      setDepartmentId(department.id);

                      setErrors((previous) => ({
                        ...previous,
                        department: '',
                      }));

                      setDepartmentModal(false);
                    }}
                  >
                    <View style={styles.departmentOptionText}>
                      <Text style={styles.departmentName}>
                        {department.name}
                      </Text>

                      <Text style={styles.departmentCode}>
                        {department.code}
                      </Text>
                    </View>

                    {selected && (
                      <Check size={19} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                );
              })}

              {departments.length === 0 && (
                <Text style={styles.noDepartments}>
                  No active departments available.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  content: {
    padding: 22,
    paddingBottom: 45,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 25,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  headerText: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#172554',
  },

  pageSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 21,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    ...Platform.select({
      web: {
        boxShadow: '0px 3px 12px rgba(15, 23, 42, 0.04)',
      } as any,
      default: {
        elevation: 2,
        shadowColor: '#64748B',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
      },
    }),
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 23,
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172554',
  },

  sectionSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  fieldContainer: {
    marginBottom: 19,
  },

  label: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 9,
  },

  required: {
    color: '#DC2626',
  },

  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 13,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
    outlineStyle: 'none' as any,
  },

  textArea: {
    height: 105,
    paddingTop: 13,
  },

  inputError: {
    borderColor: '#DC2626',
  },

  errorText: {
    fontSize: 11,
    color: '#DC2626',
    marginTop: 6,
  },

  dropdown: {
    height: 49,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  dropdownText: {
    color: '#1E293B',
    fontSize: 13,
  },

  placeholder: {
    color: '#94A3B8',
  },

  helperText: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
  },

  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 11,
    marginTop: 8,
  },

  cancelButton: {
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  cancelButtonText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },

  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.65,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },

  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '75%',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 20,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  modalTitle: {
    color: '#172554',
    fontSize: 17,
    fontWeight: '800',
  },

  departmentList: {
    marginTop: 10,
  },

  departmentOption: {
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  selectedDepartmentOption: {
    backgroundColor: '#EFF6FF',
    borderRadius: 9,
  },

  departmentOptionText: {
    flex: 1,
  },

  departmentName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },

  departmentCode: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  noDepartments: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 30,
  },
});