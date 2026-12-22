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

import { useRouter } from 'expo-router';

import { getTasks } from '../../../services/taskService';

import {
  Task,
  TaskStatus,
  TaskPriority,
  TaskListResponse,
} from '../../../types/task';

import { useToast } from '../../../components/ToastProvider';

// ==========================================================
// CONSTANTS
// ==========================================================

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'To Do', value: 'TODO' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'In Review', value: 'IN_REVIEW' },
  { label: 'Blocked', value: 'BLOCKED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const PRIORITY_FILTERS = [
  { label: 'All Priorities', value: '' },
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Critical', value: 'CRITICAL' },
];

// ==========================================================
// HELPER FUNCTIONS
// ==========================================================

const getStatusLabel = (status: TaskStatus) => {
  const labels: Record<TaskStatus, string> = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    IN_REVIEW: 'In Review',
    BLOCKED: 'Blocked',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
  };

  return labels[status] || status;
};

const getStatusColor = (status: TaskStatus) => {
  const colors: Record<TaskStatus, string> = {
    TODO: '#64748B',
    IN_PROGRESS: '#2563EB',
    IN_REVIEW: '#9333EA',
    BLOCKED: '#DC2626',
    COMPLETED: '#16A34A',
    CANCELLED: '#94A3B8',
  };

  return colors[status] || '#64748B';
};

const getPriorityColor = (priority: TaskPriority) => {
  const colors: Record<TaskPriority, string> = {
    LOW: '#16A34A',
    MEDIUM: '#2563EB',
    HIGH: '#EA580C',
    CRITICAL: '#DC2626',
  };

  return colors[priority] || '#64748B';
};

