import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';

import { useLocalSearchParams, router } from 'expo-router';

import {
  getTaskById,
  updateTask,
} from '../../../../services/taskService';

import {
  Task,
  TaskPayload,
  TaskPriority,
  TaskStatus,
} from '../../../../types/task';

import { useToast } from '../../../../components/ToastProvider';

// ==========================================================
// CONSTANTS
// ==========================================================

const COLORS = {
  primary: '#2563EB',
  primaryDark: '#1E40AF',
  background: '#F5F8FF',
  white: '#FFFFFF',
  navy: '#172554',
  text: '#334155',
  muted: '#64748B',
  border: '#E2E8F0',
  danger: '#DC2626',
};

const PRIORITIES: TaskPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

const STATUSES: TaskStatus[] = [
  'TODO',
  'IN_PROGRESS',
  'IN_REVIEW',
  'BLOCKED',
  'COMPLETED',
  'CANCELLED',
];

// ==========================================================
// SCREEN
// ==========================================================

export default function EditTaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { showToast } = useToast();

  const [task, setTask] = useState<Task | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ========================================================
  // FORM STATE
  // ========================================================

  const [form, setForm] = useState({
    task_code: '',
    title: '',
    description: '',
    project: '',
    team: '',
    assigned_to: '',
    start_date: '',
    due_date: '',
    priority: 'MEDIUM' as TaskPriority,
    status: 'TODO' as TaskStatus,
    progress: '0',
    estimated_hours: '0',
    actual_hours: '0',
  });

  // ========================================================
  // LOAD TASK
  // ========================================================

  useEffect(() => {
    loadTask();
  }, [id]);

  const loadTask = async () => {
    if (!id) {
      showToast('Invalid task ID.', 'error');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const response = await getTaskById(Number(id));

      setTask(response);

      setForm({
        task_code: response.task_code || '',
        title: response.title || '',
        description: response.description || '',
        project: String(response.project || ''),
        team: response.team ? String(response.team) : '',
        assigned_to: String(response.assigned_to || ''),
        start_date: response.start_date || '',
        due_date: response.due_date || '',
        priority: response.priority,
        status: response.status,
        progress: String(response.progress ?? 0),
        estimated_hours: String(response.estimated_hours ?? 0),
        actual_hours: String(response.actual_hours ?? 0),
      });

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load task details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================================
  // FORM HANDLER
  // ========================================================

  const handleChange = (key: string, value: string) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // ========================================================
  // VALIDATION
  // ========================================================

  const validateForm = (): boolean => {
    if (!form.task_code.trim()) {
      showToast('Task code is required.', 'error');
      return false;
    }

    if (!form.title.trim()) {
      showToast('Task title is required.', 'error');
      return false;
    }

    if (!form.project || Number(form.project) <= 0) {
      showToast('Enter a valid project ID.', 'error');
      return false;
    }

    if (!form.assigned_to || Number(form.assigned_to) <= 0) {
      showToast('Enter a valid employee ID.', 'error');
      return false;
    }

    if (!form.due_date.trim()) {
      showToast('Due date is required.', 'error');
      return false;
    }

    if (
      form.start_date &&
      form.start_date > form.due_date
    ) {
      showToast(
        'Start date cannot be after the due date.',
        'error'
      );
      return false;
    }

    const progress = Number(form.progress);
    const estimatedHours = Number(form.estimated_hours);
    const actualHours = Number(form.actual_hours);

    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      showToast('Progress must be between 0 and 100.', 'error');
      return false;
    }

    if (!Number.isFinite(estimatedHours) || estimatedHours < 0) {
      showToast('Enter valid estimated hours.', 'error');
      return false;
    }

    if (!Number.isFinite(actualHours) || actualHours < 0) {
      showToast('Enter valid actual hours.', 'error');
      return false;
    }

    return true;
  };

  // ========================================================
  // UPDATE TASK
  // ========================================================

  const handleUpdate = async () => {
    if (!task || !validateForm()) {
      return;
    }

    try {
      setSaving(true);

      const payload: Partial<TaskPayload> = {
        task_code: form.task_code.trim().toUpperCase(),
        title: form.title.trim(),
        description: form.description.trim(),

        project: Number(form.project),

        team: form.team
          ? Number(form.team)
          : null,

        assigned_to: Number(form.assigned_to),

        start_date: form.start_date.trim() || null,
        due_date: form.due_date.trim(),

        priority: form.priority,
        status: form.status,

        progress: Number(form.progress),

        estimated_hours: Number(form.estimated_hours),
        actual_hours: Number(form.actual_hours),
      };

      await updateTask(task.id, payload);

      showToast('Task updated successfully.', 'success');

      router.replace('/(admin)/tasks' as any);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update task.',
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
    key: keyof typeof form,
    placeholder: string,
    keyboardType: 'default' | 'numeric' = 'default',
    multiline = false
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        value={form[key]}
        onChangeText={(value) => handleChange(key, value)}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        multiline={multiline}
        editable={!saving && key !== 'task_code'}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          key === 'task_code' && styles.disabledInput,
        ]}
      />
    </View>
  );

  // ========================================================
  // SELECTION BUTTONS
  // ========================================================

  const renderOptions = (
    label: string,
    options: string[],
    selected: string,
    onSelect: (value: any) => void
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.optionsContainer}>
        {options.map((option) => {
          const active = selected === option;

          return (
            <TouchableOpacity
              key={option}
              disabled={saving}
              onPress={() => onSelect(option)}
              style={[
                styles.optionButton,
                active && styles.selectedOption,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  active && styles.selectedOptionText,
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

  // ========================================================
  // LOADING
  // ========================================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading task details...
        </Text>
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>
          Task details could not be loaded.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ========================================================
  // MAIN UI
  // ========================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>
              Edit Task
            </Text>

            <Text style={styles.headerSubtitle}>
              Update task information and assignments.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelButtonText}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>

        {/* TASK INFORMATION */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Task Information
          </Text>

          {renderInput(
            'Task Code',
            'task_code',
            'Enter task code'
          )}

          {renderInput(
            'Task Title',
            'title',
            'Enter task title'
          )}

          {renderInput(
            'Description',
            'description',
            'Enter task description',
            'default',
            true
          )}
        </View>

        {/* ASSIGNMENT INFORMATION */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Project & Assignment
          </Text>

          {renderInput(
            'Project ID',
            'project',
            'Enter project ID',
            'numeric'
          )}

          {renderInput(
            'Team ID (Optional)',
            'team',
            'Enter team ID',
            'numeric'
          )}

          {renderInput(
            'Assigned Employee ID',
            'assigned_to',
            'Enter employee ID',
            'numeric'
          )}
        </View>

        {/* SCHEDULE */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Schedule
          </Text>

          {renderInput(
            'Start Date',
            'start_date',
            'YYYY-MM-DD'
          )}

          {renderInput(
            'Due Date',
            'due_date',
            'YYYY-MM-DD'
          )}

          <Text style={styles.helperText}>
            Use the date format YYYY-MM-DD.
          </Text>
        </View>

        {/* PRIORITY */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Priority
          </Text>

          {renderOptions(
            'Select Priority',
            PRIORITIES,
            form.priority,
            (value: TaskPriority) =>
              handleChange('priority', value)
          )}
        </View>

        {/* STATUS & PROGRESS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Task Progress
          </Text>

          {renderOptions(
            'Task Status',
            STATUSES,
            form.status,
            (value: TaskStatus) =>
              handleChange('status', value)
          )}

          {renderInput(
            'Progress (%)',
            'progress',
            '0 - 100',
            'numeric'
          )}
        </View>

        {/* WORK HOURS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Work Hours
          </Text>

          {renderInput(
            'Estimated Hours',
            'estimated_hours',
            'Enter estimated hours',
            'numeric'
          )}

          {renderInput(
            'Actual Hours',
            'actual_hours',
            'Enter actual hours',
            'numeric'
          )}
        </View>

        {/* SAVE BUTTON */}

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={handleUpdate}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.saveButtonText}>
              Save Changes
            </Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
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

  scrollContent: {
    padding: 20,
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 12,
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.navy,
  },

  headerSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  cancelButton: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },

  cancelButtonText: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 13,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#EDF2F7',

    ...Platform.select({
      web: {
        boxShadow: '0px 3px 12px rgba(15, 23, 42, 0.04)',
      } as any,
      default: {
        elevation: 2,
      },
    }),
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
    marginBottom: 20,
  },

  inputGroup: {
    marginBottom: 17,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },

  input: {
    width: '100%',
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.navy,
    backgroundColor: '#FFFFFF',
    outlineStyle: 'none',
  } as any,

  multilineInput: {
    minHeight: 100,
    paddingTop: 13,
  },

  disabledInput: {
    backgroundColor: '#F1F5F9',
    color: COLORS.muted,
  },

  helperText: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: -8,
  },

  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  optionButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
  },

  selectedOption: {
    backgroundColor: '#EFF6FF',
    borderColor: COLORS.primary,
  },

  optionText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },

  selectedOptionText: {
    color: COLORS.primaryDark,
  },

  saveButton: {
    backgroundColor: COLORS.primary,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 5,
  },

  saveButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.6,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 20,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 12,
  },

  errorText: {
    fontSize: 15,
    color: COLORS.danger,
    fontWeight: '700',
  },

  backButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
  },

  backButtonText: {
    color: COLORS.white,
    fontWeight: '700',
  },
});