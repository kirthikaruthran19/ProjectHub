import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PM } from '../../../components/project-manager/ProjectManagerUI';

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  dashboard: 'grid-outline', projects: 'briefcase-outline',
  allocation: 'git-branch-outline', reports: 'bar-chart-outline', more: 'apps-outline',
};

export default function ProjectManagerTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={({ route }) => ({
      headerShown: false, tabBarActiveTintColor: PM.blue, tabBarInactiveTintColor: '#8795AA',
      tabBarHideOnKeyboard: true, tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 3 },
      tabBarStyle: { height: 64 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 6), backgroundColor: '#FFFFFF', borderTopColor: '#E7EDF6' },
      tabBarIcon: ({ color }) => <Ionicons name={icons[route.name] || 'ellipse-outline'} size={21} color="#356AE6" />,
    })}>
      <Tabs.Screen name="dashboard" options={{ title: 'Home' }} />
      <Tabs.Screen name="projects" options={{ title: 'Projects' }} />
      <Tabs.Screen name="allocation" options={{ title: 'Allocation' }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  );
}





