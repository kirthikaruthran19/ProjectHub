import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';

import {
  Slot,
  usePathname,
  useRouter,
} from 'expo-router';

import { Ionicons } from '@expo/vector-icons';

import NotificationBell from '../../components/notifications/NotificationBell';

// ==========================================================
// THEME
// ==========================================================

const C = {
  primary: '#4776E6',
  navy: '#172B4D',
  muted: '#8793A8',
  white: '#FFFFFF',
  border: '#E7ECF4',
  background: '#F3F6FC',
  lightBlue: '#EDF3FF',
};

// ==========================================================
// BOTTOM NAVIGATION ITEMS
// ==========================================================

const navigationItems = [
  {
    label: 'Dashboard',
    icon: 'grid-outline',
    activeIcon: 'grid',
    route: '/(admin)/dashboard',
    match: '/',
  },
  {
    label: 'Employees',
    icon: 'people-outline',
    activeIcon: 'people',
    route: '/(admin)/employees',
    match: '/employees',
  },
  {
    label: 'Clients',
    icon: 'business-outline',
    activeIcon: 'business',
    route: '/(admin)/clients',
    match: '/clients',
  },
  {
    label: 'Projects',
    icon: 'briefcase-outline',
    activeIcon: 'briefcase',
    route: '/(admin)/projects',
    match: '/projects',
  },
  {
    label: 'Settings',
    icon: 'settings-outline',
    activeIcon: 'settings',
    route: '/(admin)/settings',
    match: '/settings',
  },
];

// ==========================================================
// ADMIN LAYOUT
// ==========================================================

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();

  // ========================================================
  // DASHBOARD DETECTION
  // ========================================================

  const isDashboard =
    pathname === '/dashboard' ||
    pathname === '/(admin)/dashboard';

  // ========================================================
  // SCREEN TITLE
  // ========================================================

  const getScreenTitle = () => {

    if (isDashboard) {
      return 'Dashboard';
    }

    if (pathname.startsWith('/employees')) return 'Employees';
    if (pathname.startsWith('/clients')) return 'Clients';
    if (pathname.startsWith('/projects')) return 'Projects';
    if (pathname.startsWith('/departments')) return 'Departments';
    if (pathname.startsWith('/designations')) return 'Designations';
    if (pathname.startsWith('/teams')) return 'Teams';
    if (pathname.startsWith('/tasks')) return 'Tasks';
    if (pathname.startsWith('/workflows')) return 'Workflows';
    if (pathname.startsWith('/approvals')) return 'Approvals';
    if (pathname.startsWith('/submissions')) return 'Submissions';
    if (pathname.startsWith('/reports')) return 'Reports & Analytics';
    if (pathname.startsWith('/notifications')) return 'Notifications';
    if (pathname.startsWith('/settings')) return 'Settings';

    return 'Admin Workspace';
  };

  // ========================================================
  // NAVIGATION
  // ========================================================

  const handleNavigation = (route: string) => {
    router.navigate(route as any);
  };

  // ========================================================
  // ACTIVE NAVIGATION
  // ========================================================

  const isActive = (match: string) => {

    if (match === '/') {
      return isDashboard;
    }

    return (
      pathname === match ||
      pathname.startsWith(`${match}/`)
    );
  };

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <View style={styles.container}>

      {/* ================================================== */}
      {/* GLOBAL ADMIN HEADER                                */}
      {/* Hidden only on Admin Dashboard                     */}
      {/* ================================================== */}

      {!isDashboard && (
        <View style={styles.header}>

          {/* BRAND */}

          <View style={styles.headerLeft}>

            <View style={styles.logoContainer}>
              <Ionicons
                name="layers"
                size={21}
                color={C.white}
              />
            </View>

            <View style={styles.titleContainer}>

              <Text style={styles.brandTitle}>
                ProjectHub
              </Text>

              <Text style={styles.pageTitle}>
                {getScreenTitle()}
              </Text>

            </View>

          </View>

          {/* HEADER ACTIONS */}

          <View style={styles.headerActions}>

            <NotificationBell />

            <TouchableOpacity
              style={styles.profileButton}
              activeOpacity={0.75}
              onPress={() =>
                router.push('/(admin)/profile' as any)
              }
              accessibilityRole="button"
              accessibilityLabel="Admin settings"
            >

              <Ionicons
                name="person-outline"
                size={20}
                color={C.navy}
              />

            </TouchableOpacity>

          </View>

        </View>
      )}

      {/* ================================================== */}
      {/* PAGE CONTENT                                       */}
      {/* ================================================== */}

      <View style={styles.content}>
        <Slot />
      </View>

      {/* ================================================== */}
      {/* GLOBAL BOTTOM NAVIGATION                           */}
      {/* ================================================== */}

      <View style={styles.bottomNavigation}>

        {navigationItems.map(item => {

          const active = isActive(item.match);

          return (
            <TouchableOpacity
              key={item.label}
              style={styles.navItem}
              onPress={() => handleNavigation(item.route)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{
                selected: active,
              }}
            >

              {/* ICON */}

              <View
                style={[
                  styles.iconContainer,
                  active && styles.activeIconContainer,
                ]}
              >

                <Ionicons
                  name={
                    (active
                      ? item.activeIcon
                      : item.icon) as any
                  }
                  size={21}
                  color={
                    active
                      ? C.primary
                      : C.muted
                  }
                />

              </View>

              {/* LABEL */}

              <Text
                style={[
                  styles.navLabel,
                  active && styles.activeNavLabel,
                ]}
                numberOfLines={1}
              >
                {item.label}
              </Text>

              {/* ACTIVE INDICATOR */}

              {active && (
                <View style={styles.activeIndicator} />
              )}

            </TouchableOpacity>
          );

        })}

      </View>

    </View>
  );
}

// ==========================================================
// STYLES
// ==========================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: C.background,
    overflow: 'hidden',
  },

  // ========================================================
  // GLOBAL HEADER
  // ========================================================

  header: {
    minHeight: 68,
    width: '100%',
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 9,
    zIndex: 10,

    ...Platform.select({
      web: {
        boxShadow: '0px 2px 8px rgba(23, 43, 77, 0.04)',
      } as any,

      default: {
        elevation: 3,
      },
    }),
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },

  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  titleContainer: {
    justifyContent: 'center',
  },

  brandTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: C.navy,
    letterSpacing: 0.2,
  },

  pageTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: C.muted,
    marginTop: 2,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ========================================================
  // PAGE CONTENT
  // ========================================================

  content: {
    flex: 1,
    minHeight: 0,
  },

  // ========================================================
  // BOTTOM NAVIGATION
  // ========================================================

  bottomNavigation: {
    width: '100%',
    minHeight: 68,
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderTopColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 5,
    paddingTop: 5,
    paddingBottom: Platform.OS === 'ios' ? 18 : 7,
    elevation: 12,

    shadowColor: '#172B4D',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },

  navItem: {
    flex: 1,
    minWidth: 0,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    position: 'relative',
  },

  iconContainer: {
    width: 38,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeIconContainer: {
    backgroundColor: C.lightBlue,
  },

  navLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: C.muted,
  },

  activeNavLabel: {
    color: C.primary,
    fontWeight: '900',
  },

  activeIndicator: {
    position: 'absolute',
    bottom: -4,
    width: 17,
    height: 3,
    borderRadius: 5,
    backgroundColor: C.primary,
  },

});