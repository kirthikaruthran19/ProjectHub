import React, { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';

import { useToast } from '../../../components/ToastProvider';

import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../../services/notificationService';

import type {
  Notification,
  NotificationType,
} from '../../../types/notification';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type FilterType = 'ALL' | 'UNREAD' | 'READ';

// --------------------------------------------------
// COLORS
// --------------------------------------------------

const COLORS = {
  background: '#F4F7FC',
  white: '#FFFFFF',
  navy: '#172B4D',
  muted: '#8290A5',
  blue: '#356AE6',
  border: '#E8EDF5',
  green: '#16845B',
  orange: '#C77A17',
  red: '#D94A59',
  lightBlue: '#EDF3FF',
};

// --------------------------------------------------
// NOTIFICATION CONFIGURATION
// --------------------------------------------------

const typeConfig: Record<
  NotificationType,
  {
    label: string;
    color: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  INFO: {
    label: 'Information',
    color: COLORS.blue,
    icon: 'information-circle-outline',
  },
  SUCCESS: {
    label: 'Success',
    color: COLORS.green,
    icon: 'checkmark-circle-outline',
  },
  WARNING: {
    label: 'Warning',
    color: COLORS.orange,
    icon: 'alert-circle-outline',
  },
  URGENT: {
    label: 'Urgent',
    color: COLORS.red,
    icon: 'alert-outline',
  },
};

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function NotificationCenterScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const { width } = useWindowDimensions();
  const isWideScreen = width >= 700;

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [filter, setFilter] = useState<FilterType>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // --------------------------------------------------
  // LOAD NOTIFICATIONS
  // --------------------------------------------------

  const loadNotifications = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const [notificationResponse, countResponse] =
          await Promise.all([
            getNotifications(),
            getUnreadNotificationCount(),
          ]);

        setNotifications(notificationResponse.results);
        setUnreadCount(countResponse.unread_count);
      } catch {
        showToast('Unable to load notifications.', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  // --------------------------------------------------
  // REFRESH WHEN SCREEN OPENS
  // --------------------------------------------------

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  // --------------------------------------------------
  // FILTER NOTIFICATIONS
  // --------------------------------------------------

  const filteredNotifications = notifications.filter((item) => {
    if (filter === 'UNREAD') return !item.is_read;
    if (filter === 'READ') return item.is_read;
    return true;
  });

  const readCount = notifications.filter((item) => item.is_read).length;

  // --------------------------------------------------
  // MARK SINGLE NOTIFICATION AS READ
  // --------------------------------------------------

  const handleMarkRead = async (item: Notification) => {
    if (item.is_read || processingId !== null) {
      return false;
    }

    try {
      setProcessingId(item.id);

      await markNotificationAsRead(item.id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === item.id
            ? { ...notification, is_read: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));

      return true;
    } catch {
      showToast('Unable to update notification.', 'error');
      return false;
    } finally {
      setProcessingId(null);
    }
  };

  // --------------------------------------------------
  // MARK ALL AS READ
  // --------------------------------------------------

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    try {
      setMarkingAll(true);

      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);

      showToast('All notifications marked as read.', 'success');
    } catch {
      showToast('Unable to update notifications.', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  // --------------------------------------------------
  // OPEN NOTIFICATION
  // --------------------------------------------------

  const handleNotificationPress = async (item: Notification) => {
    if (!item.is_read) {
      const success = await handleMarkRead(item);

      if (!success) return;
    }

    if (!item.related_url) return;

    const isInternalRoute =
      item.related_url.startsWith('/') &&
      !item.related_url.startsWith('//') &&
      !item.related_url.includes('://');

    if (isInternalRoute) {
      router.push(item.related_url as never);
    } else {
      showToast('Unsupported notification navigation link.', 'error');
    }
  };

  // --------------------------------------------------
  // FORMAT DATE
  // --------------------------------------------------

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Unknown date';
    }

    return date.toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // --------------------------------------------------
  // FILTER BUTTON
  // --------------------------------------------------

  const renderFilter = (
    value: FilterType,
    label: string,
    count: number
  ) => {
    const active = filter === value;

    return (
      <Pressable
        key={value}
        onPress={() => setFilter(value)}
        style={[
          styles.filterButton,
          active && styles.activeFilter,
        ]}
      >
        <Text
          style={[
            styles.filterText,
            active && styles.activeFilterText,
          ]}
        >
          {label}
        </Text>

        <View
          style={[
            styles.filterCount,
            active && styles.activeFilterCount,
          ]}
        >
          <Text
            style={[
              styles.filterCountText,
              active && styles.activeFilterCountText,
            ]}
          >
            {count}
          </Text>
        </View>
      </Pressable>
    );
  };

  // --------------------------------------------------
  // NOTIFICATION CARD
  // --------------------------------------------------

  const renderNotification = (item: Notification) => {
    const config = typeConfig[item.notification_type];

    return (
      <Pressable
        key={item.id}
        onPress={() => handleNotificationPress(item)}
        style={[
          styles.notificationCard,
          !item.is_read && styles.unreadCard,
        ]}
      >
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: `${config.color}15` },
          ]}
        >
          <Ionicons
            name={config.icon}
            size={23}
            color={config.color}
          />
        </View>

        <View style={styles.notificationContent}>
          <View style={styles.titleRow}>
            <Text
              style={styles.notificationTitle}
              numberOfLines={2}
            >
              {item.title}
            </Text>

            {!item.is_read && <View style={styles.unreadDot} />}
          </View>

          <Text style={styles.message}>
            {item.message}
          </Text>

          <View style={styles.metaRow}>
            <View
              style={[
                styles.typeBadge,
                { backgroundColor: `${config.color}12` },
              ]}
            >
              <View
                style={[
                  styles.typeDot,
                  { backgroundColor: config.color },
                ]}
              />

              <Text
                style={[
                  styles.typeLabel,
                  { color: config.color },
                ]}
              >
                {config.label}
              </Text>
            </View>

            <Text style={styles.dateText}>
              {formatDate(item.created_at)}
            </Text>
          </View>

          {!item.is_read && (
            <Pressable
              disabled={processingId === item.id}
              onPress={(event) => {
                event.stopPropagation();
                handleMarkRead(item);
              }}
              style={styles.markReadButton}
            >
              {processingId === item.id ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.blue}
                />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-done-outline"
                    size={15}
                    color={COLORS.blue}
                  />

                  <Text style={styles.markReadText}>
                    Mark as read
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      </Pressable>
    );
  };

  // --------------------------------------------------
  // MAIN SCREEN
  // --------------------------------------------------

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={Platform.OS === 'web'}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled={true}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadNotifications(true)}
          tintColor={COLORS.blue}
        />
      }
    >
      <View style={styles.pageContent}>

        {/* HEADER */}

        <View
          style={[
            styles.header,
            isWideScreen && styles.headerWide,
          ]}
        >
          <View style={styles.headerTitleContainer}>
            <View style={styles.headerEyebrowRow}>
              <View style={styles.headerAccent} />

              <Text style={styles.eyebrow}>
                COMMUNICATION CENTER
              </Text>
            </View>

            <Text style={styles.heading} numberOfLines={1}>
              Notifications
            </Text>

            <Text style={styles.subtitle}>
              Manage updates, announcements and workspace activities.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.sendNotificationButton}
              onPress={() =>
                router.push('/(admin)/notifications/send' as never)
              }
            >
              <Ionicons
                name="paper-plane-outline"
                size={17}
                color={COLORS.white}
              />

              <Text style={styles.sendNotificationButtonText}>
                Send Notification
              </Text>
            </Pressable>

            <View style={styles.headerIcon}>
              <Ionicons
                name="notifications-outline"
                size={23}
                color={COLORS.blue}
              />

              {unreadCount > 0 && (
                <View style={styles.headerBadge}>
                  <Text style={styles.headerBadgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* SUMMARY CARDS */}

        <View
          style={[
            styles.summaryGrid,
            isWideScreen && styles.summaryGridWide,
          ]}
        >
          <View style={styles.summaryCard}>
            <View style={styles.summaryTextContainer}>
              <Text style={styles.summaryLabel}>
                Total notifications
              </Text>

              <Text style={styles.summaryValue}>
                {notifications.length}
              </Text>

              <Text style={styles.summaryCaption}>
                All workspace updates
              </Text>
            </View>

            <View style={styles.summaryIcon}>
              <Ionicons
                name="notifications-outline"
                size={23}
                color={COLORS.blue}
              />
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryTextContainer}>
              <Text style={styles.summaryLabel}>
                Unread notifications
              </Text>

              <Text style={[styles.summaryValue, { color: COLORS.blue }]}>
                {unreadCount}
              </Text>

              <Text style={styles.summaryCaption}>
                Awaiting your attention
              </Text>
            </View>

            <View style={styles.summaryIcon}>
              <Ionicons
                name="mail-unread-outline"
                size={23}
                color={COLORS.blue}
              />
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryTextContainer}>
              <Text style={styles.summaryLabel}>
                Read notifications
              </Text>

              <Text style={[styles.summaryValue, { color: COLORS.green }]}>
                {readCount}
              </Text>

              <Text style={styles.summaryCaption}>
                Already viewed
              </Text>
            </View>

            <View style={[styles.summaryIcon, styles.readSummaryIcon]}>
              <Ionicons
                name="checkmark-done-circle-outline"
                size={23}
                color={COLORS.green}
              />
            </View>
          </View>
        </View>

        {/* LIST HEADING */}

        <View style={styles.listHeader}>
          <View style={styles.listHeaderTitle}>
            <Text style={styles.sectionTitle}>
              Recent notifications
            </Text>

            <Text style={styles.sectionSubtitle}>
              Your latest workspace activity
            </Text>
          </View>

          <Pressable
            disabled={unreadCount === 0 || markingAll}
            onPress={handleMarkAllRead}
            style={[
              styles.markAllButton,
              unreadCount === 0 && styles.disabledButton,
            ]}
          >
            {markingAll ? (
              <ActivityIndicator
                size="small"
                color={COLORS.blue}
              />
            ) : (
              <>
                <Ionicons
                  name="checkmark-done-outline"
                  size={16}
                  color={COLORS.blue}
                />

                <Text style={styles.markAllText}>
                  Mark all read
                </Text>
              </>
            )}
          </Pressable>
        </View>

        {/* FILTERS */}

        <View style={styles.filterHeader}>
          {renderFilter('ALL', 'All', notifications.length)}
          {renderFilter('UNREAD', 'Unread', unreadCount)}
          {renderFilter('READ', 'Read', readCount)}
        </View>

        {/* NOTIFICATIONS */}

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator
              size="large"
              color={COLORS.blue}
            />

            <Text style={styles.loadingText}>
              Loading notifications...
            </Text>
          </View>
        ) : filteredNotifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="notifications-off-outline"
                size={35}
                color={COLORS.muted}
              />
            </View>

            <Text style={styles.emptyTitle}>
              No notifications found
            </Text>

            <Text style={styles.emptyDescription}>
              {filter === 'UNREAD'
                ? 'You are all caught up. No unread notifications.'
                : filter === 'READ'
                ? 'You have no read notifications yet.'
                : 'Your notifications will appear here.'}
            </Text>
          </View>
        ) : (
          <View style={styles.notificationList}>
            {filteredNotifications.map(renderNotification)}
          </View>
        )}

        {/* BOTTOM SPACE */}

        <View style={styles.bottomSpace} />

      </View>
    </ScrollView>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  // ROOT SCROLL VIEW

  screen: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },

  pageContent: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'web' ? 28 : 16,
  },

  // HEADER

  header: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: COLORS.white,
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 22,
    gap: 18,
    shadowColor: '#243B64',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 2,
  },

  headerWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 26,
  },

  headerTitleContainer: {
    flex: 1,
    minWidth: 0,
  },

  headerEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 9,
  },

  headerAccent: {
    width: 4,
    height: 15,
    borderRadius: 5,
    backgroundColor: COLORS.blue,
  },

  eyebrow: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },

  heading: {
    color: COLORS.navy,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 7,
  },

  // HEADER ACTIONS

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },

  sendNotificationButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 19,
    borderRadius: 13,
    shadowColor: COLORS.blue,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 9,
    elevation: 3,
  },

  sendNotificationButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E1EAFE',
  },

  headerBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: COLORS.red,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },

  headerBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
  },

  // SUMMARY

  summaryGrid: {
    width: '100%',
    flexDirection: 'column',
    gap: 13,
    marginBottom: 28,
  },

  summaryGridWide: {
    flexDirection: 'row',
  },

  summaryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  summaryTextContainer: {
    flex: 1,
    minWidth: 0,
  },

  summaryLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  summaryValue: {
    color: COLORS.navy,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 7,
  },

  summaryCaption: {
    color: '#A0AABC',
    fontSize: 10,
    marginTop: 5,
  },

  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },

  readSummaryIcon: {
    backgroundColor: '#EAF7F1',
  },

  // LIST HEADER

  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },

  listHeaderTitle: {
    flex: 1,
    minWidth: 0,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },

  markAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.lightBlue,
  },

  markAllText: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.4,
  },

  // FILTERS

  filterHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 17,
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  activeFilter: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },

  filterText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },

  activeFilterText: {
    color: COLORS.white,
  },

  filterCount: {
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#EDF1F7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeFilterCount: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },

  filterCountText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
  },

  activeFilterCountText: {
    color: COLORS.white,
  },

  // NOTIFICATION LIST

  notificationList: {
    width: '100%',
    gap: 12,
  },

  notificationCard: {
    width: '100%',
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    gap: 13,
    shadowColor: '#243B64',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.025,
    shadowRadius: 8,
    elevation: 1,
  },

  unreadCard: {
    borderColor: '#CAD9FF',
    backgroundColor: '#FCFDFF',
  },

  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  notificationContent: {
    flex: 1,
    minWidth: 0,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  notificationTitle: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.blue,
  },

  message: {
    color: '#66758B',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },

  typeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  typeLabel: {
    fontSize: 10,
    fontWeight: '800',
  },

  dateText: {
    color: COLORS.muted,
    fontSize: 10,
  },

  markReadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 12,
    paddingVertical: 3,
  },

  markReadText: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '700',
  },

  // LOADING

  centerContainer: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 12,
  },

  // EMPTY STATE

  emptyContainer: {
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: '#F0F3F8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 19,
  },

  bottomSpace: {
    height: 35,
  },
});