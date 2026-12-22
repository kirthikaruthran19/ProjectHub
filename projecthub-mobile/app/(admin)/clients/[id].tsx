import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';

import {
  getClientById,
  getClientActivity,
} from '../../../services/clientService';

import {
  Client,
  ClientActivity,
} from '../../../types/client';

import { useToast } from '../../../components/ToastProvider';

const COLORS = {
  primary: '#2563EB',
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

export default function ClientDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showToast } = useToast();

  const [client, setClient] = useState<Client | null>(null);
  const [activities, setActivities] = useState<ClientActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);

      const clientId = Number(id);

      if (!Number.isInteger(clientId) || clientId <= 0) {
        throw new Error('Invalid client ID.');
      }

      const [clientData, activityData] = await Promise.all([
        getClientById(clientId),
        getClientActivity(clientId),
      ]);

      setClient(clientData);
      setActivities(activityData);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load client details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadDetails();
    }, [loadDetails])
  );

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      if (!id) return;

      const clientId = Number(id);

      const [clientData, activityData] = await Promise.all([
        getClientById(clientId),
        getClientActivity(clientId),
      ]);

      setClient(clientData);
      setActivities(activityData);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to refresh client details.',
        'error'
      );
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading client details...
        </Text>
      </View>
    );
  }

  if (!client) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons
          name="business-outline"
          size={45}
          color={COLORS.muted}
        />

        <Text style={styles.emptyTitle}>
          Client Not Found
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace('/(admin)/clients' as any)}
        >
          <Text style={styles.backButtonText}>
            Back to Clients
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isActive = client.status === 'ACTIVE';

  const formatDate = (date: string) => {
    if (!date) return 'Not available';

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return 'Not available';
    }

    return parsed.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderInfoItem = (
    icon: keyof typeof Ionicons.glyphMap,
    label: string,
    value?: string | null
  ) => (
    <View style={styles.infoItem}>
      <View style={styles.infoIcon}>
        <Ionicons
          name={icon}
          size={19}
          color={COLORS.primary}
        />
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>
          {label}
        </Text>

        <Text style={styles.infoValue}>
          {value?.trim() || 'Not provided'}
        </Text>
      </View>
    </View>
  );

  const renderSection = (
    title: string,
    subtitle: string,
    icon: keyof typeof Ionicons.glyphMap,
    children: React.ReactNode
  ) => (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Ionicons
            name={icon}
            size={20}
            color={COLORS.primary}
          />
        </View>

        <View>
          <Text style={styles.sectionTitle}>
            {title}
          </Text>

          <Text style={styles.sectionSubtitle}>
            {subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      {children}
    </View>
  );

  const renderActivityIcon = (action: ClientActivity['action']) => {
    switch (action) {
      case 'CREATED':
        return 'add-circle-outline';

      case 'UPDATED':
        return 'create-outline';

      case 'ACTIVATED':
        return 'checkmark-circle-outline';

      case 'DEACTIVATED':
        return 'pause-circle-outline';

      default:
        return 'time-outline';
    }
  };

  const renderActivityColor = (action: ClientActivity['action']) => {
    switch (action) {
      case 'CREATED':
        return COLORS.primary;

      case 'UPDATED':
        return COLORS.warning;

      case 'ACTIVATED':
        return COLORS.success;

      case 'DEACTIVATED':
        return COLORS.danger;

      default:
        return COLORS.muted;
    }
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
        {/* HEADER */}

        <View style={styles.pageHeader}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backIconButton}
              onPress={() => router.back()}
            >
              <Ionicons
                name="arrow-back"
                size={21}
                color={COLORS.navy}
              />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={styles.pageTitle}>
                Client Details
              </Text>

              <Text style={styles.pageSubtitle}>
                View and manage client information.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
              router.push(`/(admin)/clients/edit/${client.id}` as any)
            }
          >
            <Ionicons
              name="create-outline"
              size={18}
              color={COLORS.white}
            />

            <Text style={styles.editButtonText}>
              Edit Client
            </Text>
          </TouchableOpacity>
        </View>

        {/* CLIENT PROFILE */}

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.companyAvatar}>
              <Ionicons
                name="business-outline"
                size={34}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.companyName}>
                {client.company_name}
              </Text>

              <Text style={styles.clientCode}>
                {client.client_code}
              </Text>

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
          </View>

          <View style={styles.profileDivider} />

          <View style={styles.profileMeta}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>
                Industry
              </Text>

              <Text style={styles.metaValue}>
                {client.industry || 'Not specified'}
              </Text>
            </View>

            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>
                Created On
              </Text>

              <Text style={styles.metaValue}>
                {new Date(client.created_at).toLocaleDateString('en-IN')}
              </Text>
            </View>
          </View>
        </View>

        {/* COMPANY INFORMATION */}

        {renderSection(
          'Company Information',
          'Registered company details.',
          'business-outline',
          <>
            {renderInfoItem(
              'business-outline',
              'Company Name',
              client.company_name
            )}

            {renderInfoItem(
              'barcode-outline',
              'Client Code',
              client.client_code
            )}

            {renderInfoItem(
              'briefcase-outline',
              'Industry',
              client.industry
            )}

            {renderInfoItem(
              'globe-outline',
              'Website',
              client.website
            )}
          </>
        )}

        {/* CONTACT INFORMATION */}

        {renderSection(
          'Contact Information',
          'Primary client contact details.',
          'person-outline',
          <>
            {renderInfoItem(
              'person-outline',
              'Contact Person',
              client.contact_person
            )}

            {renderInfoItem(
              'mail-outline',
              'Email Address',
              client.email
            )}

            {renderInfoItem(
              'call-outline',
              'Phone Number',
              client.phone_number
            )}

            {renderInfoItem(
              'call-outline',
              'Alternate Phone',
              client.alternate_phone
            )}
          </>
        )}

        {/* ADDRESS INFORMATION */}

        {renderSection(
          'Address Information',
          'Company registered location.',
          'location-outline',
          <>
            {renderInfoItem(
              'location-outline',
              'Address',
              client.address
            )}

            {renderInfoItem(
              'business-outline',
              'City',
              client.city
            )}

            {renderInfoItem(
              'map-outline',
              'State',
              client.state
            )}

            {renderInfoItem(
              'earth-outline',
              'Country',
              client.country
            )}

            {renderInfoItem(
              'mail-outline',
              'Postal Code',
              client.postal_code
            )}
          </>
        )}

        {/* ADDITIONAL INFORMATION */}

        {renderSection(
          'Additional Information',
          'Notes and record information.',
          'document-text-outline',
          <>
            {renderInfoItem(
              'person-circle-outline',
              'Created By',
              client.created_by_name
            )}

            {renderInfoItem(
              'calendar-outline',
              'Created At',
              formatDate(client.created_at)
            )}

            {renderInfoItem(
              'time-outline',
              'Last Updated',
              formatDate(client.updated_at)
            )}

            <View style={styles.notesContainer}>
              <Text style={styles.notesLabel}>
                Internal Notes
              </Text>

              <Text style={styles.notesValue}>
                {client.notes || 'No additional notes.'}
              </Text>
            </View>
          </>
        )}

        {/* PROJECT RELATIONSHIP PLACEHOLDER */}

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="folder-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>

            <View>
              <Text style={styles.sectionTitle}>
                Associated Projects
              </Text>

              <Text style={styles.sectionSubtitle}>
                Projects linked to this client.
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.projectPlaceholder}>
            <Ionicons
              name="folder-open-outline"
              size={29}
              color={COLORS.muted}
            />

            <Text style={styles.placeholderTitle}>
              Project integration pending
            </Text>

            <Text style={styles.placeholderSubtitle}>
              Associated projects will appear here after
              Project Management integration.
            </Text>
          </View>
        </View>

        {/* ACTIVITY HISTORY */}

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="time-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>

            <View>
              <Text style={styles.sectionTitle}>
                Activity History
              </Text>

              <Text style={styles.sectionSubtitle}>
                Track changes made to this client.
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {activities.length > 0 ? (
            activities.map((activity, index) => {
              const color = renderActivityColor(activity.action);

              return (
                <View
                  key={activity.id}
                  style={styles.activityItem}
                >
                  <View style={styles.timeline}>
                    <View
                      style={[
                        styles.activityIcon,
                        { backgroundColor: `${color}15` },
                      ]}
                    >
                      <Ionicons
                        name={renderActivityIcon(activity.action)}
                        size={19}
                        color={color}
                      />
                    </View>

                    {index !== activities.length - 1 && (
                      <View style={styles.timelineLine} />
                    )}
                  </View>

                  <View style={styles.activityContent}>
                    <Text style={styles.activityTitle}>
                      {activity.action}
                    </Text>

                    <Text style={styles.activityDescription}>
                      {activity.description}
                    </Text>

                    <Text style={styles.activityMeta}>
                      By {activity.performed_by_name} ·{' '}
                      {formatDate(activity.created_at)}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyActivity}>
              <Ionicons
                name="time-outline"
                size={30}
                color={COLORS.muted}
              />

              <Text style={styles.emptyActivityText}>
                No activity history available.
              </Text>
            </View>
          )}
        </View>

      </ScrollView>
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

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 25,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 12,
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 15,
  },

  backButton: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9,
  },

  backButtonText: {
    color: COLORS.white,
    fontWeight: '700',
  },

  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 22,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    flex: 1,
  },

  backIconButton: {
    width: 43,
    height: 43,
    backgroundColor: COLORS.white,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 9,
  },

  editButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  profileCard: {
    backgroundColor: COLORS.white,
    padding: 23,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 19,
  },

  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17,
  },

  companyAvatar: {
    width: 72,
    height: 72,
    backgroundColor: '#EFF6FF',
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileInfo: {
    flex: 1,
  },

  companyName: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.navy,
  },

  clientCode: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
    marginBottom: 9,
  },

  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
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

  profileDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },

  profileMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 35,
  },

  metaItem: {
    minWidth: 130,
  },

  metaLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },

  metaValue: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 5,
  },

  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    marginBottom: 19,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  sectionIcon: {
    width: 42,
    height: 42,
    backgroundColor: '#EFF6FF',
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },

  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 19,
  },

  infoIcon: {
    width: 37,
    height: 37,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    color: COLORS.muted,
    fontSize: 11,
    marginBottom: 5,
  },

  infoValue: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '600',
  },

  notesContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 15,
    marginTop: 3,
  },

  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
    marginBottom: 8,
  },

  notesValue: {
    fontSize: 13,
    color: COLORS.navy,
    lineHeight: 21,
  },

  projectPlaceholder: {
    alignItems: 'center',
    paddingVertical: 25,
  },

  placeholderTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
  },

  placeholderSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
    maxWidth: 350,
  },

  activityItem: {
    flexDirection: 'row',
    minHeight: 92,
  },

  timeline: {
    width: 43,
    alignItems: 'center',
  },

  activityIcon: {
    width: 35,
    height: 35,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.border,
    marginVertical: 5,
  },

  activityContent: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 20,
  },

  activityTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  activityDescription: {
    color: COLORS.text,
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  activityMeta: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 7,
  },

  emptyActivity: {
    alignItems: 'center',
    paddingVertical: 25,
  },

  emptyActivityText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 10,
  },
});