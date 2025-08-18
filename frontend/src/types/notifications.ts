export interface PushSubscription {
  id: number;
  device_token: string;
  device_type: 'WEB' | 'MOBILE' | 'DESKTOP';
  device_name?: string;
  endpoint?: string;
  p256dh_key?: string;
  auth_key?: string;
  is_active: boolean;
  created_at: string;
}

export interface PushSubscriptionCreate {
  device_token: string;
  device_type: 'WEB' | 'MOBILE' | 'DESKTOP';
  device_name?: string;
  endpoint?: string;
  p256dh_key?: string;
  auth_key?: string;
}

export interface PushSubscriptionUpdate {
  device_name?: string;
  is_active?: boolean;
}

export interface NotificationPreference {
  id: number;
  user_id: number;
  content_generated: boolean;
  content_failed: boolean;
  subscription_updated: boolean;
  account_verified: boolean;
  share_link_accessed: boolean;
  system_announcements: boolean;
  reminders: boolean;
  push_notifications: boolean;
  email_notifications: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  quiet_hours_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferenceUpdate {
  content_generated?: boolean;
  content_failed?: boolean;
  subscription_updated?: boolean;
  account_verified?: boolean;
  share_link_accessed?: boolean;
  system_announcements?: boolean;
  reminders?: boolean;
  push_notifications?: boolean;
  email_notifications?: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  quiet_hours_enabled?: boolean;
}

export interface Notification {
  id: number;
  user_id: number;
  type: 'CONTENT_GENERATED' | 'CONTENT_FAILED' | 'SUBSCRIPTION_UPDATED' | 'ACCOUNT_VERIFIED' | 'SHARE_LINK_ACCESSED' | 'SYSTEM_ANNOUNCEMENT' | 'REMINDER' | 'CUSTOM';
  title: string;
  body: string;
  icon_url?: string;
  image_url?: string;
  action_url?: string;
  action_data?: Record<string, any>;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED' | 'READ';
  is_read: boolean;
  scheduled_for?: string;
  expires_at?: string;
  sent_at?: string;
  read_at?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationListItem {
  id: number;
  type: string;
  title: string;
  body: string;
  icon_url?: string;
  image_url?: string;
  action_url?: string;
  action_data?: Record<string, any>;
  status: string;
  is_read: boolean;
  scheduled_for?: string;
  expires_at?: string;
  sent_at?: string;
  read_at?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationStats {
  total_count: number;
  unread_count: number;
  counts_by_type: Record<string, number>;
  recent_notifications: NotificationListItem[];
}

export interface FCMTokenRequest {
  token: string;
  device_type: 'WEB' | 'MOBILE' | 'DESKTOP';
  device_name?: string;
  endpoint?: string;
  p256dh_key?: string;
  auth_key?: string;
  user_agent?: string;
}

export interface TestNotificationRequest {
  title: string;
  body: string;
  icon_url?: string;
  action_url?: string;
}

export interface SendNotificationRequest {
  user_ids?: number[];
  type: 'CONTENT_GENERATED' | 'CONTENT_FAILED' | 'SUBSCRIPTION_UPDATED' | 'ACCOUNT_VERIFIED' | 'SHARE_LINK_ACCESSED' | 'SYSTEM_ANNOUNCEMENT' | 'REMINDER' | 'CUSTOM';
  title: string;
  body: string;
  icon_url?: string;
  image_url?: string;
  action_url?: string;
  action_data?: Record<string, any>;
  scheduled_for?: string;
  expires_at?: string;
}

export interface BulkNotificationResponse {
  sent_count: number;
  failed_count: number;
  total_users: number;
  notification_ids: number[];
}

// Firebase messaging types
export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  image?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  timestamp?: number;
  data?: Record<string, any>;
  actions?: NotificationAction[];
}

export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

export interface PushMessageData {
  type: string;
  title: string;
  body: string;
  icon?: string;
  image?: string;
  url?: string;
  data?: Record<string, any>;
}