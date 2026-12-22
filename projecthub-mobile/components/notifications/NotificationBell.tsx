import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';

import { getUnreadNotificationCount } from '../../services/notificationService';

const COLORS = {
  blue: '#356AE6',
  navy: '#172B4D',
  white: '#FFFFFF',
  red: '#E34D59',
  border: '#E8EDF5',
  muted: '#8290A5',
};

interface NotificationBellProps {
  iconSize?: number;
  showCount?: boolean;
}

export default function NotificationBell({
  iconSize = 22,
  showCount = true,
}: NotificationBellProps) {
  const router = useRouter();

  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadUnreadCount = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getUnreadNotificationCount();

      setUnreadCount(response.unread_count);
    } catch (error) {
      console.error('Unable to load unread notification count:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh whenever the screen containing the bell receives focus.
  useFocusEffect(
    useCallback(() => {
      loadUnreadCount();
    }, [loadUnreadCount])
  );

  // Periodically refresh while the component is mounted.
  useEffect(() => {
    const interval = setInterval(() => {
      loadUnreadCount();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  const handlePress = () => {
    router.push('/(admin)/notifications');
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `${unreadCount} unread notifications`
          : 'Notifications'
      }
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
      ]}
    >
      {loading && unreadCount === 0 ? (
        <ActivityIndicator
          size="small"
          color={COLORS.blue}
        />
      ) : (
        <Ionicons
          name="notifications-outline"
          size={iconSize}
          color={COLORS.navy}
        />
      )}

      {showCount && unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  pressed: {
    opacity: 0.75,
  },

  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: COLORS.red,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },

  badgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
  },
});