import React, { useCallback, useMemo, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';

import { getSettingsActivity } from '../../../services/systemSettingsService';

import {
  SettingsActivity,
  SettingsSection,
} from '../../../types/systemSettings';

import { useToast } from '../../../components/ToastProvider';

type FilterType = 'ALL' | SettingsSection;

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'All Activity', value: 'ALL' },
  { label: 'General', value: 'GENERAL' },
  { label: 'Security', value: 'SECURITY' },
  { label: 'Chat', value: 'CHAT' },
];

export default function SettingsActivityScreen() {
  const { showToast } = useToast();

  const [activities, setActivities] = useState<SettingsActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');
  const [search, setSearch] = useState('');

  const [selectedActivity, setSelectedActivity] =
    useState<SettingsActivity | null>(null);

  const loadActivities = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const section =
          activeFilter === 'ALL' ? undefined : activeFilter;

        const response = await getSettingsActivity(section);

        setActivities(response.results || []);
      } catch {
        showToast('Unable to load settings activity history.', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeFilter, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadActivities();
    }, [loadActivities])
  );

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return activities;

    return activities.filter(item => {
      const description = item.description?.toLowerCase() || '';
      const admin = item.performed_by_name?.toLowerCase() || '';
      const section = item.section?.toLowerCase() || '';

      return (
        description.includes(query) ||
        admin.includes(query) ||
        section.includes(query)
      );
    });
  }, [activities, search]);

  const getSectionStyle = (section: SettingsSection) => {
    switch (section) {
      case 'GENERAL':
        return {
          background: '#EAF1FF',
          color: '#356AE6',
          icon: 'business-outline' as const,
        };

      case 'SECURITY':
        return {
          background: '#E7F8F2',
          color: '#159B78',
          icon: 'shield-checkmark-outline' as const,
        };

      case 'CHAT':
        return {
          background: '#F1EAFF',
          color: '#8B5CE5',
          icon: 'chatbubbles-outline' as const,
        };

      default:
        return {
          background: '#F1F5F9',
          color: '#64748B',
          icon: 'settings-outline' as const,
        };
    }
  };

  const formatDate = (value: string) => {
    if (!value) return 'Unknown date';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (value: string) => {
    if (!value) return '';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined) return 'Not set';

    if (typeof value === 'boolean') {
      return value ? 'Enabled' : 'Disabled';
    }

    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }

    return String(value);
  };

  const formatFieldName = (field: string) => {
    return field
      .replace(/_/g, ' ')
      .replace(/\b\w/g, letter => letter.toUpperCase());
  };

  const getChangedFields = (activity: SettingsActivity) => {
    const oldValue = activity.old_value || {};
    const newValue = activity.new_value || {};

    const ignoredFields = [
      'id',
      'updated_by',
      'updated_by_name',
      'created_at',
      'updated_at',
    ];

    const fields = Array.from(
      new Set([
        ...Object.keys(oldValue),
        ...Object.keys(newValue),
      ])
    );

    return fields.filter(field => {
      if (ignoredFields.includes(field)) return false;

      return (
        JSON.stringify(oldValue[field]) !==
        JSON.stringify(newValue[field])
      );
    });
  };

  const renderValueChanges = (activity: SettingsActivity) => {
    const fields = getChangedFields(activity);

    if (fields.length === 0) {
      return (
        <Text style={styles.emptyChanges}>
          No individual field changes were recorded.
        </Text>
      );
    }

    return fields.map(field => (
      <View key={field} style={styles.changeItem}>
        <Text style={styles.changeField}>
          {formatFieldName(field)}
        </Text>

        <View style={styles.valueBox}>
          <Text style={styles.valueLabel}>Previous Value</Text>
          <Text style={styles.oldValue}>
            {formatValue(activity.old_value?.[field])}
          </Text>
        </View>

        <View style={styles.valueArrow}>
          <Ionicons
            name="arrow-down"
            size={17}
            color="#8A97AA"
          />
        </View>

        <View style={[styles.valueBox, styles.newValueBox]}>
          <Text style={styles.valueLabel}>Updated Value</Text>
          <Text style={styles.newValue}>
            {formatValue(activity.new_value?.[field])}
          </Text>
        </View>
      </View>
    ));
  };

  const renderActivityCard = (item: SettingsActivity) => {
    const sectionStyle = getSectionStyle(item.section);

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.activityCard}
        activeOpacity={0.8}
        onPress={() => setSelectedActivity(item)}
      >
        <View style={styles.timeline}>
          <View
            style={[
              styles.timelineIcon,
              { backgroundColor: sectionStyle.background },
            ]}
          >
            <Ionicons
              name={sectionStyle.icon}
              size={19}
              color={sectionStyle.color}
            />
          </View>

          <View style={styles.timelineLine} />
        </View>

        <View style={styles.activityContent}>
          <View style={styles.activityTop}>
            <View
              style={[
                styles.sectionBadge,
                { backgroundColor: sectionStyle.background },
              ]}
            >
              <Text
                style={[
                  styles.sectionBadgeText,
                  { color: sectionStyle.color },
                ]}
              >
                {item.section}
              </Text>
            </View>

            <Text style={styles.activityDate}>
              {formatDate(item.created_at)}
            </Text>
          </View>

          <Text style={styles.activityTitle}>
            {item.description || 'Settings updated'}
          </Text>

          <View style={styles.adminRow}>
            <Ionicons
              name="person-circle-outline"
              size={16}
              color="#8794A8"
            />

            <Text style={styles.adminName}>
              {item.performed_by_name || 'Unknown administrator'}
            </Text>

            <View style={styles.dateDot} />

            <Text style={styles.activityTime}>
              {formatTime(item.created_at)}
            </Text>
          </View>

          <View style={styles.viewDetails}>
            <Text style={styles.viewDetailsText}>
              View changes
            </Text>

            <Ionicons
              name="chevron-forward"
              size={15}
              color="#356AE6"
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadActivities(true)}
            tintColor="#356AE6"
          />
        }
      >
        {/* HEADER */}

        <View style={styles.pageHeader}>
          <View style={styles.headerIcon}>
            <Ionicons
              name="time-outline"
              size={24}
              color="#D97706"
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>
              Settings Activity
            </Text>

            <Text style={styles.pageSubtitle}>
              Track configuration changes across your workspace.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => loadActivities(true)}
          >
            <Ionicons
              name="refresh-outline"
              size={19}
              color="#356AE6"
            />
          </TouchableOpacity>
        </View>

        {/* SUMMARY */}

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            RECORDED ACTIVITIES
          </Text>

          <Text style={styles.summaryCount}>
            {activities.length}
          </Text>

          <Text style={styles.summaryDescription}>
            Activities matching the selected filter.
          </Text>
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={19}
            color="#8A97AA"
          />

          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search descriptions or administrators..."
            placeholderTextColor="#A0AABC"
            autoCapitalize="none"
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons
                name="close-circle"
                size={19}
                color="#8A97AA"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* FILTERS */}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          {FILTERS.map(filter => {
            const active = activeFilter === filter.value;

            return (
              <TouchableOpacity
                key={filter.value}
                style={[
                  styles.filterButton,
                  active && styles.filterButtonActive,
                ]}
                onPress={() => setActiveFilter(filter.value)}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ACTIVITY LIST */}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            Activity Timeline
          </Text>

          <Text style={styles.resultCount}>
            {filteredActivities.length} results
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color="#356AE6"
            />

            <Text style={styles.loadingText}>
              Loading activity history...
            </Text>
          </View>
        ) : filteredActivities.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="document-text-outline"
                size={30}
                color="#8CA4CD"
              />
            </View>

            <Text style={styles.emptyTitle}>
              No Activity Found
            </Text>

            <Text style={styles.emptyDescription}>
              No matching settings activity is available.
            </Text>
          </View>
        ) : (
          <View style={styles.timelineContainer}>
            {filteredActivities.map(renderActivityCard)}
          </View>
        )}
      </ScrollView>

      {/* ACTIVITY DETAILS MODAL */}

      <Modal
        visible={selectedActivity !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedActivity(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Activity Details
                </Text>

                <Text style={styles.modalSubtitle}>
                  Configuration change information
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedActivity(null)}
              >
                <Ionicons
                  name="close"
                  size={21}
                  color="#52647D"
                />
              </TouchableOpacity>
            </View>

            {selectedActivity && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.modalScroll}
              >
                <View style={styles.detailInfoCard}>
                  <Text style={styles.detailLabel}>
                    SECTION
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedActivity.section}
                  </Text>

                  <Text style={styles.detailLabel}>
                    ACTION
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedActivity.action}
                  </Text>

                  <Text style={styles.detailLabel}>
                    DESCRIPTION
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedActivity.description}
                  </Text>

                  <Text style={styles.detailLabel}>
                    PERFORMED BY
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedActivity.performed_by_name ||
                      'Unknown administrator'}
                  </Text>

                  <Text style={styles.detailLabel}>
                    DATE AND TIME
                  </Text>

                  <Text style={styles.detailValue}>
                    {formatDate(selectedActivity.created_at)} at{' '}
                    {formatTime(selectedActivity.created_at)}
                  </Text>
                </View>

                <Text style={styles.changesTitle}>
                  Changed Values
                </Text>

                {renderValueChanges(selectedActivity)}
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setSelectedActivity(null)}
            >
              <Text style={styles.modalCloseText}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FE',
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 21,
  },

  headerIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#FFF4E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  pageTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#172B4D',
  },

  pageSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: '#8290A5',
    marginTop: 4,
  },

  refreshButton: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#EAF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryCard: {
    backgroundColor: '#244E9B',
    borderRadius: 17,
    padding: 19,
    marginBottom: 18,
  },

  summaryLabel: {
    color: '#C7D9FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },

  summaryCount: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    marginTop: 7,
  },

  summaryDescription: {
    color: '#DCE8FF',
    fontSize: 11,
    marginTop: 3,
  },

  searchContainer: {
    height: 49,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3EAF4',
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 17,
  },

  searchInput: {
    flex: 1,
    color: '#243B5C',
    fontSize: 12,
    paddingVertical: 0,
  },

  filterContainer: {
    gap: 9,
    paddingBottom: 19,
  },

  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3EAF4',
  },

  filterButtonActive: {
    backgroundColor: '#356AE6',
    borderColor: '#356AE6',
  },

  filterText: {
    color: '#718096',
    fontSize: 11,
    fontWeight: '700',
  },

  filterTextActive: {
    color: '#FFFFFF',
  },

  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },

  listTitle: {
    color: '#1D3557',
    fontSize: 16,
    fontWeight: '800',
  },

  resultCount: {
    color: '#8794A8',
    fontSize: 11,
  },

  timelineContainer: {
    gap: 0,
  },

  activityCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#EAF0F8',
  },

  timeline: {
    alignItems: 'center',
    marginRight: 12,
  },

  timelineIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 25,
    backgroundColor: '#E8EEF7',
    marginTop: 7,
  },

  activityContent: {
    flex: 1,
  },

  activityTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },

  sectionBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },

  sectionBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  activityDate: {
    color: '#8794A8',
    fontSize: 10,
  },

  activityTitle: {
    color: '#243B5C',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
    marginTop: 10,
  },

  adminRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 9,
  },

  adminName: {
    color: '#718096',
    fontSize: 10,
  },

  dateDot: {
    width: 4,
    height: 4,
    borderRadius: 3,
    backgroundColor: '#AAB4C3',
    marginHorizontal: 3,
  },

  activityTime: {
    color: '#8794A8',
    fontSize: 10,
  },

  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 11,
  },

  viewDetailsText: {
    color: '#356AE6',
    fontSize: 10,
    fontWeight: '800',
  },

  loadingContainer: {
    paddingVertical: 55,
    alignItems: 'center',
  },

  loadingText: {
    color: '#718096',
    fontSize: 12,
    marginTop: 12,
  },

  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: '#EDF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    color: '#243B5C',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 14,
  },

  emptyDescription: {
    color: '#8794A8',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 30, 55, 0.5)',
    justifyContent: 'flex-end',
  },

  modalContainer: {
    backgroundColor: '#F5F8FE',
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
    padding: 20,
    maxHeight: '88%',
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  modalTitle: {
    color: '#172B4D',
    fontSize: 19,
    fontWeight: '800',
  },

  modalSubtitle: {
    color: '#8794A8',
    fontSize: 11,
    marginTop: 4,
  },

  closeButton: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: '#E8EEF7',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalScroll: {
    flexGrow: 0,
  },

  detailInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EAF0F8',
  },

  detailLabel: {
    color: '#8794A8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 13,
  },

  detailValue: {
    color: '#243B5C',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '600',
    marginTop: 5,
  },

  changesTitle: {
    color: '#1D3557',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 21,
    marginBottom: 12,
  },

  changeItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#EAF0F8',
  },

  changeField: {
    color: '#243B5C',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 11,
  },

  valueBox: {
    backgroundColor: '#FFF0F0',
    borderRadius: 9,
    padding: 11,
  },

  newValueBox: {
    backgroundColor: '#E9F8F1',
  },

  valueLabel: {
    color: '#8794A8',
    fontSize: 9,
    fontWeight: '800',
    marginBottom: 5,
  },

  oldValue: {
    color: '#B45353',
    fontSize: 11,
    lineHeight: 17,
  },

  newValue: {
    color: '#16845D',
    fontSize: 11,
    lineHeight: 17,
  },

  valueArrow: {
    alignItems: 'center',
    paddingVertical: 5,
  },

  emptyChanges: {
    color: '#8794A8',
    fontSize: 11,
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 10,
  },

  modalCloseButton: {
    height: 48,
    backgroundColor: '#356AE6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 17,
  },

  modalCloseText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});