import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  createWorkflowApprovalRequest,
  getAvailableWorkflowApprovers,
} from '../../services/workflowApprovalService';

import type {
  WorkflowApprover,
} from '../../types/workflowApproval';

import { useToast } from '../ToastProvider';

// ======================================================
// PROPS
// ======================================================

interface WorkflowApprovalRequestProps {
  workflowId: number;
  stageExecutionId: number;
  onSubmitted?: () => void;
}

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  primary: '#356AE6',
  primaryLight: '#EAF0FF',

  navy: '#172B4D',
  secondary: '#66758F',

  background: '#F5F8FD',
  white: '#FFFFFF',

  border: '#E5EAF2',

  green: '#15966B',
  greenLight: '#E6F7F0',

  red: '#D94B55',
  redLight: '#FFF0F0',
};

// ======================================================
// COMPONENT
// ======================================================

export default function WorkflowApprovalRequest({
  workflowId,
  stageExecutionId,
  onSubmitted,
}: WorkflowApprovalRequestProps) {
  const { showToast } = useToast();

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [modalVisible, setModalVisible] = useState(false);

  const [search, setSearch] = useState('');

  const [approvers, setApprovers] = useState<WorkflowApprover[]>([]);

  const [selectedApprover, setSelectedApprover] =
    useState<WorkflowApprover | null>(null);

  const [loadingApprovers, setLoadingApprovers] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [searchError, setSearchError] = useState('');

  // --------------------------------------------------
  // LOAD APPROVERS
  // --------------------------------------------------

  const loadApprovers = useCallback(
    async (keyword = '') => {
      try {
        setLoadingApprovers(true);
        setSearchError('');

        const response =
          await getAvailableWorkflowApprovers(keyword);

        setApprovers(response);

      } catch (error) {
        setSearchError(
          error instanceof Error
            ? error.message
            : 'Unable to load approvers.'
        );
      } finally {
        setLoadingApprovers(false);
      }
    },
    []
  );

  // --------------------------------------------------
  // OPEN MODAL
  // --------------------------------------------------

  const openModal = () => {
    setSelectedApprover(null);
    setSearch('');
    setApprovers([]);
    setSearchError('');

    setModalVisible(true);

    loadApprovers('');
  };

  // --------------------------------------------------
  // CLOSE MODAL
  // --------------------------------------------------

  const closeModal = () => {
    if (submitting) {
      return;
    }

    setModalVisible(false);
    setSelectedApprover(null);
    setSearch('');
    setSearchError('');
  };

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  useEffect(() => {
    if (!modalVisible) {
      return;
    }

    const timer = setTimeout(() => {
      loadApprovers(search);
    }, 350);

    return () => clearTimeout(timer);

  }, [search, modalVisible, loadApprovers]);

  // --------------------------------------------------
  // SELECT APPROVER
  // --------------------------------------------------

  const handleSelectApprover = (
    approver: WorkflowApprover
  ) => {
    setSelectedApprover(approver);
    setSearch('');
    setModalVisible(false);
  };

  // --------------------------------------------------
  // SUBMIT APPROVAL REQUEST
  // --------------------------------------------------

  const handleSubmit = async () => {
    if (!selectedApprover) {
      showToast(
        'Please select an approver.',
        'error'
      );

      return;
    }

    if (!Number.isFinite(workflowId) || workflowId <= 0) {
      showToast('A valid workflow ID is required to request approval.', 'error');
      return;
    }

    try {
      setSubmitting(true);

      await createWorkflowApprovalRequest({
        workflow: workflowId,
        stage_execution: stageExecutionId,
        approver: selectedApprover.id,
      });

      showToast(
        'Approval request sent successfully.',
        'success'
      );

      setSelectedApprover(null);

      onSubmitted?.();

    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to submit approval request.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // APPROVER ITEM
  // --------------------------------------------------

  const renderApprover = ({
    item,
  }: {
    item: WorkflowApprover;
  }) => {
    const fullName =
      item?.full_name?.trim() ||
      `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
      item?.username?.trim() ||
      item?.email?.trim() ||
      'Unnamed approver';

    const displayRole = item?.role
      ? item.role.replace(/_/g, ' ')
      : 'Approver';

    return (
      <TouchableOpacity
        style={styles.approverItem}
        onPress={() => handleSelectApprover(item)}
        activeOpacity={0.75}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(fullName.charAt(0) || 'A').toUpperCase()}
          </Text>
        </View>

        <View style={styles.approverInformation}>
          <Text style={styles.approverName}>
            {fullName}
          </Text>

          <Text style={styles.approverEmail}>
            {item.email}
          </Text>

          <Text style={styles.approverRole}>
            {displayRole}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={19}
          color={COLORS.secondary}
        />
      </TouchableOpacity>
    );
  };

  // ======================================================
  // SELECTED APPROVER DISPLAY VALUES
  // ======================================================

  const selectedApproverName =
    selectedApprover?.full_name?.trim() ||
    `${selectedApprover?.first_name || ''} ${selectedApprover?.last_name || ''}`.trim() ||
    selectedApprover?.username?.trim() ||
    selectedApprover?.email?.trim() ||
    'Unnamed approver';

  const selectedApproverRole = selectedApprover?.role
    ? selectedApprover.role.replace(/_/g, ' ')
    : 'Approver';

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <View style={styles.container}>

      {/* SELECTED APPROVER */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            Workflow Approval
          </Text>

          <Text style={styles.sectionDescription}>
            Assign an authorized person to review this stage.
          </Text>
        </View>

        <View style={styles.approvalIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={22}
            color={COLORS.primary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.selectButton}
        onPress={openModal}
        disabled={submitting}
        activeOpacity={0.75}
      >
        <Ionicons
          name="person-add-outline"
          size={20}
          color={COLORS.primary}
        />

        <Text style={styles.selectButtonText}>
          {selectedApprover
            ? 'Change Approver'
            : 'Select Approver'}
        </Text>

        <Ionicons
          name="chevron-down"
          size={19}
          color={COLORS.secondary}
        />
      </TouchableOpacity>

      {selectedApprover && (
        <View style={styles.selectedCard}>
          <View style={styles.selectedAvatar}>
            <Text style={styles.selectedAvatarText}>
              {(selectedApproverName.charAt(0) || 'A').toUpperCase()}
            </Text>
          </View>

          <View style={styles.selectedInformation}>
            <Text style={styles.selectedName}>
              {selectedApproverName}
            </Text>

            <Text style={styles.selectedEmail}>
              {selectedApprover.email}
            </Text>

            <Text style={styles.selectedRole}>
              {selectedApproverRole}
            </Text>
          </View>

          <Ionicons
            name="checkmark-circle"
            size={23}
            color={COLORS.green}
          />
        </View>
      )}

      {/* SUBMIT */}

      <TouchableOpacity
        style={[
          styles.submitButton,
          (!selectedApprover || submitting) &&
            styles.disabledButton,
        ]}
        onPress={handleSubmit}
        disabled={!selectedApprover || submitting}
        activeOpacity={0.8}
      >
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons
              name="send-outline"
              size={17}
              color={COLORS.white}
            />

            <Text style={styles.submitButtonText}>
              Send Approval Request
            </Text>
          </>
        )}
      </TouchableOpacity>

      {/* APPROVER SELECTION MODAL */}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>

          <View style={styles.modalContainer}>

            {/* HEADER */}

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Select Approver
                </Text>

                <Text style={styles.modalSubtitle}>
                  Choose an active user to review this stage.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModal}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color={COLORS.navy}
                />
              </TouchableOpacity>
            </View>

            {/* SEARCH */}

            <View style={styles.searchContainer}>
              <Ionicons
                name="search-outline"
                size={20}
                color={COLORS.secondary}
              />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search name, email or role..."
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
                    color={COLORS.secondary}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* APPROVER LIST */}

            {loadingApprovers ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator
                  size="large"
                  color={COLORS.primary}
                />

                <Text style={styles.loadingText}>
                  Loading available approvers...
                </Text>
              </View>
            ) : searchError ? (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="alert-circle-outline"
                  size={35}
                  color={COLORS.red}
                />

                <Text style={styles.emptyTitle}>
                  Unable to load approvers
                </Text>

                <Text style={styles.emptyDescription}>
                  {searchError}
                </Text>

                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => loadApprovers(search)}
                >
                  <Text style={styles.retryButtonText}>
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={approvers}
                keyExtractor={item => String(item.id)}
                renderItem={renderApprover}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.approverList}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons
                      name="people-outline"
                      size={38}
                      color={COLORS.secondary}
                    />

                    <Text style={styles.emptyTitle}>
                      No approvers found
                    </Text>

                    <Text style={styles.emptyDescription}>
                      Try searching with another name or email.
                    </Text>
                  </View>
                }
              />
            )}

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
    marginTop: 18,
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },

  approvalIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectButton: {
    minHeight: 49,
    paddingHorizontal: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  selectButtonText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },

  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#CDEEDF',
  },

  selectedAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#D0F1E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectedAvatarText: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.green,
  },

  selectedInformation: {
    flex: 1,
    marginLeft: 11,
  },

  selectedName: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navy,
  },

  selectedEmail: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 3,
  },

  selectedRole: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.green,
    marginTop: 4,
  },

  submitButton: {
    height: 47,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 14,
  },

  disabledButton: {
    opacity: 0.45,
  },

  submitButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },

  modalContainer: {
    height: '78%',
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
    paddingTop: 22,
    paddingHorizontal: 18,
    paddingBottom: 20,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 19,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
  },

  modalSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 5,
  },

  closeButton: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchContainer: {
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: '#FBFCFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    gap: 9,
    marginBottom: 14,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    color: COLORS.navy,
    fontSize: 13,
    outlineStyle: 'none',
  } as any,

  approverList: {
    paddingBottom: 20,
  },

  approverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F6',
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },

  approverInformation: {
    flex: 1,
    marginLeft: 12,
  },

  approverName: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navy,
  },

  approverEmail: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 3,
  },

  approverRole: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 4,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
  },

  loadingText: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 12,
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 45,
    paddingHorizontal: 20,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 12,
  },

  emptyDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },

  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 9,
    marginTop: 14,
  },

  retryButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
});