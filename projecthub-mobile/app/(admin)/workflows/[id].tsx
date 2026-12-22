import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  approveWorkflowStage,
  cancelProjectWorkflow,
  completeWorkflowStage,
  getWorkflowActivityHistory,
  getWorkflowDetails,
  getWorkflowStageExecutions,
  rejectWorkflowStage,
  startProjectWorkflow,
  updateWorkflowStageExecution,
} from '../../../services/workflowService';

import type {
  ProjectWorkflow,
  WorkflowActivity,
  WorkflowDetailsResponse,
  WorkflowStageExecution,
  WorkflowStageUpdatePayload,
} from '../../../types/workflow';

import { useToast } from '../../../components/ToastProvider';
import WorkflowStageAssignment from '../../../components/workflows/WorkflowStageAssignment';
import WorkflowApprovalRequest from '../../../components/workflows/WorkflowApprovalRequest';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  background: '#F5F8FD',
  white: '#FFFFFF',

  primary: '#356AE6',
  primaryLight: '#EAF0FF',

  navy: '#172B4D',
  secondary: '#66758F',

  border: '#E5EAF2',

  green: '#15966B',
  greenLight: '#E6F7F0',

  orange: '#D88927',
  orangeLight: '#FFF4E5',

  red: '#D94B55',
  redLight: '#FFF0F0',

  purple: '#7656C9',
  purpleLight: '#F1EDFF',
};

type ModalType =
  | 'UPDATE'
  | 'REJECT'
  | 'CANCEL'
  | null;

// ======================================================
// HELPERS
// ======================================================

const normalizeList = <T,>(
  response: unknown
): T[] => {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (
    response &&
    typeof response === 'object' &&
    'results' in response
  ) {
    const results = (
      response as { results?: unknown }
    ).results;

    return Array.isArray(results)
      ? (results as T[])
      : [];
  }

  return [];
};

const getStatusColors = (status: string) => {
  switch (status) {
    case 'ACTIVE':
    case 'IN_PROGRESS':
      return {
        background: COLORS.greenLight,
        text: COLORS.green,
      };

    case 'COMPLETED':
    case 'APPROVED':
      return {
        background: COLORS.primaryLight,
        text: COLORS.primary,
      };

    case 'IN_REVIEW':
      return {
        background: COLORS.purpleLight,
        text: COLORS.purple,
      };

    case 'BLOCKED':
    case 'REJECTED':
    case 'CANCELLED':
      return {
        background: COLORS.redLight,
        text: COLORS.red,
      };

    case 'ON_HOLD':
      return {
        background: COLORS.orangeLight,
        text: COLORS.orange,
      };

    default:
      return {
        background: '#EEF1F6',
        text: COLORS.secondary,
      };
  }
};

const formatStatus = (status: string) =>
  status.replace(/_/g, ' ');

