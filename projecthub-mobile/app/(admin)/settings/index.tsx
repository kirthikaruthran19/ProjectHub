import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';

import { getAllSystemSettings } from '../../../services/systemSettingsService';
import { AllSystemSettings } from '../../../types/systemSettings';
import { useToast } from '../../../components/ToastProvider';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface SettingsCardProps {
  title: string;
  description: string;
  icon: IconName;
  color: string;
  background: string;
  route: string;
  status?: string;
  onPress: () => void;
}

const SettingsCard = ({
  title,
  description,
  icon,
  color,
  background,
  status,
  onPress,
}: SettingsCardProps) => {
  return (
    <TouchableOpacity
      style={styles.settingsCard}
      activeOpacity={0.75}
      onPress={onPress}
    >
      <View style={[styles.cardIcon, { backgroundColor: background }]}>
        <Ionicons name={icon} size={23} color={color} />
      </View>

      <View style={styles.cardContent}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle}>{title}</Text>

          {status ? (
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{status}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.cardDescription}>
          {description}
        </Text>

        <View style={styles.cardAction}>
          <Text style={styles.configureText}>Configure settings</Text>
          <Ionicons
            name="arrow-forward"
            size={15}
            color="#356AE6"
          />
        </View>
      </View>

      <Ionicons
        name="chevron-forward"
        size={19}
        color="#9AA7B8"
      />
    </TouchableOpacity>
  );
};

