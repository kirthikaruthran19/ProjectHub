import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  ArrowLeft,
  Users,
  Building2,
  UserRound,
  Clock,
  Plus,
  X,
  Check,
  RefreshCw,
  UserMinus,
  ShieldCheck,
  CalendarDays,
  Activity,
} from 'lucide-react-native';

import {
  getTeamById,
  getTeamMembers,
  getTeamActivity,
  assignTeamLeader,
  removeTeamLeader,
  addTeamMember,
  removeTeamMember,
  activateTeam,
  deactivateTeam,
} from '../../../services/teamService';

import {
  Team,
  TeamMember,
  TeamActivity,
} from '../../../types/team';

import { useToast } from '../../../components/ToastProvider';

export default function TeamDetailsScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const teamId = Number(id);

  const { showToast } = useToast();

  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [activities, setActivities] = useState<TeamActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [leaderId, setLeaderId] = useState('');
  const [employeeId, setEmployeeId] = useState('');

  const [assigningLeader, setAssigningLeader] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null);
  const [showLeaderForm, setShowLeaderForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);

  const fetchTeamDetails = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      if (!teamId || Number.isNaN(teamId)) {
        throw new Error('Invalid team ID.');
      }

      const [teamData, memberData, activityData] = await Promise.all([
        getTeamById(teamId),
        getTeamMembers(teamId),
        getTeamActivity(teamId),
      ]);

      setTeam(teamData);
      setMembers(memberData);
      setActivities(activityData);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load team details.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [teamId, showToast]);

  useEffect(() => {
    fetchTeamDetails();
  }, [fetchTeamDetails]);

  const handleAssignLeader = async () => {
    const userId = Number(leaderId.trim());

    if (!leaderId.trim() || !Number.isInteger(userId) || userId <= 0) {
      showToast('Enter a valid Team Leader user ID.', 'error');
      return;
    }

    try {
      setAssigningLeader(true);

      await assignTeamLeader(teamId, userId);

      showToast('Team Leader assigned successfully.', 'success');

      setLeaderId('');
      setShowLeaderForm(false);

      await fetchTeamDetails(true);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to assign Team Leader.',
        'error'
      );
    } finally {
      setAssigningLeader(false);
    }
  };

  const handleRemoveLeader = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        'Are you sure you want to remove the Team Leader?'
      );

      if (confirmed) {
        executeRemoveLeader();
      }

      return;
    }

    Alert.alert(
      'Remove Team Leader',
      'Are you sure you want to remove the current Team Leader?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: executeRemoveLeader,
        },
      ]
    );
  };

  const executeRemoveLeader = async () => {
    try {
      await removeTeamLeader(teamId);

      showToast('Team Leader removed successfully.', 'success');

      await fetchTeamDetails(true);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to remove Team Leader.',
        'error'
      );
    }
  };

  const handleAddMember = async () => {
    const employee = Number(employeeId.trim());

    if (!employeeId.trim() || !Number.isInteger(employee) || employee <= 0) {
      showToast('Enter a valid Employee ID.', 'error');
      return;
    }

    try {
      setAddingMember(true);

      await addTeamMember(teamId, {
        employee,
      });

      showToast('Employee added to team successfully.', 'success');

      setEmployeeId('');
      setShowMemberForm(false);

      await fetchTeamDetails(true);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to add employee.',
        'error'
      );
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = (employeeIdValue: number) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        'Are you sure you want to remove this employee from the team?'
      );

      if (confirmed) {
        executeRemoveMember(employeeIdValue);
      }

      return;
    }

    Alert.alert(
      'Remove Team Member',
      'Are you sure you want to remove this employee?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => executeRemoveMember(employeeIdValue),
        },
      ]
    );
  };

  const executeRemoveMember = async (employeeIdValue: number) => {
    try {
      setRemovingMemberId(employeeIdValue);

      await removeTeamMember(teamId, employeeIdValue);

      showToast('Team member removed successfully.', 'success');

      await fetchTeamDetails(true);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to remove team member.',
        'error'
      );
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleStatusChange = async () => {
    if (!team) return;

    try {
      setUpdatingStatus(true);

      if (team.status === 'ACTIVE') {
        await deactivateTeam(teamId);
        showToast('Team deactivated successfully.', 'success');
      } else {
        await activateTeam(teamId);
        showToast('Team activated successfully.', 'success');
      }

      await fetchTeamDetails(true);

    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update team status.',
        'error'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading team details...</Text>
      </View>
    );
  }

  if (!team) {
    return (
      <View style={styles.loadingContainer}>
        <Users size={35} color="#94A3B8" />

        <Text style={styles.emptyTitle}>Team not found</Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isActive = team.status === 'ACTIVE';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchTeamDetails(true)}
            tintColor="#2563EB"
          />
        }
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
            <Text style={styles.pageTitle}>Team Details</Text>
            <Text style={styles.pageSubtitle}>
              View and manage team information.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.refreshIconButton}
            onPress={() => fetchTeamDetails(true)}
          >
            <RefreshCw size={18} color="#2563EB" />
          </TouchableOpacity>
        </View>

        {/* TEAM OVERVIEW */}

        <View style={styles.overviewCard}>
          <View style={styles.overviewTop}>
            <View style={styles.teamIcon}>
              <Users size={28} color="#2563EB" />
            </View>

            <View style={styles.overviewInfo}>
              <Text style={styles.teamName}>{team.team_name}</Text>
              <Text style={styles.teamCode}>{team.team_code}</Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                isActive ? styles.activeBadge : styles.inactiveBadge,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  isActive ? styles.activeText : styles.inactiveText,
                ]}
              >
                {team.status}
              </Text>
            </View>
          </View>

          <Text style={styles.description}>
            {team.description || 'No description provided.'}
          </Text>

          <View style={styles.overviewDivider} />

          <View style={styles.overviewStats}>
            <View style={styles.overviewStat}>
              <Users size={18} color="#2563EB" />
              <Text style={styles.overviewStatValue}>
                {members.length}
              </Text>
              <Text style={styles.overviewStatLabel}>Members</Text>
            </View>

            <View style={styles.statSeparator} />

            <View style={styles.overviewStat}>
              <Building2 size={18} color="#2563EB" />
              <Text style={styles.overviewStatValue}>
                {team.department_name || '-'}
              </Text>
              <Text style={styles.overviewStatLabel}>Department</Text>
            </View>

            <View style={styles.statSeparator} />

            <View style={styles.overviewStat}>
              <Activity size={18} color="#2563EB" />
              <Text style={styles.overviewStatValue}>
                {activities.length}
              </Text>
              <Text style={styles.overviewStatLabel}>Activities</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.statusButton,
              isActive ? styles.deactivateButton : styles.activateButton,
            ]}
            disabled={updatingStatus}
            onPress={handleStatusChange}
          >
            {updatingStatus ? (
              <ActivityIndicator
                size="small"
                color={isActive ? '#DC2626' : '#15803D'}
              />
            ) : (
              <>
                {isActive ? (
                  <X size={16} color="#DC2626" />
                ) : (
                  <Check size={16} color="#15803D" />
                )}

                <Text
                  style={[
                    styles.statusButtonText,
                    isActive ? styles.deactivateText : styles.activateText,
                  ]}
                >
                  {isActive ? 'Deactivate Team' : 'Activate Team'}
                </Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
  style={styles.editButton}
  onPress={() =>
  router.push({
    pathname: '/(admin)/teams/edit/[id]',
    params: { id: String(team.id) },
  })
}
>
  <Text style={styles.editButtonText}>Edit Team</Text>
</TouchableOpacity>
        </View>

        {/* TEAM LEADER */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <ShieldCheck size={19} color="#2563EB" />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Team Leadership</Text>
              <Text style={styles.sectionSubtitle}>
                Manage the assigned Team Leader.
              </Text>
            </View>
          </View>

          <View style={styles.personCard}>
            <View style={styles.personAvatar}>
              <UserRound size={22} color="#2563EB" />
            </View>

            <View style={styles.personInfo}>
              <Text style={styles.personName}>
                {team.team_leader_name || 'No Team Leader assigned'}
              </Text>

              <Text style={styles.personEmail}>
                {team.team_leader_email || 'Assign a Team Leader to this team.'}
              </Text>
            </View>
          </View>

          {showLeaderForm ? (
            <View style={styles.formBox}>
              <Text style={styles.label}>Team Leader User ID</Text>

              <TextInput
                style={styles.input}
                value={leaderId}
                onChangeText={setLeaderId}
                placeholder="Enter active TEAM_LEAD user ID"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
              />

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowLeaderForm(false);
                    setLeaderId('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  disabled={assigningLeader}
                  onPress={handleAssignLeader}
                >
                  {assigningLeader ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Check size={16} color="#FFFFFF" />
                  )}

                  <Text style={styles.primaryButtonText}>
                    Assign Leader
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.leaderActions}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => setShowLeaderForm(true)}
              >
                <Plus size={16} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  {team.team_leader ? 'Change Leader' : 'Assign Leader'}
                </Text>
              </TouchableOpacity>

              {team.team_leader && (
                <TouchableOpacity
                  style={styles.outlineDangerButton}
                  onPress={handleRemoveLeader}
                >
                  <UserMinus size={16} color="#DC2626" />
                  <Text style={styles.dangerButtonText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* TEAM MEMBERS */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Users size={19} color="#2563EB" />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Team Members</Text>
              <Text style={styles.sectionSubtitle}>
                Manage employees assigned to this team.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.addSmallButton}
              disabled={!isActive}
              onPress={() => setShowMemberForm(!showMemberForm)}
            >
              <Plus size={15} color="#FFFFFF" />
              <Text style={styles.addSmallButtonText}>Add</Text>
            </TouchableOpacity>
          </View>

          {!isActive && (
            <Text style={styles.helperText}>
              Activate this team before adding members.
            </Text>
          )}

          {showMemberForm && isActive && (
            <View style={styles.formBox}>
              <Text style={styles.label}>Employee ID</Text>

              <TextInput
                style={styles.input}
                value={employeeId}
                onChangeText={setEmployeeId}
                placeholder="Enter active employee ID"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
              />

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowMemberForm(false);
                    setEmployeeId('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  disabled={addingMember}
                  onPress={handleAddMember}
                >
                  {addingMember ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Plus size={16} color="#FFFFFF" />
                  )}

                  <Text style={styles.primaryButtonText}>
                    Add Member
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {members.length === 0 ? (
            <View style={styles.emptyMembers}>
              <Users size={28} color="#94A3B8" />

              <Text style={styles.emptyMemberTitle}>
                No team members yet
              </Text>

              <Text style={styles.emptyMemberSubtitle}>
                Add employees to start building this team.
              </Text>
            </View>
          ) : (
            members.map((member) => (
              <View key={member.id} style={styles.memberRow}>
                <View style={styles.memberAvatar}>
                  <UserRound size={19} color="#2563EB" />
                </View>

                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>
                    {member.employee_name}
                  </Text>

                  <Text style={styles.memberCode}>
                    {member.employee_code}
                    {member.department_name
                      ? ` • ${member.department_name}`
                      : ''}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.removeMemberButton}
                  disabled={removingMemberId === member.employee}
                  onPress={() => handleRemoveMember(member.employee)}
                >
                  {removingMemberId === member.employee ? (
                    <ActivityIndicator size="small" color="#DC2626" />
                  ) : (
                    <UserMinus size={17} color="#DC2626" />
                  )}
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* ACTIVITY HISTORY */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Clock size={19} color="#2563EB" />
            </View>

            <View>
              <Text style={styles.sectionTitle}>Activity History</Text>
              <Text style={styles.sectionSubtitle}>
                Track changes made to this team.
              </Text>
            </View>
          </View>

          {activities.length === 0 ? (
            <View style={styles.emptyMembers}>
              <Clock size={27} color="#94A3B8" />

              <Text style={styles.emptyMemberTitle}>
                No activity available
              </Text>
            </View>
          ) : (
            activities.map((activity) => (
              <View key={activity.id} style={styles.activityRow}>
                <View style={styles.timeline}>
                  <View style={styles.timelineDot} />
                  <View style={styles.timelineLine} />
                </View>

                <View style={styles.activityContent}>
                  <Text style={styles.activityTitle}>
                    {activity.action.replace(/_/g, ' ')}
                  </Text>

                  <Text style={styles.activityDescription}>
                    {activity.description}
                  </Text>

                  <View style={styles.activityMeta}>
                    <Text style={styles.activityUser}>
                      {activity.performed_by_name || 'System'}
                    </Text>

                    <Text style={styles.activityDate}>
                      {new Date(activity.created_at).toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* RECORD INFORMATION */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <CalendarDays size={19} color="#2563EB" />

            <Text style={styles.sectionTitle}>Record Information</Text>
          </View>

          <View style={styles.recordRow}>
            <Text style={styles.recordLabel}>Created By</Text>
            <Text style={styles.recordValue}>
              {team.created_by_name || 'System'}
            </Text>
          </View>

          <View style={styles.recordRow}>
            <Text style={styles.recordLabel}>Created At</Text>
            <Text style={styles.recordValue}>
              {new Date(team.created_at).toLocaleDateString()}
            </Text>
          </View>

          <View style={styles.recordRow}>
            <Text style={styles.recordLabel}>Last Updated</Text>
            <Text style={styles.recordValue}>
              {new Date(team.updated_at).toLocaleDateString()}
            </Text>
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  content: {
    padding: 22,
    paddingBottom: 50,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: '#F5F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  loadingText: {
    color: '#64748B',
    fontSize: 13,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 22,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerText: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172554',
  },

  pageSubtitle: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },

  refreshIconButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  overviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 21,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  overviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  teamIcon: {
    width: 53,
    height: 53,
    borderRadius: 15,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  overviewInfo: {
    flex: 1,
  },

  teamName: {
    color: '#172554',
    fontSize: 18,
    fontWeight: '800',
  },

  teamCode: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 5,
  },

  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },

  activeBadge: {
    backgroundColor: '#DCFCE7',
  },

  inactiveBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  activeText: {
    color: '#15803D',
  },

  inactiveText: {
    color: '#DC2626',
  },

  description: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 19,
  },

  overviewDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 19,
  },

  overviewStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },

  overviewStat: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },

  overviewStatValue: {
    color: '#172554',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  overviewStatLabel: {
    color: '#94A3B8',
    fontSize: 10,
  },

  statSeparator: {
    width: 1,
    height: 40,
    backgroundColor: '#E2E8F0',
  },

  statusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 20,
  },

  deactivateButton: {
    backgroundColor: '#FEF2F2',
  },

  activateButton: {
    backgroundColor: '#F0FDF4',
  },

  statusButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },

  deactivateText: {
    color: '#DC2626',
  },

  activateText: {
    color: '#15803D',
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#E8EEF8',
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
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionHeading: {
    flex: 1,
  },

  sectionTitle: {
    color: '#172554',
    fontSize: 15,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 4,
  },

  personCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    gap: 12,
  },

  personAvatar: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  personInfo: {
    flex: 1,
  },

  personName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },

  personEmail: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  leaderActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
    flexWrap: 'wrap',
  },

  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 9,
    gap: 7,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  outlineDangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FFFFFF',
  },

  dangerButtonText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },

  formBox: {
    marginTop: 15,
    padding: 14,
    borderRadius: 11,
    backgroundColor: '#F8FAFC',
  },

  label: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },

  input: {
    height: 46,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    paddingHorizontal: 13,
    color: '#1E293B',
    fontSize: 13,
    outlineStyle: 'none' as any,
  },

  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 9,
    marginTop: 13,
  },

  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },

  cancelButtonText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },

  addSmallButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#2563EB',
    borderRadius: 8,
  },

  addSmallButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  helperText: {
    color: '#DC2626',
    fontSize: 11,
    marginBottom: 10,
  },

  emptyMembers: {
    alignItems: 'center',
    paddingVertical: 28,
  },

  emptyMemberTitle: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 11,
  },

  emptyMemberSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },

  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 11,
  },

  memberAvatar: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  memberInfo: {
    flex: 1,
  },

  memberName: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
  },

  memberCode: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 4,
  },

  removeMemberButton: {
    width: 35,
    height: 35,
    borderRadius: 9,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  activityRow: {
    flexDirection: 'row',
    gap: 12,
    minHeight: 85,
  },

  timeline: {
    alignItems: 'center',
    width: 13,
  },

  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 6,
    backgroundColor: '#2563EB',
    marginTop: 4,
  },

  timelineLine: {
    flex: 1,
    width: 1,
    backgroundColor: '#DBEAFE',
    marginTop: 5,
  },

  activityContent: {
    flex: 1,
    paddingBottom: 17,
  },

  activityTitle: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '800',
  },

  activityDescription: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5,
  },

  activityMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 7,
  },

  activityUser: {
    color: '#2563EB',
    fontSize: 10,
    fontWeight: '700',
  },

  activityDate: {
    color: '#94A3B8',
    fontSize: 10,
  },

  recordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },

  recordLabel: {
    color: '#64748B',
    fontSize: 12,
  },

  recordValue: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },

  emptyTitle: {
    fontSize: 16,
    color: '#172554',
    fontWeight: '700',
    marginTop: 12,
  },
  editButton: {
  backgroundColor: '#2563EB',
  paddingHorizontal: 16,
  paddingVertical: 12,
  borderRadius: 10,
  alignSelf: 'flex-start',
  marginTop: 12,
},

editButtonText: {
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: '700',
},
});