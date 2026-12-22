import React, { useEffect, useState } from 'react';
import {
  Pressable,
  Text,
  View,
  StyleSheet,
} from 'react-native';

import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import {
  Page,
  PageHeader,
  Surface,
  PL,
} from '../../../../components/project-lead/ProjectLeadUI';

import { getProjectLeadUser } from '../../../../services/projectLeadService';

export default function ProjectLeadMore() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    let mounted = true;

    getProjectLeadUser()
      .then((data) => {
        if (mounted) setUser(data);
      })
      .catch((error) => {
        console.log('Project Lead profile loading error:', error);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const name =
    user?.full_name ||
    `${user?.first_name || ''} ${user?.last_name || ''}`.trim() ||
    user?.username ||
    'Project Lead';

  const navigateTo = (route: string) => {
    const routeMap: Record<string, string> = {
      '/submissions': '/(project-lead)/(tabs)/more/submissions',
      '/lead-reports': '/(project-lead)/(tabs)/more/lead-reports',
      '/workflows': '/(project-lead)/(tabs)/more/workflows',
      '/create-task': '/(project-lead)/(tabs)/more/create-task',
      '/notifications': '/(project-lead)/(tabs)/more/notifications',
      '/profile': '/(project-lead)/(tabs)/more/profile',
      '/projects': '/(project-lead)/(tabs)/projects',
      '/teams': '/(project-lead)/(tabs)/teams',
      '/tasks': '/(project-lead)/(tabs)/tasks',
    };
    const target = routeMap[route];
    if (!target) {
      console.warn('[Project Lead] Unknown More destination:', route);
      return;
    }
    console.log('[Project Lead] More menu navigation:', target);
    router.push({ pathname: target as any });
  };

  return (
    <Page>
      <PageHeader
        title="Workspace"
        subtitle="Tools and account settings for your role."
      />

      {/* PROFILE CARD */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {name
              .split(' ')
              .map((v: string) => v[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{name}</Text>

          <Text style={styles.role}>PROJECT LEAD</Text>

          <Text style={styles.email}>
            {user?.email || 'ProjectHub account'}
          </Text>
        </View>

        <Ionicons
          name="shield-checkmark"
          size={22}
          color="#BFD2FF"
        />
      </View>

      {/* PROJECT DELIVERY */}
      <Surface>
        <Text style={styles.groupTitle}>
          PROJECT DELIVERY
        </Text>

        <MenuItem
          icon="document-text-outline"
          title="Submission reviews"
          subtitle="Review, approve or request rework"
          onPress={() =>
            navigateTo('/submissions')
          }
        />

        <MenuItem
          icon="bar-chart-outline"
          title="Project reports"
          subtitle="Progress, delivery and workload insights"
          onPress={() =>
            navigateTo('/lead-reports')
          }
        />

        <MenuItem
          icon="git-network-outline"
          title="Workflow & stages"
          subtitle="Cross-team milestones and dependencies"
          onPress={() =>
            navigateTo('/workflows')
          }
        />

        <MenuItem
          icon="add-circle-outline"
          title="Create task"
          subtitle="Assign work within your projects"
          onPress={() =>
            navigateTo('/create-task')
          }
        />
      </Surface>


      {/* PROJECT & TEAM MANAGEMENT */}
      <Surface>
        <Text style={styles.groupTitle}>
          PROJECT & TEAM MANAGEMENT
        </Text>

        <MenuItem
          icon="briefcase-outline"
          title="My Projects"
          subtitle="View and monitor assigned projects"
          onPress={() => navigateTo('/projects')}
        />

        <MenuItem
          icon="people-outline"
          title="Team Directory"
          subtitle="View project teams and team members"
          onPress={() => navigateTo('/teams')}
        />
      </Surface>

      {/* TASK MANAGEMENT */}
      <Surface>
        <Text style={styles.groupTitle}>
          TASK MANAGEMENT
        </Text>

        <MenuItem
          icon="checkbox-outline"
          title="My Tasks"
          subtitle="Track assigned tasks and deadlines"
          onPress={() => navigateTo('/tasks')}
        />

        <MenuItem
          icon="add-circle-outline"
          title="Create New Task"
          subtitle="Create and assign project tasks"
          onPress={() => navigateTo('/create-task')}
        />
      </Surface>
      {/* ACCOUNT */}
      <Surface>
        <Text style={styles.groupTitle}>
          ACCOUNT
        </Text>

        <MenuItem
          icon="notifications-outline"
          title="Notifications"
          subtitle="Project and task updates"
          onPress={() =>
            navigateTo('/notifications')
          }
        />

        <MenuItem
          icon="person-circle-outline"
          title="My profile"
          subtitle="Account information"
          onPress={() =>
            navigateTo('/profile')
          }
        />
      </Surface>

      <Text style={styles.version}>
        PROJECTHUB Â· PROJECT LEAD WORKSPACE
      </Text>
    </Page>
  );
}

// MENU ITEM COMPONENT
function MenuItem({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.item}
    >
      <View style={styles.itemIcon}>
        <Ionicons
          name={icon}
          size={19}
          color={PL.blue}
        />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.itemTitle}>
          {title}
        </Text>

        <Text style={styles.itemSubtitle}>
          {subtitle}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={17}
        color="#9AA7BA"
      />
    </Pressable>
  );
}

// STYLES
const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: '#173A76',
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#4778E7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },

  name: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },

  role: {
    color: '#C7D7FF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginTop: 4,
  },

  email: {
    color: '#DCE6FF',
    fontSize: 10,
    marginTop: 4,
  },

  groupTitle: {
    color: PL.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 4,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F8',
  },

  itemIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: PL.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },

  itemTitle: {
    color: PL.navy,
    fontSize: 12,
    fontWeight: '900',
  },

  itemSubtitle: {
    color: PL.muted,
    fontSize: 10,
    marginTop: 3,
  },

  version: {
    textAlign: 'center',
    color: '#A0ABC0',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
});