export default function AdminSettingsScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [settings, setSettings] =
    useState<AllSystemSettings | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSettings = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await getAllSystemSettings();
      setSettings(response);
    } catch (error) {
      showToast('Unable to load system settings.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const general = settings?.general;
  const security = settings?.security;
  const chat = settings?.chat;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#356AE6" />
        <Text style={styles.loadingText}>
          Loading system settings...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
       
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadSettings(true)}
            tintColor="#356AE6"
          />
        }
      >
        {/* PAGE INTRODUCTION */}

        <View style={styles.introSection}>
          <View style={styles.introIcon}>
            <Ionicons
              name="settings-outline"
              size={25}
              color="#356AE6"
            />
          </View>

          <View style={styles.introTextContainer}>
            <Text style={styles.pageTitle}>System Settings</Text>
            <Text style={styles.pageSubtitle}>
              Manage your organization preferences, security
              policies and communication settings.
            </Text>
          </View>
        </View>

        {/* ORGANIZATION OVERVIEW */}

        <View style={styles.overviewCard}>
          <View style={styles.overviewTop}>
            <View>
              <Text style={styles.overviewLabel}>
                ORGANIZATION
              </Text>

              <Text style={styles.organizationName}>
                {general?.company_name || 'ProjectHub'}
              </Text>

              <Text style={styles.applicationName}>
                {general?.application_name || 'ProjectHub Workspace'}
              </Text>
            </View>

            <View style={styles.organizationIcon}>
              <Ionicons
                name="business-outline"
                size={27}
                color="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.overviewDivider} />

          <View style={styles.overviewBottom}>
            <View style={styles.overviewInfo}>
              <Ionicons
                name="time-outline"
                size={16}
                color="#DCE8FF"
              />
              <Text style={styles.overviewInfoText}>
                {general?.timezone || 'Asia/Kolkata'}
              </Text>
            </View>

            <View
              style={[
                styles.maintenanceBadge,
                general?.maintenance_mode && styles.maintenanceActive,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  general?.maintenance_mode && styles.activeDot,
                ]}
              />

              <Text style={styles.maintenanceText}>
                {general?.maintenance_mode
                  ? 'Maintenance ON'
                  : 'System Active'}
              </Text>
            </View>
          </View>
        </View>

        {/* SETTINGS SECTIONS */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Configuration
          </Text>

          <Text style={styles.sectionSubtitle}>
            Manage your workspace
          </Text>
        </View>

        <View style={styles.settingsList}>
          <SettingsCard
            title="General Settings"
            description="Organization details, branding, timezone and application preferences."
            icon="business-outline"
            color="#356AE6"
            background="#EAF1FF"
            route="/(admin)/settings/general"
            onPress={() =>
              router.push('/(admin)/settings/general' as any)
            }
          />

          <SettingsCard
            title="Security Settings"
            description="Password policies, login attempts and session security."
            icon="shield-checkmark-outline"
            color="#159B78"
            background="#E7F8F2"
            route="/(admin)/settings/security"
            onPress={() =>
              router.push('/(admin)/settings/security' as any)
            }
          />
<SettingsCard
  title="Email Settings"
  description="Manage SMTP configuration, email delivery, test emails and delivery history."
  icon="mail-outline"
  color="#D97706"
  background="#FFF4E5"
  route="/(admin)/settings/email"
  status="Configure"
  onPress={() =>
    router.push('/(admin)/settings/email' as any)
  }
/>
          <SettingsCard
            title="Chat Settings"
            description="Manage individual chats, groups, attachments and messaging permissions."
            icon="chatbubbles-outline"
            color="#8B5CE5"
            background="#F1EAFF"
            route="/(admin)/settings/chat"
            status={
              chat?.chat_enabled ? 'Enabled' : 'Disabled'
            }
            onPress={() =>
              router.push('/(admin)/settings/chat' as any)
            }
          />
        </View>

        {/* ACTIVITY HISTORY */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Monitoring
          </Text>

          <Text style={styles.sectionSubtitle}>
            Track configuration changes
          </Text>
        </View>

        <TouchableOpacity
          style={styles.activityCard}
          activeOpacity={0.75}
          onPress={() =>
            router.push('/(admin)/settings/activity' as any)
          }
        >
          <View style={styles.activityIcon}>
            <Ionicons
              name="time-outline"
              size={23}
              color="#D97706"
            />
          </View>

          <View style={styles.activityContent}>
            <Text style={styles.activityTitle}>
              Settings Activity History
            </Text>

            <Text style={styles.activityDescription}>
              Review who changed system settings and when.
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={19}
            color="#9AA7B8"
          />
        </TouchableOpacity>

        {/* FOOTER */}

        <View style={styles.footer}>
          <Ionicons
            name="lock-closed-outline"
            size={14}
            color="#8794A8"
          />

          <Text style={styles.footerText}>
            System configuration is restricted to authorized administrators.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FE',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 35,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FE',
  },

  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },

  introSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  introIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#EAF1FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  introTextContainer: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172B4D',
  },

  pageSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#718096',
    marginTop: 4,
  },

  overviewCard: {
    backgroundColor: '#244E9B',
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
    shadowColor: '#244E9B',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },

  overviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  overviewLabel: {
    color: '#C7D9FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  organizationName: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    marginTop: 7,
  },

  applicationName: {
    color: '#DCE8FF',
    fontSize: 12,
    marginTop: 4,
  },

  organizationIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  overviewDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginVertical: 18,
  },

  overviewBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  overviewInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  overviewInfoText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },

  maintenanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 7,
  },

  maintenanceActive: {
    backgroundColor: 'rgba(255,190,70,0.2)',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#55E2A9',
  },

  activeDot: {
    backgroundColor: '#FFC45C',
  },

  maintenanceText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  sectionHeader: {
    marginBottom: 14,
  },

  sectionTitle: {
    color: '#172B4D',
    fontSize: 17,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: '#8A97AA',
    fontSize: 12,
    marginTop: 4,
  },

  settingsList: {
    gap: 12,
    marginBottom: 28,
  },

  settingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAF0F8',
    shadowColor: '#183153',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 2,
  },

  cardIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  cardContent: {
    flex: 1,
    marginRight: 8,
  },

  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },

  cardTitle: {
    color: '#1D3557',
    fontSize: 14,
    fontWeight: '800',
  },

  cardDescription: {
    color: '#8290A5',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
  },

  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
  },

  configureText: {
    color: '#356AE6',
    fontSize: 11,
    fontWeight: '700',
  },

  statusBadge: {
    backgroundColor: '#E5F8EF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },

  statusText: {
    color: '#16845D',
    fontSize: 9,
    fontWeight: '800',
  },

  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAF0F8',
  },

  activityIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#FFF4E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  activityContent: {
    flex: 1,
  },

  activityTitle: {
    color: '#1D3557',
    fontSize: 14,
    fontWeight: '800',
  },

  activityDescription: {
    color: '#8290A5',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 25,
    paddingHorizontal: 10,
  },

  footerText: {
    color: '#8794A8',
    fontSize: 10,
    textAlign: 'center',
    flexShrink: 1,
  },
});