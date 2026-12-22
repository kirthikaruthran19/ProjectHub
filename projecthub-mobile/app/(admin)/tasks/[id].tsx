import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useLocalSearchParams, router } from 'expo-router';

import {
  getTaskById,
  getTaskActivity,
  updateTaskStatus,
  updateTaskProgress,
} from '../../../services/taskService';

import {
  Task,
  TaskActivity,
  TaskStatus,
} from '../../../types/task';

import { useToast } from '../../../components/ToastProvider';
import TaskCommentsSection from '../../../components/tasks/TaskCommentsSection';
import TaskAttachmentsSection from '../../../components/tasks/TaskAttachmentsSection';

// ==========================================================
// COLORS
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
  green: '#059669',
  red: '#DC2626',
  orange: '#D97706',
};

// ==========================================================
// STATUS CONFIGURATION
// ==========================================================

const STATUS_OPTIONS: TaskStatus[] = [
  'TODO',
  'IN_PROGRESS',
  'IN_REVIEW',
  'BLOCKED',
  'COMPLETED',
  'CANCELLED',
];

const getStatusColor = (status: TaskStatus) => {
  switch (status) {
    case 'COMPLETED':
      return '#059669';

    case 'IN_PROGRESS':
      return '#2563EB';

    case 'IN_REVIEW':
      return '#7C3AED';

    case 'BLOCKED':
      return '#DC2626';

    case 'CANCELLED':
      return '#64748B';

    default:
      return '#D97706';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'CRITICAL':
      return '#DC2626';

    case 'HIGH':
      return '#EA580C';

    case 'MEDIUM':
      return '#2563EB';

    default:
      return '#059669';
  }
};

