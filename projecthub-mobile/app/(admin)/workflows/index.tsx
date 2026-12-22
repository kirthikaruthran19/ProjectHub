import React, {
  useCallback,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import {
  useRouter,
  useFocusEffect,
} from 'expo-router';

import {
  getProjectWorkflows,
} from '../../../services/workflowService';

import type {
  ProjectWorkflow,
  WorkflowStatus,
  WorkflowListResponse,
} from '../../../types/workflow';

import { useToast } from '../../../components/ToastProvider';

const COLORS = {
  background: '#F5F8FD',
  white: '#FFFFFF',
  primary: '#356AE6',
  primaryLight: '#EAF0FF',
  navy: '#172B4D',
  secondary: '#66758F',
  border: '#E7ECF4',
  green: '#15966B',
  greenLight: '#E6F7F0',
  orange: '#D88927',
  orangeLight: '#FFF4E5',
  red: '#D94B55',
  redLight: '#FFF0F0',
  purple: '#7656C9',
  purpleLight: '#F1EDFF',
};

type FilterStatus = 'ALL' | WorkflowStatus;

const FILTERS: {
  label: string;
  value: FilterStatus;
}[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Draft', value: 'DRAFT' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'On Hold', value: 'ON_HOLD' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const normalizeList = <T,>(
  response: WorkflowListResponse<T> | T[]
): T[] => {
  if (Array.isArray(response)) {
    return response;
  }

  return response?.results ?? [];
};

const getStatusColor = (status: WorkflowStatus) => {
  switch (status) {
    case 'ACTIVE':
      return {
        background: COLORS.greenLight,
        text: COLORS.green,
      };

    case 'COMPLETED':
      return {
        background: COLORS.primaryLight,
        text: COLORS.primary,
      };

    case 'ON_HOLD':
      return {
        background: COLORS.orangeLight,
        text: COLORS.orange,
      };

    case 'CANCELLED':
      return {
        background: COLORS.redLight,
        text: COLORS.red,
      };

    default:
      return {
        background: COLORS.purpleLight,
        text: COLORS.purple,
      };
  }
};

const getStatusLabel = (status: WorkflowStatus) => {
  return status.replaceAll('_', ' ');
};

export default function WorkflowManagementScreen() {
  const router = useRouter();

  const { showToast } = useToast();

  const [workflows, setWorkflows] = useState<ProjectWorkflow[]>([]);

  const [search, setSearch] = useState('');

  const [activeFilter, setActiveFilter] =
    useState<FilterStatus>('ALL');

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const loadWorkflows = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError(null);

        const response = await getProjectWorkflows(
          search.trim(),
          undefined,
          undefined,
          activeFilter === 'ALL'
            ? undefined
            : activeFilter
        );

        setWorkflows(normalizeList(response));

      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load workflows.';

        setError(message);

        showToast(
          message,
          'error'
        );

      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, activeFilter, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadWorkflows();
    }, [loadWorkflows])
  );

  const totalCount = workflows.length;

  const activeCount = workflows.filter(
    item => item.status === 'ACTIVE'
  ).length;

  const completedCount = workflows.filter(
    item => item.status === 'COMPLETED'
  ).length;

  const pendingCount = workflows.filter(
    item => item.status === 'DRAFT'
  ).length;

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  const openWorkflow = (id: number) => {
    router.push(
      `/(admin)/workflows/${id}` as any
    );
  };

  const openCreateWorkflow = () => {
    router.push(
      '/(admin)/workflows/add' as any
    );
  };

  const renderStatCard = (
    title: string,
    value: number,
    color: string,
    background: string
  ) => (
    <View style={styles.statCard}>
      <View
        style={[
          styles.statIndicator,
          { backgroundColor: background },
        ]}
      >
        <View
          style={[
            styles.statDot,
            { backgroundColor: color },
          ]}
        />
      </View>

      <Text style={styles.statValue}>
        {value}
      </Text>

      <Text style={styles.statTitle}>
        {title}
      </Text>
    </View>
  );

  const renderWorkflowCard = (
    workflow: ProjectWorkflow
  ) => {
    const statusStyle = getStatusColor(
      workflow.status
    );

    const progress = Math.max(
      0,
      Math.min(100, workflow.overall_progress || 0)
    );

    return (
      <TouchableOpacity
        key={workflow.id}
        style={styles.workflowCard}
        activeOpacity={0.85}
        onPress={() => openWorkflow(workflow.id)}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.workflowIcon}>
            <Text style={styles.workflowIconText}>
              W
            </Text>
          </View>

          <View style={styles.cardHeading}>
            <Text
              style={styles.workflowTitle}
              numberOfLines={1}
            >
              {workflow.title}
            </Text>

            <Text style={styles.projectName}>
              {workflow.project_name}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusStyle.background,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: statusStyle.text },
              ]}
            >
              {getStatusLabel(workflow.status)}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.metadataRow}>
          <View style={styles.metadataItem}>
            <Text style={styles.metadataLabel}>
              TEMPLATE
            </Text>

            <Text
              style={styles.metadataValue}
              numberOfLines={1}
            >
              {workflow.template_name}
            </Text>
          </View>

          <View style={styles.metadataItem}>
            <Text style={styles.metadataLabel}>
              PROJECT CODE
            </Text>

            <Text style={styles.metadataValue}>
              {workflow.project_code}
            </Text>
          </View>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeading}>
            <Text style={styles.progressLabel}>
              Overall Progress
            </Text>

            <Text style={styles.progressPercentage}>
              {progress}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progress}%` },
              ]}
            />
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.stageCount}>
            {workflow.completed_stage_count} of{' '}
            {workflow.stage_count} stages completed
          </Text>

          <Text style={styles.viewDetails}>
            View Details {'>'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadWorkflows(true)}
            tintColor={COLORS.primary}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >

        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>
              Workflow Management
            </Text>

            <Text style={styles.pageSubtitle}>
              Manage and monitor project workflows
            </Text>
          </View>

          <TouchableOpacity
            style={styles.createButton}
            onPress={openCreateWorkflow}
            activeOpacity={0.85}
          >
            <Text style={styles.createButtonText}>
              + Create
            </Text>
          </TouchableOpacity>
        </View>

        {/* STATISTICS */}

        <View style={styles.statsContainer}>
          {renderStatCard(
            'Total',
            totalCount,
            COLORS.primary,
            COLORS.primaryLight
          )}

          {renderStatCard(
            'Active',
            activeCount,
            COLORS.green,
            COLORS.greenLight
          )}

          {renderStatCard(
            'Completed',
            completedCount,
            COLORS.purple,
            COLORS.purpleLight
          )}

          {renderStatCard(
            'Draft',
            pendingCount,
            COLORS.orange,
            COLORS.orangeLight
          )}
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>
            Search
          </Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search workflow or project..."
            placeholderTextColor="#9AA6B8"
            value={search}
            onChangeText={handleSearch}
            returnKeyType="search"
            onSubmitEditing={() => loadWorkflows()}
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearch('');
              }}
            >
              <Text style={styles.clearSearch}>
                Clear
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* FILTERS */}

        <View style={styles.filterSection}>
          <Text style={styles.sectionTitle}>
            Workflows
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}
          >
            {FILTERS.map(filter => {
              const selected =
                activeFilter === filter.value;

              return (
                <TouchableOpacity
                  key={filter.value}
                  style={[
                    styles.filterButton,
                    selected && styles.filterButtonActive,
                  ]}
                  onPress={() => {
                    setActiveFilter(filter.value);
                  }}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selected && styles.filterTextActive,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* WORKFLOW LIST */}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.loadingText}>
              Loading workflows...
            </Text>
          </View>
        ) : error && workflows.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              Unable to load workflows
            </Text>

            <Text style={styles.emptySubtitle}>
              {error}
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => loadWorkflows()}
            >
              <Text style={styles.retryButtonText}>
                Try Again
              </Text>
            </TouchableOpacity>
          </View>
        ) : workflows.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>
                W
              </Text>
            </View>

            <Text style={styles.emptyTitle}>
              No workflows found
            </Text>

            <Text style={styles.emptySubtitle}>
              Create your first project workflow to get started.
            </Text>

            <TouchableOpacity
              style={styles.emptyCreateButton}
              onPress={openCreateWorkflow}
            >
              <Text style={styles.emptyCreateText}>
                Create Workflow
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.workflowList}>
            {workflows.map(renderWorkflowCard)}
          </View>
        )}

        <View style={styles.bottomSpacing} />

      </ScrollView>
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

  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 6,
  },

  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 12,
    elevation: 2,
  },

  createButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },

  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 70,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  statIndicator: {
    width: 25,
    height: 25,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statValue: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.navy,
  },

  statTitle: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 4,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 24,
  },

  searchIcon: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '700',
    marginRight: 12,
  },

  searchInput: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 13,
    paddingVertical: 0,
    outlineStyle: 'none' as any,
  },

  clearSearch: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    paddingLeft: 8,
  },

  filterSection: {
    marginBottom: 18,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
    marginBottom: 14,
  },

  filterList: {
    gap: 9,
    paddingBottom: 4,
  },

  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  filterTextActive: {
    color: COLORS.white,
  },

  workflowList: {
    gap: 15,
  },

  workflowCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },

  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  workflowIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  workflowIconText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 18,
  },

  cardHeading: {
    flex: 1,
    paddingRight: 6,
  },

  workflowTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navy,
  },

  projectName: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 5,
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },

  metadataRow: {
    flexDirection: 'row',
    marginBottom: 18,
  },

  metadataItem: {
    flex: 1,
  },

  metadataLabel: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },

  metadataValue: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '600',
  },

  progressSection: {
    marginBottom: 16,
  },

  progressHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },

  progressLabel: {
    fontSize: 11,
    color: COLORS.secondary,
    fontWeight: '600',
  },

  progressPercentage: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '800',
  },

  progressTrack: {
    height: 7,
    backgroundColor: '#EDF1F7',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  stageCount: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  viewDetails: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  loadingContainer: {
    paddingVertical: 65,
    alignItems: 'center',
  },

  loadingText: {
    color: COLORS.secondary,
    marginTop: 13,
    fontSize: 13,
  },

  emptyContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
  },

  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  emptyIconText: {
    fontSize: 25,
    color: COLORS.primary,
    fontWeight: '800',
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
    textAlign: 'center',
  },

  emptySubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 9,
  },

  emptyCreateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  emptyCreateText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 18,
  },

  retryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 12,
  },

  bottomSpacing: {
    height: 25,
  },

});