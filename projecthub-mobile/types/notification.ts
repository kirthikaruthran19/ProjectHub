export type NotificationType =
  | 'INFO'
  | 'SUCCESS'
  | 'WARNING'
  | 'URGENT';

export type NotificationRecipientMode =
  | 'INDIVIDUAL'
  | 'ROLE';

export type NotificationRole =
  | 'ADMIN'
  | 'PROJECT_MANAGER'
  | 'TEAM_LEAD'
  | 'EMPLOYEE';

export interface Notification {
  id: number;
  recipient: number;
  recipient_name: string;
  recipient_email: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  related_url: string;
  is_read: boolean;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  read_at: string | null;
}

export interface NotificationListResponse {
  count: number;
  results: Notification[];
}

export interface NotificationPayload {
  recipient_mode: NotificationRecipientMode;
  recipient_id?: number;
  recipient_role?: NotificationRole;
  title: string;
  message: string;
  notification_type: NotificationType;
  related_url?: string;
}

export interface NotificationSendResponse {
  message: string;
  recipient_mode: NotificationRecipientMode;
  recipient_count: number;
  notification_type: NotificationType;
}

export interface UnreadNotificationCount {
  unread_count: number;
}

export interface NotificationFilters {
  type?: NotificationType;
  is_read?: boolean;
  search?: string;
  recipient_id?: number;
}
// --------------------------------------------------
// NOTIFICATION RECIPIENT
// --------------------------------------------------

export interface NotificationRecipient {
  id: number;
  name: string;
  email: string;
  role: NotificationRole;
}

export interface NotificationRecipientListResponse {
  count: number;
  results: NotificationRecipient[];
}