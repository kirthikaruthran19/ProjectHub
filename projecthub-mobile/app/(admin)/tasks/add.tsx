import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import { apiRequest } from '../../../services/api';
import { createTask } from '../../../services/taskService';

import { useToast } from '../../../components/ToastProvider';

import {
  TaskPayload,
  TaskPriority,
} from '../../../types/task';

// ==========================================================
// TYPES
// ==========================================================

interface SelectOption {
  id: number;
  name: string;
  code?: string;
}

type SelectionType = 'project' | 'team' | 'employee';

// ==========================================================
// CONSTANTS
// ==========================================================

const PRIORITIES: TaskPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

const INITIAL_FORM = {
  task_code: '',
  title: '',
  description: '',
  project: '',
  team: '',
  assigned_to: '',
  start_date: '',
  due_date: '',
  priority: 'MEDIUM' as TaskPriority,
  estimated_hours: '0',
};

// ==========================================================
// RESPONSE NORMALIZER
// ==========================================================

function normalizeOptions(
  response: any,
  type: SelectionType
): SelectOption[] {
  const results = Array.isArray(response)
    ? response
    : response?.results || [];

  return results.map((item: any) => {
    if (type === 'project') {
      return {
        id: item.id,
        name: item.project_name,
        code: item.project_code,
      };
    }

    if (type === 'team') {
      return {
        id: item.id,
        name: item.team_name,
        code: item.team_code,
      };
    }

    return {
      id: item.id,
      name:
        item.user_name ||
        item.employee_name ||
        item.name ||
        item.user?.full_name ||
        item.user?.username ||
        item.employee_code,
      code: item.employee_code,
    };
  });
}

// ==========================================================
// MAIN SCREEN
// ==========================================================

