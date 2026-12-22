import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import {
  Search,
  Plus,
  Users,
  UserRound,
  Building2,
  ChevronRight,
  RefreshCw,
  Filter,
  Layers,
  CircleCheck,
  CircleX,
} from 'lucide-react-native';

import { getTeams, activateTeam, deactivateTeam } from '../../../services/teamService';
import { Team, TeamStatus } from '../../../types/team';

import { useToast } from '../../../components/ToastProvider';

type FilterStatus = 'ALL' | TeamStatus;

export default function TeamsScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [teams, setTeams] = useState<Team[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingTeamId, setUpdatingTeamId] = useState<number | null>(null);

  const fetchTeams = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await getTeams();

      setTeams(response);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load teams.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    return teams.filter((team) => {
      const matchesSearch =
        !query ||
        team.team_name.toLowerCase().includes(query) ||
        team.team_code.toLowerCase().includes(query) ||
        team.department_name?.toLowerCase().includes(query) ||
        team.team_leader_name?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'ALL' ||
        team.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [teams, search, statusFilter]);

  const statistics = useMemo(() => ({
    total: teams.length,
    active: teams.filter((team) => team.status === 'ACTIVE').length,
    inactive: teams.filter((team) => team.status === 'INACTIVE').length,
    members: teams.reduce(
      (total, team) => total + (team.member_count || 0),
      0
    ),
  }), [teams]);

  const handleStatusChange = async (team: Team) => {
    try {
      setUpdatingTeamId(team.id);

      if (team.status === 'ACTIVE') {
        await deactivateTeam(team.id);

        showToast('Team deactivated successfully.', 'success');
      } else {
        await activateTeam(team.id);

        showToast('Team activated successfully.', 'success');
      }

      await fetchTeams(true);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update team status.',
        'error'
      );
    } finally {
      setUpdatingTeamId(null);
    }
  };

  const openTeam = (id: number) => {
    router.push(`/(admin)/teams/${id}` as any);
  };

  const renderStatCard = (
    title: string,
    value: number,
    icon: React.ReactNode,
    description: string
  ) => (
    <View style={styles.statCard}>
      <View style={styles.statTop}>
        <View style={styles.statIcon}>
          {icon}
        </View>

        <Text style={styles.statValue}>
          {value}
        </Text>
      </View>

      <Text style={styles.statTitle}>
        {title}
      </Text>

      <Text style={styles.statDescription}>
        {description}
      </Text>
    </View>
  );

  const renderTeam = ({ item }: { item: Team }) => {
    const isActive = item.status === 'ACTIVE';
    const isUpdating = updatingTeamId === item.id;

    return (
      <View style={styles.teamCard}>
        <View style={styles.teamCardHeader}>
          <View style={styles.teamIdentity}>
            <View style={styles.teamIcon}>
              <Users size={21} color="#2563EB" />
            </View>

            <View style={styles.teamTitleContainer}>
              <Text style={styles.teamName} numberOfLines={1}>
                {item.team_name}
              </Text>

              <Text style={styles.teamCode}>
                {item.team_code}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              isActive ? styles.activeBadge : styles.inactiveBadge,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                isActive ? styles.activeDot : styles.inactiveDot,
              ]}
            />

            <Text
              style={[
                styles.statusText,
                isActive ? styles.activeText : styles.inactiveText,
              ]}
            >
              {isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        <Text style={styles.teamDescription} numberOfLines={2}>
          {item.description || 'No team description provided.'}
        </Text>

        <View style={styles.divider} />

        <View style={styles.teamInfoRow}>
          <View style={styles.infoItem}>
            <Building2 size={15} color="#64748B" />

            <Text style={styles.infoText} numberOfLines={1}>
              {item.department_name || 'No department'}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Users size={15} color="#64748B" />

            <Text style={styles.infoText}>
              {item.member_count || 0} Members
            </Text>
          </View>
        </View>

        <View style={styles.leaderContainer}>
          <View style={styles.leaderAvatar}>
            <UserRound size={17} color="#2563EB" />
          </View>

          <View style={styles.leaderDetails}>
            <Text style={styles.leaderLabel}>
              TEAM LEADER
            </Text>

            <Text style={styles.leaderName}>
              {item.team_leader_name || 'Not assigned'}
            </Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.viewButton}
            activeOpacity={0.8}
            onPress={() => openTeam(item.id)}
          >
            <Text style={styles.viewButtonText}>
              View Details
            </Text>

            <ChevronRight size={17} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.statusActionButton,
              isActive ? styles.deactivateButton : styles.activateButton,
            ]}
            disabled={isUpdating}
            activeOpacity={0.8}
            onPress={() => handleStatusChange(item)}
          >
            {isUpdating ? (
              <ActivityIndicator
                size="small"
                color={isActive ? '#DC2626' : '#15803D'}
              />
            ) : (
              <>
                {isActive ? (
                  <CircleX size={16} color="#DC2626" />
                ) : (
                  <CircleCheck size={16} color="#15803D" />
                )}

                <Text
                  style={[
                    styles.statusActionText,
                    isActive ? styles.deactivateText : styles.activateText,
                  ]}
                >
                  {isActive ? 'Deactivate' : 'Activate'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredTeams}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderTeam}
        numColumns={Platform.OS === 'web' ? 2 : 1}
        columnWrapperStyle={
          Platform.OS === 'web' ? styles.columnWrapper : undefined
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchTeams(true)}
            tintColor="#2563EB"
          />
        }
        ListHeaderComponent={
          <View>
            {/* PAGE HEADER */}

            <View style={styles.header}>
              <View>
                <Text style={styles.pageTitle}>
                  Teams Management
                </Text>

                <Text style={styles.pageSubtitle}>
                  Manage teams, leaders and employee assignments.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.addButton}
                activeOpacity={0.85}
                onPress={() =>
                  router.push('/(admin)/teams/add' as any)
                }
              >
                <Plus size={19} color="#FFFFFF" />

                <Text style={styles.addButtonText}>
                  Create Team
                </Text>
              </TouchableOpacity>
            </View>

            {/* STATISTICS */}

            <View style={styles.statsContainer}>
              {renderStatCard(
                'Total Teams',
                statistics.total,
                <Layers size={20} color="#2563EB" />,
                'All registered teams'
              )}

              {renderStatCard(
                'Active Teams',
                statistics.active,
                <CircleCheck size={20} color="#16A34A" />,
                'Currently operational'
              )}

              {renderStatCard(
                'Inactive Teams',
                statistics.inactive,
                <CircleX size={20} color="#DC2626" />,
                'Currently disabled'
              )}

              {renderStatCard(
                'Team Members',
                statistics.members,
                <Users size={20} color="#7C3AED" />,
                'Across all teams'
              )}
            </View>

            {/* SEARCH */}

            <View style={styles.searchContainer}>
              <Search size={19} color="#94A3B8" />

              <TextInput
                style={styles.searchInput}
                placeholder="Search team name, code, department..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />

              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Text style={styles.clearText}>
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* FILTERS */}

            <View style={styles.filterHeader}>
              <View style={styles.filterTitleContainer}>
                <Filter size={16} color="#64748B" />

                <Text style={styles.filterTitle}>
                  Filter Teams
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                }}
              >
                <Text style={styles.resetText}>
                  Reset Filters
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterContainer}
            >
              {(['ALL', 'ACTIVE', 'INACTIVE'] as FilterStatus[]).map(
                (filter) => {
                  const selected = statusFilter === filter;

                  return (
                    <TouchableOpacity
                      key={filter}
                      style={[
                        styles.filterChip,
                        selected && styles.selectedFilterChip,
                      ]}
                      onPress={() => setStatusFilter(filter)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          selected && styles.selectedFilterText,
                        ]}
                      >
                        {filter === 'ALL'
                          ? 'All Teams'
                          : filter === 'ACTIVE'
                            ? 'Active'
                            : 'Inactive'}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </ScrollView>

            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>
                All Teams
              </Text>

              <Text style={styles.resultCount}>
                {filteredTeams.length} results
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="large" color="#2563EB" />

              <Text style={styles.emptyTitle}>
                Loading teams...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Users size={30} color="#94A3B8" />
              </View>

              <Text style={styles.emptyTitle}>
                No teams found
              </Text>

              <Text style={styles.emptyDescription}>
                {search || statusFilter !== 'ALL'
                  ? 'Try changing your search or filters.'
                  : 'Create your first team to get started.'}
              </Text>

              {!search && statusFilter === 'ALL' && (
                <TouchableOpacity
                  style={styles.emptyButton}
                  onPress={() =>
                    router.push('/(admin)/teams/add' as any)
                  }
                >
                  <Plus size={17} color="#FFFFFF" />

                  <Text style={styles.emptyButtonText}>
                    Create First Team
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
        ListFooterComponent={
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => fetchTeams(true)}
          >
            <RefreshCw size={15} color="#64748B" />

            <Text style={styles.refreshText}>
              Refresh Teams
            </Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  listContent: {
    padding: 22,
    paddingBottom: 45,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
    gap: 15,
  },

  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  pageSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 6,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 17,
    paddingVertical: 13,
    borderRadius: 11,
    gap: 7,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
    marginBottom: 24,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: Platform.OS === 'web' ? '22%' : '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 17,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    ...Platform.select({
      web: { boxShadow: '0px 3px 12px rgba(15, 23, 42, 0.04)' } as any,
      default: {
        elevation: 2,
        shadowColor: '#64748B',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
      },
    }),
  },

  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  statIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  statValue: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  statTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 13,
  },

  statDescription: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  searchContainer: {
    height: 49,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    outlineStyle: 'none' as any,
  },

  clearText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
  },

  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 23,
    marginBottom: 12,
  },

  filterTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  filterTitle: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
  },

  resetText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '600',
  },

  filterContainer: {
    gap: 9,
    paddingBottom: 5,
  },

  filterChip: {
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  selectedFilterChip: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterChipText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },

  selectedFilterText: {
    color: '#FFFFFF',
  },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 25,
    marginBottom: 15,
  },

  listTitle: {
    color: '#172554',
    fontSize: 18,
    fontWeight: '800',
  },

  resultCount: {
    color: '#64748B',
    fontSize: 12,
  },

  columnWrapper: {
    gap: 15,
    alignItems: 'flex-start',
  },

  teamCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    ...Platform.select({
      web: { boxShadow: '0px 4px 14px rgba(15, 23, 42, 0.04)' } as any,
      default: {
        elevation: 2,
        shadowColor: '#64748B',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
      },
    }),
  },

  teamCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  teamIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  teamIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  teamTitleContainer: {
    flex: 1,
  },

  teamName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172554',
  },

  teamCode: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },

  activeBadge: {
    backgroundColor: '#DCFCE7',
  },

  inactiveBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 5,
  },

  activeDot: {
    backgroundColor: '#16A34A',
  },

  inactiveDot: {
    backgroundColor: '#DC2626',
  },

  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },

  activeText: {
    color: '#15803D',
  },

  inactiveText: {
    color: '#DC2626',
  },

  teamDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
    marginTop: 15,
    minHeight: 38,
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 15,
  },

  teamInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },

  infoText: {
    color: '#64748B',
    fontSize: 11,
    flexShrink: 1,
  },

  leaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    gap: 10,
  },

  leaderAvatar: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  leaderDetails: {
    flex: 1,
  },

  leaderLabel: {
    fontSize: 9,
    color: '#94A3B8',
    fontWeight: '800',
    letterSpacing: 0.7,
  },

  leaderName: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '700',
    marginTop: 3,
  },

  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 18,
  },

  viewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: 9,
    gap: 5,
  },

  viewButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  statusActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
    paddingVertical: 11,
    borderRadius: 9,
    gap: 5,
    minWidth: 105,
  },

  deactivateButton: {
    backgroundColor: '#FEF2F2',
  },

  activateButton: {
    backgroundColor: '#F0FDF4',
  },

  statusActionText: {
    fontSize: 11,
    fontWeight: '700',
  },

  deactivateText: {
    color: '#DC2626',
  },

  activateText: {
    color: '#15803D',
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 55,
  },

  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172554',
    marginTop: 12,
  },

  emptyDescription: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 7,
    textAlign: 'center',
  },

  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#2563EB',
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 20,
  },

  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
  },

  refreshText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
});