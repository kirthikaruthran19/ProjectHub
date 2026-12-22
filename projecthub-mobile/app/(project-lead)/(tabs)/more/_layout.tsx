import React from 'react';
import { Stack } from 'expo-router';

export default function ProjectLeadMoreLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#F5F8FF' },
      }}
    />
  );
}