import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Platform,
  RefreshControl,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';

import { Client } from '../../../types/client';

import {
  getClients,
  activateClient,
  deactivateClient,
  deleteClient,
} from '../../../services/clientService';

import { useToast } from '../../../components/ToastProvider';

const COLORS = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  background: '#F5F8FF',
  white: '#FFFFFF',
  navy: '#172B4D',
  text: '#334155',
  muted: '#64748B',
  border: '#E2E8F0',
  success: '#16A34A',
  successBg: '#DCFCE7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  warning: '#D97706',
  warningBg: '#FEF3C7',
};

type FilterType = 'ALL' | 'ACTIVE' | 'INACTIVE';

export default function ClientManagementScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const loadClients = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getClients();

      setClients(data);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load clients.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadClients();
    }, [loadClients])
  );

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      const data = await getClients();
      setClients(data);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to refresh clients.',
        'error'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const activeCount = clients.filter(
    item => item.status === 'ACTIVE'
  ).length;

  const inactiveCount = clients.filter(
    item => item.status === 'INACTIVE'
  ).length;

  const filteredClients = clients.filter(client => {
    const keyword = search.trim().toLowerCase();

    const matchesSearch =
      !keyword ||
      client.company_name.toLowerCase().includes(keyword) ||
      client.client_code.toLowerCase().includes(keyword) ||
      client.contact_person.toLowerCase().includes(keyword) ||
      client.email.toLowerCase().includes(keyword);

    const matchesStatus =
      filter === 'ALL' || client.status === filter;

    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (client: Client) => {
    try {
      setActionLoading(client.id);

      if (client.status === 'ACTIVE') {
        await deactivateClient(client.id);

        showToast(
          'Client deactivated successfully.',
          'success'
        );
      } else {
        await activateClient(client.id);

        showToast(
          'Client activated successfully.',
          'success'
        );
      }

      await loadClients();
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update client status.',
        'error'
      );
    } finally {
      setActionLoading(null);
    }
  };

  const openDeleteModal = (client: Client) => {
    setSelectedClient(client);
    setDeleteModalVisible(true);
  };

  const handleDelete = async () => {
    if (!selectedClient) return;

    try {
      setActionLoading(selectedClient.id);

      await deleteClient(selectedClient.id);

      setDeleteModalVisible(false);
      setSelectedClient(null);

      showToast(
        'Client deleted successfully.',
        'success'
      );

      await loadClients();
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to delete client.',
        'error'
      );
    } finally {
      setActionLoading(null);
    }
  };

  const renderSummaryCard = (
    title: string,
    count: number,
    icon: keyof typeof Ionicons.glyphMap,
    color: string,
    background: string
  ) => (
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

      <View style={styles.summaryContent}>
        <Text style={styles.summaryCount}>
          {count}
        </Text>

        <Text style={styles.summaryTitle}>
          {title}
        </Text>
      </View>
    </View>
  );

  const renderClientCard = (client: Client) => {
    const isActive = client.status === 'ACTIVE';
    const isProcessing = actionLoading === client.id;

    return (
      <View
        key={client.id}
        style={styles.clientCard}
      >
        <View style={styles.cardHeader}>
          <View style={styles.companyInfo}>
            <View style={styles.companyIcon}>
              <Ionicons
                name="business-outline"
                size={23}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.companyText}>
              <Text style={styles.companyName}>
                {client.company_name}
              </Text>

              <Text style={styles.clientCode}>
                {client.client_code}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isActive
                  ? COLORS.successBg
                  : COLORS.dangerBg,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isActive
                    ? COLORS.success
                    : COLORS.danger,
                },
              ]}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: isActive
                    ? COLORS.success
                    : COLORS.danger,
                },
              ]}
            >
              {client.status}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.detailsGrid}>
          <DetailItem
            icon="person-outline"
            label="Contact Person"
            value={client.contact_person}
          />

          <DetailItem
            icon="mail-outline"
            label="Email Address"
            value={client.email || 'Not provided'}
          />

          <DetailItem
            icon="call-outline"
            label="Phone Number"
            value={client.phone_number}
          />

          <DetailItem
            icon="briefcase-outline"
            label="Industry"
            value={client.industry || 'Not specified'}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() =>
              router.push(`/(admin)/clients/${client.id}` as any)
            }
          >
            <Ionicons
              name="eye-outline"
              size={17}
              color={COLORS.primary}
            />

            <Text style={styles.viewButtonText}>
              View
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
              router.push(
                `/(admin)/clients/edit/${client.id}` as any
              )
            }
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={COLORS.warning}
            />

            <Text style={styles.editButtonText}>
              Edit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconAction}
            disabled={isProcessing}
            onPress={() => handleStatusChange(client)}
          >
            {isProcessing ? (
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
              />
            ) : (
              <>
                <Ionicons
                  name={
                    isActive
                      ? 'pause-circle-outline'
                      : 'checkmark-circle-outline'
                  }
                  size={18}
                  color={
                    isActive
                      ? COLORS.warning
                      : COLORS.success
                  }
                />

                <Text
                  style={[
                    styles.actionText,
                    {
                      color: isActive
                        ? COLORS.warning
                        : COLORS.success,
                    },
                  ]}
                >
                  {isActive ? 'Deactivate' : 'Activate'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => openDeleteModal(client)}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={COLORS.danger}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* PAGE HEADER */}

        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageTitle}>
              Client Management
            </Text>

            <Text style={styles.pageSubtitle}>
              Manage your company clients and relationships.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() =>
              router.push('/(admin)/clients/add' as any)
            }
          >
            <Ionicons
              name="add"
              size={21}
              color={COLORS.white}
            />

            <Text style={styles.addButtonText}>
              Add Client
            </Text>
          </TouchableOpacity>
        </View>

        {/* SUMMARY CARDS */}

        <View style={styles.summaryGrid}>
          {renderSummaryCard(
            'Total Clients',
            clients.length,
            'business-outline',
            COLORS.primary,
            '#DBEAFE'
          )}

          {renderSummaryCard(
            'Active Clients',
            activeCount,
            'checkmark-circle-outline',
            COLORS.success,
            COLORS.successBg
          )}

          {renderSummaryCard(
            'Inactive Clients',
            inactiveCount,
            'pause-circle-outline',
            COLORS.danger,
            COLORS.dangerBg
          )}
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={21}
            color={COLORS.muted}
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search company, code, contact or email..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
            autoCapitalize="none"
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* FILTERS */}

        <View style={styles.filterSection}>
          <Text style={styles.filterHeading}>
            Filter Clients
          </Text>

          <View style={styles.filterRow}>
            {(['ALL', 'ACTIVE', 'INACTIVE'] as FilterType[]).map(
              item => {
                const selected = filter === item;

                return (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setFilter(item)}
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
                      {item === 'ALL'
                        ? 'All Clients'
                        : item === 'ACTIVE'
                        ? 'Active'
                        : 'Inactive'}
                    </Text>
                  </TouchableOpacity>
                );
              }
            )}
          </View>
        </View>

        {/* CLIENT LIST */}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            Clients
          </Text>

          <Text style={styles.resultCount}>
            {filteredClients.length} results
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.loadingText}>
              Loading clients...
            </Text>
          </View>
        ) : filteredClients.length > 0 ? (
          filteredClients.map(renderClientCard)
        ) : (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="business-outline"
                size={36}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              No Clients Found
            </Text>

            <Text style={styles.emptySubtitle}>
              {search || filter !== 'ALL'
                ? 'Try changing your search or filter.'
                : 'Start by adding your first client.'}
            </Text>

            {!search && filter === 'ALL' && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={() =>
                  router.push('/(admin)/clients/add' as any)
                }
              >
                <Text style={styles.emptyAddText}>
                  Add Your First Client
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* DELETE CONFIRMATION MODAL */}

      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons
                name="trash-outline"
                size={27}
                color={COLORS.danger}
              />
            </View>

            <Text style={styles.modalTitle}>
              Delete Client?
            </Text>

            <Text style={styles.modalMessage}>
              Are you sure you want to delete{' '}
              <Text style={styles.modalCompany}>
                {selectedClient?.company_name}
              </Text>
              ? This action cannot be undone.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.cancelText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDeleteButton}
                disabled={
                  selectedClient !== null &&
                  actionLoading === selectedClient.id
                }
                onPress={handleDelete}
              >
                {selectedClient !== null &&
                actionLoading === selectedClient.id ? (
                  <ActivityIndicator
                    size="small"
                    color={COLORS.white}
                  />
                ) : (
                  <Text style={styles.confirmDeleteText}>
                    Delete Client
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// CLIENT DETAIL ITEM

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailItem}>
      <Ionicons
        name={icon}
        size={17}
        color={COLORS.muted}
      />

      <View style={styles.detailTextContainer}>
        <Text style={styles.detailLabel}>
          {label}
        </Text>

        <Text
          style={styles.detailValue}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    padding: 24,
    paddingBottom: 50,
  },

  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 25,
  },

  pageTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 6,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 7,
  },

  addButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 24,
  },

  summaryCard: {
    flex: 1,
    minWidth: 170,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  summaryIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryContent: {
    flex: 1,
  },

  summaryCount: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  summaryTitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 3,
  },

  searchContainer: {
    height: 52,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 11,
    marginBottom: 22,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: COLORS.navy,
    outlineStyle: 'none',
  } as any,

  filterSection: {
    marginBottom: 25,
  },

  filterHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 12,
  },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },

  filterTextActive: {
    color: COLORS.white,
  },

  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  listTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.navy,
  },

  resultCount: {
    fontSize: 13,
    color: COLORS.muted,
  },

  clientCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 18,
    marginBottom: 15,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0px 3px 12px rgba(30, 64, 175, 0.05)' }
      : {
          elevation: 2,
          shadowColor: '#1E40AF',
          shadowOpacity: 0.05,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
        }),
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },

  companyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },

  companyIcon: {
    width: 47,
    height: 47,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  companyText: {
    flex: 1,
  },

  companyName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },

  clientCode: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },

  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 19,
  },

  detailItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingRight: 10,
  },

  detailTextContainer: {
    flex: 1,
  },

  detailLabel: {
    fontSize: 11,
    color: COLORS.muted,
    marginBottom: 5,
  },

  detailValue: {
    fontSize: 13,
    color: COLORS.navy,
    fontWeight: '600',
  },

  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },

  viewButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.warningBg,
  },

  editButtonText: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '700',
  },

  iconAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },

  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },

  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 'auto',
  },

  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 65,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 12,
  },

  emptyContainer: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    alignItems: 'center',
    padding: 40,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
  },

  emptySubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 8,
  },

  emptyAddButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 20,
  },

  emptyAddText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.50)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 25,
    alignItems: 'center',
  },

  modalIcon: {
    width: 58,
    height: 58,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
  },

  modalMessage: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 12,
  },

  modalCompany: {
    color: COLORS.navy,
    fontWeight: '800',
  },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 25,
  },

  cancelButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },

  cancelText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  confirmDeleteButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },

  confirmDeleteText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});