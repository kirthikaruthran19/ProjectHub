import React from 'react';
import { Stack } from 'expo-router';

import { ToastProvider } from '../components/ToastProvider';

export default function RootLayout() {
  return (
    <ToastProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: {
            backgroundColor: '#080F25',
          },
        }}
      />
    </ToastProvider>
  );
}