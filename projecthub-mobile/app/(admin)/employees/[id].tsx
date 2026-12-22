import React, { useCallback, useRef, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import {
  useLocalSearchParams,
  useRouter,
  useFocusEffect,
} from 'expo-router';

import {
  employeeService,
  Employee,
  ReportingManager,
  EmployeeActivity,
  PaginatedResponse,
} from '../../../services/employeeService';
import { useToast } from '../../../components/ToastProvider';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  background: '#F4F6FB',
  white: '#FFFFFF',
  primary: '#3157D5',
  text: '#17213A',
  muted: '#7C879D',
  border: '#E8ECF3',
  green: '#15966B',
  red: '#D94A55',
  orange: '#D98A25',
};

// ======================================================
// HELPERS
// ======================================================

const formatValue = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') {
    return 'Not provided';
  }

  return String(value);
};

const formatStatus = (value?: string) => {
  if (!value) return 'Not available';

  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase());
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return COLORS.green;

    case 'ON_LEAVE':
      return COLORS.orange;

    case 'INACTIVE':
    case 'TERMINATED':
      return COLORS.red;

    default:
      return COLORS.muted;
  }
};

const getActivityIcon = (
  action: string
): keyof typeof Ionicons.glyphMap => {
  switch (action) {
    case 'CREATED':
      return 'person-add-outline';
    case 'UPDATED':
      return 'create-outline';
    case 'ACTIVATED':
      return 'checkmark-circle-outline';
    case 'DEACTIVATED':
      return 'person-remove-outline';
    case 'MANAGER_ASSIGNED':
    case 'MANAGER_CHANGED':
      return 'people-outline';
    case 'MANAGER_REMOVED':
      return 'person-remove-outline';
    case 'PASSWORD_RESET':
      return 'lock-closed-outline';
    default:
      return 'time-outline';
  }
};

const formatActivityDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function EmployeeDetailsScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const params = useLocalSearchParams<{ id: string }>();

  const employeeId = Number(params.id);

  const [employee, setEmployee] = useState<Employee | null>(null);

  const [loading, setLoading] = useState(true);

  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState('');

  const [availableManagers, setAvailableManagers] = useState<ReportingManager[]>([]);
  const [showManagerOptions, setShowManagerOptions] = useState(false);
  const [managerLoading, setManagerLoading] = useState(false);

  // Employee activity history
  const [activities, setActivities] = useState<EmployeeActivity[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityHasMore, setActivityHasMore] = useState(false);
  const [activityError, setActivityError] = useState('');

  const [confirmation, setConfirmation] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const confirmationResolver = useRef<((confirmed: boolean) => void) | null>(null);

  const confirmAction = useCallback(
    (title: string, message: string): Promise<boolean> =>
      new Promise(resolve => {
        confirmationResolver.current = resolve;
        setConfirmation({ title, message });
      }),
    []
  );

  const closeConfirmation = (confirmed: boolean) => {
    setConfirmation(null);
    confirmationResolver.current?.(confirmed);
    confirmationResolver.current = null;
  };

  // ====================================================
  // LOAD EMPLOYEE
  // ====================================================

  const fetchEmployee = useCallback(async () => {
    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      setError('Invalid employee ID.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await employeeService.getEmployee(employeeId);

      setEmployee(response);

    } catch (err: any) {
      console.error('Employee details error:', err);

      setError(
        err?.message || 'Unable to load employee information.'
      );

    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  const fetchEmployeeActivity = useCallback(
    async (page = 1, append = false) => {
      if (!Number.isInteger(employeeId) || employeeId <= 0) {
        return;
      }

      try {
        setActivityLoading(true);
        setActivityError('');

        const response = await employeeService.getEmployeeActivity(
          employeeId,
          page
        );

        let records: EmployeeActivity[] = [];
        let hasNextPage = false;

        if (Array.isArray(response)) {
          records = response;
        } else {
          records = response.results;
          hasNextPage = Boolean(response.next);
        }

        setActivities(current =>
          append ? [...current, ...records] : records
        );
        setActivityHasMore(hasNextPage);
        setActivityPage(page);
      } catch (err: any) {
        console.error('Employee activity history error:', err);

        const message =
          err?.message || 'Unable to load employee activity history.';

        setActivityError(message);
        showToast(message, 'error');
      } finally {
        setActivityLoading(false);
      }
    },
    [employeeId, showToast]
  );
  useFocusEffect(
    useCallback(() => {
      fetchEmployee();
      fetchEmployeeActivity(1, false);
    }, [fetchEmployee, fetchEmployeeActivity])
  );

  // ====================================================
  // ACTIVATE / DEACTIVATE
  // ====================================================

  const handleAccountStatus = async () => {
    if (!employee || actionLoading) return;

    const isActive = employee.is_account_active;

    // Do not reactivate terminated employees.
    if (
      !isActive &&
      employee.employment_status === 'TERMINATED'
    ) {
      const message =
        'A terminated employee cannot be reactivated through this action.';

      showToast(message, 'warning');
      return;
    }

    const confirmed = await confirmAction(
      isActive ? 'Deactivate Employee' : 'Activate Employee',
      isActive
        ? 'Are you sure you want to deactivate this employee account?'
        : 'Are you sure you want to activate this employee account?'
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      if (isActive) {
        await employeeService.deactivateEmployee(employee.id);
      } else {
        await employeeService.activateEmployee(employee.id);
      }

      await fetchEmployee();

      showToast(
        isActive
          ? 'Employee deactivated successfully.'
          : 'Employee activated successfully.',
        'success'
      );

    } catch (err: any) {
      console.error('Employee status update error:', err);

      showToast(
        err?.message || 'Unable to update employee status.',
        'error'
      );

    } finally {
      setActionLoading(false);
    }
  };

  // ====================================================
  // REPORTING MANAGER ACTIONS
  // ====================================================

  const handleToggleManagerOptions = async () => {
    if (managerLoading) return;

    // Close the list when it is already open.
    if (showManagerOptions) {
      setShowManagerOptions(false);
      return;
    }

    try {
      setManagerLoading(true);

      const response = await employeeService.getAvailableManagers();

      // The endpoint normally returns an array. This also safely handles
      // a paginated response if the API configuration changes later.
      const managers = Array.isArray(response)
        ? response
        : (response as any)?.results ?? [];

      setAvailableManagers(managers);
      setShowManagerOptions(true);

      console.log('Available reporting managers:', managers);
    } catch (err: any) {
      console.error('Failed to load reporting managers:', err);

      const message =
        err?.message || 'Unable to load reporting managers. Please try again.';

      showToast(message, 'error');
    } finally {
      setManagerLoading(false);
    }
  };

  const handleAssignManager = async (manager: ReportingManager) => {
    if (!employee || managerLoading) return;

    try {
      setManagerLoading(true);
      await employeeService.assignReportingManager(employee.id, manager.id);
      setShowManagerOptions(false);
      await fetchEmployee();

      showToast(
        `Reporting manager assigned: ${manager.full_name}`,
        'success'
      );
    } catch (err: any) {
      console.error('Assign manager error:', err);
      showToast(
        err?.message || 'Unable to assign reporting manager.',
        'error'
      );
    } finally {
      setManagerLoading(false);
    }
  };

  const handleRemoveManager = async () => {
    if (!employee || managerLoading || !employee.reporting_manager) return;

    const confirmed = await confirmAction(
      'Remove Reporting Manager',
      'Are you sure you want to remove the current reporting manager?'
    );

    if (!confirmed) return;

    try {
      setManagerLoading(true);
      await employeeService.removeReportingManager(employee.id);
      setShowManagerOptions(false);
      await fetchEmployee();

      showToast('Reporting manager removed successfully.', 'success');
    } catch (err: any) {
      console.error('Remove manager error:', err);
      showToast(
        err?.message || 'Unable to remove reporting manager.',
        'error'
      );
    } finally {
      setManagerLoading(false);
    }
  };

  // ====================================================
  // INFORMATION ROW
  // ====================================================

  const infoRow = (
    label: string,
    value?: string | number | null,
    icon?: keyof typeof Ionicons.glyphMap
  ) => (
    <View style={styles.infoRow}>
      <View style={styles.infoLeft}>
        {icon && (
          <Ionicons
            name={icon}
            size={17}
            color={COLORS.muted}
          />
        )}

        <Text style={styles.infoLabel}>{label}</Text>
      </View>

      <Text style={styles.infoValue}>
        {formatValue(value)}
      </Text>
    </View>
  );

  // ====================================================
  // SECTION
  // ====================================================

  const section = (
    title: string,
    icon: keyof typeof Ionicons.glyphMap,
    content: React.ReactNode
  ) => (
    <View style={styles.card}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Ionicons
            name={icon}
            size={20}
            color={COLORS.primary}
          />
        </View>

        <Text style={styles.sectionTitle}>{title}</Text>
      </View>

      {content}
    </View>
  );

  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />

        <Text style={styles.loadingText}>
          Loading employee details...
        </Text>
      </View>
    );
  }

  // ====================================================
  // ERROR
  // ====================================================

  if (error || !employee) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="alert-circle-outline"
          size={45}
          color={COLORS.red}
        />

        <Text style={styles.errorTitle}>
          Unable to Load Employee
        </Text>

        <Text style={styles.errorText}>
          {error || 'Employee record not found.'}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={fetchEmployee}
        >
          <Text style={styles.primaryButtonText}>
            Try Again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backLink}
        >
          <Text style={styles.backLinkText}>
            Back to Employees
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ====================================================
  // DERIVED VALUES
  // ====================================================

  const accountActive = employee.is_account_active;

  const statusColor = getStatusColor(
    employee.employment_status
  );

  const fullName =
    `${employee.first_name || ''} ${employee.last_name || ''}`.trim() ||
    employee.username;

  // ====================================================
  // MAIN UI
  // ====================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* BACK BUTTON */}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={19}
            color={COLORS.text}
          />

          <Text style={styles.backText}>
            Employee Directory
          </Text>
        </TouchableOpacity>

        {/* PROFILE HEADER */}

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {fullName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.employeeName}>
                {fullName}
              </Text>

              <Text style={styles.designation}>
                {employee.designation_name || "No designation"}
              </Text>

              <Text style={styles.employeeCode}>
                {employee.employee_code}
              </Text>
            </View>
          </View>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: `${statusColor}15` },
              ]}
            >
              <Text style={{ color: statusColor, fontSize: 11, fontWeight: '800' }}>
                {formatStatus(employee.employment_status)}
              </Text>
            </View>

            <View
              style={[
                styles.badge,
                {
                  backgroundColor: accountActive
                    ? '#E7F7F0'
                    : '#FFF0F1',
                },
              ]}
            >
              <Text
                style={{
                  color: accountActive ? COLORS.green : COLORS.red,
                  fontSize: 11,
                  fontWeight: '800',
                }}
              >
                {accountActive ? 'Account Active' : 'Account Inactive'}
              </Text>
            </View>
          </View>

          {/* ACTIONS */}

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() =>
                router.push(`/(admin)/employees/edit/${employee.id}` as any)
              }
            >
              <Ionicons
                name="create-outline"
                size={17}
                color={COLORS.primary}
              />

              <Text style={styles.editButtonText}>
                Edit Employee
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.statusButton,
                {
                  backgroundColor: accountActive
                    ? COLORS.red
                    : COLORS.green,
                },
              ]}
              onPress={handleAccountStatus}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Ionicons
                    name={accountActive ? 'person-remove-outline' : 'person-add-outline'}
                    size={17}
                    color={COLORS.white}
                  />

                  <Text style={styles.statusButtonText}>
                    {accountActive ? 'Deactivate' : 'Activate'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* ACCOUNT INFORMATION */}

        {section(
          'Account Information',
          'shield-checkmark-outline',
          <>
            {infoRow('Username', employee.username, 'person-outline')}
            {infoRow('Email', employee.email, 'mail-outline')}
            {infoRow('Phone', employee.phone_number, 'call-outline')}
            {infoRow('System Role', employee.user_role)}
          </>
        )}

        {/* EMPLOYMENT INFORMATION */}

        {section(
          'Employment Information',
          'briefcase-outline',
          <>
            {infoRow('Employee Code', employee.employee_code)}
            {infoRow('Designation', employee.designation_name || 'No designation')}
            {infoRow('Employment Type', formatStatus(employee.employment_type))}
            {infoRow('Employment Status', formatStatus(employee.employment_status))}
            {infoRow('Joining Date', employee.joining_date)}
          </>
        )}

        {/* REPORTING MANAGER */}

        {section(
          'Reporting Manager',
          'people-outline',
          <>
            {employee.reporting_manager_details ? (
              <>
                {infoRow('Name', employee.reporting_manager_details.full_name)}
                {infoRow('Username', employee.reporting_manager_details.username)}
                {infoRow('Email', employee.reporting_manager_details.email)}
                {infoRow('Role', formatStatus(employee.reporting_manager_details.role))}
              </>
            ) : (
              <Text style={styles.managerEmpty}>No reporting manager assigned.</Text>
            )}

            <View style={styles.managerActions}>
              <TouchableOpacity
                style={styles.managerPrimaryButton}
                onPress={handleToggleManagerOptions}
                disabled={managerLoading}
              >
                <Ionicons name="person-add-outline" size={16} color={COLORS.white} />
                <Text style={styles.managerPrimaryText}>
                  {employee.reporting_manager ? 'Change Manager' : 'Assign Manager'}
                </Text>
              </TouchableOpacity>

              {!!employee.reporting_manager && (
                <TouchableOpacity
                  style={styles.managerRemoveButton}
                  onPress={handleRemoveManager}
                  disabled={managerLoading}
                >
                  <Ionicons name="person-remove-outline" size={16} color={COLORS.red} />
                  <Text style={styles.managerRemoveText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>

            {managerLoading && (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 12 }} />
            )}

            {showManagerOptions && (
              <View style={styles.managerOptions}>
                {availableManagers.length === 0 ? (
                  <Text style={styles.managerEmpty}>
                    No active Team Leads or Project Managers are available.
                  </Text>
                ) : availableManagers.map(manager => (
                  <TouchableOpacity
                    key={manager.id}
                    style={styles.managerOption}
                    onPress={() => handleAssignManager(manager)}
                    disabled={managerLoading || employee.reporting_manager === manager.id}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.managerOptionName}>{manager.full_name}</Text>
                      <Text style={styles.managerOptionMeta}>
                        {manager.email} · {formatStatus(manager.role)}
                      </Text>
                    </View>
                    {employee.reporting_manager === manager.id ? (
                      <Ionicons name="checkmark-circle" size={20} color={COLORS.green} />
                    ) : (
                      <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        {/* PERSONAL INFORMATION */}

        {section(
          'Personal Information',
          'person-outline',
          <>
            {infoRow('First Name', employee.first_name)}
            {infoRow('Last Name', employee.last_name)}
            {infoRow('Date of Birth', employee.date_of_birth)}
            {infoRow('Alternate Phone', employee.alternate_phone)}
          </>
        )}

        {/* ADDRESS INFORMATION */}

        {section(
          'Address Information',
          'location-outline',
          <>
            {infoRow('Address', employee.address)}
            {infoRow('City', employee.city)}
            {infoRow('State', employee.state)}
            {infoRow('Postal Code', employee.postal_code)}
          </>
        )}

        {/* ADDITIONAL INFORMATION */}

        {section(
          'Additional Information',
          'document-text-outline',
          <>
            {infoRow('Notes', employee.notes)}
            {infoRow('Created At', employee.created_at)}
            {infoRow('Last Updated', employee.updated_at)}
          </>
        )}

        {/* EMPLOYEE ACTIVITY HISTORY */}

        {section(
          'Employee Activity History',
          'time-outline',
          <>
            {activityLoading && activities.length === 0 ? (
              <View style={styles.activityState}>
                <ActivityIndicator color={COLORS.primary} />
                <Text style={styles.activityStateText}>
                  Loading activity history...
                </Text>
              </View>
            ) : activities.length === 0 ? (
              <View style={styles.activityState}>
                <Ionicons
                  name={activityError ? 'alert-circle-outline' : 'time-outline'}
                  size={30}
                  color={activityError ? COLORS.red : COLORS.muted}
                />
                <Text style={styles.activityEmptyTitle}>
                  {activityError ? 'Unable to load activity' : 'No activity recorded yet'}
                </Text>
                <Text style={styles.activityStateText}>
                  {activityError || 'Employee actions will appear here as they happen.'}
                </Text>
                <TouchableOpacity
                  style={styles.activityRetryButton}
                  onPress={() => fetchEmployeeActivity(1, false)}
                  disabled={activityLoading}
                >
                  {activityLoading ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <Text style={styles.activityRetryText}>Refresh history</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {!!activityError && (
                  <Text style={styles.activityStateText}>{activityError}</Text>
                )}
                {activities.map((activity, index) => (
                  <View key={activity.id} style={styles.activityItem}>
                    <View style={styles.activityRail}>
                      <View style={styles.activityIcon}>
                        <Ionicons
                          name={getActivityIcon(activity.action)}
                          size={17}
                          color={COLORS.primary}
                        />
                      </View>
                      {index !== activities.length - 1 && (
                        <View style={styles.activityLine} />
                      )}
                    </View>

                    <View style={styles.activityContent}>
                      <Text style={styles.activityTitle}>
                        {activity.action_label || formatStatus(activity.action)}
                      </Text>
                      <Text style={styles.activityDescription}>
                        {activity.description}
                      </Text>
                      <View style={styles.activityMeta}>
                        <Ionicons
                          name="person-outline"
                          size={12}
                          color={COLORS.muted}
                        />
                        <Text style={styles.activityMetaText}>
                          {activity.performed_by_name || 'System'}
                        </Text>
                      </View>
                      <View style={styles.activityMeta}>
                        <Ionicons
                          name="calendar-outline"
                          size={12}
                          color={COLORS.muted}
                        />
                        <Text style={styles.activityMetaText}>
                          {formatActivityDate(activity.created_at)}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}

                {activityHasMore && (
                  <TouchableOpacity
                    style={styles.activityLoadMore}
                    onPress={() => fetchEmployeeActivity(activityPage + 1, true)}
                    disabled={activityLoading}
                  >
                    {activityLoading ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                      <Text style={styles.activityLoadMoreText}>
                        Load more activities
                      </Text>
                    )}
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.activityRefresh}
                  onPress={() => fetchEmployeeActivity(1, false)}
                  disabled={activityLoading}
                >
                  <Ionicons name="refresh-outline" size={14} color={COLORS.primary} />
                  <Text style={styles.activityRefreshText}>Refresh</Text>
                </TouchableOpacity>
              </>
            )}
          </>
        )}

      </ScrollView>

      <Modal
        visible={confirmation !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => closeConfirmation(false)}
      >
        <View style={styles.confirmOverlay}>
          <Pressable
            style={styles.confirmBackdrop}
            onPress={() => closeConfirmation(false)}
          />
          <View style={styles.confirmCard}>
            <View style={styles.confirmIcon}>
              <Ionicons
                name="alert-circle-outline"
                size={27}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.confirmTitle}>
              {confirmation?.title || 'Confirm Action'}
            </Text>
            <Text style={styles.confirmMessage}>
              {confirmation?.message || ''}
            </Text>

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.confirmCancelButton}
                activeOpacity={0.8}
                onPress={() => closeConfirmation(false)}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmPrimaryButton}
                activeOpacity={0.8}
                onPress={() => closeConfirmation(true)}
              >
                <Text style={styles.confirmPrimaryText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    padding: 22,
    paddingBottom: 45,
    maxWidth: 1050,
    width: '100%',
    alignSelf: 'center',
  },

  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 13,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 15,
  },

  errorText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },

  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 20,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '800',
  },

  backLink: {
    marginTop: 18,
  },

  backLinkText: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 20,
  },

  backText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '700',
  },

  profileCard: {
    backgroundColor: COLORS.white,
    padding: 22,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
  },

  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },

  avatar: {
    width: 65,
    height: 65,
    borderRadius: 19,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.primary,
  },

  profileInfo: {
    flex: 1,
  },

  employeeName: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.text,
  },

  designation: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 5,
  },

  employeeCode: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 5,
  },

  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 19,
  },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },

  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 22,
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 9,
  },

  editButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  statusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 9,
    minWidth: 125,
  },

  statusButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 18,
  },

  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 15,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },

  infoLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },

  infoValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },

  managerEmpty: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
  },

  managerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },

  managerPrimaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  managerPrimaryText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  managerRemoveButton: {
    borderWidth: 1,
    borderColor: '#F1C9CD',
    backgroundColor: '#FFF5F5',
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  managerRemoveText: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: '800',
  },

  managerOptions: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    marginTop: 14,
    overflow: 'hidden',
  },

  managerOption: {
    minHeight: 62,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  managerOptionName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  managerOptionMeta: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },


  confirmOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(12, 22, 45, 0.48)',
  },
  confirmBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 14,
    shadowColor: '#17213A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
  },
  confirmIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  confirmTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 9,
  },
  confirmMessage: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 25,
  },
  confirmCancelButton: {
    minWidth: 95,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  confirmCancelText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  confirmPrimaryButton: {
    minWidth: 105,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  confirmPrimaryText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  activityState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
  activityStateText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  activityEmptyTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 10,
  },
  activityRetryButton: {
    marginTop: 14,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
  },
  activityRetryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  activityItem: {
    flexDirection: 'row',
    minHeight: 90,
  },
  activityRail: {
    width: 42,
    alignItems: 'center',
  },
  activityIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  activityLine: {
    position: 'absolute',
    top: 35,
    bottom: 0,
    width: 2,
    backgroundColor: '#E5EAF5',
  },
  activityContent: {
    flex: 1,
    paddingBottom: 22,
    paddingLeft: 8,
  },
  activityTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  activityDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
  activityMetaText: {
    color: COLORS.muted,
    fontSize: 11,
  },
  activityLoadMore: {
    minHeight: 42,
    borderRadius: 9,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  activityLoadMoreText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  activityRefresh: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  activityRefreshText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

});