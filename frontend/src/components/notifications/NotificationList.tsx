import React from 'react';
import { useNotifications } from '../../hooks';
// Simple date formatting utility
const formatDistanceToNow = (date: Date): string => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
};
import { clsx } from 'clsx';
import { 
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  BellIcon,
  ShareIcon,
  CogIcon,
  MegaphoneIcon
} from '@heroicons/react/24/outline';
import type { NotificationListItem } from '../../types/notifications';

interface NotificationListProps {
  notifications: NotificationListItem[];
  isLoading: boolean;
  compact?: boolean;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'CONTENT_GENERATED':
      return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
    case 'CONTENT_FAILED':
      return <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />;
    case 'SUBSCRIPTION_UPDATED':
      return <CogIcon className="h-5 w-5 text-blue-500" />;
    case 'ACCOUNT_VERIFIED':
      return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
    case 'SHARE_LINK_ACCESSED':
      return <ShareIcon className="h-5 w-5 text-purple-500" />;
    case 'SYSTEM_ANNOUNCEMENT':
      return <MegaphoneIcon className="h-5 w-5 text-orange-500" />;
    case 'REMINDER':
      return <BellIcon className="h-5 w-5 text-yellow-500" />;
    default:
      return <InformationCircleIcon className="h-5 w-5 text-gray-500" />;
  }
};

const getNotificationTitle = (type: string) => {
  switch (type) {
    case 'CONTENT_GENERATED':
      return 'Content Generated';
    case 'CONTENT_FAILED':
      return 'Content Generation Failed';
    case 'SUBSCRIPTION_UPDATED':
      return 'Subscription Updated';
    case 'ACCOUNT_VERIFIED':
      return 'Account Verified';
    case 'SHARE_LINK_ACCESSED':
      return 'Share Link Accessed';
    case 'SYSTEM_ANNOUNCEMENT':
      return 'System Announcement';
    case 'REMINDER':
      return 'Reminder';
    default:
      return 'Notification';
  }
};

export const NotificationList: React.FC<NotificationListProps> = ({
  notifications,
  isLoading,
  compact = false
}) => {
  const { markAsRead } = useNotifications();

  const handleNotificationClick = (notification: NotificationListItem) => {
    if (!notification.is_read) {
      markAsRead(notification.id);
    }

    // Handle action URL
    if (notification.action_url) {
      if (notification.action_url.startsWith('http')) {
        window.open(notification.action_url, '_blank');
      } else {
        window.location.href = notification.action_url;
      }
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="flex items-start space-x-3">
              <div className="w-5 h-5 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className={clsx(
      'divide-y divide-gray-100 overflow-hidden', 
      compact ? 'max-h-80 overflow-y-auto' : ''
    )}>
      {notifications.slice(0, compact ? 10 : undefined).map((notification) => (
        <div
          key={notification.id}
          onClick={() => handleNotificationClick(notification)}
          className={clsx(
            'p-4 hover:bg-gray-50 cursor-pointer transition-colors duration-150',
            !notification.is_read && 'bg-blue-50 border-l-4 border-blue-500'
          )}
        >
          <div className="flex items-start space-x-3 min-w-0 w-full">
            <div className="flex-shrink-0 mt-0.5">
              {notification.icon_url ? (
                <img
                  src={notification.icon_url}
                  alt=""
                  className="h-5 w-5 rounded-full"
                />
              ) : (
                getNotificationIcon(notification.type)
              )}
            </div>
            
            <div className="flex-1 min-w-0 overflow-hidden">
              <div className="flex items-start justify-between min-w-0">
                <div className="flex-1 min-w-0 pr-2">
                  <p className={clsx(
                    'text-sm font-medium truncate',
                    notification.is_read ? 'text-gray-900' : 'text-gray-900 font-semibold'
                  )}>
                    {notification.title || getNotificationTitle(notification.type)}
                  </p>
                  <p className={clsx(
                    'mt-1 text-sm break-words',
                    notification.is_read ? 'text-gray-500' : 'text-gray-700'
                  )} style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                    {notification.body}
                  </p>
                </div>
                
                {!notification.is_read && (
                  <div className="flex-shrink-0 ml-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  </div>
                )}
              </div>
              
              <div className="mt-2 flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  {formatDistanceToNow(new Date(notification.created_at))}
                </p>
                
                {notification.status && notification.status !== 'READ' && (
                  <span className={clsx(
                    'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                    {
                      'bg-yellow-100 text-yellow-800': notification.status === 'PENDING',
                      'bg-green-100 text-green-800': notification.status === 'SENT' || notification.status === 'DELIVERED',
                      'bg-red-100 text-red-800': notification.status === 'FAILED',
                    }
                  )}>
                    {notification.status.toLowerCase()}
                  </span>
                )}
              </div>

              {/* Image preview for notifications with images */}
              {notification.image_url && !compact && (
                <div className="mt-3">
                  <img
                    src={notification.image_url}
                    alt=""
                    className="max-w-full h-auto rounded-lg max-h-32 object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};