export default function AddTaskScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [form, setForm] = useState(INITIAL_FORM);

  const [projects, setProjects] = useState<SelectOption[]>([]);
  const [teams, setTeams] = useState<SelectOption[]>([]);
  const [employees, setEmployees] = useState<SelectOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectionType, setSelectionType] =
    useState<SelectionType>('project');

  const [selectionSearch, setSelectionSearch] = useState('');

  // ========================================================
  // LOAD DROPDOWN DATA
  // ========================================================

  useEffect(() => {
    loadDropdownData();
  }, []);

  const loadDropdownData = async () => {
    try {
      setLoading(true);

      const [projectResponse, teamResponse, employeeResponse] =
        await Promise.all([
          apiRequest<any>(
            '/projects/?page=1',
            'GET'
          ),

          apiRequest<any>(
            '/teams/?page=1',
            'GET'
          ),

          apiRequest<any>(
            '/employees/?page=1',
            'GET'
          ),
        ]);

      setProjects(
        normalizeOptions(projectResponse, 'project')
      );

      setTeams(
        normalizeOptions(teamResponse, 'team')
      );

      setEmployees(
        normalizeOptions(employeeResponse, 'employee')
      );

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load selection data.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================================
  // FORM HANDLER
  // ========================================================

  const updateField = (
    field: keyof typeof INITIAL_FORM,
    value: string
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  };

  // ========================================================
  // OPEN SELECTION MODAL
  // ========================================================

  const openSelection = (type: SelectionType) => {
    setSelectionType(type);
    setSelectionSearch('');
    setModalVisible(true);
  };

  const getOptions = () => {
    switch (selectionType) {
      case 'project':
        return projects;

      case 'team':
        return teams;

      case 'employee':
        return employees;

      default:
        return [];
    }
  };

  const getSelectedName = (
    type: SelectionType
  ) => {
    const selectedId =
      type === 'project'
        ? form.project
        : type === 'team'
          ? form.team
          : form.assigned_to;

    return getOptionsForType(type).find(
      item => String(item.id) === selectedId
    )?.name || '';
  };

  const getOptionsForType = (
    type: SelectionType
  ) => {
    if (type === 'project') return projects;
    if (type === 'team') return teams;
    return employees;
  };

  const selectOption = (option: SelectOption) => {
    const field =
      selectionType === 'project'
        ? 'project'
        : selectionType === 'team'
          ? 'team'
          : 'assigned_to';

    updateField(field, String(option.id));

    setModalVisible(false);
  };

  const filteredOptions = getOptions().filter(option =>
    `${option.name} ${option.code || ''}`
      .toLowerCase()
      .includes(selectionSearch.toLowerCase())
  );

  // ========================================================
  // FORM VALIDATION
  // ========================================================

  const validateForm = (): boolean => {
    if (!form.task_code.trim()) {
      showToast('Enter task code.', 'error');
      return false;
    }

    if (!form.title.trim()) {
      showToast('Enter task title.', 'error');
      return false;
    }

    if (form.title.trim().length < 3) {
      showToast('Task title must contain at least 3 characters.', 'error');
      return false;
    }

    if (!form.project) {
      showToast('Select a project.', 'error');
      return false;
    }

    if (!form.assigned_to) {
      showToast('Select an employee.', 'error');
      return false;
    }

    if (!form.due_date.trim()) {
      showToast('Enter due date.', 'error');
      return false;
    }

    if (
      form.start_date &&
      form.due_date < form.start_date
    ) {
      showToast('Due date cannot be earlier than start date.', 'error');
      return false;
    }

    if (
      !Number.isFinite(Number(form.estimated_hours)) ||
      Number(form.estimated_hours) < 0
    ) {
      showToast('Enter valid estimated hours.', 'error');
      return false;
    }

    return true;
  };

  // ========================================================
  // CREATE TASK
  // ========================================================

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);

      const payload: TaskPayload = {
        task_code: form.task_code.trim().toUpperCase(),
        title: form.title.trim(),
        description: form.description.trim(),

        project: Number(form.project),

        team: form.team
          ? Number(form.team)
          : null,

        assigned_to: Number(form.assigned_to),

        start_date: form.start_date || null,
        due_date: form.due_date,

        priority: form.priority,

        estimated_hours: Number(form.estimated_hours),
        status: 'TODO',
progress: 0,
actual_hours: 0,
      };

      await createTask(payload);

      showToast(
        'Task created successfully.',
        'success'
      );

      router.replace('/(admin)/tasks' as any);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to create task.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================================
  // REUSABLE INPUT
  // ========================================================

  const renderInput = (
    label: string,
    field: keyof typeof INITIAL_FORM,
    placeholder: string,
    multiline = false
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
      </Text>

      <TextInput
        value={form[field]}
        onChangeText={value => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.textArea,
        ]}
      />
    </View>
  );

  // ========================================================
  // SELECTION FIELD
  // ========================================================

  const renderSelection = (
    label: string,
    type: SelectionType,
    required = false
  ) => {
    const selectedName = getSelectedName(type);

    return (
      <View style={styles.field}>
        <Text style={styles.label}>
          {label}
          {required ? ' *' : ''}
        </Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => openSelection(type)}
        >
          <Text
            style={[
              styles.selectText,
              !selectedName && styles.placeholder,
            ]}
          >
            {selectedName || `Select ${label}`}
          </Text>

          <Text style={styles.selectArrow}>
            ▼
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ========================================================
  // PRIORITY SELECTOR
  // ========================================================

  const renderPriority = () => (
    <View style={styles.field}>
      <Text style={styles.label}>
        Priority *
      </Text>

      <View style={styles.priorityContainer}>
        {PRIORITIES.map(priority => {
          const active = form.priority === priority;

          return (
            <TouchableOpacity
              key={priority}
              style={[
                styles.priorityButton,
                active && styles.activePriorityButton,
              ]}
              onPress={() => updateField('priority', priority)}
            >
              <Text
                style={[
                  styles.priorityText,
                  active && styles.activePriorityText,
                ]}
              >
                {priority}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // ========================================================
  // SELECTION MODAL
  // ========================================================

  const renderSelectionModal = () => (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              Select {
                selectionType === 'project'
                  ? 'Project'
                  : selectionType === 'team'
                    ? 'Team'
                    : 'Employee'
              }
            </Text>

            <TouchableOpacity
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButton}>
                Close
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            value={selectionSearch}
            onChangeText={setSelectionSearch}
            placeholder="Search..."
            placeholderTextColor="#94A3B8"
            style={styles.modalSearch}
          />

          <ScrollView style={styles.optionsList}>
            {filteredOptions.map(option => (
              <TouchableOpacity
                key={option.id}
                style={styles.optionItem}
                onPress={() => selectOption(option)}
              >
                <View>
                  <Text style={styles.optionName}>
                    {option.name || `#${option.id}`}
                  </Text>

                  {option.code ? (
                    <Text style={styles.optionCode}>
                      {option.code}
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.optionArrow}>
                  Select
                </Text>
              </TouchableOpacity>
            ))}

            {filteredOptions.length === 0 && (
              <Text style={styles.noOptions}>
                No records found.
              </Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // ========================================================
  // LOADING
  // ========================================================

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text style={styles.loadingText}>
          Loading task information...
        </Text>
      </SafeAreaView>
    );
  }

  // ========================================================
  // MAIN UI
  // ========================================================

  return (
    <SafeAreaView style={styles.container}>
      {renderSelectionModal()}

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>
              Create Task
            </Text>

            <Text style={styles.pageSubtitle}>
              Create and assign a new project task.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>
              Back
            </Text>
          </TouchableOpacity>
        </View>

        {/* BASIC DETAILS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Basic Information
          </Text>

          {renderInput(
            'Task Code *',
            'task_code',
            'Example: TASK-2026-001'
          )}

          {renderInput(
            'Task Title *',
            'title',
            'Enter task title'
          )}

          {renderInput(
            'Description',
            'description',
            'Describe the task...',
            true
          )}
        </View>

        {/* ASSIGNMENT */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Project Assignment
          </Text>

          {renderSelection(
            'Project',
            'project',
            true
          )}

          {renderSelection(
            'Team',
            'team'
          )}

          {renderSelection(
            'Assigned Employee',
            'employee',
            true
          )}
        </View>

        {/* SCHEDULE */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Schedule & Priority
          </Text>

          {renderInput(
            'Start Date',
            'start_date',
            'YYYY-MM-DD'
          )}

          {renderInput(
            'Due Date *',
            'due_date',
            'YYYY-MM-DD'
          )}

          {renderPriority()}

          {renderInput(
            'Estimated Hours',
            'estimated_hours',
            'Example: 8'
          )}
        </View>

        {/* SUBMIT */}

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelButtonText}>
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.submitButton,
              saving && styles.disabledButton,
            ]}
            onPress={handleSubmit}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>
                Create Task
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================================
// STYLES
// ==========================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FF',
  },

  loadingText: {
    color: '#64748B',
    marginTop: 12,
    fontSize: 13,
  },

  content: {
    padding: 22,
    paddingBottom: 45,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 25,
  },

  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  pageSubtitle: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 5,
  },

  backButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  backButtonText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 21,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  sectionTitle: {
    color: '#172554',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 20,
  },

  field: {
    marginBottom: 19,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 9,
  },

  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 13,
    color: '#172554',
    fontSize: 13,
    backgroundColor: '#FFFFFF',
    outlineStyle: 'none',
  } as any,

  textArea: {
    height: 100,
    paddingTop: 13,
    textAlignVertical: 'top',
  },

  selectButton: {
    height: 49,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  selectText: {
    color: '#172554',
    fontSize: 13,
    fontWeight: '600',
  },

  placeholder: {
    color: '#94A3B8',
    fontWeight: '400',
  },

  selectArrow: {
    color: '#64748B',
    fontSize: 11,
  },

  priorityContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  priorityButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  activePriorityButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  priorityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  activePriorityText: {
    color: '#FFFFFF',
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 5,
  },

  cancelButton: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  cancelButtonText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 13,
  },

  submitButton: {
    minWidth: 145,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },

  disabledButton: {
    opacity: 0.6,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalCard: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 20,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 17,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172554',
  },

  closeButton: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },

  modalSearch: {
    height: 45,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    paddingHorizontal: 12,
    marginBottom: 12,
    color: '#172554',
    outlineStyle: 'none',
  } as any,

  optionsList: {
    maxHeight: 350,
  },

  optionItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF1F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  optionName: {
    fontSize: 13,
    color: '#172554',
    fontWeight: '700',
  },

  optionCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },

  optionArrow: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '700',
  },

  noOptions: {
    textAlign: 'center',
    padding: 25,
    color: '#64748B',
    fontSize: 13,
  },
});