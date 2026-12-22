import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import departmentService from '../../../services/departmentService';
import {
  Department,
  DepartmentPaginatedResponse,
} from '../../../types/department';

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
  orange: '#D99125',
  orangeLight: '#FFF6E7',
};

// ==========================================================
// TYPES
// ==========================================================

type DepartmentFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

// ==========================================================
// SCREEN
// ==========================================================

export default function DepartmentsScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DepartmentFilter>('ALL');

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [selectedDepartment, setSelectedDepartment] =
    useState<Department | null>(null);

  const [deleting, setDeleting] = useState(false);

  // ========================================================
  // FETCH DEPARTMENTS
  // ========================================================

  const fetchDepartments = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const response = await departmentService.getDepartments(
        search,
        filter === 'ALL' ? '' : filter
      );

      const data = response as
        | DepartmentPaginatedResponse
        | Department[];

      const results = Array.isArray(data)
        ? data
        : data.results;

      setDepartments(results || []);
    } catch (error) {
      console.error('Department fetch error:', error);

      showToast(
        'Unable to load departments. Please try again.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, filter, showToast]);

  // ========================================================
  // SEARCH DEBOUNCE
  // ========================================================

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDepartments();
    }, 350);

    return () => clearTimeout(timer);
  }, [fetchDepartments]);

  // ========================================================
  // REFRESH
  // ========================================================

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDepartments(false);
  };

  // ========================================================
  // NAVIGATION
  // ========================================================

  const handleAddDepartment = () => {
    router.push('/(admin)/departments/add');
  };

  const handleViewDepartment = (id: number) => {
  router.push({
    pathname: '/(admin)/departments/[id]',
    params: {
      id: String(id),
    },
  });
};

  const handleEditDepartment = (id: number) => {
    router.push({
      pathname: '/(admin)/departments/[id]',
      params: { id: String(id), mode: 'edit' },
    });
  };

  // ========================================================
  // DELETE
  // ========================================================

  const openDeleteModal = (department: Department) => {
    setSelectedDepartment(department);
    setDeleteModalVisible(true);
  };

  const handleDeleteDepartment = async () => {
    if (!selectedDepartment) return;

    try {
      setDeleting(true);

      await departmentService.deleteDepartment(
        selectedDepartment.id
      );

      setDepartments(previous =>
        previous.filter(
          item => item.id !== selectedDepartment.id
        )
      );

      setDeleteModalVisible(false);
      setSelectedDepartment(null);

      showToast(
        'Department deleted successfully.',
        'success'
      );
    } catch (error) {
      console.error('Department delete error:', error);

      showToast(
        'Unable to delete department.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  // ========================================================
  // STATUS CHANGE
  // ========================================================

  const handleStatusChange = async (department: Department) => {
    try {
      if (department.status === 'ACTIVE') {
        await departmentService.deactivateDepartment(
          department.id
        );

        showToast(
          'Department deactivated successfully.',
          'success'
        );
      } else {
        await departmentService.activateDepartment(
          department.id
        );

        showToast(
          'Department activated successfully.',
          'success'
        );
      }

      fetchDepartments(false);
    } catch (error) {
      console.error('Department status error:', error);

      showToast(
        'Unable to update department status.',
        'error'
      );
    }
  };

  // ========================================================
  // STATISTICS
  // ========================================================

  const totalDepartments = departments.length;

  const activeDepartments = departments.filter(
    item => item.status === 'ACTIVE'
  ).length;

  const inactiveDepartments = departments.filter(
    item => item.status === 'INACTIVE'
  ).length;

  // ========================================================
  // SUMMARY CARD
  // ========================================================

  const SummaryCard = ({
    title,
    value,
    icon,
    color,
    background,
  }: {
    title: string;
    value: number;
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

      <Text style={styles.summaryValue}>
        {value}
      </Text>

      <Text style={styles.summaryTitle}>
        {title}
      </Text>
    </View>
  );

  // ========================================================
  // FILTER BUTTON
  // ========================================================

  const FilterButton = ({
    label,
    value,
  }: {
    label: string;
    value: DepartmentFilter;
  }) => {
    const selected = filter === value;

    return (
      <Pressable
        onPress={() => setFilter(value)}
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
          {label}
        </Text>
      </Pressable>
    );
  };

  // ========================================================
  // DEPARTMENT CARD
  // ========================================================

  const renderDepartment = ({
    item,
  }: {
    item: Department;
  }) => {
    const active = item.status === 'ACTIVE';

    return (
      <View style={styles.departmentCard}>

        <View style={styles.departmentHeader}>
          <View style={styles.departmentIdentity}>
            <View style={styles.departmentIcon}>
              <Ionicons
                name="business-outline"
                size={23}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.departmentTitleContainer}>
              <Text style={styles.departmentName}>
                {item.name}
              </Text>

              <Text style={styles.departmentCode}>
                {item.code}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              active
                ? styles.activeBadge
                : styles.inactiveBadge,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: active
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: active
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        {item.description ? (
          <Text
            style={styles.description}
            numberOfLines={2}
          >
            {item.description}
          </Text>
        ) : null}

        <View style={styles.departmentInfo}>
          <View style={styles.infoItem}>
            <Ionicons
              name="person-outline"
              size={16}
              color={COLORS.muted}
            />

            <Text style={styles.infoText}>
              {item.department_head_name || 'No department head'}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Ionicons
              name="people-outline"
              size={16}
              color={COLORS.muted}
            />

            <Text style={styles.infoText}>
              {item.employee_count ?? 0} Employees
            </Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.cardActions}>

          <Pressable
            style={styles.actionButton}
            onPress={() => handleViewDepartment(item.id)}
          >
            <Ionicons
              name="eye-outline"
              size={17}
              color={COLORS.primary}
            />

            <Text style={styles.viewActionText}>
              View
            </Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={() => handleEditDepartment(item.id)}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={COLORS.text}
            />

            <Text style={styles.actionText}>
              Edit
            </Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={() => handleStatusChange(item)}
          >
            <Ionicons
              name={
                active
                  ? 'pause-circle-outline'
                  : 'play-circle-outline'
              }
              size={17}
              color={active ? COLORS.orange : COLORS.green}
            />

            <Text style={styles.actionText}>
              {active ? 'Deactivate' : 'Activate'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.deleteButton}
            onPress={() => openDeleteModal(item)}
          >
            <Ionicons
              name="trash-outline"
              size={17}
              color={COLORS.red}
            />
          </Pressable>

        </View>
      </View>
    );
  };

  // ========================================================
  // LOADING
  // ========================================================

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading departments...
        </Text>
      </SafeAreaView>
    );
  }

  // ========================================================
  // MAIN UI
  // ========================================================

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      >

        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>
              Departments
            </Text>

            <Text style={styles.pageSubtitle}>
              Manage your organization's departments
            </Text>
          </View>

          <Pressable
            style={styles.addButton}
            onPress={handleAddDepartment}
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
            value={totalDepartments}
            icon="business-outline"
            color={COLORS.primary}
            background={COLORS.primaryLight}
          />

          <SummaryCard
            title="Active"
            value={activeDepartments}
            icon="checkmark-circle-outline"
            color={COLORS.green}
            background={COLORS.greenLight}
          />

          <SummaryCard
            title="Inactive"
            value={inactiveDepartments}
            icon="pause-circle-outline"
            color={COLORS.red}
            background={COLORS.redLight}
          />
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={20}
            color={COLORS.muted}
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Search department name or code..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons
                name="close-circle"
                size={19}
                color={COLORS.muted}
              />
            </Pressable>
          )}
        </View>

        {/* FILTERS */}

        <View style={styles.filterContainer}>
          <FilterButton label="All" value="ALL" />
          <FilterButton label="Active" value="ACTIVE" />
          <FilterButton label="Inactive" value="INACTIVE" />
        </View>

        {/* SECTION HEADER */}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            Department List
          </Text>

          <Text style={styles.listCount}>
            {departments.length} departments
          </Text>
        </View>

        {/* DEPARTMENT LIST */}

        {departments.length > 0 ? (
          <FlatList
            data={departments}
            renderItem={renderDepartment}
            keyExtractor={item => String(item.id)}
            scrollEnabled={false}
            contentContainerStyle={styles.listContainer}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="business-outline"
                size={35}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              No Departments Found
            </Text>

            <Text style={styles.emptyDescription}>
              {search || filter !== 'ALL'
                ? 'Try changing your search or filter.'
                : 'Create your first department to get started.'}
            </Text>

            {!search && filter === 'ALL' && (
              <Pressable
                style={styles.emptyAddButton}
                onPress={handleAddDepartment}
              >
                <Text style={styles.emptyAddButtonText}>
                  Create Department
                </Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.bottomSpace} />

      </ScrollView>

      {/* DELETE CONFIRMATION MODAL */}

      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>

            <View style={styles.modalIcon}>
              <Ionicons
                name="trash-outline"
                size={27}
                color={COLORS.red}
              />
            </View>

            <Text style={styles.modalTitle}>
              Delete Department?
            </Text>

            <Text style={styles.modalDescription}>
              Are you sure you want to delete{' '}
              <Text style={styles.modalDepartmentName}>
                {selectedDepartment?.name}
              </Text>
              ? This action cannot be undone.
            </Text>

            <View style={styles.modalActions}>

              <Pressable
                style={styles.cancelButton}
                onPress={() => setDeleteModalVisible(false)}
                disabled={deleting}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={styles.confirmDeleteButton}
                onPress={handleDeleteDepartment}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator color={COLORS.white} />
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

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.muted,
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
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
    paddingHorizontal: 14,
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
    minHeight: 116,
    ...Platform.select({
      web: {
        boxShadow: '0px 3px 12px rgba(25, 48, 85, 0.05)',
      },
      default: {
        elevation: 2,
      },
    }),
  },

  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },

  summaryValue: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  summaryTitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
    fontWeight: '600',
  },

  searchContainer: {
    marginHorizontal: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 49,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    color: COLORS.navy,
    fontSize: 14,
    outlineStyle: 'none',
  } as any,

  filterContainer: {
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 18,
    marginTop: 17,
    marginBottom: 22,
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
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },

  filterTextActive: {
    color: COLORS.white,
  },

  listHeader: {
    paddingHorizontal: 20,
    marginBottom: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  listTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },

  listCount: {
    fontSize: 12,
    color: COLORS.muted,
  },

  listContainer: {
    paddingHorizontal: 17,
    gap: 13,
  },

  departmentCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      web: {
        boxShadow: '0px 3px 12px rgba(25, 48, 85, 0.05)',
      },
      default: {
        elevation: 2,
      },
    }),
  },

  departmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  departmentIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },

  departmentIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  departmentTitleContainer: {
    marginLeft: 12,
    flex: 1,
  },

  departmentName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },

  departmentCode: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    fontWeight: '600',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },

  activeBadge: {
    backgroundColor: COLORS.greenLight,
  },

  inactiveBadge: {
    backgroundColor: COLORS.redLight,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  description: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 19,
    marginTop: 14,
  },

  departmentInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    marginTop: 17,
  },

  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  infoText: {
    fontSize: 11,
    color: COLORS.text,
    fontWeight: '500',
  },

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 16,
    marginBottom: 12,
  },

  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
  },

  viewActionText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  actionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },

  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyContainer: {
    marginHorizontal: 18,
    paddingVertical: 45,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },

  emptyDescription: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 8,
    lineHeight: 19,
  },

  emptyAddButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  emptyAddButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  bottomSpace: {
    height: 35,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 25, 45, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },

  modalCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },

  modalIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.navy,
  },

  modalDescription: {
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 21,
    marginTop: 10,
  },

  modalDepartmentName: {
    fontWeight: '800',
    color: COLORS.navy,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 11,
    width: '100%',
    marginTop: 24,
  },

  cancelButton: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    borderRadius: 11,
    backgroundColor: COLORS.background,
  },

  cancelButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  confirmDeleteButton: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: COLORS.red,
  },

  confirmDeleteText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

});