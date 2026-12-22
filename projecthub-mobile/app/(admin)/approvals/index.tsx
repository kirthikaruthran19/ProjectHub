import React, {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useFocusEffect } from 'expo-router';

import {
  getPendingWorkflowApprovals,
  getWorkflowApprovalHistory,
  approveWorkflowRequest,
  rejectWorkflowRequest,
} from '../../../services/workflowApprovalService';

import type {
  WorkflowApproval,
  WorkflowApprovalStatus,
} from './../../../types/workflowApproval';

import { useToast } from '../../../components/ToastProvider';

type FilterType = 'PENDING' | 'APPROVED' | 'REJECTED';

type ReviewAction = 'APPROVE' | 'REJECT';

const FILTERS: FilterType[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
];

export default function WorkflowApprovalsScreen() {
  const { showToast } = useToast();

  const [approvals, setApprovals] = useState<WorkflowApproval[]>([]);

  const [activeFilter, setActiveFilter] =
    useState<FilterType>('PENDING');

  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [selectedApproval, setSelectedApproval] =
    useState<WorkflowApproval | null>(null);

  const [reviewAction, setReviewAction] =
    useState<ReviewAction | null>(null);

  const [reviewComments, setReviewComments] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const loadApprovals = useCallback(async () => {
  try {
    setLoading(true);

    const approvalList: WorkflowApproval[] =
      activeFilter === 'PENDING'
        ? await getPendingWorkflowApprovals()
        : await getWorkflowApprovalHistory();

    const filteredList = approvalList.filter(
      (item: WorkflowApproval) => item.status === activeFilter
    );

    setApprovals(filteredList);
  } catch (error) {
    console.error('Failed to load approvals:', error);
    showToast('Unable to load workflow approvals.', 'error');
  } finally {
    setLoading(false);
  }
}, [activeFilter, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadApprovals();
    }, [loadApprovals])
  );

  const filteredApprovals = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return approvals;
    }

    return approvals.filter(item =>
      [
        item.workflow_title,
        item.project_name,
        item.stage_name,
        item.approver_name,
        item.requested_by_name,
        item.status,
      ]
        .filter(Boolean)
        .some(value =>
          String(value).toLowerCase().includes(keyword)
        )
    );
  }, [approvals, search]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadApprovals();
  };

  const openReviewModal = (
    approval: WorkflowApproval,
    action: ReviewAction
  ) => {
    setSelectedApproval(approval);
    setReviewAction(action);
    setReviewComments('');
  };

  const closeReviewModal = () => {
    if (submitting) return;

    setSelectedApproval(null);
    setReviewAction(null);
    setReviewComments('');
  };

  const handleReviewSubmit = async () => {
    if (!selectedApproval || !reviewAction) {
      return;
    }

    if (
      reviewAction === 'REJECT' &&
      !reviewComments.trim()
    ) {
      showToast(
        'Please provide a rejection reason.',
        'error'
      );
      return;
    }

    try {
      setSubmitting(true);

      if (reviewAction === 'APPROVE') {
        await approveWorkflowRequest(
          selectedApproval.id,
          {
            review_comments: reviewComments.trim(),
          }
        );

        showToast(
          'Workflow stage approved successfully.',
          'success'
        );

      } else {
        await rejectWorkflowRequest(
          selectedApproval.id,
          reviewComments.trim()
        );

        showToast(
          'Workflow stage rejected successfully.',
          'success'
        );
      }

      setSelectedApproval(null);
      setReviewAction(null);
      setReviewComments('');

      await loadApprovals();

    } catch (error) {
      showToast(
        'Unable to process the approval request.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (
    status: WorkflowApprovalStatus
  ) => {
    switch (status) {
      case 'APPROVED':
        return '#15803D';

      case 'REJECTED':
        return '#DC2626';

      default:
        return '#D97706';
    }
  };

  const getStatusBackground = (
    status: WorkflowApprovalStatus
  ) => {
    switch (status) {
      case 'APPROVED':
        return '#DCFCE7';

      case 'REJECTED':
        return '#FEE2E2';

      default:
        return '#FEF3C7';
    }
  };

  const formatDate = (value: string | null) => {
    if (!value) return 'Not reviewed';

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

  const renderApprovalCard = ({
    item,
  }: {
    item: WorkflowApproval;
  }) => {
    const isPending = item.status === 'PENDING';

    return (
      <View style={styles.card}>

        <View style={styles.cardHeader}>
          <View style={styles.cardTitleContainer}>
            <Text style={styles.projectName}>
              {item.project_name}
            </Text>

            <Text style={styles.workflowName}>
              {item.workflow_title}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  getStatusBackground(item.status),
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: getStatusColor(item.status),
                },
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.stageContainer}>
          <Text style={styles.label}>
            WORKFLOW STAGE
          </Text>

          <Text style={styles.stageName}>
            {item.stage_name}
          </Text>
        </View>

        <View style={styles.infoGrid}>

          <View style={styles.infoItem}>
            <Text style={styles.label}>
              REQUESTED BY
            </Text>

            <Text style={styles.infoValue}>
              {item.requested_by_name || 'Unknown'}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.label}>
              APPROVER
            </Text>

            <Text style={styles.infoValue}>
              {item.approver_name || 'Unassigned'}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.label}>
              REQUESTED DATE
            </Text>

            <Text style={styles.infoValue}>
              {formatDate(item.requested_at)}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.label}>
              REVIEWED DATE
            </Text>

            <Text style={styles.infoValue}>
              {formatDate(item.reviewed_at)}
            </Text>
          </View>

        </View>

        {!!item.request_comments && (
          <View style={styles.commentBox}>
            <Text style={styles.label}>
              REQUEST COMMENTS
            </Text>

            <Text style={styles.commentText}>
              {item.request_comments}
            </Text>
          </View>
        )}

        {!!item.review_comments && (
          <View style={styles.reviewBox}>
            <Text style={styles.label}>
              REVIEW COMMENTS
            </Text>

            <Text style={styles.commentText}>
              {item.review_comments}
            </Text>
          </View>
        )}

        {isPending && (
          <View style={styles.actionContainer}>

            <TouchableOpacity
              style={styles.approveButton}
              onPress={() =>
                openReviewModal(item, 'APPROVE')
              }
              activeOpacity={0.85}
            >
              <Text style={styles.approveButtonText}>
                Approve
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rejectButton}
              onPress={() =>
                openReviewModal(item, 'REJECT')
              }
              activeOpacity={0.85}
            >
              <Text style={styles.rejectButtonText}>
                Reject
              </Text>
            </TouchableOpacity>

          </View>
        )}

      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>

      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>
            Workflow Approvals
          </Text>

          <Text style={styles.subtitle}>
            Review and manage workflow stage approvals
          </Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {activeFilter} APPROVALS
        </Text>

        <Text style={styles.summaryCount}>
          {approvals.length}
        </Text>

        <Text style={styles.summaryDescription}>
          {activeFilter === 'PENDING'
            ? 'Requests awaiting your review'
            : `Total ${activeFilter.toLowerCase()} requests`}
        </Text>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
        >
          {FILTERS.map(filter => {
            const selected = activeFilter === filter;

            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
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
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search project, workflow or stage..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />

        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearch('')}
          >
            <Text style={styles.clearText}>
              Clear
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading approvals...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredApprovals}
          keyExtractor={item => String(item.id)}
          renderItem={renderApprovalCard}
          contentContainerStyle={styles.listContent}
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
                No approvals found
              </Text>

              <Text style={styles.emptyDescription}>
                There are no {activeFilter.toLowerCase()}
                {' '}workflow approvals available.
              </Text>
            </View>
          }
        />
      )}

      {/* REVIEW MODAL */}

      <Modal
        visible={!!selectedApproval && !!reviewAction}
        transparent
        animationType="fade"
        onRequestClose={closeReviewModal}
      >
        <View style={styles.modalOverlay}>

          <View style={styles.modalContainer}>

            <Text style={styles.modalTitle}>
              {reviewAction === 'APPROVE'
                ? 'Approve Workflow Stage'
                : 'Reject Workflow Stage'}
            </Text>

            <Text style={styles.modalDescription}>
              {reviewAction === 'APPROVE'
                ? 'Confirm your approval for this workflow stage.'
                : 'Provide a reason before rejecting this workflow stage.'}
            </Text>

            <Text style={styles.modalFieldLabel}>
              REVIEW COMMENTS
            </Text>

            <TextInput
              value={reviewComments}
              onChangeText={setReviewComments}
              placeholder={
                reviewAction === 'APPROVE'
                  ? 'Enter optional review comments...'
                  : 'Enter rejection reason...'
              }
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              style={styles.commentInput}
              editable={!submitting}
            />

            <View style={styles.modalActions}>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeReviewModal}
                disabled={submitting}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  reviewAction === 'REJECT' &&
                    styles.submitRejectButton,
                ]}
                onPress={handleReviewSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {reviewAction === 'APPROVE'
                      ? 'Confirm Approval'
                      : 'Confirm Rejection'}
                  </Text>
                )}
              </TouchableOpacity>

            </View>

          </View>

        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 18,
  },

  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 6,
  },

  summaryCard: {
    marginHorizontal: 20,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#64748B',
  },

  summaryCount: {
    fontSize: 34,
    fontWeight: '800',
    color: '#1D4ED8',
    marginTop: 5,
  },

  summaryDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },

  filterContainer: {
    marginTop: 20,
  },

  filterContent: {
    paddingHorizontal: 20,
    gap: 10,
  },

  filterButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  activeFilterButton: {
    backgroundColor: '#1D4ED8',
    borderColor: '#1D4ED8',
  },

  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },

  activeFilterText: {
    color: '#FFFFFF',
  },

  searchContainer: {
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 12,
    paddingHorizontal: 15,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
  },

  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    color: '#172554',
    outlineStyle: 'none' as any,
  },

  clearText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 35,
    flexGrow: 1,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 17,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 2,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },

  cardTitleContainer: {
    flex: 1,
  },

  projectName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172554',
  },

  workflowName: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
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

  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 15,
  },

  stageContainer: {
    marginBottom: 16,
  },

  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#94A3B8',
  },

  stageName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 5,
  },

  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },

  infoItem: {
    width: '45%',
  },

  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 5,
  },

  commentBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },

  reviewBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },

  commentText: {
    fontSize: 12,
    lineHeight: 19,
    color: '#334155',
    marginTop: 6,
  },

  actionContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },

  approveButton: {
    flex: 1,
    backgroundColor: '#15803D',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },

  approveButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  rejectButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DC2626',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },

  rejectButtonText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '800',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 12,
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 65,
    paddingHorizontal: 20,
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
    marginTop: 8,
    lineHeight: 19,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContainer: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172554',
  },

  modalDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: '#64748B',
    marginTop: 8,
  },

  modalFieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    marginTop: 22,
    marginBottom: 9,
  },

  commentInput: {
    minHeight: 110,
    maxHeight: 160,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 13,
    color: '#172554',
    fontSize: 13,
    outlineStyle: 'none' as any,
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 22,
  },

  cancelButton: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },

  cancelButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },

  submitButton: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 135,
  },

  submitRejectButton: {
    backgroundColor: '#DC2626',
  },

  submitButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
