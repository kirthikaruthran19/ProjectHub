import React, {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import { getWorkflowTemplates } from '../../../../services/workflowService';

import type {
  WorkflowTemplate,
  WorkflowListResponse,
} from '../../../../types/workflow';

import { useToast } from '../../../../components/ToastProvider';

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
  red: '#D94B55',
  redLight: '#FFF0F0',
  orange: '#D88927',
  orangeLight: '#FFF4E5',
};

type TemplateFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

// ======================================================
// HELPERS
// ======================================================

const normalizeList = (
  response: WorkflowListResponse<WorkflowTemplate> | WorkflowTemplate[]
): WorkflowTemplate[] => {
  if (Array.isArray(response)) {
    return response;
  }

  return response.results ?? [];
};

// ======================================================
// COMPONENT
// ======================================================

export default function WorkflowTemplatesScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TemplateFilter>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ==================================================
  // LOAD TEMPLATES
  // ==================================================

  const loadTemplates = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) {
          setLoading(true);
        }

        const response = await getWorkflowTemplates();

        setTemplates(normalizeList(response));
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : 'Unable to load workflow templates.',
          'error'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadTemplates();
    }, [loadTemplates])
  );

  // ==================================================
  // REFRESH
  // ==================================================

  const handleRefresh = () => {
    setRefreshing(true);
    loadTemplates(false);
  };

  // ==================================================
  // FILTER TEMPLATES
  // ==================================================

  const filteredTemplates = templates.filter(template => {
    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      template.name.toLowerCase().includes(searchValue) ||
      template.code.toLowerCase().includes(searchValue) ||
      template.description.toLowerCase().includes(searchValue);

    const matchesFilter =
      filter === 'ALL' ||
      (filter === 'ACTIVE' && template.is_active) ||
      (filter === 'INACTIVE' && !template.is_active);

    return matchesSearch && matchesFilter;
  });

  // ==================================================
  // STATISTICS
  // ==================================================

  const totalTemplates = templates.length;

  const activeTemplates = templates.filter(
    item => item.is_active
  ).length;

  const inactiveTemplates = templates.filter(
    item => !item.is_active
  ).length;

  const totalStages = templates.reduce(
    (total, item) => total + (item.stage_count ?? item.stages?.length ?? 0),
    0
  );

  // ==================================================
  // STATUS BADGE
  // ==================================================

  const renderStatus = (isActive: boolean) => (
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
        {isActive ? 'ACTIVE' : 'INACTIVE'}
      </Text>
    </View>
  );

  // ==================================================
  // STAT CARD
  // ==================================================

  const renderStat = (
    title: string,
    value: number,
    description: string
  ) => (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>
        {value}
      </Text>

      <Text style={styles.statTitle}>
        {title}
      </Text>

      <Text style={styles.statDescription}>
        {description}
      </Text>
    </View>
  );

  // ==================================================
  // FILTER BUTTON
  // ==================================================

  const renderFilter = (
    label: string,
    value: TemplateFilter
  ) => (
    <TouchableOpacity
      key={value}
      style={[
        styles.filterButton,
        filter === value && styles.filterButtonActive,
      ]}
      onPress={() => setFilter(value)}
    >
      <Text
        style={[
          styles.filterText,
          filter === value && styles.filterTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  // ==================================================
  // TEMPLATE CARD
  // ==================================================

  const renderTemplate = ({
    item,
  }: {
    item: WorkflowTemplate;
  }) => (
    <TouchableOpacity
      activeOpacity={0.85}
      style={styles.templateCard}
      onPress={() =>
        router.push(
          `/(admin)/workflows/templates/${item.id}` as never
        )
      }
    >
      <View style={styles.templateHeader}>
        <View style={styles.templateIcon}>
          <Text style={styles.templateIconText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.templateHeading}>
          <Text style={styles.templateName}>
            {item.name}
          </Text>

          <Text style={styles.templateCode}>
            {item.code}
          </Text>
        </View>

        {renderStatus(item.is_active)}
      </View>

      <Text
        style={styles.templateDescription}
        numberOfLines={2}
      >
        {item.description || 'No description provided.'}
      </Text>

      <View style={styles.templateFooter}>
        <View style={styles.stageInfo}>
          <Text style={styles.stageCount}>
            {item.stage_count ?? item.stages?.length ?? 0}
          </Text>

          <Text style={styles.stageLabel}>
            Workflow stages
          </Text>
        </View>

        <Text style={styles.viewDetails}>
          Manage Template {'>'}
        </Text>
      </View>

      <View style={styles.cardDivider} />

      <Text style={styles.createdInfo}>
        Created by: {item.created_by_name || 'Administrator'}
      </Text>

      <Text style={styles.createdInfo}>
        Last updated: {new Date(item.updated_at).toLocaleDateString()}
      </Text>
    </TouchableOpacity>
  );

  // ==================================================
  // LOADING
  // ==================================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading workflow templates...
        </Text>
      </View>
    );
  }

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredTemplates}
        keyExtractor={item => String(item.id)}
        renderItem={renderTemplate}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <>
            {/* PAGE HEADER */}

            <View style={styles.pageHeader}>
              <View style={styles.headerTextContainer}>
                <Text style={styles.pageTitle}>
                  Workflow Templates
                </Text>

                <Text style={styles.pageSubtitle}>
                  Configure reusable project workflow structures.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.addButton}
                onPress={() =>
                  router.push(
                    '/(admin)/workflows/templates/add' as never
                  )
                }
              >
                <Text style={styles.addButtonText}>
                  + Create Template
                </Text>
              </TouchableOpacity>
            </View>

            {/* STATISTICS */}

            <View style={styles.statsContainer}>
              {renderStat(
                'Total',
                totalTemplates,
                'All templates'
              )}

              {renderStat(
                'Active',
                activeTemplates,
                'Available templates'
              )}

              {renderStat(
                'Inactive',
                inactiveTemplates,
                'Disabled templates'
              )}

              {renderStat(
                'Stages',
                totalStages,
                'Configured stages'
              )}
            </View>

            {/* SEARCH */}

            <View style={styles.searchContainer}>
              <Text style={styles.searchIcon}>
                Search
              </Text>

              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search by template name or code..."
                placeholderTextColor="#98A3B5"
              />

              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearch('')}
                >
                  <Text style={styles.clearSearch}>
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* FILTERS */}

            <View style={styles.filterContainer}>
              {renderFilter('All Templates', 'ALL')}
              {renderFilter('Active', 'ACTIVE')}
              {renderFilter('Inactive', 'INACTIVE')}
            </View>

            {/* SECTION TITLE */}

            <View style={styles.listHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Template Library
                </Text>

                <Text style={styles.sectionSubtitle}>
                  {filteredTemplates.length} templates found
                </Text>
              </View>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>
                W
              </Text>
            </View>

            <Text style={styles.emptyTitle}>
              No workflow templates found
            </Text>

            <Text style={styles.emptyDescription}>
              Create a workflow template to define reusable
              project stages and approval processes.
            </Text>

            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() =>
                router.push(
                  '/(admin)/workflows/templates/add' as never
                )
              }
            >
              <Text style={styles.emptyButtonText}>
                Create First Template
              </Text>
            </TouchableOpacity>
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
    padding: 20,
    paddingBottom: 40,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 12,
    color: COLORS.secondary,
  },

  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 22,
  },

  headerTextContainer: {
    flex: 1,
    minWidth: 180,
  },

  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 7,
    lineHeight: 17,
  },

  addButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },

  addButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  statValue: {
    color: COLORS.navy,
    fontSize: 22,
    fontWeight: '800',
  },

  statTitle: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },

  statDescription: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 4,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    minHeight: 48,
    marginBottom: 15,
  },

  searchIcon: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 11,
    outlineStyle: 'none',
  } as any,

  clearSearch: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '700',
  },

  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },

  filterButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },

  filterText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },

  filterTextActive: {
    color: COLORS.primary,
  },

  listHeader: {
    marginBottom: 15,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  templateCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 16,
    marginBottom: 13,
    elevation: 2,
  },

  templateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  templateIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  templateIconText: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '800',
  },

  templateHeading: {
    flex: 1,
  },

  templateName: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  templateCode: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },

  statusText: {
    fontSize: 8,
    fontWeight: '800',
  },

  templateDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 15,
  },

  templateFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    flexWrap: 'wrap',
    gap: 10,
  },

  stageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  stageCount: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '800',
  },

  stageLabel: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  viewDetails: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
  },

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 13,
  },

  createdInfo: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 3,
  },

  emptyContainer: {
    backgroundColor: COLORS.white,
    padding: 28,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginTop: 5,
  },

  emptyIcon: {
    width: 55,
    height: 55,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  emptyIconText: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '800',
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 9,
  },

  emptyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 19,
  },

  emptyButtonText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
});