import React, { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';

import designationService from '../../../services/designationService';

import {
  Designation,
  DesignationPaginatedResponse,
} from '../../../types/designation';

import { useToast } from '../../../components/ToastProvider';

// ==========================================================
// THEME
// ==========================================================

const COLORS = {
  background: '#F5F8FF',
  white: '#FFFFFF',
  navy: '#142B4A',
  text: '#263B57',
  muted: '#8291A5',
  primary: '#3157D5',
  primaryLight: '#EAF0FF',
  border: '#E5EBF4',
  green: '#15966B',
  greenLight: '#E8F7F0',
  red: '#DC4655',
  redLight: '#FFF0F1',
};

// ==========================================================
// SCREEN
// ==========================================================

export default function DesignationListScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  // --------------------------------------------------------
  // STATES
  // --------------------------------------------------------

  const [designations, setDesignations] = useState<Designation[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'INACTIVE' | ''>('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  // DELETE STATES

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const [selectedDesignation, setSelectedDesignation] =
    useState<Designation | null>(null);

  const [deleting, setDeleting] = useState(false);

  // --------------------------------------------------------
  // LOAD DESIGNATIONS
  // --------------------------------------------------------

  const loadDesignations = useCallback(async () => {
    try {
      setError('');

      const response = await designationService.getDesignations(
        search,
        undefined,
        statusFilter
      );

      let records: Designation[] = [];

      if (Array.isArray(response)) {
        records = response;
      } else {
        records = (
          response as DesignationPaginatedResponse
        ).results || [];
      }

      setDesignations(records);

    } catch (err: any) {
      console.error('Designation loading error:', err);

      setError(
        'Unable to load designations. Please try again.'
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter]);

  // --------------------------------------------------------
  // SCREEN FOCUS
  // --------------------------------------------------------

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadDesignations();
    }, [loadDesignations])
  );

  // --------------------------------------------------------
  // REFRESH
  // --------------------------------------------------------

  const handleRefresh = () => {
    setRefreshing(true);
    loadDesignations();
  };

  // --------------------------------------------------------
  // SUMMARY COUNTS
  // --------------------------------------------------------

  const totalCount = designations.length;

  const activeCount = designations.filter(
    item => item.status === 'ACTIVE'
  ).length;

  const inactiveCount = designations.filter(
    item => item.status === 'INACTIVE'
  ).length;

  // --------------------------------------------------------
  // CHANGE DESIGNATION STATUS
  // --------------------------------------------------------

  const handleToggleStatus = async (item: Designation) => {
    try {
      if (item.status === 'ACTIVE') {
        await designationService.deactivateDesignation(item.id);

        showToast(
          'Designation deactivated successfully.',
          'success'
        );

      } else {
        await designationService.activateDesignation(item.id);

        showToast(
          'Designation activated successfully.',
          'success'
        );
      }

      await loadDesignations();

    } catch (err: any) {
      console.error('Designation status update error:', err);

      showToast(
        err?.message || 'Unable to update designation status.',
        'error'
      );
    }
  };

  // --------------------------------------------------------
  // OPEN ADD SCREEN
  // --------------------------------------------------------

  const handleAddDesignation = () => {
    router.push('/(admin)/designations/add' as any);
  };

  // --------------------------------------------------------
  // OPEN EDIT SCREEN
  // --------------------------------------------------------

  const handleEditDesignation = (id: number) => {
    router.push(`/(admin)/designations/${id}` as any);
  };

  // --------------------------------------------------------
  // SEARCH
  // --------------------------------------------------------

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  // ========================================================
  // DELETE DESIGNATION
  // ========================================================

  const handleDeleteRequest = (item: Designation) => {
    setSelectedDesignation(item);
    setDeleteModalVisible(true);
  };

  // --------------------------------------------------------
  // CLOSE DELETE MODAL
  // --------------------------------------------------------

  const handleCloseDeleteModal = () => {
    if (deleting) return;

    setDeleteModalVisible(false);
    setSelectedDesignation(null);
  };

  // --------------------------------------------------------
  // CONFIRM DELETE
  // --------------------------------------------------------

  const handleConfirmDelete = async () => {
    if (!selectedDesignation || deleting) return;

    // FRONTEND PROTECTION

    if (selectedDesignation.employee_count > 0) {
      showToast(
        `Cannot delete this designation. ${selectedDesignation.employee_count} employee(s) are assigned.`,
        'error'
      );

      return;
    }

    try {
      setDeleting(true);

      await designationService.deleteDesignation(
        selectedDesignation.id
      );

      setDeleteModalVisible(false);
      setSelectedDesignation(null);

      showToast(
        'Designation deleted successfully.',
        'success'
      );

      await loadDesignations();

    } catch (err: any) {
      console.error('Designation deletion error:', err);

      showToast(
        err?.message || 'Unable to delete designation.',
        'error'
      );

    } finally {
      setDeleting(false);
    }
  };

  // ========================================================
  // SUMMARY CARD
  // ========================================================

  const SummaryCard = ({
    title,
    count,
    icon,
    color,
    background,
  }: {
    title: string;
    count: number;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    background: string;
  }) => (
    <View style={styles.summaryCard}>
      <View
        style={[
          styles.summaryIcon,
          { backgroundColor: background },
        ]}
      >
        <Ionicons
          name={icon}
          size={21}
          color={color}
        />
      </View>

      <Text style={styles.summaryCount}>
        {count}
      </Text>

      <Text style={styles.summaryTitle}>
        {title}
      </Text>
    </View>
  );

  // ========================================================
  // DESIGNATION CARD
  // ========================================================

  const renderDesignation = ({
    item,
  }: {
    item: Designation;
  }) => {
    const isActive = item.status === 'ACTIVE';

    return (
      <View style={styles.designationCard}>

        {/* CARD HEADER */}

        <View style={styles.cardTop}>
          <View style={styles.designationIdentity}>
            <View style={styles.designationIcon}>
              <Ionicons
                name="briefcase-outline"
                size={22}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.designationInfo}>
              <Text style={styles.designationName}>
                {item.name}
              </Text>

              <Text style={styles.designationCode}>
                Code: {item.code}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isActive
                  ? COLORS.greenLight
                  : COLORS.redLight,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isActive
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: isActive
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* DETAILS */}

        <View style={styles.cardDetails}>
          <View style={styles.detailItem}>
            <Ionicons
              name="business-outline"
              size={17}
              color={COLORS.muted}
            />

            <Text style={styles.detailText}>
              {item.department_name || 'No department assigned'}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Ionicons
              name="people-outline"
              size={17}
              color={COLORS.muted}
            />

            <Text style={styles.detailText}>
              {item.employee_count ?? 0} Employees
            </Text>
          </View>
        </View>

        {/* DESCRIPTION */}

        {item.description ? (
          <Text
            style={styles.description}
            numberOfLines={2}
          >
            {item.description}
          </Text>
        ) : null}

        {/* ACTIONS */}

        <View style={styles.cardActions}>

          <Pressable
            style={styles.editButton}
            onPress={() => handleEditDesignation(item.id)}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={COLORS.primary}
            />

            <Text style={styles.editButtonText}>
              Edit
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.statusActionButton,
              {
                backgroundColor: isActive
                  ? COLORS.redLight
                  : COLORS.greenLight,
              },
            ]}
            onPress={() => handleToggleStatus(item)}
          >
            <Ionicons
              name={
                isActive
                  ? 'close-circle-outline'
                  : 'checkmark-circle-outline'
              }
              size={17}
              color={
                isActive
                  ? COLORS.red
                  : COLORS.green
              }
            />

            <Text
              style={[
                styles.statusActionText,
                {
                  color: isActive
                    ? COLORS.red
                    : COLORS.green,
                },
              ]}
            >
              {isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.deleteButton}
            onPress={() => handleDeleteRequest(item)}
          >
            <Ionicons
              name="trash-outline"
              size={17}
              color={COLORS.red}
            />

            <Text style={styles.deleteButtonText}>
              Delete
            </Text>
          </Pressable>

        </View>

      </View>
    );
  };

  // ========================================================
  // MAIN SCREEN
  // ========================================================

  return (
    <SafeAreaView style={styles.safeArea}>

      <View style={styles.container}>

        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>
              Designations
            </Text>

            <Text style={styles.headerSubtitle}>
              Manage organizational job roles
            </Text>
          </View>

          <Pressable
            style={styles.addButton}
            onPress={handleAddDesignation}
          >
            <Ionicons
              name="add"
              size={21}
              color={COLORS.white}
            />

            <Text style={styles.addButtonText}>
              Add
            </Text>
          </Pressable>
        </View>

        {/* SUMMARY */}

        <View style={styles.summaryContainer}>
          <SummaryCard
            title="Total"
            count={totalCount}
            icon="briefcase-outline"
            color={COLORS.primary}
            background={COLORS.primaryLight}
          />

          <SummaryCard
            title="Active"
            count={activeCount}
            icon="checkmark-circle-outline"
            color={COLORS.green}
            background={COLORS.greenLight}
          />

          <SummaryCard
            title="Inactive"
            count={inactiveCount}
            icon="close-circle-outline"
            color={COLORS.red}
            background={COLORS.redLight}
          />
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={21}
            color={COLORS.muted}
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Search designation or code..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={handleSearch}
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch('')}
            >
              <Ionicons
                name="close-circle"
                size={19}
                color={COLORS.muted}
              />
            </Pressable>
          )}
        </View>

        {/* STATUS FILTER */}

        <View style={styles.filterContainer}>
          {([
            { label: 'All', value: '' },
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Inactive', value: 'INACTIVE' },
          ] as const).map(filter => {
            const selected = statusFilter === filter.value;

            return (
              <Pressable
                key={filter.label}
                onPress={() => setStatusFilter(filter.value)}
                style={[
                  styles.filterButton,
                  selected && styles.filterButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.filterTextActive,
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* DESIGNATION LIST */}

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.loadingText}>
              Loading designations...
            </Text>
          </View>

        ) : error ? (
          <View style={styles.centerContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={42}
              color={COLORS.red}
            />

            <Text style={styles.emptyTitle}>
              Something went wrong
            </Text>

            <Text style={styles.emptyDescription}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => {
                setLoading(true);
                loadDesignations();
              }}
            >
              <Text style={styles.retryButtonText}>
                Try Again
              </Text>
            </Pressable>
          </View>

        ) : (
          <FlatList
            data={designations}
            keyExtractor={item => String(item.id)}
            renderItem={renderDesignation}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.centerContainer}>
                <Ionicons
                  name="briefcase-outline"
                  size={48}
                  color={COLORS.muted}
                />

                <Text style={styles.emptyTitle}>
                  No designations found
                </Text>

                <Text style={styles.emptyDescription}>
                  Add your first designation to get started.
                </Text>

                <Pressable
                  style={styles.retryButton}
                  onPress={handleAddDesignation}
                >
                  <Text style={styles.retryButtonText}>
                    Add Designation
                  </Text>
                </Pressable>
              </View>
            }
          />
        )}

      </View>

      {/* ================================================== */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* ================================================== */}

      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseDeleteModal}
      >
        <View style={styles.modalBackdrop}>

          <View style={styles.modalCard}>

            {/* DELETE ICON */}

            <View style={styles.deleteIconContainer}>
              <Ionicons
                name="trash-outline"
                size={27}
                color={COLORS.red}
              />
            </View>

            {/* TITLE */}

            <Text style={styles.modalTitle}>
              Delete Designation?
            </Text>

            {/* DESCRIPTION */}

            <Text style={styles.modalDescription}>
              Are you sure you want to delete{' '}
              <Text style={styles.modalDesignationName}>
                {selectedDesignation?.name}
              </Text>
              ?
            </Text>

            {/* EMPLOYEE WARNING */}

            {(selectedDesignation?.employee_count ?? 0) > 0 ? (
              <View style={styles.warningBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={21}
                  color={COLORS.red}
                />

                <Text style={styles.warningText}>
                  This designation has{' '}
                  {selectedDesignation?.employee_count}{' '}
                  assigned employee(s). Deletion is not allowed.
                </Text>
              </View>
            ) : (
              <Text style={styles.modalHint}>
                This action cannot be undone.
              </Text>
            )}

            {/* BUTTONS */}

            <View style={styles.modalActions}>

              <Pressable
                style={styles.cancelButton}
                onPress={handleCloseDeleteModal}
                disabled={deleting}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.confirmDeleteButton,
                  (
                    deleting ||
                    (selectedDesignation?.employee_count ?? 0) > 0
                  ) && styles.disabledButton,
                ]}
                onPress={handleConfirmDelete}
                disabled={
                  deleting ||
                  (selectedDesignation?.employee_count ?? 0) > 0
                }
              >
                {deleting ? (
                  <ActivityIndicator
                    size="small"
                    color={COLORS.white}
                  />
                ) : (
                  <Text style={styles.confirmDeleteText}>
                    Delete
                  </Text>
                )}
              </Pressable>

            </View>

          </View>

        </View>
      </Modal>

    </SafeAreaView>
  );
}

