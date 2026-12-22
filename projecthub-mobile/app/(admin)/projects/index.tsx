import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import { getProjects } from '../../../services/projectService';
import { Project, ProjectPriority, ProjectStatus } from '../../../types/project';
import { useToast } from '../../../components/ToastProvider';

const STATUS_FILTERS = [
  'ALL',
  'PLANNING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
] as const;

const PRIORITY_FILTERS = [
  'ALL',
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
] as const;

type StatusFilter = typeof STATUS_FILTERS[number];
type PriorityFilter = typeof PRIORITY_FILTERS[number];

const STATUS_COLORS: Record<ProjectStatus, string> = {
  PLANNING: '#64748B',
  ACTIVE: '#2563EB',
  ON_HOLD: '#D97706',
  COMPLETED: '#059669',
  CANCELLED: '#DC2626',
};

const PRIORITY_COLORS: Record<ProjectPriority, string> = {
  LOW: '#64748B',
  MEDIUM: '#2563EB',
  HIGH: '#EA580C',
  CRITICAL: '#DC2626',
};

const formatLabel = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (value: string) => {
  if (!value) return 'Not specified';

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function ProjectListingScreen() {
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadProjects = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const data = await getProjects(
        '',
        '',
        '',
        '',
        '',
        1
      );

      setProjects(data);
    } catch (err: any) {
      const message =
        err?.message || 'Unable to load projects. Please try again.';

      setError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadProjects();
    }, [loadProjects])
  );

  const filteredProjects = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesSearch =
        !searchValue ||
        project.project_name.toLowerCase().includes(searchValue) ||
        project.project_code.toLowerCase().includes(searchValue) ||
        project.client_name?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === 'ALL' ||
        project.status === statusFilter;

      const matchesPriority =
        priorityFilter === 'ALL' ||
        project.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [projects, search, statusFilter, priorityFilter]);

  const statistics = useMemo(() => {
    return [
      {
        title: 'Projects',
        count: projects.length,
        icon: 'briefcase-outline' as const,
        color: '#2563EB',
        background: '#EFF6FF',
      },
      {
        title: 'Active',
        count: projects.filter((p) => p.status === 'ACTIVE').length,
        icon: 'pulse-outline' as const,
        color: '#059669',
        background: '#ECFDF5',
      },
      {
        title: 'Completed',
        count: projects.filter((p) => p.status === 'COMPLETED').length,
        icon: 'checkmark-circle-outline' as const,
        color: '#7C3AED',
        background: '#F5F3FF',
      },
      {
        title: 'On Hold',
        count: projects.filter((p) => p.status === 'ON_HOLD').length,
        icon: 'pause-circle-outline' as const,
        color: '#D97706',
        background: '#FFFBEB',
      },
    ];
  }, [projects]);

  const renderProjectCard = ({ item }: { item: Project }) => {
    const statusColor = STATUS_COLORS[item.status];
    const priorityColor = PRIORITY_COLORS[item.priority];

    return (
      <View style={styles.projectCard}>
        <View style={styles.cardTop}>
          <View style={styles.projectIdentity}>
            <View style={styles.projectIcon}>
              <Ionicons
                name="folder-open-outline"
                size={22}
                color="#2563EB"
              />
            </View>

            <View style={styles.projectHeading}>
              <Text style={styles.projectCode}>
                {item.project_code}
              </Text>

              <Text style={styles.projectName} numberOfLines={2}>
                {item.project_name}
              </Text>
            </View>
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
              {formatLabel(item.status)}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="business-outline" size={16} color="#64748B" />

            <Text style={styles.infoText} numberOfLines={1}>
              {item.client_name || 'Client not assigned'}
            </Text>
          </View>

          <View
            style={[
              styles.priorityBadge,
              { backgroundColor: `${priorityColor}12` },
            ]}
          >
            <Text style={[styles.priorityText, { color: priorityColor }]}>
              {formatLabel(item.priority)}
            </Text>
          </View>
        </View>

        <View style={styles.managerRow}>
          <Ionicons
            name="person-circle-outline"
            size={18}
            color="#64748B"
          />

          <Text style={styles.managerText} numberOfLines={1}>
            Project Lead: {item.project_manager_name || 'Not assigned'}
          </Text>
        </View>

        <View style={styles.dateRow}>
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>START DATE</Text>
            <Text style={styles.dateValue}>
              {formatDate(item.start_date)}
            </Text>
          </View>

          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>END DATE</Text>
            <Text style={styles.dateValue}>
              {formatDate(item.end_date)}
            </Text>
          </View>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Project Progress</Text>
            <Text style={styles.progressValue}>
              {item.progress}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(item.progress, 100)}%`,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() =>
              router.push(`/(admin)/projects/${item.id}` as any)
            }
          >
            <Ionicons name="eye-outline" size={17} color="#2563EB" />
            <Text style={styles.viewButtonText}>View Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
              router.push(`/(admin)/projects/edit/${item.id}` as any)
            }
          >
            <Ionicons name="create-outline" size={17} color="#FFFFFF" />
            <Text style={styles.editButtonText}>Edit Project</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading projects...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={filteredProjects}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderProjectCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadProjects(true)}
            tintColor="#2563EB"
          />
        }
        ListHeaderComponent={
          <View>
            {/* HEADER */}

            <View style={styles.header}>
              <View>
                <Text style={styles.eyebrow}>PROJECT MANAGEMENT</Text>
                <Text style={styles.pageTitle}>Projects</Text>
                <Text style={styles.pageSubtitle}>
                  Manage and monitor your organization's projects.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.addButton}
                onPress={() => router.push('/(admin)/projects/add' as any)}
              >
                <Ionicons name="add" size={21} color="#FFFFFF" />
                <Text style={styles.addButtonText}>New Project</Text>
              </TouchableOpacity>
            </View>

            {/* STATISTICS */}

            <View style={styles.statsGrid}>
              {statistics.map((stat) => (
                <View key={stat.title} style={styles.statCard}>
                  <View
                    style={[
                      styles.statIcon,
                      { backgroundColor: stat.background },
                    ]}
                  >
                    <Ionicons
                      name={stat.icon}
                      size={21}
                      color={stat.color}
                    />
                  </View>

                  <Text style={styles.statCount}>{stat.count}</Text>
                  <Text style={styles.statTitle}>{stat.title}</Text>
                </View>
              ))}
            </View>

            {/* SEARCH */}

            <View style={styles.searchContainer}>
              <Ionicons name="search-outline" size={20} color="#94A3B8" />

              <TextInput
                style={styles.searchInput}
                placeholder="Search by project name, code or client..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />

              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons
                    name="close-circle"
                    size={19}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* STATUS FILTER */}

            <Text style={styles.filterHeading}>Project Status</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterList}
            >
              {STATUS_FILTERS.map((filter) => {
                const selected = statusFilter === filter;

                return (
                  <TouchableOpacity
                    key={filter}
                    style={[
                      styles.filterChip,
                      selected && styles.filterChipActive,
                    ]}
                    onPress={() => setStatusFilter(filter)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selected && styles.filterTextActive,
                      ]}
                    >
                      {filter === 'ALL' ? 'All Status' : formatLabel(filter)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* PRIORITY FILTER */}

            <Text style={styles.filterHeading}>Priority</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterList}
            >
              {PRIORITY_FILTERS.map((filter) => {
                const selected = priorityFilter === filter;

                return (
                  <TouchableOpacity
                    key={filter}
                    style={[
                      styles.filterChip,
                      selected && styles.filterChipActive,
                    ]}
                    onPress={() => setPriorityFilter(filter)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selected && styles.filterTextActive,
                      ]}
                    >
                      {filter === 'ALL' ? 'All Priorities' : filter}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* RESULTS */}

            <View style={styles.resultsHeader}>
              <View>
                <Text style={styles.resultsTitle}>All Projects</Text>
                <Text style={styles.resultsSubtitle}>
                  {filteredProjects.length} project(s) displayed
                </Text>
              </View>

              <TouchableOpacity
                style={styles.refreshButton}
                onPress={() => loadProjects(true)}
              >
                <Ionicons name="refresh-outline" size={18} color="#2563EB" />
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={22}
                  color="#DC2626"
                />
                <Text style={styles.errorText}>{error}</Text>

                <TouchableOpacity onPress={() => loadProjects()}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="folder-open-outline"
                size={34}
                color="#94A3B8"
              />
            </View>

            <Text style={styles.emptyTitle}>
              No Projects Found
            </Text>

            <Text style={styles.emptyDescription}>
              {projects.length === 0
                ? 'Start by creating your first project.'
                : 'Try changing your search or filter settings.'}
            </Text>

            {projects.length === 0 && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={() =>
                  router.push('/(admin)/projects/add' as any)
                }
              >
                <Text style={styles.emptyAddButtonText}>
                  Create Project
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </SafeAreaView>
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
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },

  listContent: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 24,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    letterSpacing: 1.5,
    marginBottom: 7,
  },

  pageTitle: {
    fontSize: 28,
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
    paddingVertical: 12,
    borderRadius: 11,
    gap: 6,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 22,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 125,
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    minHeight: 120,
  },

  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  statCount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#172554',
  },

  statTitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 22,
    gap: 10,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    color: '#172554',
    outlineStyle: 'none' as any,
  },

  filterHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 11,
  },

  filterList: {
    gap: 9,
    paddingBottom: 20,
  },

  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  filterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },

  filterTextActive: {
    color: '#FFFFFF',
  },

  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    marginBottom: 15,
  },

  resultsTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172554',
  },

  resultsSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  refreshButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  projectCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },

  projectIdentity: {
    flexDirection: 'row',
    flex: 1,
    gap: 12,
  },

  projectIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  projectHeading: {
    flex: 1,
  },

  projectCode: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 4,
  },

  projectName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172554',
    lineHeight: 21,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 15,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },

  infoText: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },

  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },

  priorityText: {
    fontSize: 10,
    fontWeight: '700',
  },

  managerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
  },

  managerText: {
    fontSize: 12,
    color: '#64748B',
    flex: 1,
  },

  dateRow: {
    flexDirection: 'row',
    gap: 30,
    marginTop: 17,
  },

  dateItem: {
    flex: 1,
  },

  dateLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.7,
  },

  dateValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 5,
  },

  progressSection: {
    marginTop: 19,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },

  progressLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },

  progressValue: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '800',
  },

  progressTrack: {
    height: 7,
    borderRadius: 10,
    backgroundColor: '#E8EEF8',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 10,
  },

  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },

  viewButton: {
    flex: 1,
    height: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  viewButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },

  editButton: {
    flex: 1,
    height: 42,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  editButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 45,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
  },

  emptyDescription: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },

  emptyAddButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 18,
  },

  emptyAddButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 15,
    gap: 8,
    marginBottom: 15,
  },

  errorText: {
    fontSize: 12,
    color: '#B91C1C',
  },

  retryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
});