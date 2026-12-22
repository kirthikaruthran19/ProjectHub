import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
  useWindowDimensions,
} from 'react-native';

import { useRouter, useFocusEffect } from 'expo-router';
import SafeIonicons from '@/components/SafeIonicons';

import {
  employeeService,
  Employee,
} from '../../../services/employeeService';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  background: '#F4F6FB',
  white: '#FFFFFF',
  primary: '#3157D5',
  navy: '#080F25',
  text: '#17213A',
  muted: '#7C879D',
  border: '#E8ECF3',
  green: '#15966B',
  red: '#D94A55',
  orange: '#D98A25',
};

// ======================================================
// FILTERS
// ======================================================

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'On Leave', value: 'ON_LEAVE' },
  { label: 'Terminated', value: 'TERMINATED' },
];

// ======================================================
// HELPERS
// ======================================================

const getEmployeeName = (employee: Employee) => {
  const name = `${employee.first_name || ''} ${employee.last_name || ''}`.trim();

  return name || employee.username || 'Unnamed Employee';
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return COLORS.green;

    case 'INACTIVE':
    case 'TERMINATED':
      return COLORS.red;

    case 'ON_LEAVE':
      return COLORS.orange;

    default:
      return COLORS.muted;
  }
};

const formatStatus = (status: string) => {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

// ======================================================
// MAIN SCREEN
// ======================================================

export default function EmployeesScreen() {
  const router = useRouter();

  const { width } = useWindowDimensions();

  const isDesktop = width >= 900;

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [employees, setEmployees] = useState<Employee[]>([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  const [search, setSearch] = useState('');

  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selectedFilter, setSelectedFilter] = useState('');

  // --------------------------------------------------
  // SEARCH DEBOUNCE
  // --------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // --------------------------------------------------
  // FETCH EMPLOYEES
  // --------------------------------------------------

  const fetchEmployees = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) {
          setLoading(true);
        }

        setError('');

        const response = await employeeService.getEmployees(
          debouncedSearch,
          selectedFilter
        );

        const employeeList = Array.isArray(response)
          ? response
          : response.results || [];

        setEmployees(employeeList);

      } catch (err: any) {
        console.error('Employee loading error:', err);

        setError(
          err?.message || 'Unable to load employees.'
        );

      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedSearch, selectedFilter]
  );

  // --------------------------------------------------
  // INITIAL LOAD + FILTER CHANGES
  // --------------------------------------------------

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // --------------------------------------------------
  // REFRESH WHEN SCREEN FOCUSED
  // --------------------------------------------------

  useFocusEffect(
    useCallback(() => {
      fetchEmployees(false);
    }, [fetchEmployees])
  );

  // --------------------------------------------------
  // PULL TO REFRESH
  // --------------------------------------------------

  const handleRefresh = () => {
    setRefreshing(true);
    fetchEmployees(false);
  };

  // --------------------------------------------------
  // ADD EMPLOYEE
  // --------------------------------------------------

  const handleAddEmployee = () => {
    router.push('/(admin)/employees/add' as any);
  };

  // --------------------------------------------------
  // VIEW EMPLOYEE
  // --------------------------------------------------

  const handleViewEmployee = (id: number) => {
    router.push(`/(admin)/employees/${id}` as any);
  };

  // --------------------------------------------------
  // EMPLOYEE CARD
  // --------------------------------------------------

  const renderEmployee = ({ item }: { item: Employee }) => {
    const statusColor = getStatusColor(item.employment_status);

    return (
      <TouchableOpacity
        style={styles.employeeCard}
        activeOpacity={0.75}
        onPress={() => handleViewEmployee(item.id)}
      >
        <View style={styles.cardTop}>

          <View style={styles.employeeIdentity}>

            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {getEmployeeName(item).charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.employeeInfo}>
              <Text style={styles.employeeName}>
                {getEmployeeName(item)}
              </Text>

              <Text style={styles.employeeCode}>
                {item.employee_code}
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

            <Text
              style={[
                styles.statusText,
                { color: statusColor },
              ]}
            >
              {formatStatus(item.employment_status)}
            </Text>
          </View>

        </View>

        <View style={styles.divider} />

        <View style={styles.detailRow}>
          <SafeIonicons
            name="briefcase-outline"
            size={16}
            color={COLORS.muted}
          />

          <Text style={styles.detailText}>
            {item.designation_name || 'No designation'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <SafeIonicons
            name="mail-outline"
            size={16}
            color={COLORS.muted}
          />

          <Text style={styles.detailText}>
            {item.email}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <SafeIonicons
            name="call-outline"
            size={16}
            color={COLORS.muted}
          />

          <Text style={styles.detailText}>
            {item.phone_number || 'Phone number not available'}
          </Text>
        </View>

        <View style={styles.cardFooter}>

          <Text style={styles.employmentType}>
            {formatStatus(item.employment_type || 'N/A')}
          </Text>

          <View style={styles.viewDetails}>
            <Text style={styles.viewDetailsText}>
              View Details
            </Text>

            <SafeIonicons
              name="chevron-forward"
              size={15}
              color={COLORS.primary}
            />
          </View>

        </View>

      </TouchableOpacity>
    );
  };

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <View style={styles.container}>

      <FlatList
        data={employees}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderEmployee}
        numColumns={isDesktop ? 2 : 1}
        key={isDesktop ? 'desktop' : 'mobile'}
        columnWrapperStyle={
          isDesktop ? styles.desktopRow : undefined
        }
        contentContainerStyle={[
          styles.listContent,
          isDesktop && styles.desktopContent,
        ]}
        showsVerticalScrollIndicator={false}

        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
          />
        }

        ListHeaderComponent={
          <View>

            {/* HEADER */}

            <View style={styles.header}>

              <View style={styles.headerTextContainer}>

                <Text style={styles.breadcrumb}>
                  ADMIN / EMPLOYEES
                </Text>

                <Text style={styles.heading}>
                  Employee Management
                </Text>

                <Text style={styles.subtitle}>
                  Manage your organization's employees and their records.
                </Text>

              </View>

              <TouchableOpacity
                style={styles.addButton}
                onPress={handleAddEmployee}
                activeOpacity={0.8}
              >
                <SafeIonicons
                  name="add"
                  size={21}
                  color={COLORS.white}
                />

                <Text style={styles.addButtonText}>
                  Add Employee
                </Text>
              </TouchableOpacity>

            </View>

            {/* EMPLOYEE SUMMARY */}

            <View style={styles.summaryCard}>

              <View style={styles.summaryIcon}>
                <SafeIonicons
                  name="people-outline"
                  size={25}
                  color={COLORS.primary}
                />
              </View>

              <View>
                <Text style={styles.summaryLabel}>
                  Employees Found
                </Text>

                <Text style={styles.summaryNumber}>
                  {loading ? '...' : employees.length}
                </Text>
              </View>

            </View>

            {/* SEARCH */}

            <View style={styles.searchContainer}>

              <SafeIonicons
                name="search-outline"
                size={20}
                color={COLORS.muted}
              />

              <TextInput
                style={styles.searchInput}
                placeholder="Search employees..."
                placeholderTextColor={COLORS.muted}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />

              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearch('')}
                >
                  <SafeIonicons
                    name="close-circle"
                    size={19}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              )}

            </View>

            {/* FILTERS */}

            <View style={styles.filterSection}>

              <Text style={styles.filterHeading}>
                Employment Status
              </Text>

              <FlatList
                horizontal
                data={FILTERS}
                keyExtractor={(item) => item.value || 'ALL'}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterList}
                renderItem={({ item }) => {
                  const active = selectedFilter === item.value;

                  return (
                    <TouchableOpacity
                      style={[
                        styles.filterButton,
                        active && styles.activeFilterButton,
                      ]}
                      onPress={() => setSelectedFilter(item.value)}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          active && styles.activeFilterText,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />

            </View>

            {/* SECTION TITLE */}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Employee Directory
              </Text>

              <Text style={styles.sectionCount}>
                {employees.length} records
              </Text>
            </View>

            {/* LOADING */}

            {loading && (
              <View style={styles.stateContainer}>
                <ActivityIndicator
                  size="large"
                  color={COLORS.primary}
                />

                <Text style={styles.stateText}>
                  Loading employees...
                </Text>
              </View>
            )}

            {/* ERROR */}

            {!loading && error !== '' && (
              <View style={styles.stateContainer}>

                <SafeIonicons
                  name="alert-circle-outline"
                  size={38}
                  color={COLORS.red}
                />

                <Text style={styles.errorText}>
                  {error}
                </Text>

                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => fetchEmployees()}
                >
                  <Text style={styles.retryText}>
                    Try Again
                  </Text>
                </TouchableOpacity>

              </View>
            )}

            {/* EMPTY STATE */}

            {!loading && !error && employees.length === 0 && (
              <View style={styles.stateContainer}>

                <SafeIonicons
                  name="people-outline"
                  size={45}
                  color={COLORS.muted}
                />

                <Text style={styles.emptyTitle}>
                  No Employees Found
                </Text>

                <Text style={styles.stateText}>
                  No employee records match your search.
                </Text>

                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={handleAddEmployee}
                >
                  <Text style={styles.retryText}>
                    Add Your First Employee
                  </Text>
                </TouchableOpacity>

              </View>
            )}

          </View>
        }

        

      />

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

  listContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 35,
  },

  desktopContent: {
    paddingHorizontal: 35,
    maxWidth: 1250,
    width: '100%',
    alignSelf: 'center',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 24,
  },

  headerTextContainer: {
    flex: 1,
    minWidth: 220,
  },

  breadcrumb: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 8,
  },

  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.text,
  },

  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 7,
    lineHeight: 20,
  },

  addButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 17,
    paddingVertical: 13,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  addButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },

  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 20,
  },

  summaryIcon: {
    height: 50,
    width: 50,
    borderRadius: 13,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryLabel: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },

  summaryNumber: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 3,
  },

  searchContainer: {
    height: 50,
    backgroundColor: COLORS.white,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    outlineStyle: 'none',
  } as any,

  filterSection: {
    marginBottom: 23,
  },

  filterHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },

  filterList: {
    gap: 9,
  },

  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  activeFilterButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },

  activeFilterText: {
    color: COLORS.white,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },

  sectionCount: {
    color: COLORS.muted,
    fontSize: 12,
  },

  desktopRow: {
    gap: 16,
  },

  employeeCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 15,

    ...Platform.select({
      web: {
        boxShadow: '0px 3px 12px rgba(20, 35, 70, 0.04)',
      } as any,

      default: {
        elevation: 2,
      },
    }),
  },

  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  employeeIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },

  avatar: {
    height: 43,
    width: 43,
    borderRadius: 13,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },

  employeeInfo: {
    flex: 1,
    minWidth: 0,
  },

  employeeName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },

  employeeCode: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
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
    height: 6,
    width: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 11,
  },

  detailText: {
    color: COLORS.muted,
    fontSize: 12,
    flex: 1,
  },

  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 13,
    marginTop: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  employmentType: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '700',
  },

  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },

  viewDetailsText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 45,
    gap: 12,
  },

  stateText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
  },

  errorText: {
    color: COLORS.red,
    fontSize: 13,
    textAlign: 'center',
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9,
    marginTop: 5,
  },

  retryText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

});