// ==========================================================
// STYLES
// ==========================================================

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.navy,
  },

  headerSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 11,
    gap: 5,
  },

  addButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },

  summaryContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  summaryCount: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.navy,
  },

  summaryTitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 49,
    gap: 10,
    marginBottom: 15,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    outlineStyle: 'none',
  } as any,

  filterContainer: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 17,
  },

  filterButton: {
    paddingHorizontal: 17,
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
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
  },

  filterTextActive: {
    color: COLORS.white,
  },

  listContent: {
    paddingBottom: 30,
  },

  designationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  designationIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  designationIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  designationInfo: {
    flex: 1,
  },

  designationName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },

  designationCode: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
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
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },

  cardDetails: {
    gap: 11,
  },

  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  detailText: {
    fontSize: 13,
    color: COLORS.text,
  },

  description: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    marginTop: 12,
  },

  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 17,
  },

  editButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 9,
    paddingVertical: 11,
  },

  editButtonText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '700',
  },

  statusActionButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    borderRadius: 9,
    paddingVertical: 11,
  },

  statusActionText: {
    fontSize: 12,
    fontWeight: '700',
  },

  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.redLight,
    borderRadius: 9,
    paddingVertical: 11,
  },

  deleteButtonText: {
    fontSize: 12,
    color: COLORS.red,
    fontWeight: '700',
  },

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 12,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
    marginTop: 15,
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 7,
    textAlign: 'center',
    lineHeight: 20,
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 17,
  },

  retryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },

  // DELETE MODAL

  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16, 32, 55, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },

  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },

  deleteIconContainer: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.redLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
    marginBottom: 10,
  },

  modalDescription: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.text,
    textAlign: 'center',
  },

  modalDesignationName: {
    fontWeight: '800',
    color: COLORS.navy,
  },

  modalHint: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 12,
  },

  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.redLight,
    padding: 12,
    borderRadius: 10,
    marginTop: 17,
  },

  warningText: {
    flex: 1,
    color: COLORS.red,
    fontSize: 12,
    lineHeight: 18,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 24,
  },

  cancelButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#F0F3F8',
  },

  cancelButtonText: {
    color: COLORS.navy,
    fontWeight: '700',
  },

  confirmDeleteButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: COLORS.red,
  },

  confirmDeleteText: {
    color: COLORS.white,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.45,
  },

});