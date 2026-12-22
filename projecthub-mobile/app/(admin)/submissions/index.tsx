import React, {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';

import {
  getSubmissions,
} from '../../../services/submissionService';

import type {
  Submission,
  SubmissionStatus,
  SubmissionListResponse,
} from '../../../types/submission';

import { useToast } from '../../../components/ToastProvider';

// ======================================================
// CONSTANTS
// ======================================================

const FILTERS = [
  { label: 'All', value: 'ALL' },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Revision', value: 'REVISION_REQUIRED' },
] as const;

const PAGE_SIZE = 10;

// ======================================================
// STATUS CONFIGURATION
// ======================================================

const STATUS_CONFIG: Record<
  SubmissionStatus,
  { label: string; color: string; background: string }
> = {
  DRAFT: {
    label: 'Draft',
    color: '#64748B',
    background: '#F1F5F9',
  },
  SUBMITTED: {
    label: 'Submitted',
    color: '#2563EB',
    background: '#DBEAFE',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    color: '#B45309',
    background: '#FEF3C7',
  },
  APPROVED: {
    label: 'Approved',
    color: '#15803D',
    background: '#DCFCE7',
  },
  REJECTED: {
    label: 'Rejected',
    color: '#DC2626',
    background: '#FEE2E2',
  },
  REVISION_REQUIRED: {
    label: 'Revision Required',
    color: '#7C3AED',
    background: '#EDE9FE',
  },
};

// ======================================================
// MAIN SCREEN
// ======================================================

export default function SubmissionDashboardScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // ====================================================
  // LOAD SUBMISSIONS
  // ====================================================

  const loadSubmissions = useCallback(
    async (page = 1, append = false) => {
      try {
        if (page === 1 && !refreshing) {
          setLoading(true);
        }

        if (page > 1) {
          setLoadingMore(true);
        }

        const response = await getSubmissions(
          '',
          activeFilter === 'ALL' ? '' : activeFilter,
          undefined,
          page
        );

        const result = response as
          | SubmissionListResponse
          | Submission[];

        const data = Array.isArray(result)
          ? result
          : result.results ?? [];

        const count = Array.isArray(result)
          ? result.length
          : result.count ?? 0;

        setSubmissions((previous) =>
          append
            ? [...previous, ...data]
            : data
        );

        setTotalCount(count);
        setCurrentPage(page);

        setHasMore(
          !Array.isArray(result) &&
          Boolean(result.next)
        );
      } catch (error) {
        console.error('Submission loading error:', error);

        showToast(
          'Unable to load submissions. Please try again.',
          'error'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [activeFilter]
  );

  // ====================================================
  // INITIAL LOAD AND FILTER CHANGE
  // ====================================================

  useFocusEffect(
    useCallback(() => {
      loadSubmissions(1, false);
    }, [loadSubmissions])
  );

  // ====================================================
  // REFRESH
  // ====================================================

  const handleRefresh = () => {
    setRefreshing(true);
    loadSubmissions(1, false);
  };

  // ====================================================
  // PAGINATION
  // ====================================================

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) {
      return;
    }

    loadSubmissions(currentPage + 1, true);
  };

  // ====================================================
  // SEARCH AND LOCAL FILTERING
  // ====================================================

  const filteredSubmissions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return submissions.filter((item) => {
      if (!query) {
        return true;
      }

      return (
        item.submission_title.toLowerCase().includes(query) ||
        item.task_title.toLowerCase().includes(query) ||
        item.task_code.toLowerCase().includes(query) ||
        item.project_name.toLowerCase().includes(query) ||
        (item.submitted_by_name ?? '')
          .toLowerCase()
          .includes(query)
      );
    });
  }, [submissions, search]);

  // ====================================================
  // STATISTICS
  // ====================================================

  const statistics = useMemo(() => {
    return {
      total: totalCount,

      pending: submissions.filter(
        (item) => item.status === 'SUBMITTED'
      ).length,

      reviewing: submissions.filter(
        (item) => item.status === 'UNDER_REVIEW'
      ).length,

      approved: submissions.filter(
        (item) => item.status === 'APPROVED'
      ).length,

      rejected: submissions.filter(
        (item) => item.status === 'REJECTED'
      ).length,

      revision: submissions.filter(
        (item) => item.status === 'REVISION_REQUIRED'
      ).length,
    };
  }, [submissions, totalCount]);

  // ====================================================
  // NAVIGATION
  // ====================================================

  const openSubmission = (id: number) => {
  router.push({
    pathname: '/(admin)/submissions/[id]' as any,
    params: {
      id: String(id),
    },
  });
};

  // ====================================================
  // STATUS BADGE
  // ====================================================

  const renderStatus = (status: SubmissionStatus) => {
    const config = STATUS_CONFIG[status];

    return (
      <View
        style={[
          styles.statusBadge,
          { backgroundColor: config.background },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            { backgroundColor: config.color },
          ]}
        />

        <Text
          style={[
            styles.statusText,
            { color: config.color },
          ]}
        >
          {config.label}
        </Text>
      </View>
    );
  };

  // ====================================================
  // STATISTIC CARD
  // ====================================================

  const renderStatistic = (
    title: string,
    value: number,
    icon: keyof typeof Ionicons.glyphMap,
    color: string,
    background: string
  ) => (
    <View style={styles.statCard}>
      <View
        style={[
          styles.statIcon,
          { backgroundColor: background },
        ]}
      >
        <Ionicons
          name={icon}
          size={21}
          color={color}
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

  // ====================================================
  // SUBMISSION CARD
  // ====================================================

  const renderSubmission = ({
    item,
  }: {
    item: Submission;
  }) => (
    <TouchableOpacity
      activeOpacity={0.85}
      style={styles.submissionCard}
      onPress={() => openSubmission(item.id)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleContainer}>
          <Text
            style={styles.submissionTitle}
            numberOfLines={2}
          >
            {item.submission_title}
          </Text>

          <Text style={styles.taskCode}>
            {item.task_code} · {item.task_title}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color="#94A3B8"
        />
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.projectRow}>
        <Ionicons
          name="briefcase-outline"
          size={16}
          color="#64748B"
        />

        <Text style={styles.projectText}>
          {item.project_name}
        </Text>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.employeeInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(item.submitted_by_name || 'U')
                .charAt(0)
                .toUpperCase()}
            </Text>
          </View>

          <View>
            <Text style={styles.employeeName}>
              {item.submitted_by_name || 'Unknown'}
            </Text>

            <Text style={styles.submittedDate}>
              {item.submitted_at
                ? new Date(item.submitted_at).toLocaleDateString()
                : 'Not submitted'}
            </Text>
          </View>
        </View>

        {renderStatus(item.status)}
      </View>

      <View style={styles.attachmentRow}>
        <Ionicons
          name="attach-outline"
          size={15}
          color="#64748B"
        />

        <Text style={styles.attachmentText}>
          {item.attachment_count} attachments
        </Text>

        <Text style={styles.revisionText}>
          Revision {item.revision_number}
        </Text>
      </View>
    </TouchableOpacity>
  );

  // ====================================================
  // FOOTER
  // ====================================================

  const renderFooter = () => {
    if (!loadingMore) {
      return null;
    }

    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator color="#2563EB" />

        <Text style={styles.footerText}>
          Loading more submissions...
        </Text>
      </View>
    );
  };

  // ====================================================
  // EMPTY STATE
  // ====================================================

  const renderEmpty = () => {
    if (loading) {
      return null;
    }

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name="document-text-outline"
            size={34}
            color="#64748B"
          />
        </View>

        <Text style={styles.emptyTitle}>
          No submissions found
        </Text>

        <Text style={styles.emptyDescription}>
          Submissions matching your selected filter
          will appear here.
        </Text>
      </View>
    );
  };

  // ====================================================
  // MAIN RENDER
  // ====================================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        
      />

      <FlatList
        data={filteredSubmissions}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderSubmission}
        ListHeaderComponent={
          <View>
            {/* HEADER */}

            <View style={styles.header}>
              <View>
                <Text style={styles.eyebrow}>
                  PROJECTHUB / ADMIN
                </Text>

                <Text style={styles.pageTitle}>
                  Submissions
                </Text>

                <Text style={styles.pageSubtitle}>
                  Review and manage employee work.
                </Text>
              </View>

              <View style={styles.headerIcon}>
                <Ionicons
                  name="document-attach-outline"
                  size={25}
                  color="#2563EB"
                />
              </View>
            </View>

            {/* STATISTICS */}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Overview
              </Text>
            </View>

            <View style={styles.statsGrid}>
              {renderStatistic(
                'Total',
                statistics.total,
                'documents-outline',
                '#2563EB',
                '#DBEAFE'
              )}

              {renderStatistic(
                'Pending',
                statistics.pending,
                'time-outline',
                '#D97706',
                '#FEF3C7'
              )}

              {renderStatistic(
                'Reviewing',
                statistics.reviewing,
                'eye-outline',
                '#7C3AED',
                '#EDE9FE'
              )}

              {renderStatistic(
                'Approved',
                statistics.approved,
                'checkmark-circle-outline',
                '#16A34A',
                '#DCFCE7'
              )}
            </View>

            {/* SEARCH */}

            <View style={styles.searchContainer}>
              <Ionicons
                name="search-outline"
                size={20}
                color="#94A3B8"
              />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search submissions, tasks, projects..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
                autoCapitalize="none"
                autoCorrect={false}
              />

              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearch('')}
                >
                  <Ionicons
                    name="close-circle"
                    size={19}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* FILTERS */}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Submissions
              </Text>

              <Text style={styles.resultCount}>
                {filteredSubmissions.length} shown
              </Text>
            </View>

            <FlatList
              horizontal
              data={FILTERS}
              keyExtractor={(item) => item.value}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterList}
              renderItem={({ item }) => {
                const selected =
                  activeFilter === item.value;

                return (
                  <TouchableOpacity
                    onPress={() =>
                      setActiveFilter(item.value)
                    }
                    style={[
                      styles.filterButton,
                      selected && styles.activeFilterButton,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selected && styles.activeFilterText,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        }
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => (
          <View style={{ height: 13 }} />
        )}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563EB"
          />
        }
      />

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading submissions...
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 22,
    paddingBottom: 25,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.5,
    marginBottom: 8,
  },

  pageTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: '#172554',
    letterSpacing: -0.7,
  },

  pageSubtitle: {
    marginTop: 5,
    fontSize: 13,
    color: '#64748B',
  },

  headerIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    marginTop: 7,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
  },

  resultCount: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  statCard: {
    width: '48.3%',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },

  statIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  statValue: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  statTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 4,
  },

  searchContainer: {
    height: 51,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 23,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    color: '#172554',
    fontSize: 13,
    outlineStyle: 'none',
  } as any,

  filterList: {
    paddingBottom: 15,
    gap: 8,
  },

  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  activeFilterButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },

  activeFilterText: {
    color: '#FFFFFF',
  },

  submissionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  cardTitleContainer: {
    flex: 1,
    marginRight: 10,
  },

  submissionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172554',
    lineHeight: 21,
  },

  taskCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
  },

  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },

  projectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },

  projectText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  avatar: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 9,
  },

  avatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1D4ED8',
  },

  employeeName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },

  submittedDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 3,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },

  attachmentText: {
    fontSize: 11,
    color: '#64748B',
    marginLeft: 5,
  },

  revisionText: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 55,
    paddingHorizontal: 25,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 23,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
  },

  emptyDescription: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
  },

  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
  },

  loadingOverlay: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  backgroundColor: 'rgba(248,250,252,0.75)',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 100,
},
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 12,
  },
});