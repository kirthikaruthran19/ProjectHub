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

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';

import {
  getProjectById,
  getProjectActivity,
  updateProjectStatus,
  updateProjectProgress,
  assignProjectManager,
  removeProjectManager,
} from '../../../services/projectService';

import {
  Project,
  ProjectActivity,
  ProjectStatus,
} from '../../../types/project';

import { useToast } from '../../../components/ToastProvider';

const STATUS_OPTIONS: ProjectStatus[] = [
  'PLANNING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
];

const STATUS_COLORS: Record<ProjectStatus, string> = {
  PLANNING: '#64748B',
  ACTIVE: '#2563EB',
  ON_HOLD: '#D97706',
  COMPLETED: '#059669',
  CANCELLED: '#DC2626',
};

const ACTION_COLORS: Record<string, string> = {
  CREATED: '#059669',
  UPDATED: '#2563EB',
  STATUS_CHANGED: '#D97706',
  MANAGER_ASSIGNED: '#7C3AED',
  MANAGER_CHANGED: '#7C3AED',
  MANAGER_REMOVED: '#DC2626',
  PROGRESS_UPDATED: '#0891B2',
};

const formatLabel = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

const formatDate = (value: string) => {
  if (!value) return 'Not specified';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (value: string) => {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ProjectDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showToast } = useToast();

  const projectId = Number(id);

  const [project, setProject] = useState<Project | null>(null);
  const [activities, setActivities] = useState<ProjectActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [showStatusOptions, setShowStatusOptions] = useState(false);

  const [progressInput, setProgressInput] = useState('0');
  const [managerInput, setManagerInput] = useState('');

  const loadDetails = useCallback(async (refresh = false) => {
    if (!Number.isInteger(projectId) || projectId <= 0) {
      showToast('Invalid project ID.', 'error');
      setLoading(false);
      return;
    }

    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [projectData, activityData] = await Promise.all([
        getProjectById(projectId),
        getProjectActivity(projectId),
      ]);

      setProject(projectData);
      setActivities(activityData);

      setProgressInput(String(projectData.progress));
      setManagerInput(
        projectData.project_manager
          ? String(projectData.project_manager)
          : ''
      );
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load project details.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadDetails();
    }, [loadDetails])
  );

  const handleStatusUpdate = async (status: ProjectStatus) => {
    if (!project || status === project.status) {
      setShowStatusOptions(false);
      return;
    }

    try {
      setActionLoading(true);

      await updateProjectStatus(project.id, status);

      showToast('Project status updated successfully.', 'success');

      setShowStatusOptions(false);

      await loadDetails(true);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update project status.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleProgressUpdate = async () => {
    if (!project) return;

    const progress = Number(progressInput);

    if (
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      showToast('Progress must be between 0 and 100.', 'error');
      return;
    }

    try {
      setActionLoading(true);

      await updateProjectProgress(project.id, progress);

      showToast('Project progress updated.', 'success');

      await loadDetails(true);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update progress.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignManager = async () => {
    if (!project) return;

    const managerId = Number(managerInput.trim());

    if (!Number.isInteger(managerId) || managerId <= 0) {
      showToast('Enter a valid Project Lead user ID.', 'error');
      return;
    }

    try {
      setActionLoading(true);

      await assignProjectManager(project.id, managerId);

      showToast('Project Lead assigned successfully.', 'success');

      await loadDetails(true);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to assign Project Lead.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveManager = async () => {
    if (!project || !project.project_manager) return;

    try {
      setActionLoading(true);

      await removeProjectManager(project.id);

      showToast('Project Lead removed successfully.', 'success');

      await loadDetails(true);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to remove Project Lead.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>
          Loading project details...
        </Text>
      </View>
    );
  }

  if (!project) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={42}
          color="#94A3B8"
        />

        <Text style={styles.notFoundTitle}>
          Project Not Found
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusColor = STATUS_COLORS[project.status];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDetails(true)}
          tintColor="#2563EB"
        />
      }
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
          <Text style={styles.pageTitle}>Project Details</Text>
        </View>

        <TouchableOpacity
          style={styles.headerEditButton}
          onPress={() =>
            router.push(`/(admin)/projects/edit/${project.id}` as any)
          }
        >
          <Ionicons name="create-outline" size={19} color="#2563EB" />
          <Text style={styles.headerEditText}>Edit</Text>
        </TouchableOpacity>
      </View>

      {/* PROJECT SUMMARY */}

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.projectIcon}>
            <Ionicons
              name="folder-open-outline"
              size={26}
              color="#2563EB"
            />
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${statusColor}15` },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusColor },
              ]}
            />

            <Text style={[styles.statusText, { color: statusColor }]}>
              {formatLabel(project.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.projectCode}>
          {project.project_code}
        </Text>

        <Text style={styles.projectName}>
          {project.project_name}
        </Text>

        <Text style={styles.projectDescription}>
          {project.description || 'No project description available.'}
        </Text>

        <View style={styles.summaryDivider} />

        <View style={styles.summaryInfoRow}>
          <View style={styles.summaryInfo}>
            <Text style={styles.infoLabel}>CLIENT</Text>
            <Text style={styles.infoValue}>
              {project.client_name || 'Not assigned'}
            </Text>
          </View>

          <View style={styles.summaryInfo}>
            <Text style={styles.infoLabel}>PRIORITY</Text>
            <Text style={styles.infoValue}>
              {formatLabel(project.priority)}
            </Text>
          </View>
        </View>
      </View>

      {/* PROJECT PROGRESS */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Project Progress</Text>

        <View style={styles.progressHeader}>
          <Text style={styles.progressDescription}>
            Current completion
          </Text>

          <Text style={styles.progressValue}>
            {project.progress}%
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.min(project.progress, 100)}%` },
            ]}
          />
        </View>

        <View style={styles.updateRow}>
          <TextInput
            style={styles.progressInput}
            value={progressInput}
            onChangeText={setProgressInput}
            keyboardType="numeric"
            placeholder="Enter progress"
            placeholderTextColor="#94A3B8"
          />

          <TouchableOpacity
            style={styles.primaryButton}
            disabled={actionLoading}
            onPress={handleProgressUpdate}
          >
            <Text style={styles.primaryButtonText}>
              Update Progress
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* PROJECT STATUS */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Project Status</Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setShowStatusOptions(!showStatusOptions)}
        >
          <Text style={styles.selectText}>
            {formatLabel(project.status)}
          </Text>

          <Ionicons
            name="chevron-down"
            size={19}
            color="#64748B"
          />
        </TouchableOpacity>

        {showStatusOptions && (
          <View style={styles.statusOptions}>
            {STATUS_OPTIONS.map((status) => {
              const selected = status === project.status;

              return (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.statusOption,
                    selected && styles.statusOptionActive,
                  ]}
                  onPress={() => handleStatusUpdate(status)}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      selected && styles.statusOptionTextActive,
                    ]}
                  >
                    {formatLabel(status)}
                  </Text>

                  {selected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#2563EB"
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* PROJECT INFORMATION */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Project Information</Text>

        <InfoRow
          icon="business-outline"
          label="Client"
          value={project.client_name || 'Not assigned'}
        />

        <InfoRow
          icon="calendar-outline"
          label="Start Date"
          value={formatDate(project.start_date)}
        />

        <InfoRow
          icon="calendar-number-outline"
          label="End Date"
          value={formatDate(project.end_date)}
        />

        <InfoRow
          icon="wallet-outline"
          label="Budget"
          value={`₹ ${Number(project.budget || 0).toLocaleString('en-IN')}`}
        />

        <InfoRow
          icon="flag-outline"
          label="Priority"
          value={formatLabel(project.priority)}
        />

        <InfoRow
          icon="person-outline"
          label="Created By"
          value={project.created_by_name || 'Not available'}
        />

        <InfoRow
          icon="time-outline"
          label="Created On"
          value={formatDateTime(project.created_at)}
        />
      </View>

      {/* PROJECT LEAD */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Project Lead</Text>

        <View style={styles.managerCard}>
          <View style={styles.managerAvatar}>
            <Ionicons
              name="person-outline"
              size={23}
              color="#2563EB"
            />
          </View>

          <View style={styles.managerDetails}>
            <Text style={styles.managerName}>
              {project.project_manager_name || 'No Project Lead assigned'}
            </Text>

            <Text style={styles.managerRole}>
              {project.project_manager
                ? `User ID: ${project.project_manager}`
                : 'Assign a Project Lead to this project.'}
            </Text>
          </View>
        </View>

        <Text style={styles.inputLabel}>
          Project Lead User ID
        </Text>

        <TextInput
          style={styles.input}
          value={managerInput}
          onChangeText={setManagerInput}
          keyboardType="numeric"
          placeholder="Enter active Project Lead user ID"
          placeholderTextColor="#94A3B8"
        />

        <TouchableOpacity
          style={styles.primaryButtonFull}
          disabled={actionLoading}
          onPress={handleAssignManager}
        >
          <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />

          <Text style={styles.primaryButtonText}>
            Assign Project Lead
          </Text>
        </TouchableOpacity>

        {project.project_manager && (
          <TouchableOpacity
            style={styles.removeButton}
            disabled={actionLoading}
            onPress={handleRemoveManager}
          >
            <Ionicons name="person-remove-outline" size={17} color="#DC2626" />

            <Text style={styles.removeButtonText}>
              Remove Project Lead
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ACTIVITY HISTORY */}

      <View style={styles.section}>
        <View style={styles.activityHeader}>
          <View>
            <Text style={styles.sectionTitle}>Activity History</Text>
            <Text style={styles.activitySubtitle}>
              Project updates and actions
            </Text>
          </View>

          <View style={styles.activityCount}>
            <Text style={styles.activityCountText}>
              {activities.length}
            </Text>
          </View>
        </View>

        {activities.length === 0 ? (
          <View style={styles.emptyActivity}>
            <Ionicons
              name="time-outline"
              size={28}
              color="#94A3B8"
            />

            <Text style={styles.emptyActivityText}>
              No activity history available.
            </Text>
          </View>
        ) : (
          activities.map((activity, index) => (
            <View key={activity.id} style={styles.timelineItem}>
              <View style={styles.timelineLeft}>
                <View
                  style={[
                    styles.timelineDot,
                    {
                      backgroundColor:
                        ACTION_COLORS[activity.action] || '#64748B',
                    },
                  ]}
                />

                {index !== activities.length - 1 && (
                  <View style={styles.timelineLine} />
                )}
              </View>

              <View style={styles.timelineContent}>
                <Text style={styles.activityAction}>
                  {formatLabel(activity.action)}
                </Text>

                <Text style={styles.activityDescription}>
                  {activity.description}
                </Text>

                <Text style={styles.activityPerformer}>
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

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={17} color="#64748B" />
      </View>

      <View style={styles.infoDetails}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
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

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FF',
    padding: 25,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#64748B',
  },

  notFoundTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172554',
    marginVertical: 15,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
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
    letterSpacing: 1.2,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172554',
    marginTop: 4,
  },

  headerEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
  },

  headerEditText: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '700',
  },

  summaryCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    marginBottom: 17,
  },

  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  projectIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },

  projectCode: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
    marginTop: 20,
  },

  projectName: {
    fontSize: 21,
    fontWeight: '800',
    color: '#172554',
    marginTop: 6,
  },

  projectDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 21,
    marginTop: 9,
  },

  summaryDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 19,
  },

  summaryInfoRow: {
    flexDirection: 'row',
    gap: 20,
  },

  summaryInfo: {
    flex: 1,
  },

  section: {
    backgroundColor: '#FFFFFF',
    padding: 19,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172554',
    marginBottom: 17,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  progressDescription: {
    fontSize: 12,
    color: '#64748B',
  },

  progressValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2563EB',
  },

  progressTrack: {
    height: 9,
    borderRadius: 10,
    backgroundColor: '#E8EEF8',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },

  updateRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 17,
  },

  progressInput: {
    flex: 1,
    height: 44,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    color: '#172554',
    outlineStyle: 'none' as any,
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 15,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  selectButton: {
    height: 47,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  selectText: {
    fontSize: 13,
    color: '#172554',
    fontWeight: '600',
  },

  statusOptions: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 7,
  },

  statusOption: {
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  statusOptionActive: {
    backgroundColor: '#EFF6FF',
  },

  statusOptionText: {
    fontSize: 12,
    color: '#475569',
  },

  statusOptionTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  infoIcon: {
    width: 35,
    height: 35,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoDetails: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 4,
  },

  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },

  managerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    padding: 13,
    borderRadius: 11,
    marginBottom: 17,
  },

  managerAvatar: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  managerDetails: {
    flex: 1,
  },

  managerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172554',
  },

  managerRole: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },

  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },

  input: {
    height: 46,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#172554',
    marginBottom: 12,
    outlineStyle: 'none' as any,
  },

  primaryButtonFull: {
    height: 45,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 14,
    paddingVertical: 10,
  },

  removeButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },

  activityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  activitySubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: -10,
    marginBottom: 15,
  },

  activityCount: {
    minWidth: 29,
    height: 29,
    paddingHorizontal: 8,
    borderRadius: 15,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  activityCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },

  emptyActivity: {
    alignItems: 'center',
    paddingVertical: 25,
    gap: 9,
  },

  emptyActivityText: {
    fontSize: 12,
    color: '#94A3B8',
  },

  timelineItem: {
    flexDirection: 'row',
    minHeight: 105,
  },

  timelineLeft: {
    width: 22,
    alignItems: 'center',
  },

  timelineDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginTop: 4,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginTop: 4,
  },

  timelineContent: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 20,
  },

  activityAction: {
    fontSize: 12,
    fontWeight: '800',
    color: '#172554',
  },

  activityDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
    marginTop: 5,
  },

  activityPerformer: {
    fontSize: 10,
    color: '#475569',
    marginTop: 7,
  },

  activityDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
});