const formatLabel = (value: string) => {
  return value.replace(/_/g, ' ');
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Not specified';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ==========================================================
// TASK DETAILS SCREEN
// ==========================================================

export default function TaskDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { showToast } = useToast();

  const [task, setTask] = useState<Task | null>(null);

  const [activities, setActivities] = useState<TaskActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingProgress, setUpdatingProgress] = useState(false);

  const [progressInput, setProgressInput] = useState('0');

  // ========================================================
  // LOAD TASK DETAILS
  // ========================================================

  const loadTaskDetails = useCallback(async () => {
    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
      showToast('Invalid task ID.', 'error');
      setLoading(false);
      return;
    }

    try {
      const taskId = Number(id);

      const [taskResponse, activityResponse] = await Promise.all([
        getTaskById(taskId),
        getTaskActivity(taskId),
      ]);

      setTask(taskResponse);
      setActivities(activityResponse);
      setProgressInput(String(taskResponse.progress ?? 0));

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load task details.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadTaskDetails();
  }, [loadTaskDetails]);

  // ========================================================
  // REFRESH
  // ========================================================

  const handleRefresh = () => {
    setRefreshing(true);
    loadTaskDetails();
  };

  // ========================================================
  // UPDATE STATUS
  // ========================================================

  const handleStatusUpdate = async (status: TaskStatus) => {
    if (!task || updatingStatus || task.status === status) {
      return;
    }

    try {
      setUpdatingStatus(true);

      const updatedTask = await updateTaskStatus(
        task.id,
        status
      );

      setTask(updatedTask);
      setProgressInput(String(updatedTask.progress ?? 0));

      showToast('Task status updated successfully.', 'success');

      await loadTaskDetails();

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update task status.',
        'error'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  // ========================================================
  // UPDATE PROGRESS
  // ========================================================

  const handleProgressUpdate = async () => {
    if (!task || updatingProgress) return;

    const progress = Number(progressInput);

    if (
      !Number.isFinite(progress) ||
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      showToast(
        'Progress must be a whole number between 0 and 100.',
        'error'
      );
      return;
    }

    try {
      setUpdatingProgress(true);

      const updatedTask = await updateTaskProgress(
        task.id,
        progress
      );

      setTask(updatedTask);
      setProgressInput(String(updatedTask.progress));

      showToast('Task progress updated successfully.', 'success');

      await loadTaskDetails();

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update task progress.',
        'error'
      );
    } finally {
      setUpdatingProgress(false);
    }
  };

  // ========================================================
  // REUSABLE INFORMATION ROW
  // ========================================================

  const InfoRow = ({
    label,
    value,
  }: {
    label: string;
    value: string;
  }) => (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>

      <Text style={styles.infoValue}>
        {value || 'Not available'}
      </Text>
    </View>
  );

  // ========================================================
  // LOADING SCREEN
  // ========================================================

  if (loading) {
    return (
      <View style={styles.centerContainer}>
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

  // ========================================================
  // ERROR SCREEN
  // ========================================================

  if (!task) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>
          Task Not Found
        </Text>

        <Text style={styles.errorDescription}>
          The requested task could not be loaded.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ========================================================
  // MAIN SCREEN
  // ========================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      >

        {/* HEADER */}

        <View style={styles.header}>
          <View style={styles.headerTextContainer}>
            <TouchableOpacity
              onPress={() => router.back()}
            >
              <Text style={styles.backLink}>
                ← Back to Tasks
              </Text>
            </TouchableOpacity>

            <Text style={styles.headerTitle}>
              Task Details
            </Text>

            <Text style={styles.headerSubtitle}>
              View task information, assignments and progress.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
  router.push(
    `/(admin)/tasks/edit/${task.id}` as never
  )
}
          >
            <Text style={styles.editButtonText}>
              Edit Task
            </Text>
          </TouchableOpacity>
        </View>

        {/* TASK OVERVIEW */}

        <View style={styles.card}>
          <View style={styles.taskHeader}>
            <View style={styles.taskCodeContainer}>
              <Text style={styles.taskCode}>
                {task.task_code}
              </Text>

              <Text style={styles.taskTitle}>
                {task.title}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: `${getStatusColor(task.status)}15`,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: getStatusColor(task.status) },
                ]}
              >
                {formatLabel(task.status)}
              </Text>
            </View>
          </View>

          <Text style={styles.description}>
            {task.description || 'No description provided.'}
          </Text>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.priorityBadge,
                {
                  backgroundColor: `${getPriorityColor(task.priority)}15`,
                },
              ]}
            >
              <Text
                style={[
                  styles.priorityText,
                  { color: getPriorityColor(task.priority) },
                ]}
              >
                {task.priority} PRIORITY
              </Text>
            </View>
          </View>

          {/* PROGRESS */}

          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>
                Task Progress
              </Text>

              <Text style={styles.progressPercentage}>
                {task.progress}%
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${task.progress}%` },
                ]}
              />
            </View>
          </View>
        </View>

        {/* PROJECT INFORMATION */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Project Information
          </Text>

          <InfoRow
            label="Project"
            value={task.project_name}
          />

          <InfoRow
            label="Project ID"
            value={String(task.project)}
          />

          <InfoRow
            label="Team"
            value={task.team_name || 'Not assigned'}
          />

          <InfoRow
            label="Team ID"
            value={task.team ? String(task.team) : 'Not assigned'}
          />
        </View>

        {/* ASSIGNMENT INFORMATION */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Assignment Information
          </Text>

          <InfoRow
            label="Assigned Employee"
            value={task.employee_name}
          />

          <InfoRow
            label="Employee Code"
            value={task.employee_code}
          />

          <InfoRow
            label="Employee ID"
            value={String(task.assigned_to)}
          />

          <InfoRow
            label="Assigned By"
            value={task.assigned_by_name || 'Not available'}
          />
        </View>

        {/* SCHEDULE */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Schedule Information
          </Text>

          <InfoRow
            label="Start Date"
            value={formatDate(task.start_date)}
          />

          <InfoRow
            label="Due Date"
            value={formatDate(task.due_date)}
          />

          <InfoRow
            label="Created On"
            value={formatDateTime(task.created_at)}
          />

          <InfoRow
            label="Last Updated"
            value={formatDateTime(task.updated_at)}
          />
        </View>

        {/* WORK HOURS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Work Hours
          </Text>

          <View style={styles.hoursContainer}>
            <View style={styles.hoursBox}>
              <Text style={styles.hoursLabel}>
                Estimated Hours
              </Text>

              <Text style={styles.hoursValue}>
                {task.estimated_hours}
              </Text>
            </View>

            <View style={styles.hoursBox}>
              <Text style={styles.hoursLabel}>
                Actual Hours
              </Text>

              <Text style={styles.hoursValue}>
                {task.actual_hours}
              </Text>
            </View>
          </View>
        </View>

        {/* UPDATE PROGRESS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Update Progress
          </Text>

          <Text style={styles.helperText}>
            Enter task completion percentage (0–100).
          </Text>

          <View style={styles.progressUpdateRow}>
            <TextInput
              style={styles.progressInput}
              value={progressInput}
              onChangeText={setProgressInput}
              keyboardType="numeric"
              placeholder="Enter progress"
              placeholderTextColor="#94A3B8"
            />

            <TouchableOpacity
              style={[
                styles.primaryButton,
                updatingProgress && styles.disabledButton,
              ]}
              onPress={handleProgressUpdate}
              disabled={updatingProgress}
            >
              {updatingProgress ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  Update
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* UPDATE STATUS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Update Task Status
          </Text>

          <View style={styles.statusOptions}>
            {STATUS_OPTIONS.map((status) => {
              const active = task.status === status;

              return (
                <TouchableOpacity
                  key={status}
                  disabled={updatingStatus || active}
                  onPress={() => handleStatusUpdate(status)}
                  style={[
                    styles.statusOption,
                    active && {
                      backgroundColor: `${getStatusColor(status)}15`,
                      borderColor: getStatusColor(status),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      active && {
                        color: getStatusColor(status),
                      },
                    ]}
                  >
                    {formatLabel(status)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {updatingStatus && (
            <ActivityIndicator
              color={COLORS.primary}
              style={styles.statusLoader}
            />
          )}
        </View>

        {/* ACTIVITY HISTORY */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Activity History
          </Text>

          {activities.length === 0 ? (
            <View style={styles.emptyActivity}>
              <Text style={styles.emptyActivityTitle}>
                No Activity Yet
              </Text>

              <Text style={styles.emptyActivityText}>
                Task activity will appear here when changes are made.
              </Text>
            </View>
          ) : (
            activities.map((activity) => (
              <View
                key={activity.id}
                style={styles.activityItem}
              >
                <View style={styles.timeline}>
                  <View style={styles.timelineDot} />
                  <View style={styles.timelineLine} />
                </View>

                <View style={styles.activityContent}>
                  <Text style={styles.activityAction}>
                    {formatLabel(activity.action)}
                  </Text>

                  <Text style={styles.activityDescription}>
                    {activity.description}
                  </Text>

                  <Text style={styles.activityUser}>
                    By {activity.performed_by_name || 'System'}
                  </Text>

                  <Text style={styles.activityDate}>
                    {formatDateTime(activity.created_at)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* TASK ATTACHMENTS */}

        <TaskAttachmentsSection
          taskId={task.id}
        />

        {/* TASK COMMENTS */}

        <TaskCommentsSection
          taskId={task.id}
        />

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
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 25,
  },

  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 13,
  },

  errorTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.navy,
  },

  errorDescription: {
    marginTop: 8,
    color: COLORS.muted,
    fontSize: 13,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 22,
  },

  headerTextContainer: {
    flex: 1,
  },

  backLink: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.navy,
  },

  headerSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  editButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderRadius: 10,
  },

  editButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  card: {
    backgroundColor: COLORS.white,
    padding: 21,
    borderRadius: 16,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#EDF2F7',
    elevation: 2,
  },

  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 12,
  },

  taskCodeContainer: {
    flex: 1,
  },

  taskCode: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },

  taskTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.navy,
  },

  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },

  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },

  description: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 21,
    marginTop: 15,
  },

  badgeRow: {
    flexDirection: 'row',
    marginTop: 16,
  },

  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },

  priorityText: {
    fontSize: 10,
    fontWeight: '800',
  },

  progressSection: {
    marginTop: 24,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  progressPercentage: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },

  progressTrack: {
    height: 9,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 20,
    backgroundColor: COLORS.primary,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
    marginBottom: 18,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 15,
  },

  infoLabel: {
    flex: 1,
    fontSize: 12,
    color: COLORS.muted,
  },

  infoValue: {
    flex: 1.2,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },

  hoursContainer: {
    flexDirection: 'row',
    gap: 14,
  },

  hoursBox: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F5F8FF',
    borderRadius: 12,
  },

  hoursLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },

  hoursValue: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 8,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 13,
  },

  progressUpdateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  progressInput: {
    flex: 1,
    height: 47,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.navy,
    backgroundColor: COLORS.white,
  },

  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    minHeight: 45,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.6,
  },

  statusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  statusOption: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },

  statusOptionText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },

  statusLoader: {
    marginTop: 15,
  },

  emptyActivity: {
    paddingVertical: 20,
    alignItems: 'center',
  },

  emptyActivityTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navy,
  },

  emptyActivityText: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 7,
    textAlign: 'center',
  },

  activityItem: {
    flexDirection: 'row',
    minHeight: 95,
  },

  timeline: {
    width: 22,
    alignItems: 'center',
  },

  timelineDot: {
    width: 11,
    height: 11,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    marginTop: 5,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#DBEAFE',
    marginTop: 4,
  },

  activityContent: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 20,
  },

  activityAction: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.navy,
  },

  activityDescription: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 5,
    lineHeight: 18,
  },

  activityUser: {
    fontSize: 11,
    color: COLORS.primary,
    marginTop: 7,
  },

  activityDate: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 5,
  },
});