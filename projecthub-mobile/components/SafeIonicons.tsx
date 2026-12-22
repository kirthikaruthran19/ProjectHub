import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type SafeIoniconsProps = ComponentProps<typeof Ionicons>;

export default function SafeIonicons(props: SafeIoniconsProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Render the same output on the server and during the first browser render.
  // Ionicons is displayed after hydration to avoid font-related HTML mismatch.
  if (Platform.OS === 'web' && !isMounted) {
    return null;
  }

  return <Ionicons {...props} />;
}
