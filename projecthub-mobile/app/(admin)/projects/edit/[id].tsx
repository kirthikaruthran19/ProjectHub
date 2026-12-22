import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import {
  getProjectById,
  updateProject,
} from '../../../../services/projectService';

import { getClients } from '../../../../services/clientService';

import { Project, ProjectPayload, ProjectPriority, ProjectStatus } from '../../../../types/project';
import { Client } from '../../../../types/client';

import { useToast } from '../../../../components/ToastProvider';

type FormData = {
  project_code: string;
  project_name: string;
  client: string;
  description: string;
  project_manager: string;
  start_date: string;
  end_date: string;
  budget: string;
  priority: ProjectPriority;
  status: ProjectStatus;
  progress: string;
};

const PRIORITIES: ProjectPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

const STATUSES: ProjectStatus[] = [
  'PLANNING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
];

const INITIAL_FORM: FormData = {
  project_code: '',
  project_name: '',
  client: '',
  description: '',
  project_manager: '',
  start_date: '',
  end_date: '',
  budget: '0',
  priority: 'MEDIUM',
  status: 'PLANNING',
  progress: '0',
};

export default function EditProjectScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const { showToast } = useToast();

  const [form, setForm] = useState<FormData>(INITIAL_FORM);

  const [clients, setClients] = useState<Client[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showClientPicker, setShowClientPicker] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const loadProject = useCallback(async () => {
    try {
      setLoading(true);

      const [projectResponse, clientResponse] = await Promise.all([
        getProjectById(Number(id)),
        getClients(),
      ]);

      const project: Project = projectResponse;

      setClients(clientResponse);

      setForm({
        project_code: project.project_code ?? '',
        project_name: project.project_name ?? '',
        client: String(project.client ?? ''),
        description: project.description ?? '',
        project_manager:
          project.project_manager !== null
            ? String(project.project_manager)
            : '',
        start_date: project.start_date ?? '',
        end_date: project.end_date ?? '',
        budget: String(project.budget ?? '0'),
        priority: project.priority ?? 'MEDIUM',
        status: project.status ?? 'PLANNING',
        progress: String(project.progress ?? 0),
      });
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load project details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    if (id) {
      loadProject();
    }
  }, [id, loadProject]);

  const updateField = (field: keyof FormData, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: '',
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!form.project_code.trim()) {
      newErrors.project_code = 'Project code is required.';
    }

    if (form.project_code.trim().length > 30) {
      newErrors.project_code = 'Project code cannot exceed 30 characters.';
    }

    if (!form.project_name.trim()) {
      newErrors.project_name = 'Project name is required.';
    } else if (form.project_name.trim().length < 3) {
      newErrors.project_name =
        'Project name must contain at least 3 characters.';
    }

    if (!form.client) {
      newErrors.client = 'Please select a client.';
    }

    if (!form.start_date.trim()) {
      newErrors.start_date = 'Start date is required.';
    } else if (!isValidDate(form.start_date)) {
      newErrors.start_date = 'Use YYYY-MM-DD format.';
    }

    if (!form.end_date.trim()) {
      newErrors.end_date = 'End date is required.';
    } else if (!isValidDate(form.end_date)) {
      newErrors.end_date = 'Use YYYY-MM-DD format.';
    }

    if (
      isValidDate(form.start_date) &&
      isValidDate(form.end_date) &&
      form.start_date > form.end_date
    ) {
      newErrors.end_date = 'End date cannot be before start date.';
    }

    const budget = Number(form.budget);

    if (form.budget.trim() === '' || !Number.isFinite(budget) || budget < 0) {
      newErrors.budget = 'Enter a valid non-negative budget.';
    }

    const progress = Number(form.progress);

    if (
      form.progress.trim() === '' ||
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      newErrors.progress = 'Progress must be between 0 and 100.';
    }

    if (
      form.project_manager.trim() &&
      (!Number.isInteger(Number(form.project_manager)) ||
        Number(form.project_manager) <= 0)
    ) {
      newErrors.project_manager = 'Enter a valid Project Lead user ID.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const isValidDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const date = new Date(`${value}T00:00:00`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  };

  const handleSave = async () => {
    if (!validateForm()) {
      showToast('Please correct the highlighted fields.', 'error');
      return;
    }

    try {
      setSaving(true);

      const payload: ProjectPayload = {
        project_code: form.project_code.trim().toUpperCase(),
        project_name: form.project_name.trim(),
        client: Number(form.client),
        description: form.description.trim(),
        project_manager: form.project_manager.trim()
          ? Number(form.project_manager)
          : null,
        start_date: form.start_date.trim(),
        end_date: form.end_date.trim(),
        budget: Number(form.budget).toFixed(2),
        priority: form.priority,
        status: form.status,
        progress: Number(form.progress),
      };

      await updateProject(Number(id), payload);

      showToast('Project updated successfully.', 'success');

      router.replace(`/(admin)/projects/${id}` as any);
    } catch (error: any) {
      const backendErrors = error?.response?.data;

      if (backendErrors && typeof backendErrors === 'object') {
        const mappedErrors: Record<string, string> = {};

        Object.keys(backendErrors).forEach((key) => {
          const value = backendErrors[key];

          mappedErrors[key] = Array.isArray(value)
            ? String(value[0])
            : String(value);
        });

        setErrors(mappedErrors);
      }

      showToast(
        error?.message || 'Unable to update project.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedClient = clients.find(
    (client) => String(client.id) === form.client
  );

  const renderInput = (
    label: string,
    field: keyof FormData,
    placeholder: string,
    options?: {
      multiline?: boolean;
      keyboardType?: 'default' | 'numeric' | 'decimal-pad';
      editable?: boolean;
    }
  ) => {
    const isReadOnly = options?.editable === false;

    return (
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          value={form[field]}
          onChangeText={(value) => updateField(field, value)}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          editable={!isReadOnly}
          multiline={options?.multiline}
          keyboardType={options?.keyboardType ?? 'default'}
          textAlignVertical={
            options?.multiline ? 'top' : 'center'
          }
          style={[
            styles.input,
            options?.multiline && styles.textArea,
            isReadOnly && styles.disabledInput,
            errors[field] && styles.inputError,
          ]}
        />

        {!!errors[field] && (
          <Text style={styles.errorText}>{errors[field]}</Text>
        )}
      </View>
    );
  };

  const renderChoice = <T extends string,>(
    label: string,
    field: 'priority' | 'status',
    options: T[]
  ) => {
    return (
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>{label}</Text>

        <View style={styles.choiceContainer}>
          {options.map((option) => {
            const selected = form[field] === option;

            return (
              <TouchableOpacity
                key={option}
                activeOpacity={0.8}
                onPress={() => updateField(field, option)}
                style={[
                  styles.choiceButton,
                  selected && styles.choiceButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.choiceText,
                    selected && styles.choiceTextActive,
                  ]}
                >
                  {option.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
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
        <Ionicons name={icon} size={19} color="#2563EB" />
      </View>

      <View style={styles.sectionHeaderText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading project details...</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Project',
          headerShown: false,
        }}
      />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color="#172554" />
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Edit Project</Text>
            <Text style={styles.headerSubtitle}>
              Update project information
            </Text>
          </View>

          <View style={styles.headerBadge}>
            <Ionicons name="create-outline" size={20} color="#2563EB" />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.introCard}>
            <View style={styles.introIcon}>
              <Ionicons name="briefcase-outline" size={25} color="#2563EB" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.introTitle}>Project Configuration</Text>
              <Text style={styles.introDescription}>
                Modify the project details and save your changes.
              </Text>
            </View>
          </View>

          {/* Project Information */}
          <View style={styles.sectionCard}>
            {renderSectionHeader(
              'Project Information',
              'Basic project details',
              'document-text-outline'
            )}

            {renderInput(
              'Project Code *',
              'project_code',
              'Example: PRJ-001'
            )}

            {renderInput(
              'Project Name *',
              'project_name',
              'Enter project name'
            )}

            {renderInput(
              'Description',
              'description',
              'Describe the project...',
              { multiline: true }
            )}
          </View>

          {/* Client */}
          <View style={styles.sectionCard}>
            {renderSectionHeader(
              'Client Information',
              'Choose the associated client',
              'business-outline'
            )}

            <Text style={styles.label}>Client *</Text>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.clientSelector,
                errors.client && styles.inputError,
              ]}
              onPress={() => setShowClientPicker(!showClientPicker)}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.clientSelectorText,
                    !selectedClient && styles.placeholderText,
                  ]}
                >
                  {selectedClient
                    ? selectedClient.company_name
                    : 'Select a client'}
                </Text>

                {selectedClient && (
                  <Text style={styles.clientCode}>
                    {selectedClient.client_code}
                  </Text>
                )}
              </View>

              <Ionicons
                name={showClientPicker ? 'chevron-up' : 'chevron-down'}
                size={20}
                color="#64748B"
              />
            </TouchableOpacity>

            {!!errors.client && (
              <Text style={styles.errorText}>{errors.client}</Text>
            )}

            {showClientPicker && (
              <View style={styles.clientDropdown}>
                {clients
                  .filter(
                    (client) =>
                      client.status === 'ACTIVE' ||
                      String(client.id) === form.client
                  )
                  .map((client) => (
                    <TouchableOpacity
                      key={client.id}
                      style={styles.clientOption}
                      onPress={() => {
                        updateField('client', String(client.id));
                        setShowClientPicker(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.clientOptionName}>
                          {client.company_name}
                        </Text>
                        <Text style={styles.clientOptionCode}>
                          {client.client_code}
                        </Text>
                      </View>

                      {String(client.id) === form.client && (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color="#2563EB"
                        />
                      )}
                    </TouchableOpacity>
                  ))}

                {clients.filter(
                  (client) =>
                    client.status === 'ACTIVE' ||
                    String(client.id) === form.client
                ).length === 0 && (
                  <Text style={styles.emptyText}>
                    No active clients available.
                  </Text>
                )}
              </View>
            )}
          </View>

          {/* Project Lead */}
          <View style={styles.sectionCard}>
            {renderSectionHeader(
              'Project Lead',
              'Assign the responsible project manager',
              'person-outline'
            )}

            {renderInput(
              'Project Lead User ID',
              'project_manager',
              'Enter Project Lead user ID',
              { keyboardType: 'numeric' }
            )}

            <Text style={styles.helperText}>
              Leave this field empty if the project has no assigned Project Lead.
            </Text>
          </View>

          {/* Timeline */}
          <View style={styles.sectionCard}>
            {renderSectionHeader(
              'Project Timeline',
              'Set the project duration',
              'calendar-outline'
            )}

            {renderInput(
              'Start Date *',
              'start_date',
              'YYYY-MM-DD'
            )}

            {renderInput(
              'End Date *',
              'end_date',
              'YYYY-MM-DD'
            )}

            <Text style={styles.helperText}>
              Enter dates in YYYY-MM-DD format.
            </Text>
          </View>

          {/* Budget */}
          <View style={styles.sectionCard}>
            {renderSectionHeader(
              'Financial Information',
              'Project budget details',
              'wallet-outline'
            )}

            {renderInput(
              'Project Budget (₹) *',
              'budget',
              'Enter project budget',
              { keyboardType: 'decimal-pad' }
            )}
          </View>

          {/* Settings */}
          <View style={styles.sectionCard}>
            {renderSectionHeader(
              'Project Settings',
              'Manage priority, status and progress',
              'options-outline'
            )}

            {renderChoice('Priority', 'priority', PRIORITIES)}

            {renderChoice('Project Status', 'status', STATUSES)}

            {renderInput(
              'Progress (%)',
              'progress',
              '0 - 100',
              { keyboardType: 'numeric' }
            )}

            <Text style={styles.helperText}>
              Progress must be between 0 and 100.
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.cancelButton}
              onPress={() =>
                router.replace(`/(admin)/projects/${id}` as any)
              }
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.saveButton,
                saving && styles.saveButtonDisabled,
              ]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons
                    name="save-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.saveButtonText}>
                    Save Changes
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={{ height: 35 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FF',
  },

  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: '#64748B',
  },

  header: {
    minHeight: 82,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 35 : 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EEF8',
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTextContainer: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172554',
  },

  headerSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: '#64748B',
  },

  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollContent: {
    padding: 18,
    paddingBottom: 30,
  },

  introCard: {
    backgroundColor: '#EAF2FF',
    borderRadius: 17,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },

  introIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  introTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172554',
  },

  introDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
    lineHeight: 18,
  },

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  sectionIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  sectionHeaderText: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172554',
  },

  sectionSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 3,
  },

  fieldContainer: {
    marginBottom: 17,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },

  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#DCE5F1',
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 13,
    color: '#172554',
    backgroundColor: '#FFFFFF',
    outlineStyle: 'none' as any,
  },

  textArea: {
    minHeight: 105,
    paddingTop: 13,
  },

  disabledInput: {
    backgroundColor: '#F1F5F9',
    color: '#94A3B8',
  },

  inputError: {
    borderColor: '#DC2626',
  },

  errorText: {
    color: '#DC2626',
    fontSize: 11,
    marginTop: 6,
  },

  helperText: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 17,
    marginTop: -8,
  },

  choiceContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  choiceButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#DCE5F1',
    backgroundColor: '#FFFFFF',
  },

  choiceButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  choiceText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },

  choiceTextActive: {
    color: '#FFFFFF',
  },

  clientSelector: {
    minHeight: 55,
    borderWidth: 1,
    borderColor: '#DCE5F1',
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  clientSelectorText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172554',
  },

  placeholderText: {
    color: '#94A3B8',
    fontWeight: '400',
  },

  clientCode: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },

  clientDropdown: {
    borderWidth: 1,
    borderColor: '#DCE5F1',
    borderRadius: 11,
    marginTop: 8,
    overflow: 'hidden',
  },

  clientOption: {
    minHeight: 55,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },

  clientOptionName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172554',
  },

  clientOptionCode: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 3,
  },

  emptyText: {
    padding: 15,
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },

  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 5,
  },

  cancelButton: {
    flex: 1,
    height: 51,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE5F1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },

  saveButton: {
    flex: 1.5,
    height: 51,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  saveButtonDisabled: {
    opacity: 0.65,
  },

  saveButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});