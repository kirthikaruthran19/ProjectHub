import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  getSubmissionById,
  getSubmissionActivity,
  startSubmissionReview,
  approveSubmission,
  rejectSubmission,
  requestSubmissionRevision,
} from '../../../services/submissionService';

import type {
  Submission,
  SubmissionActivity,
  SubmissionStatus,
} from '../../../types/submission';

import { useToast } from '../../../components/ToastProvider';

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

type ReviewAction = 'APPROVE' | 'REJECT' | 'REVISION';

// ======================================================
// MAIN SCREEN
// ======================================================

export default function SubmissionDetailsScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const { showToast } = useToast();

  const submissionId = Number(id);

  const [submission, setSubmission] =
    useState<Submission | null>(null);

  const [activities, setActivities] =
    useState<SubmissionActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedAction, setSelectedAction] =
    useState<ReviewAction>('APPROVE');

  const [reviewComments, setReviewComments] = useState('');

  // ====================================================
  // LOAD DETAILS
  // ====================================================

  const loadDetails = useCallback(async () => {
    if (!submissionId || Number.isNaN(submissionId)) {
      showToast('Invalid submission ID.', 'error');
      setLoading(false);
      return;
    }

    try {
      const [submissionResponse, activityResponse] =
        await Promise.all([
          getSubmissionById(submissionId),
          getSubmissionActivity(submissionId),
        ]);

      setSubmission(submissionResponse);

      const activityData = activityResponse as any;

      setActivities(
        Array.isArray(activityData)
          ? activityData
          : activityData.results ?? []
      );
    } catch (error) {
      console.error('Submission details error:', error);

      showToast(
        'Unable to load submission details.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [submissionId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  // ====================================================
  // REFRESH
  // ====================================================

  const handleRefresh = () => {
    setRefreshing(true);
    loadDetails();
  };

  // ====================================================
  // START REVIEW
  // ====================================================

  const handleStartReview = async () => {
    if (!submission) return;

    try {
      setActionLoading(true);

      await startSubmissionReview(submission.id);

      showToast(
        'Submission review started successfully.',
        'success'
      );

      await loadDetails();
    } catch (error) {
      console.error(error);

      showToast(
        'Unable to start submission review.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ====================================================
  // OPEN REVIEW MODAL
  // ====================================================

  const openReviewModal = (action: ReviewAction) => {
    setSelectedAction(action);
    setReviewComments('');
    setModalVisible(true);
  };

  // ====================================================
  // SUBMIT REVIEW ACTION
  // ====================================================

  const handleReviewAction = async () => {
    if (!submission) return;

    if (
      selectedAction !== 'APPROVE' &&
      !reviewComments.trim()
    ) {
      showToast(
        'Please provide review comments.',
        'error'
      );

      return;
    }

    try {
      setActionLoading(true);

      const payload = {
        review_comments: reviewComments.trim(),
      };

      if (selectedAction === 'APPROVE') {
        await approveSubmission(
          submission.id,
          payload
        );
      } else if (selectedAction === 'REJECT') {
        await rejectSubmission(
          submission.id,
          payload
        );
      } else {
        await requestSubmissionRevision(
          submission.id,
          payload
        );
      }

      const successMessages: Record<ReviewAction, string> = {
        APPROVE: 'Submission approved successfully.',
        REJECT: 'Submission rejected successfully.',
        REVISION: 'Revision requested successfully.',
      };

      showToast(
        successMessages[selectedAction],
        'success'
      );

      setModalVisible(false);

      await loadDetails();
    } catch (error) {
      console.error('Review action error:', error);

      showToast(
        'Unable to process this review action.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ====================================================
  // OPEN ATTACHMENT
  // ====================================================

  const openAttachment = async (url: string | null) => {
    if (!url) {
      showToast(
        'Attachment URL is unavailable.',
        'error'
      );

      return;
    }

    try {
      await Linking.openURL(url);
    } catch (error) {
      showToast(
        'Unable to open this attachment.',
        'error'
      );
    }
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
  // INFORMATION ROW
  // ====================================================

  const renderInfoRow = (
    label: string,
    value: string | number | null | undefined,
    icon: keyof typeof Ionicons.glyphMap
  ) => (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons
          name={icon}
          size={17}
          color="#2563EB"
        />
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>
          {label}
        </Text>

        <Text style={styles.infoValue}>
          {value || 'Not available'}
        </Text>
      </View>
    </View>
  );

  // ====================================================
  // ATTACHMENTS
  // ====================================================

  const renderAttachments = () => {
    const attachments = submission?.attachments ?? [];

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Attachments
            </Text>

            <Text style={styles.sectionSubtitle}>
              Submitted supporting documents
            </Text>
          </View>

          <View style={styles.countBadge}>
            <Text style={styles.countText}>
              {submission?.attachment_count ?? attachments.length}
            </Text>
          </View>
        </View>

        {attachments.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="document-outline"
              size={28}
              color="#94A3B8"
            />

            <Text style={styles.emptyText}>
              No attachments uploaded.
            </Text>
          </View>
        ) : (
          attachments.map((attachment) => (
            <TouchableOpacity
              key={attachment.id}
              style={styles.attachmentCard}
              onPress={() =>
                openAttachment(attachment.file_url)
              }
              activeOpacity={0.8}
            >
              <View style={styles.fileIcon}>
                <Ionicons
                  name="document-text-outline"
                  size={22}
                  color="#2563EB"
                />
              </View>

              <View style={styles.fileInfo}>
                <Text
                  style={styles.fileName}
                  numberOfLines={1}
                >
                  {attachment.original_filename}
                </Text>

                <Text style={styles.fileMeta}>
                  {(attachment.file_size / 1024).toFixed(1)} KB
                  {' · '}
                  {attachment.uploaded_by_name || 'Unknown'}
                </Text>
              </View>

              <Ionicons
                name="open-outline"
                size={19}
                color="#64748B"
              />
            </TouchableOpacity>
          ))
        )}
      </View>
    );
  };

  // ====================================================
  // ACTIVITY TIMELINE
  // ====================================================

  const renderActivity = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>
        Activity History
      </Text>

      <Text style={styles.sectionSubtitle}>
        Track all submission updates and review actions.
      </Text>

      {activities.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No activity history available.
          </Text>
        </View>
      ) : (
        activities.map((activity, index) => (
          <View
            key={activity.id}
            style={styles.activityItem}
          >
            <View style={styles.timeline}>
              <View style={styles.timelineDot} />

              {index !== activities.length - 1 && (
                <View style={styles.timelineLine} />
              )}
            </View>

            <View style={styles.activityContent}>
              <Text style={styles.activityTitle}>
                {activity.description}
              </Text>

              <Text style={styles.activityUser}>
                {activity.performed_by_name || 'System'}
              </Text>

              <Text style={styles.activityDate}>
                {new Date(
                  activity.created_at
                ).toLocaleString()}
              </Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  // ====================================================
  // REVIEW ACTIONS
  // ====================================================

  const renderReviewActions = () => {
    if (!submission) return null;

    if (submission.status === 'SUBMITTED') {
      return (
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleStartReview}
          disabled={actionLoading}
        >
          {actionLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name="eye-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.primaryButtonText}>
                Start Review
              </Text>
            </>
          )}
        </TouchableOpacity>
      );
    }

    if (submission.status === 'UNDER_REVIEW') {
      return (
        <View style={styles.reviewActions}>
          <TouchableOpacity
            style={styles.approveButton}
            onPress={() => openReviewModal('APPROVE')}
            disabled={actionLoading}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color="#FFFFFF"
            />

            <Text style={styles.actionButtonText}>
              Approve
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.revisionButton}
            onPress={() => openReviewModal('REVISION')}
            disabled={actionLoading}
          >
            <Ionicons
              name="refresh-outline"
              size={18}
              color="#FFFFFF"
            />

            <Text style={styles.actionButtonText}>
              Request Revision
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rejectButton}
            onPress={() => openReviewModal('REJECT')}
            disabled={actionLoading}
          >
            <Ionicons
              name="close-circle-outline"
              size={18}
              color="#FFFFFF"
            />

            <Text style={styles.actionButtonText}>
              Reject
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.completedNotice}>
        <Ionicons
          name="information-circle-outline"
          size={19}
          color="#64748B"
        />

        <Text style={styles.completedNoticeText}>
          No review actions are available for this status.
        </Text>
      </View>
    );
  };

  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text style={styles.loadingText}>
          Loading submission details...
        </Text>
      </View>
    );
  }

  if (!submission) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={45}
          color="#DC2626"
        />

        <Text style={styles.notFoundTitle}>
          Submission not found
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ====================================================
  // MAIN RENDER
  // ====================================================

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563EB"
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backIcon}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={21}
              color="#172554"
            />
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>
              Submission Details
            </Text>

            <Text style={styles.headerSubtitle}>
              Review employee submission
            </Text>
          </View>

          {renderStatus(submission.status)}
        </View>

        {/* SUBMISSION SUMMARY */}

        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>
            SUBMISSION #{submission.id}
          </Text>

          <Text style={styles.heroTitle}>
            {submission.submission_title}
          </Text>

          <Text style={styles.heroDescription}>
            {submission.description}
          </Text>

          <View style={styles.heroDivider} />

          <View style={styles.heroFooter}>
            <View>
              <Text style={styles.heroLabel}>
                TASK CODE
              </Text>

              <Text style={styles.heroValue}>
                {submission.task_code}
              </Text>
            </View>

            <View>
              <Text style={styles.heroLabel}>
                REVISION
              </Text>

              <Text style={styles.heroValue}>
                {submission.revision_number}
              </Text>
            </View>
          </View>
        </View>

        {/* EMPLOYEE AND PROJECT DETAILS */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Submission Information
          </Text>

          <Text style={styles.sectionSubtitle}>
            Employee and project details
          </Text>

          {renderInfoRow(
            'Submitted By',
            submission.submitted_by_name,
            'person-outline'
          )}

          {renderInfoRow(
            'Task',
            submission.task_title,
            'checkbox-outline'
          )}

          {renderInfoRow(
            'Project',
            submission.project_name,
            'briefcase-outline'
          )}

          {renderInfoRow(
            'Submitted Date',
            submission.submitted_at
              ? new Date(
                  submission.submitted_at
                ).toLocaleString()
              : 'Not submitted',
            'calendar-outline'
          )}

          {renderInfoRow(
            'Reviewed By',
            submission.reviewed_by_name,
            'person-circle-outline'
          )}

          {renderInfoRow(
            'Reviewed Date',
            submission.reviewed_at
              ? new Date(
                  submission.reviewed_at
                ).toLocaleString()
              : 'Not reviewed',
            'time-outline'
          )}
        </View>

        {/* REVIEW COMMENTS */}

        {submission.review_comments ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Review Comments
            </Text>

            <View style={styles.reviewCommentBox}>
              <Ionicons
                name="chatbox-ellipses-outline"
                size={20}
                color="#7C3AED"
              />

              <Text style={styles.reviewCommentText}>
                {submission.review_comments}
              </Text>
            </View>
          </View>
        ) : null}

        {/* ATTACHMENTS */}

        {renderAttachments()}

        {/* REVIEW ACTIONS */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Review Management
          </Text>

          <Text style={styles.sectionSubtitle}>
            Process the current submission status.
          </Text>

          {renderReviewActions()}
        </View>

        {/* ACTIVITY */}

        {renderActivity()}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* REVIEW MODAL */}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedAction === 'APPROVE'
                  ? 'Approve Submission'
                  : selectedAction === 'REJECT'
                    ? 'Reject Submission'
                    : 'Request Revision'}
              </Text>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                disabled={actionLoading}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              {selectedAction === 'APPROVE'
                ? 'Add optional comments before approving this submission.'
                : 'Provide comments explaining your decision to the employee.'}
            </Text>

            <Text style={styles.inputLabel}>
              Review Comments
              {selectedAction !== 'APPROVE' ? ' *' : ''}
            </Text>

            <TextInput
              value={reviewComments}
              onChangeText={setReviewComments}
              placeholder="Enter your review comments..."
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              style={styles.commentInput}
              editable={!actionLoading}
            />

            <TouchableOpacity
              style={[
                styles.modalSubmitButton,
                selectedAction === 'APPROVE'
                  ? styles.modalApprove
                  : selectedAction === 'REJECT'
                    ? styles.modalReject
                    : styles.modalRevision,
              ]}
              onPress={handleReviewAction}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitText}>
                  {selectedAction === 'APPROVE'
                    ? 'Confirm Approval'
                    : selectedAction === 'REJECT'
                      ? 'Confirm Rejection'
                      : 'Send Revision Request'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setModalVisible(false)}
              disabled={actionLoading}
            >
              <Text style={styles.modalCancelText}>
                Cancel
              </Text>
            </TouchableOpacity>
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
    backgroundColor: '#F8FAFC',
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 11,
  },

  backIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172554',
  },

  headerSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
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

  heroCard: {
    backgroundColor: '#172554',
    borderRadius: 21,
    padding: 21,
    marginBottom: 22,
  },

  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: 1.3,
  },

  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 13,
    lineHeight: 30,
  },

  heroDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: '#CBD5E1',
    marginTop: 10,
  },

  heroDivider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 20,
  },

  heroFooter: {
    flexDirection: 'row',
    gap: 45,
  },

  heroLabel: {
    fontSize: 9,
    color: '#93C5FD',
    fontWeight: '800',
    letterSpacing: 1,
  },

  heroValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },

  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    padding: 17,
    marginBottom: 17,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172554',
  },

  sectionSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 5,
    marginBottom: 16,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },

  infoValue: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '700',
    marginTop: 4,
  },

  reviewCommentBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 13,
    borderRadius: 12,
    backgroundColor: '#F5F3FF',
    gap: 10,
  },

  reviewCommentText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
    color: '#475569',
  },

  countBadge: {
    backgroundColor: '#DBEAFE',
    borderRadius: 12,
    minWidth: 29,
    height: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '800',
  },

  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 13,
    marginBottom: 9,
    gap: 10,
  },

  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  fileInfo: {
    flex: 1,
  },

  fileName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },

  fileMeta: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 5,
  },

  emptyBox: {
    alignItems: 'center',
    paddingVertical: 23,
  },

  emptyText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 9,
  },

  primaryButton: {
    minHeight: 48,
    backgroundColor: '#2563EB',
    borderRadius: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  reviewActions: {
    gap: 10,
  },

  approveButton: {
    backgroundColor: '#16A34A',
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  revisionButton: {
    backgroundColor: '#7C3AED',
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  rejectButton: {
    backgroundColor: '#DC2626',
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  completedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    padding: 13,
    borderRadius: 12,
    gap: 9,
  },

  completedNoticeText: {
    flex: 1,
    color: '#64748B',
    fontSize: 11,
    lineHeight: 17,
  },

  activityItem: {
    flexDirection: 'row',
    minHeight: 77,
  },

  timeline: {
    width: 22,
    alignItems: 'center',
  },

  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2563EB',
    marginTop: 4,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#DBEAFE',
    marginTop: 4,
  },

  activityContent: {
    flex: 1,
    paddingBottom: 17,
    paddingLeft: 9,
  },

  activityTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    lineHeight: 18,
  },

  activityUser: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },

  activityDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalCard: {
    width: '100%',
    maxWidth: 430,
    backgroundColor: '#FFFFFF',
    borderRadius: 21,
    padding: 21,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172554',
  },

  modalDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: '#64748B',
    marginTop: 12,
    marginBottom: 19,
  },

  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 9,
  },

  commentInput: {
    minHeight: 115,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 13,
    fontSize: 13,
    color: '#172554',
    backgroundColor: '#F8FAFC',
    outlineStyle: 'none',
  } as any,

  modalSubmitButton: {
    minHeight: 47,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 17,
  },

  modalApprove: {
    backgroundColor: '#16A34A',
  },

  modalReject: {
    backgroundColor: '#DC2626',
  },

  modalRevision: {
    backgroundColor: '#7C3AED',
  },

  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  modalCancelButton: {
    alignItems: 'center',
    paddingVertical: 13,
    marginTop: 4,
  },

  modalCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  loadingText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 12,
  },

  notFoundTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
    marginTop: 15,
  },

  backButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 25,
    paddingVertical: 12,
    marginTop: 20,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});