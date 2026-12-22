import React, { useEffect, useState } from 'react';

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
import { router } from 'expo-router';

import { createProject } from '../../../services/projectService';
import { getClients } from '../../../services/clientService';

import {
  ProjectPayload,
  ProjectPriority,
  ProjectStatus,
} from '../../../types/project';

import { Client } from '../../../types/client';
import { useToast } from '../../../components/ToastProvider';

const STATUS_OPTIONS: ProjectStatus[] = [
  'PLANNING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
];

const PRIORITY_OPTIONS: ProjectPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

type FormState = {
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

const INITIAL_FORM: FormState = {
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

const formatLabel = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

const isValidDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

export default function AddProjectScreen() {
  const { showToast } = useToast();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showClientPicker, setShowClientPicker] = useState(false);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const data = await getClients('', 'ACTIVE');
      setClients(data);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load clients.',
        'error'
      );
    } finally {
      setLoadingClients(false);
    }
  };

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const selectedClient = clients.find(
    (client) => String(client.id) === form.client
  );

  const validateForm = (): boolean => {
    if (!form.project_code.trim()) {
      showToast('Please enter a project code.', 'error');
      return false;
    }

    if (!form.project_name.trim()) {
      showToast('Please enter a project name.', 'error');
      return false;
    }

    if (form.project_name.trim().length < 3) {
      showToast('Project name must contain at least 3 characters.', 'error');
      return false;
    }

    if (!form.client) {
      showToast('Please select a client.', 'error');
      return false;
    }

    if (!isValidDate(form.start_date)) {
      showToast('Enter a valid start date in YYYY-MM-DD format.', 'error');
      return false;
    }

    if (!isValidDate(form.end_date)) {
      showToast('Enter a valid end date in YYYY-MM-DD format.', 'error');
      return false;
    }

    if (form.start_date > form.end_date) {
      showToast('End date cannot be before start date.', 'error');
      return false;
    }

    const budget = Number(form.budget);

    if (!Number.isFinite(budget) || budget < 0) {
      showToast('Enter a valid project budget.', 'error');
      return false;
    }

    const progress = Number(form.progress);

    if (
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      showToast('Progress must be between 0 and 100.', 'error');
      return false;
    }

    if (
      form.project_manager.trim() &&
      (
        !/^\d+$/.test(form.project_manager.trim()) ||
        Number(form.project_manager) <= 0
      )
    ) {
      showToast('Project Manager ID must be a valid positive number.', 'error');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    const payload: ProjectPayload = {
      project_code: form.project_code.trim().toUpperCase(),
      project_name: form.project_name.trim(),
      client: Number(form.client),
      description: form.description.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      budget: Number(form.budget).toFixed(2),
      priority: form.priority,
      status: form.status,
      progress: Number(form.progress),
    };

    if (form.project_manager.trim()) {
      payload.project_manager = Number(form.project_manager);
    } else {
      payload.project_manager = null;
    }

    try {
      setSaving(true);

      await createProject(payload);

      showToast('Project created successfully.', 'success');

      router.replace('/(admin)/projects' as any);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to create project.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const renderPicker = (
    title: string,
    visible: boolean,
    options: string[],
    selected: string,
    onSelect: (value: any) => void,
    onClose: () => void
  ) => {
    if (!visible) return null;

    return (
      <View style={styles.pickerContainer}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>{title}</Text>

          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>

        {options.map((option) => {
          const active = option === selected;

          return (
            <TouchableOpacity
              key={option}
              style={[
                styles.pickerOption,
                active && styles.pickerOptionActive,
              ]}
              onPress={() => {
                onSelect(option);
                onClose();
              }}
            >
              <Text
                style={[
                  styles.pickerOptionText,
                  active && styles.pickerOptionTextActive,
                ]}
              >
                {formatLabel(option)}
              </Text>

              {active && (
                <Ionicons
                  name="checkmark-circle"
                  size={19}
                  color="#2563EB"
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const renderInput = (
    label: string,
    value: string,
    onChangeText: (value: string) => void,
    placeholder: string,
    options?: {
      multiline?: boolean;
      keyboardType?: 'default' | 'numeric' | 'decimal-pad';
      hint?: string;
    }
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        multiline={options?.multiline}
        keyboardType={options?.keyboardType || 'default'}
        style={[
          styles.input,
          options?.multiline && styles.textArea,
        ]}
      />

      {options?.hint ? (
        <Text style={styles.hint}>{options.hint}</Text>
      ) : null}
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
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
          <Ionicons name="arrow-back" size={20} color="#172554" />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>PROJECT MANAGEMENT</Text>
          <Text style={styles.title}>Create Project</Text>
          <Text style={styles.subtitle}>
            Add a new project to your organization.
          </Text>
        </View>
      </View>

      {/* PROJECT INFORMATION */}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons
              name="briefcase-outline"
              size={20}
              color="#2563EB"
            />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Project Information</Text>
            <Text style={styles.sectionSubtitle}>
              Basic project details
            </Text>
          </View>
        </View>

        {renderInput(
          'Project Code *',
          form.project_code,
          (value) => updateField('project_code', value),
          'Example: PRJ-001'
        )}

        {renderInput(
          'Project Name *',
          form.project_name,
          (value) => updateField('project_name', value),
          'Enter project name'
        )}

        {renderInput(
          'Project Description',
          form.description,
          (value) => updateField('description', value),
          'Describe the project objectives and scope',
          { multiline: true }
        )}
      </View>

      {/* CLIENT INFORMATION */}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons
              name="business-outline"
              size={20}
              color="#2563EB"
            />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Client Information</Text>
            <Text style={styles.sectionSubtitle}>
              Select an active client
            </Text>
          </View>
        </View>

        <Text style={styles.label}>Client *</Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setShowClientPicker(!showClientPicker)}
        >
          <Text
            style={[
              styles.selectText,
              !selectedClient && styles.placeholderText,
            ]}
          >
            {selectedClient
              ? selectedClient.company_name
              : loadingClients
                ? 'Loading clients...'
                : 'Select a client'}
          </Text>

          {loadingClients ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : (
            <Ionicons
              name="chevron-down"
              size={19}
              color="#64748B"
            />
          )}
        </TouchableOpacity>

        {showClientPicker && (
          <View style={styles.pickerContainer}>
            {clients.length === 0 ? (
              <Text style={styles.emptyText}>
                No active clients available.
              </Text>
            ) : (
              clients.map((client) => (
                <TouchableOpacity
                  key={client.id}
                  style={[
                    styles.pickerOption,
                    String(client.id) === form.client &&
                      styles.pickerOptionActive,
                  ]}
                  onPress={() => {
                    updateField('client', String(client.id));
                    setShowClientPicker(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerOptionText}>
                      {client.company_name}
                    </Text>

                    <Text style={styles.clientCode}>
                      {client.client_code}
                    </Text>
                  </View>

                  {String(client.id) === form.client && (
                    <Ionicons
                      name="checkmark-circle"
                      size={19}
                      color="#2563EB"
                    />
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </View>

      {/* PROJECT MANAGER */}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons
              name="people-outline"
              size={20}
              color="#2563EB"
            />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Project Manager</Text>
            <Text style={styles.sectionSubtitle}>
              Assign a Project Manager
            </Text>
          </View>
        </View>

        {renderInput(
          'Project Manager User ID',
          form.project_manager,
          (value) => updateField('project_manager', value),
          'Enter Project Manager user ID',
          {
            keyboardType: 'numeric',
            hint: 'Optional. Must be an active user with the PROJECT_MANAGER role.',
          }
        )}
      </View>

      {/* TIMELINE */}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons
              name="calendar-outline"
              size={20}
              color="#2563EB"
            />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Project Timeline</Text>
            <Text style={styles.sectionSubtitle}>
              Define project duration
            </Text>
          </View>
        </View>

        {renderInput(
          'Start Date *',
          form.start_date,
          (value) => updateField('start_date', value),
          'YYYY-MM-DD',
          { hint: 'Example: 2026-12-10' }
        )}

        {renderInput(
          'End Date *',
          form.end_date,
          (value) => updateField('end_date', value),
          'YYYY-MM-DD'
        )}
      </View>

      {/* FINANCIAL INFORMATION */}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons
              name="wallet-outline"
              size={20}
              color="#2563EB"
            />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Financial Information</Text>
            <Text style={styles.sectionSubtitle}>
              Project budget details
            </Text>
          </View>
        </View>

        {renderInput(
          'Project Budget (₹)',
          form.budget,
          (value) => updateField('budget', value),
          'Enter project budget',
          { keyboardType: 'decimal-pad' }
        )}
      </View>

      {/* PROJECT SETTINGS */}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons
              name="options-outline"
              size={20}
              color="#2563EB"
            />
          </View>

          <View>
            <Text style={styles.sectionTitle}>Project Settings</Text>
            <Text style={styles.sectionSubtitle}>
              Set priority, status and progress
            </Text>
          </View>
        </View>

        <Text style={styles.label}>Priority</Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() =>
            setShowPriorityPicker(!showPriorityPicker)
          }
        >
          <Text style={styles.selectText}>
            {formatLabel(form.priority)}
          </Text>

          <Ionicons
            name="chevron-down"
            size={19}
            color="#64748B"
          />
        </TouchableOpacity>

        {renderPicker(
          'Select Priority',
          showPriorityPicker,
          PRIORITY_OPTIONS,
          form.priority,
          (value) => updateField('priority', value),
          () => setShowPriorityPicker(false)
        )}

        <Text style={[styles.label, { marginTop: 19 }]}>Status</Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setShowStatusPicker(!showStatusPicker)}
        >
          <Text style={styles.selectText}>
            {formatLabel(form.status)}
          </Text>

          <Ionicons
            name="chevron-down"
            size={19}
            color="#64748B"
          />
        </TouchableOpacity>

        {renderPicker(
          'Select Status',
          showStatusPicker,
          STATUS_OPTIONS,
          form.status,
          (value) => updateField('status', value),
          () => setShowStatusPicker(false)
        )}

        {renderInput(
          'Initial Progress (%)',
          form.progress,
          (value) => updateField('progress', value),
          '0',
          { keyboardType: 'numeric' }
        )}
      </View>

      {/* ACTIONS */}

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.cancelButton}
          disabled={saving}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.submitButton,
            saving && styles.disabledButton,
          ]}
          disabled={saving}
          onPress={handleSubmit}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name="checkmark-circle-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.submitButtonText}>
                Create Project
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 14,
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

  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
    letterSpacing: 1.3,
  },

  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
    marginTop: 4,
  },

  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 19,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 22,
  },

  sectionIcon: {
    width: 40,
    height: 40,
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
    marginTop: 3,
  },

  field: {
    marginBottom: 17,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },

  input: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 13,
    color: '#172554',
    fontSize: 13,
    backgroundColor: '#FFFFFF',
    outlineStyle: 'none' as any,
  },

  textArea: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },

  hint: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 6,
  },

  selectButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },

  selectText: {
    fontSize: 13,
    color: '#172554',
    fontWeight: '600',
  },

  placeholderText: {
    color: '#94A3B8',
    fontWeight: '400',
  },

  pickerContainer: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    marginTop: 10,
    padding: 8,
  },

  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 9,
  },

  pickerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#172554',
  },

  pickerOption: {
    minHeight: 43,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    gap: 10,
  },

  pickerOptionActive: {
    backgroundColor: '#EFF6FF',
  },

  pickerOptionText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },

  pickerOptionTextActive: {
    color: '#2563EB',
  },

  clientCode: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 3,
  },

  emptyText: {
    padding: 12,
    fontSize: 12,
    color: '#64748B',
  },

  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 5,
  },

  cancelButton: {
    flex: 1,
    height: 49,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },

  submitButton: {
    flex: 1.5,
    height: 49,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  submitButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  disabledButton: {
    opacity: 0.65,
  },
});