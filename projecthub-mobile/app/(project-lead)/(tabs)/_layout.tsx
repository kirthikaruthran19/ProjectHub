import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PL } from '../../../components/project-lead/ProjectLeadUI';

const tabIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  dashboard: 'grid-outline',
  projects: 'briefcase-outline',
  teams: 'people-outline',
  tasks: 'checkbox-outline',
  more: 'apps-outline',
};

export default function ProjectLeadTabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: PL.blue,
        tabBarInactiveTintColor: '#8795AA',

        tabBarItemStyle: {
          flex: 1,
          minWidth: 0,
          paddingHorizontal: 0,
          justifyContent: 'center',
          alignItems: 'center',
        },

        tabBarLabelStyle: {
          fontSize: 10,
          lineHeight: 14,
          fontWeight: '700',
          marginTop: 3,
          textAlign: 'center',
          includeFontPadding: false,
        },

        tabBarStyle: {
          width: '100%',
          height: 66 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingHorizontal: 2,
          borderTopWidth: 1,
          borderTopColor: '#E7EDF6',
          backgroundColor: '#FFFFFF',
          elevation: 16,
          shadowColor: '#1B3765',
          shadowOpacity: 0.09,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -4 },
        },

        tabBarIcon: ({ focused }) => (
          <Ionicons
            name={tabIcons[route.name] ?? 'ellipse-outline'}
            size={22}
            color={focused ? PL.blue : '#94A1B5'}
          />
        ),
      })}
    >
      <Tabs.Screen name="dashboard" options={{ title: 'Home' }} />
      <Tabs.Screen name="projects" options={{ title: 'Projects' }} />
      <Tabs.Screen name="teams" options={{ title: 'Teams' }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />

      <Tabs.Screen name="project/[id]" options={{ href: null }} />
      <Tabs.Screen name="team/[id]" options={{ href: null }} />
      <Tabs.Screen name="task/[id]" options={{ href: null }} />
    </Tabs>
  );
}
