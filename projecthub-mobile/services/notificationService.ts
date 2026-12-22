import { apiRequest } from './api';

import type {
  Notification,
  NotificationFilters,
  NotificationListResponse,
  NotificationPayload,
  NotificationSendResponse,
  UnreadNotificationCount,
} from '../types/notification';
import type {
  NotificationRecipientListResponse,
  NotificationRole,
} from '../types/notification';

const BASE_URL = '/notifications/';

// ======================================================
// BUILD QUERY PARAMETERS
// ======================================================

const buildQuery = (filters?: NotificationFilters): string => {
  if (!filters) return '';

  const params = new URLSearchParams();

  if (filters.type) {
    params.append('type', filters.type);
  }

  if (filters.is_read !== undefined) {
    params.append('is_read', String(filters.is_read));
  }

  if (filters.search?.trim()) {
    params.append('search', filters.search.trim());
  }

  if (filters.recipient_id) {
    params.append('recipient_id', String(filters.recipient_id));
  }

  const query = params.toString();

  return query ? `?${query}` : '';
};

// ======================================================
// GET USER NOTIFICATIONS
// ======================================================

export const getNotifications = (
  filters?: NotificationFilters
) => {
  return apiRequest<NotificationListResponse>(
    `${BASE_URL}${buildQuery(filters)}`,
    'GET'
  );
};

// ======================================================
// GET UNREAD COUNT
// ======================================================

export const getUnreadNotificationCount = () => {
  return apiRequest<UnreadNotificationCount>(
    `${BASE_URL}unread-count/`,
    'GET'
  );
};

// ======================================================
// GET NOTIFICATION DETAILS
// ======================================================

export const getNotificationById = (notificationId: number) => {
  return apiRequest<Notification>(
    `${BASE_URL}${notificationId}/`,
    'GET'
  );
};

// ======================================================
// MARK SINGLE NOTIFICATION AS READ
// ======================================================

export const markNotificationAsRead = (
  notificationId: number
) => {
  return apiRequest<{
    message: string;
    notification_id: number;
    is_read: boolean;
    read_at: string | null;
  }>(
    `${BASE_URL}${notificationId}/read/`,
    'PATCH'
  );
};

// ======================================================
// MARK ALL NOTIFICATIONS AS READ
// ======================================================

export const markAllNotificationsAsRead = () => {
  return apiRequest<{
    message: string;
    updated_count: number;
  }>(
    `${BASE_URL}mark-all-read/`,
    'POST'
  );
};

// ======================================================
// ADMIN: SEND NOTIFICATION
// ======================================================

export const sendNotification = (
  payload: NotificationPayload
) => {
  return apiRequest<NotificationSendResponse>(
    `${BASE_URL}send/`,
    'POST',
    payload
  );
};

// ======================================================
// ADMIN: GET NOTIFICATION HISTORY
// ======================================================

export const getNotificationHistory = (
  filters?: NotificationFilters
) => {
  return apiRequest<NotificationListResponse>(
    `${BASE_URL}history/${buildQuery(filters)}`,
    'GET'
  );
};
export const getNotificationRecipients = (
  role?: NotificationRole,
  search?: string
) => {
  const params = new URLSearchParams();

  if (role) params.append('role', role);
  if (search?.trim()) params.append('search', search.trim());

  const query = params.toString();

  return apiRequest<NotificationRecipientListResponse>(
    `${BASE_URL}recipients/${query ? `?${query}` : ''}`,
    'GET'
  );
};