const formatDate = (
  value?: string | null
) => {
  if (!value) {
    return 'Not specified';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
};

const safeProgress = (value?: number | null) =>
  Math.max(0, Math.min(100, value ?? 0));

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function WorkflowDetailsScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const workflowId = Number(id);

  const { showToast } = useToast();

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [workflow, setWorkflow] =
    useState<ProjectWorkflow | null>(null);

  const [stages, setStages] =
    useState<WorkflowStageExecution[]>([]);

  const [activities, setActivities] =
    useState<WorkflowActivity[]>([]);

  const [loading, setLoading] = useState(true);

  const [actionLoading, setActionLoading] =
    useState(false);

  const [modalType, setModalType] =
    useState<ModalType>(null);

  const [selectedStage, setSelectedStage] =
    useState<WorkflowStageExecution | null>(null);

  const [progress, setProgress] = useState('0');

  const [notes, setNotes] = useState('');

  const [reason, setReason] = useState('');

  const [modalError, setModalError] = useState('');

  // --------------------------------------------------
  // LOAD WORKFLOW DETAILS
  // --------------------------------------------------

  const loadDetails = useCallback(
    async (showLoader = true) => {
      if (
        !Number.isInteger(workflowId) ||
        workflowId <= 0
      ) {
        setLoading(false);
        showToast('Invalid workflow ID.', 'error');
        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        }

        const [
          detailsResponse,
          stagesResponse,
          activityResponse,
        ] = await Promise.all([
          getWorkflowDetails(workflowId),

          getWorkflowStageExecutions(workflowId),

          getWorkflowActivityHistory(workflowId),
        ]);

        const details =
          detailsResponse as WorkflowDetailsResponse;

        setWorkflow(details.workflow);

        // WorkflowDetailsResponse uses "stages".
        // Fall back to the separate stages endpoint.

        const stageData =
          details.stages ??
          stagesResponse;

        setStages(
          normalizeList<WorkflowStageExecution>(
            stageData
          )
        );

        setActivities(
          normalizeList<WorkflowActivity>(
            activityResponse
          )
        );

      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : 'Unable to load workflow details.',
          'error'
        );
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [workflowId, showToast]
  );

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  // --------------------------------------------------
  // COMMON ACTION HANDLER
  // --------------------------------------------------

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string
  ): Promise<boolean> => {
    try {
      setActionLoading(true);

      await action();

      showToast(
        successMessage,
        'success'
      );

      await loadDetails(false);

      return true;

    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to complete the action.',
        'error'
      );

      return false;

    } finally {
      setActionLoading(false);
    }
  };

  // --------------------------------------------------
  // START WORKFLOW
  // --------------------------------------------------

  const handleStartWorkflow = async () => {
    await runAction(
      () => startProjectWorkflow(workflowId),
      'Workflow started successfully.'
    );
  };

  // --------------------------------------------------
  // MODAL HANDLING
  // --------------------------------------------------

  const openUpdateModal = (
    stage: WorkflowStageExecution
  ) => {
    setSelectedStage(stage);

    setProgress(
      String(stage.progress ?? 0)
    );

    setNotes(stage.notes ?? '');

    setModalError('');

    setModalType('UPDATE');
  };

  const openRejectModal = (
    stage: WorkflowStageExecution
  ) => {
    setSelectedStage(stage);

    setReason('');

    setModalError('');

    setModalType('REJECT');
  };

  const openCancelModal = () => {
    setReason('');

    setModalError('');

    setModalType('CANCEL');
  };

  const closeModal = () => {
    if (actionLoading) {
      return;
    }

    setModalType(null);

    setSelectedStage(null);

    setModalError('');

    setReason('');
  };

  // --------------------------------------------------
  // UPDATE STAGE
  // --------------------------------------------------

  const handleUpdateStage = async () => {
    if (!selectedStage) {
      return;
    }

    const numericProgress = Number(progress);

    if (
      !Number.isInteger(numericProgress) ||
      numericProgress < 0 ||
      numericProgress > 100
    ) {
      setModalError(
        'Progress must be a whole number between 0 and 100.'
      );

      return;
    }

    const payload: WorkflowStageUpdatePayload = {
      progress: numericProgress,
      notes: notes.trim(),
      status: selectedStage.status,
    };

    const success = await runAction(
      () =>
        updateWorkflowStageExecution(
          workflowId,
          selectedStage.id,
          payload
        ),
      'Stage updated successfully.'
    );

    if (success) {
      setModalType(null);
      setSelectedStage(null);
    }
  };

  // --------------------------------------------------
  // SUBMIT STAGE FOR REVIEW
  // --------------------------------------------------

  const handleSubmitForReview = async (
    stage: WorkflowStageExecution
  ) => {
    const payload: WorkflowStageUpdatePayload = {
      status: 'IN_REVIEW',
      progress: Math.min(
        safeProgress(stage.progress),
        99
      ),
      notes: stage.notes ?? '',
    };

    await runAction(
      () =>
        updateWorkflowStageExecution(
          workflowId,
          stage.id,
          payload
        ),
      'Stage submitted for review.'
    );
  };

  // --------------------------------------------------
  // COMPLETE STAGE
  // --------------------------------------------------

  const handleCompleteStage = async (
    stage: WorkflowStageExecution
  ) => {
    await runAction(
      () =>
        completeWorkflowStage(
          workflowId,
          stage.id
        ),
      'Stage completed successfully.'
    );
  };

  // --------------------------------------------------
  // APPROVE STAGE
  // --------------------------------------------------

  const handleApproveStage = async (
    stage: WorkflowStageExecution
  ) => {
    await runAction(
      () =>
        approveWorkflowStage(
          workflowId,
          stage.id
        ),
      'Stage approved successfully.'
    );
  };

  // --------------------------------------------------
  // REJECT STAGE
  // --------------------------------------------------

  const handleRejectStage = async () => {
    if (!selectedStage) {
      return;
    }

    if (!reason.trim()) {
      setModalError(
        'Please enter a rejection reason.'
      );

      return;
    }

    const success = await runAction(
      () =>
        rejectWorkflowStage(
          workflowId,
          selectedStage.id,
          reason.trim()
        ),
      'Stage rejected successfully.'
    );

    if (success) {
      setModalType(null);
      setSelectedStage(null);
      setReason('');
    }
  };

  // --------------------------------------------------
  // CANCEL WORKFLOW
  // --------------------------------------------------

  const handleCancelWorkflow = async () => {
    if (!reason.trim()) {
      setModalError(
        'Please enter a cancellation reason.'
      );

      return;
    }

    const success = await runAction(
      () =>
        cancelProjectWorkflow(
          workflowId,
          reason.trim()
        ),
      'Workflow cancelled successfully.'
    );

    if (success) {
      setModalType(null);
      setReason('');
    }
  };

  // --------------------------------------------------
  // STATUS BADGE
  // --------------------------------------------------

  const renderStatusBadge = (
    status: string
  ) => {
    const colors = getStatusColors(status);

    return (
      <View
        style={[
          styles.statusBadge,
          {
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text
          style={[
            styles.statusBadgeText,
            {
              color: colors.text,
            },
          ]}
        >
          {formatStatus(status)}
        </Text>
      </View>
    );
  };

  // --------------------------------------------------
  // INFORMATION ITEM
  // --------------------------------------------------

  const renderInfoItem = (
    label: string,
    value: string
  ) => (
    <View style={styles.infoItem}>
      <Text style={styles.infoLabel}>
        {label}
      </Text>

      <Text style={styles.infoValue}>
        {value || '-'}
      </Text>
    </View>
  );

  // --------------------------------------------------
  // STAGE ACTIONS
  // --------------------------------------------------

  const renderStageActions = (
    stage: WorkflowStageExecution
  ) => {
    if (workflow?.status !== 'ACTIVE') {
      return null;
    }

    const buttons: {
      label: string;
      onPress: () => void;
      style:
        | 'primary'
        | 'success'
        | 'danger'
        | 'secondary';
    }[] = [];

    const editableStatuses = [
      'PENDING',
      'IN_PROGRESS',
      'REJECTED',
      'BLOCKED',
    ];

    if (editableStatuses.includes(stage.status)) {
      buttons.push({
        label: 'Update',
        onPress: () => openUpdateModal(stage),
        style: 'secondary',
      });
    }

    if (stage.status === 'PENDING') {
      buttons.push({
        label: 'Start Stage',

        onPress: () =>
          runAction(
            () =>
              updateWorkflowStageExecution(
                workflowId,
                stage.id,
                {
                  status: 'IN_PROGRESS',
                  progress: Math.max(
                    safeProgress(stage.progress),
                    1
                  ),
                  notes: stage.notes ?? '',
                }
              ),
            'Stage started successfully.'
          ),

        style: 'primary',
      });
    }

    if (stage.status === 'IN_PROGRESS') {
      if (stage.requires_approval) {
        buttons.push({
          label: 'Submit for Review',

          onPress: () =>
            handleSubmitForReview(stage),

          style: 'primary',
        });
      } else {
        buttons.push({
          label: 'Complete Stage',

          onPress: () =>
            handleCompleteStage(stage),

          style: 'success',
        });
      }
    }

    if (
      stage.status === 'IN_REVIEW' &&
      stage.requires_approval
    ) {
      buttons.push({
        label: 'Approve',

        onPress: () =>
          handleApproveStage(stage),

        style: 'success',
      });

      buttons.push({
        label: 'Reject',

        onPress: () =>
          openRejectModal(stage),

        style: 'danger',
      });
    }

    if (buttons.length === 0) {
      return null;
    }

    return (
      <View style={styles.stageActions}>
        {buttons.map(button => (
          <TouchableOpacity
            key={button.label}
            style={[
              styles.actionButton,

              button.style === 'primary' &&
                styles.primaryAction,

              button.style === 'success' &&
                styles.successAction,

              button.style === 'danger' &&
                styles.dangerAction,

              button.style === 'secondary' &&
                styles.secondaryAction,
            ]}
            onPress={button.onPress}
            disabled={actionLoading}
          >
            <Text
              style={[
                styles.actionButtonText,

                button.style === 'secondary' &&
                  styles.secondaryActionText,
              ]}
            >
              {button.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  // --------------------------------------------------
  // STAGE CARD
  // --------------------------------------------------

  const renderStageCard = (
    stage: WorkflowStageExecution,
    index: number
  ) => {
    const progressValue = safeProgress(
      stage.progress
    );

    return (
      <View
        key={stage.id}
        style={styles.stageRow}
      >
        {/* TIMELINE */}

        <View style={styles.timeline}>
          <View
            style={[
              styles.timelineCircle,

              (
                stage.status === 'COMPLETED' ||
                stage.status === 'APPROVED'
              ) && styles.timelineCompleted,
            ]}
          >
            <Text style={styles.timelineNumber}>
              {index + 1}
            </Text>
          </View>

          {index !== stages.length - 1 && (
            <View style={styles.timelineLine} />
          )}
        </View>

        {/* STAGE DETAILS */}

        <View style={styles.stageCard}>
          <View style={styles.stageHeader}>
            <View style={styles.stageHeading}>
              <Text style={styles.stageName}>
                {stage.stage_name}
              </Text>

              <Text style={styles.stageSequence}>
                Stage {stage.stage_sequence}
              </Text>
            </View>

            {renderStatusBadge(stage.status)}
          </View>

          {/* ASSIGNMENTS */}

          <View style={styles.stageDetails}>
            <Text style={styles.stageDetailText}>
              Department: {stage.department_name || 'Not assigned'}
            </Text>

            <Text style={styles.stageDetailText}>
              Team: {stage.team_name || 'Not assigned'}
            </Text>

            <Text style={styles.stageDetailText}>
              Employee: {stage.employee_name || 'Not assigned'}
            </Text>

            <Text style={styles.stageDetailText}>
              Start date: {formatDate(stage.start_date)}
            </Text>

            <Text style={styles.stageDetailText}>
              Due date: {formatDate(stage.due_date)}
            </Text>
          </View>

          {/* PROGRESS */}

          <View style={styles.stageProgressHeading}>
            <Text style={styles.stageProgressLabel}>
              Stage Progress
            </Text>

            <Text style={styles.stageProgressValue}>
              {progressValue}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progressValue}%`,
                },
              ]}
            />
          </View>

          {/* APPROVAL */}

          {stage.requires_approval && (
            <View style={styles.approvalNotice}>
              <Text style={styles.approvalNoticeText}>
                Approval Required
              </Text>
            </View>
          )}

          {/* NOTES */}

          {stage.notes ? (
            <View style={styles.notesContainer}>
              <Text style={styles.notesLabel}>
                Latest Notes
              </Text>

              <Text style={styles.notesText}>
                {stage.notes}
              </Text>
            </View>
          ) : null}

          {/* ACTIONS */}

          {renderStageActions(stage)}

          {/* STAGE ASSIGNMENT */}

          {workflow?.status === 'ACTIVE' && (
            <WorkflowStageAssignment
              workflowId={workflow.id}
              stage={stage}
              onUpdated={() => loadDetails(false)}
            />
          )}

          {/* WORKFLOW APPROVAL REQUEST */}

          {workflow?.status === 'ACTIVE' &&
            stage.requires_approval &&
            stage.status === 'IN_REVIEW' && (
              <WorkflowApprovalRequest
  workflowId={workflow.id}
  stageExecutionId={stage.id}
  onSubmitted={() => loadDetails(false)}
/>
            )
          }
        </View>
      </View>
    );
  };

  // --------------------------------------------------
  // ACTIVITY HISTORY
  // --------------------------------------------------

  const renderActivity = (
    activity: WorkflowActivity
  ) => (
    <View
      key={activity.id}
      style={styles.activityRow}
    >
      <View style={styles.activityDot} />

      <View style={styles.activityContent}>
        <Text style={styles.activityDescription}>
          {activity.description}
        </Text>

        <Text style={styles.activityMeta}>
          {activity.performed_by_name || 'System'}
          {'  •  '}
          {formatDate(activity.created_at)}
        </Text>
      </View>
    </View>
  );

  // --------------------------------------------------
  // MODAL
  // --------------------------------------------------

  const renderModal = () => (
    <Modal
      visible={modalType !== null}
      transparent
      animationType="fade"
      onRequestClose={closeModal}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>
            {modalType === 'UPDATE'
              ? 'Update Stage'
              : modalType === 'REJECT'
                ? 'Reject Stage'
                : 'Cancel Workflow'}
          </Text>

          {modalType === 'UPDATE' ? (
            <>
              <Text style={styles.modalLabel}>
                Progress (0–100)
              </Text>

              <TextInput
                style={styles.modalInput}
                value={progress}
                onChangeText={setProgress}
                keyboardType="numeric"
                maxLength={3}
                placeholder="Enter progress"
              />

              <Text style={styles.modalLabel}>
                Notes
              </Text>

              <TextInput
                style={[
                  styles.modalInput,
                  styles.notesInput,
                ]}
                value={notes}
                onChangeText={setNotes}
                multiline
                textAlignVertical="top"
                placeholder="Enter stage notes"
              />
            </>
          ) : (
            <>
              <Text style={styles.modalDescription}>
                {modalType === 'REJECT'
                  ? 'Provide a reason for rejecting this stage.'
                  : 'Provide a reason for cancelling this workflow.'}
              </Text>

              <TextInput
                style={[
                  styles.modalInput,
                  styles.notesInput,
                ]}
                value={reason}
                onChangeText={value => {
                  setReason(value);
                  setModalError('');
                }}
                multiline
                textAlignVertical="top"
                placeholder="Enter reason..."
              />
            </>
          )}

          {modalError ? (
            <Text style={styles.modalError}>
              {modalError}
            </Text>
          ) : null}

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={closeModal}
              disabled={actionLoading}
            >
              <Text style={styles.modalCancelText}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalSubmitButton}
              onPress={() => {
                if (modalType === 'UPDATE') {
                  handleUpdateStage();
                } else if (modalType === 'REJECT') {
                  handleRejectStage();
                } else if (modalType === 'CANCEL') {
                  handleCancelWorkflow();
                }
              }}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator
                  color={COLORS.white}
                  size="small"
                />
              ) : (
                <Text style={styles.modalSubmitText}>
                  Confirm
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // ==================================================
  // LOADING SCREEN
  // ==================================================

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading workflow details...
        </Text>
      </View>
    );
  }

  // ==================================================
  // NOT FOUND
  // ==================================================

  if (!workflow) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.emptyTitle}>
          Workflow not found
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ==================================================
  // SUMMARY
  // ==================================================

  const overallProgress = safeProgress(
    workflow.overall_progress
  );

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>
            {'<'} Back to Workflows
          </Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.pageTitle}>
              {workflow.title}
            </Text>

            <Text style={styles.pageSubtitle}>
              {workflow.project_name}
            </Text>
          </View>

          {renderStatusBadge(workflow.status)}
        </View>

        {/* WORKFLOW OVERVIEW */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Workflow Overview
          </Text>

          <View style={styles.infoGrid}>
            {renderInfoItem(
              'PROJECT CODE',
              workflow.project_code
            )}

            {renderInfoItem(
              'TEMPLATE',
              workflow.template_name
            )}

            {renderInfoItem(
              'START DATE',
              formatDate(workflow.start_date)
            )}

            {renderInfoItem(
              'TARGET END DATE',
              formatDate(workflow.target_end_date)
            )}

            {renderInfoItem(
              'ACTUAL END DATE',
              formatDate(workflow.actual_end_date)
            )}
          </View>

          {/* OVERALL PROGRESS */}

          <View style={styles.overallProgressSection}>
            <View style={styles.progressHeading}>
              <Text style={styles.progressLabel}>
                Overall Progress
              </Text>

              <Text style={styles.progressValue}>
                {overallProgress}%
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${overallProgress}%`,
                  },
                ]}
              />
            </View>
          </View>

          {/* SUMMARY */}

          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {workflow.stage_count}
              </Text>

              <Text style={styles.summaryLabel}>
                Total Stages
              </Text>
            </View>

            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {workflow.completed_stage_count}
              </Text>

              <Text style={styles.summaryLabel}>
                Completed
              </Text>
            </View>
          </View>

          {/* START WORKFLOW */}

          {workflow.status === 'DRAFT' && (
            <TouchableOpacity
              style={styles.startButton}
              onPress={handleStartWorkflow}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.startButtonText}>
                  Start Workflow
                </Text>
              )}
            </TouchableOpacity>
          )}

          {/* CANCEL WORKFLOW */}

          {workflow.status === 'ACTIVE' && (
            <TouchableOpacity
              style={styles.cancelWorkflowButton}
              onPress={openCancelModal}
              disabled={actionLoading}
            >
              <Text style={styles.cancelWorkflowText}>
                Cancel Workflow
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* STAGE TIMELINE */}

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>
            Workflow Stages
          </Text>

          <Text style={styles.sectionSubtitle}>
            Track progress and manage individual stages.
          </Text>

          {stages.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {workflow.status === 'DRAFT'
                  ? 'Start this workflow to generate its stages.'
                  : 'No stage executions found.'}
              </Text>
            </View>
          ) : (
            <View style={styles.timelineContainer}>
              {stages.map((stage, index) =>
                renderStageCard(stage, index)
              )}
            </View>
          )}
        </View>

        {/* ACTIVITY HISTORY */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Activity History
          </Text>

          {activities.length === 0 ? (
            <Text style={styles.emptyText}>
              No activity history available.
            </Text>
          ) : (
            <View style={styles.activityList}>
              {activities.map(renderActivity)}
            </View>
          )}
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {renderModal()}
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

  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: COLORS.secondary,
    marginTop: 12,
    fontSize: 13,
  },

  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 9,
    marginBottom: 14,
  },

  backText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 22,
    gap: 10,
  },

  headerTitleContainer: {
    flex: 1,
  },

  pageTitle: {
    color: COLORS.navy,
    fontSize: 22,
    fontWeight: '800',
  },

  pageSubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 6,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },

  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    elevation: 2,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 17,
  },

  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
  },

  infoItem: {
    width: '50%',
    paddingRight: 8,
  },

  infoLabel: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 7,
  },

  infoValue: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '600',
  },

  overallProgressSection: {
    marginTop: 23,
  },

  progressHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },

  progressLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '600',
  },

  progressValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  progressTrack: {
    height: 7,
    borderRadius: 10,
    backgroundColor: '#EDF1F7',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },

  summaryRow: {
    flexDirection: 'row',
    marginTop: 22,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 17,
  },

  summaryItem: {
    flex: 1,
  },

  summaryValue: {
    color: COLORS.navy,
    fontSize: 21,
    fontWeight: '800',
  },

  summaryLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  startButton: {
    backgroundColor: COLORS.primary,
    minHeight: 47,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },

  startButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  cancelWorkflowButton: {
    borderWidth: 1,
    borderColor: COLORS.red,
    minHeight: 45,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },

  cancelWorkflowText: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: '700',
  },

  sectionContainer: {
    marginBottom: 22,
  },

  sectionSubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: -9,
    marginBottom: 18,
  },

  timelineContainer: {
    marginTop: 5,
  },

  stageRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  timeline: {
    width: 37,
    alignItems: 'center',
  },

  timelineCircle: {
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#C8D8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  timelineCompleted: {
    backgroundColor: COLORS.greenLight,
    borderColor: '#BCEBD8',
  },

  timelineNumber: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  timelineLine: {
    flex: 1,
    width: 2,
    minHeight: 25,
    backgroundColor: '#DCE5F4',
  },

  stageCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
    elevation: 1,
  },

  stageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },

  stageHeading: {
    flex: 1,
  },

  stageName: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  stageSequence: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  stageDetails: {
    marginTop: 15,
    gap: 7,
  },

  stageDetailText: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  stageProgressHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 8,
  },

  stageProgressLabel: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  stageProgressValue: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  approvalNotice: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.purpleLight,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginTop: 12,
  },

  approvalNoticeText: {
    color: COLORS.purple,
    fontSize: 9,
    fontWeight: '700',
  },

  notesContainer: {
    backgroundColor: '#F6F8FC',
    borderRadius: 9,
    padding: 11,
    marginTop: 12,
  },

  notesLabel: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '800',
    marginBottom: 5,
  },

  notesText: {
    color: COLORS.navy,
    fontSize: 11,
    lineHeight: 17,
  },

  stageActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 15,
  },

  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },

  primaryAction: {
    backgroundColor: COLORS.primary,
  },

  successAction: {
    backgroundColor: COLORS.green,
  },

  dangerAction: {
    backgroundColor: COLORS.red,
  },

  secondaryAction: {
    backgroundColor: COLORS.primaryLight,
  },

  actionButtonText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },

  secondaryActionText: {
    color: COLORS.primary,
  },

  activityList: {
    marginTop: 3,
  },

  activityRow: {
    flexDirection: 'row',
    paddingBottom: 19,
  },

  activityDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginTop: 4,
    marginRight: 12,
  },

  activityContent: {
    flex: 1,
  },

  activityDescription: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },

  activityMeta: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 6,
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    padding: 22,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyText: {
    color: COLORS.secondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '800',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,35,60,0.48)',
    justifyContent: 'center',
    padding: 20,
  },

  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 20,
  },

  modalTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 17,
  },

  modalDescription: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 13,
  },

  modalLabel: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 12,
  },

  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 45,
    color: COLORS.navy,
    fontSize: 12,
  },

  notesInput: {
    minHeight: 100,
    paddingTop: 12,
  },

  modalError: {
    color: COLORS.red,
    fontSize: 11,
    marginTop: 9,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },

  modalCancelButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalCancelText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  modalSubmitButton: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalSubmitText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  bottomSpacing: {
    height: 25,
  },
});