const formatDate = (date: string | null) => {
  if (!date) return 'Not scheduled';

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// ==========================================================
// MAIN SCREEN
// ==========================================================

export default function TaskListScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');

  const [error, setError] = useState('');

  // ========================================================
  // LOAD TASKS
  // ========================================================

  const loadTasks = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const response = await getTasks(
        search.trim(),
        selectedStatus,
        selectedPriority
      );

      const taskList = Array.isArray(response)
        ? response
        : (response as TaskListResponse).results || [];

      setTasks(taskList);

    } catch (err: any) {
      console.error('Task loading error:', err);

      setError(err?.message || 'Unable to load tasks.');

      showToast(
        err?.message || 'Unable to load tasks.',
        'error'
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, selectedStatus, selectedPriority, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadTasks]);

  const handleRefresh = () => {
    loadTasks(true);
  };

  // ========================================================
  // DASHBOARD STATISTICS
  // ========================================================

  const statistics = useMemo(() => {
    return {
      total: tasks.length,

      todo: tasks.filter(
        item => item.status === 'TODO'
      ).length,

      inProgress: tasks.filter(
        item => item.status === 'IN_PROGRESS'
      ).length,

      inReview: tasks.filter(
        item => item.status === 'IN_REVIEW'
      ).length,

      completed: tasks.filter(
        item => item.status === 'COMPLETED'
      ).length,

      blocked: tasks.filter(
        item => item.status === 'BLOCKED'
      ).length,
    };
  }, [tasks]);

  // ========================================================
  // TASK CARD
  // ========================================================

  const renderTask = ({ item }: { item: Task }) => {
    const statusColor = getStatusColor(item.status);
    const priorityColor = getPriorityColor(item.priority);

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.taskCard}
        onPress={() =>
  router.push({
    pathname: '/(admin)/tasks/[id]' as any,
    params: { id: String(item.id) },
  })
}
      >
        <View style={styles.cardTop}>
          <View style={styles.taskCodeContainer}>
            <Text style={styles.taskCode}>
              {item.task_code}
            </Text>

            <View
              style={[
                styles.priorityIndicator,
                { backgroundColor: priorityColor },
              ]}
            />
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${statusColor}15` },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: statusColor },
              ]}
            >
              {getStatusLabel(item.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.taskTitle}>
          {item.title}
        </Text>

        {item.description ? (
          <Text
            style={styles.taskDescription}
            numberOfLines={2}
          >
            {item.description}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>
            Project
          </Text>

          <Text style={styles.infoValue}>
            {item.project_name || `Project #${item.project}`}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>
            Assigned To
          </Text>

          <Text style={styles.infoValue}>
            {item.employee_name || 'Not assigned'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>
            Team
          </Text>

          <Text style={styles.infoValue}>
            {item.team_name || 'Not assigned'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>
            Priority
          </Text>

          <Text
            style={[
              styles.infoValue,
              { color: priorityColor },
            ]}
          >
            {item.priority}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>
            Task Progress
          </Text>

          <Text style={styles.progressPercentage}>
            {item.progress}%
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(
                  100,
                  Math.max(0, item.progress)
                )}%`,
                backgroundColor: statusColor,
              },
            ]}
          />
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.dueDate}>
            Due: {formatDate(item.due_date)}
          </Text>

          <Text style={styles.viewDetails}>
            View Details  →
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ========================================================
  // STATISTICS CARD
  // ========================================================

  const renderStatCard = (
    title: string,
    value: number,
    color: string
  ) => (
    <View style={styles.statCard}>
      <View
        style={[
          styles.statIndicator,
          { backgroundColor: color },
        ]}
      />

      <Text style={styles.statValue}>
        {value}
      </Text>

      <Text style={styles.statTitle}>
        {title}
      </Text>
    </View>
  );

  // ========================================================
  // HEADER
  // ========================================================

  const ListHeader = () => (
    <View>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>
            Task Management
          </Text>

          <Text style={styles.pageSubtitle}>
            Manage assignments, priorities and progress.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/(admin)/tasks/add' as any)}
        >
          <Text style={styles.addButtonText}>
            + Create Task
          </Text>
        </TouchableOpacity>
      </View>

      {/* STATISTICS */}

      <View style={styles.statsGrid}>
        {renderStatCard('Total Tasks', statistics.total, '#2563EB')}
        {renderStatCard('To Do', statistics.todo, '#64748B')}
        {renderStatCard('In Progress', statistics.inProgress, '#2563EB')}
        {renderStatCard('In Review', statistics.inReview, '#9333EA')}
        {renderStatCard('Completed', statistics.completed, '#16A34A')}
        {renderStatCard('Blocked', statistics.blocked, '#DC2626')}
      </View>

      {/* SEARCH */}

      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>
          Search
        </Text>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search task, project or employee..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />

        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearText}>
              Clear
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* STATUS FILTER */}

      <Text style={styles.filterHeading}>
        Filter by Status
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContainer}
      >
        {STATUS_FILTERS.map(filter => {
          const active = selectedStatus === filter.value;

          return (
            <TouchableOpacity
              key={filter.value || 'all'}
              style={[
                styles.filterChip,
                active && styles.activeFilterChip,
              ]}
              onPress={() => setSelectedStatus(filter.value)}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.activeFilterText,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* PRIORITY FILTER */}

      <Text style={styles.filterHeading}>
        Filter by Priority
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContainer}
      >
        {PRIORITY_FILTERS.map(filter => {
          const active = selectedPriority === filter.value;

          return (
            <TouchableOpacity
              key={filter.value || 'all-priority'}
              style={[
                styles.filterChip,
                active && styles.activeFilterChip,
              ]}
              onPress={() => setSelectedPriority(filter.value)}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.activeFilterText,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          All Tasks
        </Text>

        <Text style={styles.resultCount}>
          {tasks.length} displayed
        </Text>
      </View>
    </View>
  );

  // ========================================================
  // LOADING
  // ========================================================

  if (loading && tasks.length === 0) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text style={styles.loadingText}>
          Loading tasks...
        </Text>
      </SafeAreaView>
    );
  }

  // ========================================================
  // MAIN RENDER
  // ========================================================

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={tasks}
        keyExtractor={item => String(item.id)}
        renderItem={renderTask}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563EB"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {error ? 'Unable to Load Tasks' : 'No Tasks Found'}
            </Text>

            <Text style={styles.emptyDescription}>
              {error
                ? error
                : 'Create a new task or change your filters.'}
            </Text>

            {error ? (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => loadTasks()}
              >
                <Text style={styles.retryButtonText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => router.push('/(admin)/tasks/add' as any)}
              >
                <Text style={styles.addButtonText}>
                  + Create First Task
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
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

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FF',
  },

  listContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 24,
  },

  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  pageSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },

  addButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 15,
    width: '31%',
    minWidth: 95,
    flexGrow: 1,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  statIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 12,
  },

  statValue: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172554',
  },

  statTitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
    fontWeight: '600',
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 22,
    height: 50,
  },

  searchIcon: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    height: 48,
    color: '#172554',
    fontSize: 13,
    outlineStyle: 'none',
  } as any,

  clearText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
  },

  filterHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 11,
  },

  filterContainer: {
    gap: 9,
    paddingBottom: 20,
  },

  filterChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  activeFilterChip: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },

  activeFilterText: {
    color: '#FFFFFF',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172554',
  },

  resultCount: {
    fontSize: 12,
    color: '#64748B',
  },

  taskCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8EEF8',
  },

  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  taskCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  taskCode: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },

  priorityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  taskTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172554',
    marginBottom: 6,
  },

  taskDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
    marginBottom: 10,
  },

  divider: {
    height: 1,
    backgroundColor: '#EDF1F7',
    marginVertical: 12,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },

  infoLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },

  infoValue: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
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

  progressPercentage: {
    fontSize: 12,
    color: '#172554',
    fontWeight: '800',
  },

  progressTrack: {
    height: 7,
    backgroundColor: '#E8EEF8',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    flexWrap: 'wrap',
    gap: 8,
  },

  dueDate: {
    fontSize: 11,
    color: '#64748B',
  },

  viewDetails: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '800',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 55,
    paddingHorizontal: 20,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172554',
  },

  emptyDescription: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 9,
    marginBottom: 20,
  },

  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 9,
  },

  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});