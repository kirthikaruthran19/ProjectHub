import React, { useCallback, useEffect, useState } from 'react';

import {
  ScrollView,
  StatusBar,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { useFocusEffect, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { apiRequest } from '../../services/api';

// ==========================================================
// THEME
// ==========================================================

const C = {
  navy: '#172B4D',
  primary: '#4776E6',
  background: '#F3F6FC',
  white: '#FFFFFF',
  muted: '#8793A8',
  border: '#E7ECF4',
  green: '#16A37B',
  orange: '#E99A36',
  purple: '#8A69D8',
  red: '#D94B5B',
};

// ==========================================================
// DASHBOARD STATISTICS
// ==========================================================

const statistics = [
  {
    title: 'Total Employees',
    value: '—',
    change: '+12 this month',
    icon: 'people-outline',
    color: C.primary,
    background: '#EAF0FF',
  },
  {
    title: 'Active Projects',
    value: '—',
    change: 'From current records',
    icon: 'briefcase-outline',
    color: C.purple,
    background: '#F1ECFF',
  },
  {
    title: 'Completed Tasks',
    value: '—',
    change: '+18% this month',
    icon: 'checkmark-circle-outline',
    color: C.green,
    background: '#E5F7EF',
  },
  {
    title: 'Pending Approvals',
    value: '—',
    change: 'From current records',
    icon: 'time-outline',
    color: C.orange,
    background: '#FFF3E3',
  },
];

// ==========================================================
// RECENT ACTIVITIES
// ==========================================================

const activities = [
  {
    title: 'New employee account created',
    description: 'Employee management',
    time: 'Today',
    icon: 'person-add-outline',
    color: C.primary,
  },
  {
    title: 'Project status updated',
    description: 'Project management',
    time: '2 hours ago',
    icon: 'briefcase-outline',
    color: C.purple,
  },
  {
    title: 'Task approval requested',
    description: 'Approval management',
    time: '4 hours ago',
    icon: 'document-text-outline',
    color: C.orange,
  },
];

// ==========================================================
// DESKTOP SIDEBAR NAVIGATION
// ==========================================================

const navigation = [
  {
    label: 'Dashboard',
    icon: 'grid-outline',
    route: '/(admin)/dashboard',
  },
  {
    label: 'Employees',
    icon: 'people-outline',
    route: '/(admin)/employees',
  },
  {
    label: 'Departments',
    icon: 'business-outline',
    route: '/(admin)/departments',
  },
  {
    label: 'Designations',
    icon: 'ribbon-outline',
    route: '/(admin)/designations',
  },
  {
    label: 'Teams',
    icon: 'people-circle-outline',
    route: '/(admin)/teams',
  },
  {
    label: 'Projects',
    icon: 'briefcase-outline',
    route: '/(admin)/projects',
  },
  {
    label: 'Clients',
    icon: 'person-outline',
    route: '/(admin)/clients',
  },
  {
    label: 'Tasks',
    icon: 'checkbox-outline',
    route: '/(admin)/tasks',
  },
  {
    label: 'Workflow',
    icon: 'git-branch-outline',
    route: '/(admin)/workflow',
  },
  {
    label: 'Submissions',
    icon: 'document-text-outline',
    route: '/(admin)/submissions',
  },
  {
    label: 'Approvals',
    icon: 'checkmark-done-outline',
    route: '/(admin)/approvals',
  },
  {
    label: 'Reports',
    icon: 'bar-chart-outline',
    route: '/(admin)/reports',
  },
  {
    label: 'Chat Management',
    icon: 'chatbubbles-outline',
    route: '/(admin)/chat',
  },
  {
    label: 'Notifications',
    icon: 'notifications-outline',
    route: '/(admin)/notifications',
  },
  {
    label: 'Settings',
    icon: 'settings-outline',
    route: '/(admin)/settings',
  },
];

// ==========================================================
// MANAGEMENT MODULES
// ==========================================================

const managementGroups = [
  {
    title: 'Organization Management',
    subtitle: 'Manage your people and organization structure',
    icon: 'business-outline',
    color: C.primary,
    background: '#EAF0FF',

    items: [
      {
        label: 'Departments',
        icon: 'business-outline',
        route: '/(admin)/departments',
      },
      {
        label: 'Designations',
        icon: 'ribbon-outline',
        route: '/(admin)/designations',
      },
      {
        label: 'Teams',
        icon: 'people-circle-outline',
        route: '/(admin)/teams',
      },
      {
        label: 'Employees',
        icon: 'people-outline',
        route: '/(admin)/employees',
      },
    ],
  },

  {
    title: 'Project Management',
    subtitle: 'Organize clients, projects and delivery',
    icon: 'briefcase-outline',
    color: C.purple,
    background: '#F1ECFF',

    items: [
      {
        label: 'Clients',
        icon: 'person-outline',
        route: '/(admin)/clients',
      },
      {
        label: 'Projects',
        icon: 'briefcase-outline',
        route: '/(admin)/projects',
      },
      {
        label: 'Tasks',
        icon: 'checkbox-outline',
        route: '/(admin)/tasks',
      },
      {
        label: 'Workflow',
        icon: 'git-branch-outline',
        route: '/(admin)/workflow',
      },
      {
        label: 'Submissions',
        icon: 'document-text-outline',
        route: '/(admin)/submissions',
      },
    ],
  },

  {
    title: 'Communication Management',
    subtitle: 'Connect with employees and manage conversations',
    icon: 'chatbubbles-outline',
    color: C.primary,
    background: '#EAF0FF',

    items: [
      {
        label: 'Chat Management',
        icon: 'chatbubbles-outline',
        route: '/(admin)/chat',
      },
    ],
  },

  {
    title: 'Monitoring & Administration',
    subtitle: 'Review activity and manage administration',
    icon: 'shield-checkmark-outline',
    color: C.green,
    background: '#E5F7EF',

    items: [
      {
        label: 'Approvals',
        icon: 'checkmark-done-outline',
        route: '/(admin)/approvals',
      },
      {
        label: 'Reports',
        icon: 'bar-chart-outline',
        route: '/(admin)/reports',
      },
      {
        label: 'Notifications',
        icon: 'notifications-outline',
        route: '/(admin)/notifications',
      },
      {
        label: 'Settings',
        icon: 'settings-outline',
        route: '/(admin)/settings',
      },
    ],
  },
];


// ==========================================================
// DASHBOARD API HELPERS
// ==========================================================

type DashboardRecord = Record<string, any>;

const getRecords = (response: any): DashboardRecord[] => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const getTotal = (response: any): number => {
  if (typeof response?.count === 'number') return response.count;
  if (typeof response?.total === 'number') return response.total;
  if (typeof response?.total_count === 'number') return response.total_count;
  return getRecords(response).length;
};

const normalizedStatus = (record: DashboardRecord) =>
  String(record?.status ?? record?.approval_status ?? '').trim().toUpperCase();

// ==========================================================
// ADMIN DASHBOARD
// ==========================================================

export default function AdminDashboard() {
  const router = useRouter();

  const [adminProfile, setAdminProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const loadAdminProfile = useCallback(async () => {
    try {
      const response = await apiRequest<any>('/auth/profile/', 'GET');
      const profile = response?.profile || response?.data?.profile || response?.data || response;
      setAdminProfile(profile || null);

      const cached = {
        ...(profile || {}),
        full_name: `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim(),
        profile_image_url: profile?.profile_image || null,
        avatar_url: profile?.profile_image || null,
      };

      if (Platform.OS === 'web' && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('projecthub_user', JSON.stringify(cached));
      } else if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync('projecthub_user', JSON.stringify(cached));
      }
    } catch (error) {
      // Keep the cached profile visible if the profile endpoint is temporarily unavailable.
      try {
        let cached: any = null;
        if (Platform.OS === 'web' && typeof sessionStorage !== 'undefined') {
          const raw = sessionStorage.getItem('projecthub_user');
          cached = raw ? JSON.parse(raw) : null;
        } else if (Platform.OS !== 'web') {
          const raw = await SecureStore.getItemAsync('projecthub_user');
          cached = raw ? JSON.parse(raw) : null;
        }
        if (cached) setAdminProfile(cached);
      } catch {
        // Ignore invalid cached profile data.
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAdminProfile();
    }, [loadAdminProfile])
  );

  const adminDisplayName =
    `${adminProfile?.first_name || ''} ${adminProfile?.last_name || ''}`.trim() ||
    adminProfile?.full_name ||
    adminProfile?.username ||
    'Administrator';

  const adminRole =
    adminProfile?.role === 'ADMIN' ? 'Super Admin' :
    adminProfile?.role === 'PROJECT_MANAGER' ? 'Project Lead' :
    adminProfile?.role === 'TEAM_LEAD' ? 'Team Lead' :
    adminProfile?.role || 'Administrator';

  const adminInitial =
    (adminProfile?.first_name || adminProfile?.full_name || adminProfile?.username || 'A')
      .trim().charAt(0).toUpperCase();

  const adminAvatarUrl =
    adminProfile?.profile_image_url ||
    adminProfile?.profile_image ||
    adminProfile?.avatar_url ||
    undefined;

  const { width } = useWindowDimensions();

  const isDesktop = width >= 900;

  const [activeMenu, setActiveMenu] = useState('Dashboard');

  const [overview, setOverview] = useState({
    totalEmployees: '—',
    activeProjects: '—',
    completedTasks: '—',
    pendingApprovals: '—',
  });
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  const loadOrganizationOverview = async () => {
    setOverviewLoading(true);
    setOverviewError('');

    const requests = await Promise.allSettled([
      apiRequest<any>('/employees/', 'GET'),
      apiRequest<any>('/projects/', 'GET'),
      apiRequest<any>('/tasks/', 'GET'),
      apiRequest<any>('/workflows/approvals/', 'GET'),
    ]);

    const [employeesResult, projectsResult, tasksResult, approvalsResult] = requests;

    const nextOverview = {
      totalEmployees:
        employeesResult.status === 'fulfilled'
          ? String(getTotal(employeesResult.value))
          : '—',
      activeProjects:
        projectsResult.status === 'fulfilled'
          ? String(
              getRecords(projectsResult.value).filter((item) =>
                ['ACTIVE', 'IN_PROGRESS'].includes(normalizedStatus(item))
              ).length
            )
          : '—',
      completedTasks:
        tasksResult.status === 'fulfilled'
          ? String(
              getRecords(tasksResult.value).filter((item) =>
                ['COMPLETED', 'DONE'].includes(normalizedStatus(item))
              ).length
            )
          : '—',
      pendingApprovals:
        approvalsResult.status === 'fulfilled'
          ? String(
              getRecords(approvalsResult.value).filter((item) =>
                ['PENDING', 'SUBMITTED', 'REQUESTED', 'UNDER_REVIEW'].includes(
                  normalizedStatus(item)
                )
              ).length
            )
          : '—',
    };

    setOverview(nextOverview);

    if (requests.every((result) => result.status === 'rejected')) {
      setOverviewError('Unable to load organization statistics. Check your API connection and permissions.');
    } else if (requests.some((result) => result.status === 'rejected')) {
      setOverviewError('Some statistics could not be loaded. Please check the related API endpoints.');
    }

    setOverviewLoading(false);
  };

  useEffect(() => {
    loadOrganizationOverview();
  }, []);

  const liveStatistics = statistics.map((item) => ({
    ...item,
    value:
      item.title === 'Total Employees'
        ? overview.totalEmployees
        : item.title === 'Active Projects'
          ? overview.activeProjects
          : item.title === 'Completed Tasks'
            ? overview.completedTasks
            : overview.pendingApprovals,
    change: overviewLoading
      ? 'Loading live data…'
      : item.title === 'Total Employees'
        ? 'Registered employee records'
        : item.title === 'Active Projects'
          ? 'Currently active projects'
          : item.title === 'Completed Tasks'
            ? 'Completed task records'
            : 'Awaiting approval action',
  }));

  const handleNavigation = (item: typeof navigation[number]) => {
    setActiveMenu(item.label);

    if (item.label === 'Dashboard') return;

    router.push(item.route as any);
  };

  const handleLogout = () => {
    router.replace('/(auth)/login' as any);
  };

  // ========================================================
  // DESKTOP SIDEBAR
  // ========================================================

  const Sidebar = () => (
    <View style={styles.sidebar}>

      <View style={styles.brand}>

        <LinearGradient
          colors={['#5688F2', '#315BCB']}
          style={styles.logo}
        >
          <Text style={styles.logoText}>P</Text>
        </LinearGradient>

        <View>
          <Text style={styles.brandName}>
            PROJECT<Text style={{ color: C.primary }}>HUB</Text>
          </Text>

          <Text style={styles.brandCaption}>
            ADMIN WORKSPACE
          </Text>
        </View>

      </View>

      <Text style={styles.menuHeading}>
        MAIN MENU
      </Text>

      <ScrollView showsVerticalScrollIndicator={false}>

        {navigation.map(item => {
          const active = activeMenu === item.label;

          return (
            <TouchableOpacity
              key={item.label}
              onPress={() => handleNavigation(item)}
              style={[
                styles.menuItem,
                active && styles.menuItemActive,
              ]}
            >

              <Ionicons
                name={item.icon as any}
                size={19}
                color={active ? C.primary : C.muted}
              />

              <Text
                style={[
                  styles.menuText,
                  active && styles.menuTextActive,
                ]}
              >
                {item.label}
              </Text>

            </TouchableOpacity>
          );
        })}

      </ScrollView>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Ionicons
          name="log-out-outline"
          size={20}
          color={C.red}
        />

        <Text style={styles.logoutText}>
          Sign Out
        </Text>
      </TouchableOpacity>

    </View>
  );

  // ========================================================
  // MAIN SCREEN
  // ========================================================

  return (
    <View style={styles.root}>

      <StatusBar barStyle="dark-content" />

      {isDesktop && <Sidebar />}

      <View style={styles.main}>

        {/* HEADER */}

        <View style={styles.header}>

          <View>
            <Text style={styles.headerTitle}>
              Admin Dashboard
            </Text>

            <Text style={styles.headerSubtitle}>
              Organization overview and management
            </Text>
          </View>

          <View style={styles.headerActions}>

            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() =>
                router.push('/(admin)/notifications' as any)
              }
            >
              <Ionicons
                name="notifications-outline"
                size={21}
                color={C.navy}
              />

              <View style={styles.notificationBadge} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profile}
              activeOpacity={0.75}
              onPress={() => router.push('/(admin)/profile' as any)}
              accessibilityRole="button"
              accessibilityLabel="View and edit admin profile"
            >
              <View style={styles.avatarFrame}>
                {adminAvatarUrl ? (
                  <Image
                    source={{ uri: adminAvatarUrl }}
                    style={styles.avatarImage}
                    resizeMode="cover"
                    onError={() =>
                      setAdminProfile((previous: any) => previous ? {
                        ...previous,
                        profile_image: undefined,
                        profile_image_url: undefined,
                        avatar_url: undefined,
                      } : previous)
                    }
                  />
                ) : (
                  <LinearGradient
                    colors={['#5688F2', '#315BCB']}
                    style={styles.avatar}
                  >
                    <Text style={styles.avatarText}>{adminInitial}</Text>
                  </LinearGradient>
                )}
              </View>

              <View style={styles.profileDetails}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {profileLoading ? 'Loading…' : adminDisplayName}
                </Text>
                <Text style={styles.profileRole} numberOfLines={1}>
                  {adminRole}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={17} color={C.muted} />
            </TouchableOpacity>

          </View>

        </View>

        {/* DASHBOARD CONTENT */}

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >

          {/* WELCOME */}

          <LinearGradient
            colors={['#244A94', '#4776E6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.welcomeCard}
          >

            <View style={styles.welcomeContent}>

              <Text style={styles.welcomeEyebrow}>
                ADMINISTRATOR WORKSPACE
              </Text>

              <Text style={styles.welcomeTitle}>
                Welcome Back, Admin!
              </Text>

              <Text style={styles.welcomeDescription}>
                Manage your organization, monitor projects and
                keep your teams moving forward.
              </Text>

            </View>

            <Ionicons
              name="analytics-outline"
              size={76}
              color="rgba(255,255,255,0.20)"
            />

          </LinearGradient>

          {/* STATISTICS */}

          <View style={styles.sectionHeader}>

            <View>
              <Text style={styles.sectionTitle}>
                Organization Overview
              </Text>

              <Text style={styles.sectionSubtitle}>
                Key performance indicators
              </Text>
            </View>

            <TouchableOpacity style={styles.filterButton} onPress={loadOrganizationOverview} disabled={overviewLoading}>
              <Ionicons
                name="calendar-outline"
                size={15}
                color={C.primary}
              />

              <Text style={styles.filterText}>
                {overviewLoading ? 'Refreshing…' : 'Refresh'}
              </Text>
            </TouchableOpacity>

          </View>

          <View style={styles.statsGrid}>

            {liveStatistics.map(item => (
              <View
                key={item.title}
                style={styles.statCard}
              >

                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: item.background },
                  ]}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={22}
                    color={item.color}
                  />
                </View>

                <Text style={styles.statTitle}>
                  {item.title}
                </Text>

                <Text style={styles.statValue}>
                  {item.value}
                </Text>

                <Text
                  style={[
                    styles.statChange,
                    { color: item.color },
                  ]}
                >
                  {item.change}
                </Text>

              </View>
            ))}

          </View>

          {!!overviewError && (
            <Text style={styles.overviewError}>
              {overviewError}
            </Text>
          )}

          {/* QUICK ACTIONS */}

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Quick Actions
              </Text>

              <Text style={styles.sectionSubtitle}>
                Frequently used management tools
              </Text>
            </View>
          </View>

          <View style={styles.quickGrid}>

            {[
              {
                label: 'Add Employee',
                icon: 'person-add-outline',
                color: C.primary,
                route: '/(admin)/employees',
              },
              {
                label: 'Create Project',
                icon: 'add-circle-outline',
                color: C.purple,
                route: '/(admin)/projects',
              },
              {
                label: 'Create Team',
                icon: 'people-outline',
                color: C.green,
                route: '/(admin)/teams',
              },
              {
                label: 'View Reports',
                icon: 'analytics-outline',
                color: C.orange,
                route: '/(admin)/reports',
              },
            ].map(action => (
              <TouchableOpacity
                key={action.label}
                style={styles.quickCard}
                onPress={() => router.push(action.route as any)}
                activeOpacity={0.75}
              >

                <View style={styles.quickIcon}>
                  <Ionicons
                    name={action.icon as any}
                    size={23}
                    color={action.color}
                  />
                </View>

                <Text style={styles.quickText}>
                  {action.label}
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={C.muted}
                />

              </TouchableOpacity>
            ))}

          </View>

          {/* MANAGEMENT MODULES */}

          <View style={styles.sectionHeader}>

            <View>
              <Text style={styles.sectionTitle}>
                Management Modules
              </Text>

              <Text style={styles.sectionSubtitle}>
                Access all organization management tools
              </Text>
            </View>

          </View>

          {managementGroups.map(group => (

            <View
              key={group.title}
              style={styles.managementGroup}
            >

              {/* GROUP HEADER */}

              <View style={styles.managementGroupHeader}>

                <View
                  style={[
                    styles.managementGroupIcon,
                    { backgroundColor: group.background },
                  ]}
                >
                  <Ionicons
                    name={group.icon as any}
                    size={20}
                    color={group.color}
                  />
                </View>

                <View style={styles.managementGroupHeading}>

                  <Text style={styles.managementGroupTitle}>
                    {group.title}
                  </Text>

                  <Text style={styles.managementGroupSubtitle}>
                    {group.subtitle}
                  </Text>

                </View>

              </View>

              {/* MODULE CARDS */}

              <View style={styles.managementGrid}>

                {group.items.map(item => (

                  <TouchableOpacity
                    key={item.label}
                    style={styles.managementCard}
                    activeOpacity={0.75}
                    onPress={() => router.push(item.route as any)}
                  >

                    <View style={styles.managementCardIcon}>
                      <Ionicons
                        name={item.icon as any}
                        size={21}
                        color={group.color}
                      />
                    </View>

                    <Text
                      style={styles.managementCardLabel}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>

                    <Ionicons
                      name="arrow-forward"
                      size={15}
                      color={C.muted}
                    />

                  </TouchableOpacity>

                ))}

              </View>

            </View>

          ))}

          {/* RECENT ACTIVITIES */}

          <View style={styles.sectionHeader}>

            <View>
              <Text style={styles.sectionTitle}>
                Recent Activities
              </Text>

              <Text style={styles.sectionSubtitle}>
                Latest organization updates
              </Text>
            </View>

            <TouchableOpacity
              onPress={() =>
                router.push('/(admin)/reports' as any)
              }
            >
              <Text style={styles.viewAll}>
                View All
              </Text>
            </TouchableOpacity>

          </View>

          <View style={styles.activityCard}>

            {activities.map((activity, index) => (

              <View
                key={activity.title}
                style={[
                  styles.activityItem,
                  index === activities.length - 1 &&
                    styles.activityLast,
                ]}
              >

                <View style={styles.activityIcon}>
                  <Ionicons
                    name={activity.icon as any}
                    size={20}
                    color={activity.color}
                  />
                </View>

                <View style={styles.activityContent}>

                  <Text style={styles.activityTitle}>
                    {activity.title}
                  </Text>

                  <Text style={styles.activityDescription}>
                    {activity.description}
                  </Text>

                </View>

                <Text style={styles.activityTime}>
                  {activity.time}
                </Text>

              </View>

            ))}

          </View>

          <Text style={styles.footer}>
            PROJECTHUB · ADMIN WORKSPACE · VERSION 1.0
          </Text>

        </ScrollView>

      </View>

      {/* FLOATING CHAT BUTTON */}
      <TouchableOpacity
        style={styles.floatingChatButton}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Open Chat Management"
        onPress={() => router.push('/(admin)/chat' as any)}
      >
        <LinearGradient
          colors={['#5688F2', '#315BCB']}
          style={styles.floatingChatGradient}
        >
          <Ionicons
            name="chatbubbles"
            size={27}
            color="#FFFFFF"
          />
        </LinearGradient>
      </TouchableOpacity>

    </View>
  );
}

// ==========================================================
// STYLES
// ==========================================================

const styles = StyleSheet.create({
  avatarFrame: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EDF3FF',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 21,
  },

  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: C.background,
  },

  sidebar: {
    width: 245,
    backgroundColor: C.white,
    paddingHorizontal: 17,
    paddingTop: 25,
    paddingBottom: 18,
    borderRightWidth: 1,
    borderRightColor: C.border,
  },

  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 5,
    marginBottom: 38,
  },

  logo: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: C.white,
    fontSize: 29,
    fontWeight: '900',
  },

  brandName: {
    color: C.navy,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  brandCaption: {
    color: C.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 4,
  },

  menuHeading: {
    color: C.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 14,
    marginLeft: 10,
  },

  menuItem: {
    height: 45,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 5,
  },

  menuItemActive: {
    backgroundColor: '#EDF3FF',
  },

  menuText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },

  menuTextActive: {
    color: C.primary,
    fontWeight: '900',
  },

  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 12,
  },

  logoutText: {
    color: C.red,
    fontWeight: '800',
    fontSize: 12,
  },

  main: {
    flex: 1,
    minWidth: 0,
  },

  header: {
    minHeight: 83,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingHorizontal: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  headerTitle: {
    color: C.navy,
    fontSize: 20,
    fontWeight: '900',
  },

  headerSubtitle: {
    color: C.muted,
    fontSize: 10,
    marginTop: 5,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17,
  },

  overviewError: {
    color: C.red,
    fontSize: 12,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 4,
  },

  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3F6FC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  notificationBadge: {
    position: 'absolute',
    width: 7,
    height: 7,
    backgroundColor: C.red,
    borderRadius: 5,
    top: 8,
    right: 9,
  },

  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  avatar: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: C.white,
    fontSize: 16,
    fontWeight: '900',
  },

  profileDetails: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },

  profileName: {
    color: C.navy,
    fontSize: 11,
    fontWeight: '900',
  },

  profileRole: {
    color: C.muted,
    fontSize: 9,
  },

  content: {
    flex: 1,
  },

  contentContainer: {
    padding: 25,
    paddingBottom: 40,
    maxWidth: 1250,
    width: '100%',
    alignSelf: 'center',
  },

  welcomeCard: {
    minHeight: 175,
    borderRadius: 19,
    padding: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    marginBottom: 30,
  },

  welcomeContent: {
    flex: 1,
    maxWidth: 580,
  },

  welcomeEyebrow: {
    color: '#C8D8FF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.8,
  },

  welcomeTitle: {
    color: C.white,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 12,
  },

  welcomeDescription: {
    color: '#DFE9FF',
    fontSize: 11,
    lineHeight: 19,
    marginTop: 10,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 17,
    marginTop: 5,
  },

  sectionTitle: {
    color: C.navy,
    fontSize: 16,
    fontWeight: '900',
  },

  sectionSubtitle: {
    color: C.muted,
    fontSize: 10,
    marginTop: 5,
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.white,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.border,
  },

  filterText: {
    color: C.primary,
    fontSize: 10,
    fontWeight: '800',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 30,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 145,
    backgroundColor: C.white,
    padding: 17,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: C.border,
  },

  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  statTitle: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
  },

  statValue: {
    color: C.navy,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 8,
  },

  statChange: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: 8,
  },

  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 30,
  },

  quickCard: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 145,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  quickIcon: {
    width: 35,
    height: 35,
    backgroundColor: '#F2F5FB',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quickText: {
    flex: 1,
    minWidth: 0,
    color: C.navy,
    fontSize: 10,
    fontWeight: '800',
  },

  // MANAGEMENT MODULES

  managementGroup: {
    backgroundColor: C.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 16,
  },

  managementGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 15,
  },

  managementGroupIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  managementGroupHeading: {
    flex: 1,
  },

  managementGroupTitle: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '900',
  },

  managementGroupSubtitle: {
    color: C.muted,
    fontSize: 9,
    marginTop: 4,
  },

  managementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  managementCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 125,
    minHeight: 58,
    backgroundColor: '#F8FAFE',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  managementCardIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  managementCardLabel: {
    flex: 1,
    color: C.navy,
    fontSize: 10,
    fontWeight: '800',
  },

  // RECENT ACTIVITIES

  activityCard: {
    backgroundColor: C.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 17,
  },

  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F7',
  },

  activityLast: {
    borderBottomWidth: 0,
  },

  activityIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#F2F5FB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  activityContent: {
    flex: 1,
  },

  activityTitle: {
    color: C.navy,
    fontSize: 11,
    fontWeight: '800',
  },

  activityDescription: {
    color: C.muted,
    fontSize: 9,
    marginTop: 5,
  },

  activityTime: {
    color: C.muted,
    fontSize: 9,
  },

  viewAll: {
    color: C.primary,
    fontSize: 10,
    fontWeight: '900',
  },

  floatingChatButton: {
    position: 'absolute',
    right: 25,
    bottom: 25,
    width: 62,
    height: 62,
    borderRadius: 31,
    elevation: 9,
    shadowColor: '#315BCB',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 9,
    zIndex: 100,
  },

  floatingChatGradient: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },

  footer: {
    color: '#AAB4C4',
    textAlign: 'center',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 30,
  },

});