import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { pushNotificationService } from '../services/pushNotificationService';
import toast from 'react-hot-toast';
import type {
  NotificationListItem,
  NotificationStats,
  NotificationPreference,
  NotificationPreferenceUpdate,
  PushMessageData
} from '../types/notifications';

export const useNotifications = () => {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Check if push notifications are supported and user is subscribed
  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      if (pushNotificationService.isNotificationSupported && pushNotificationService.hasPermission) {
        try {
          const subscriptions = await apiClient.getPushSubscriptions();
          setIsSubscribed(subscriptions.length > 0);
          if (subscriptions.length > 0) {
            setPushToken(subscriptions[0].device_token);
          }
        } catch (error) {
          console.error('Error checking subscription status:', error);
        }
      }
    };

    checkSubscriptionStatus();
  }, []);

  // Listen for push notifications in foreground
  useEffect(() => {
    const handlePushNotification = (event: CustomEvent<PushMessageData>) => {
      const data = event.detail;
      
      // Show toast notification
      toast.custom((t) => (
        <div
          className={`${
            t.visible ? 'animate-enter' : 'animate-leave'
          } max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
        >
          <div className="flex-1 w-0 p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                {data.icon ? (
                  <img className="h-10 w-10 rounded-full" src={data.icon} alt="" />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
                    <span className="text-white text-sm font-medium">YT</span>
                  </div>
                )}
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">{data.title}</p>
                <p className="mt-1 text-sm text-gray-500">{data.body}</p>
              </div>
            </div>
          </div>
          <div className="flex border-l border-gray-200">
            <button
              onClick={() => {
                toast.dismiss(t.id);
                if (data.url) {
                  window.open(data.url, '_blank');
                }
              }}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              View
            </button>
          </div>
        </div>
      ), { duration: 6000 });

      // Invalidate notifications query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-stats'] });
    };

    window.addEventListener('push-notification-received', handlePushNotification as EventListener);
    
    return () => {
      window.removeEventListener('push-notification-received', handlePushNotification as EventListener);
    };
  }, [queryClient]);

  // Fetch notifications
  const {
    data: notifications = [],
    isLoading: isLoadingNotifications,
    error: notificationsError
  } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiClient.getNotifications({ limit: 50 }),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch notification stats
  const {
    data: notificationStats,
    isLoading: isLoadingStats
  } = useQuery({
    queryKey: ['notification-stats'],
    queryFn: () => apiClient.getNotificationStats(),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch notification preferences
  const {
    data: preferences,
    isLoading: isLoadingPreferences
  } = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: () => apiClient.getNotificationPreferences(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Subscribe to push notifications
  const subscribeMutation = useMutation({
    mutationFn: async () => {
      const initialized = await pushNotificationService.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize push service');
      }

      const hasPermission = await pushNotificationService.requestPermission();
      if (!hasPermission) {
        throw new Error('Notification permission denied');
      }

      return await pushNotificationService.subscribeToPush();
    },
    onSuccess: (token) => {
      if (token) {
        setIsSubscribed(true);
        setPushToken(token);
        toast.success('Push notifications enabled successfully!');
        queryClient.invalidateQueries({ queryKey: ['push-subscriptions'] });
      }
    },
    onError: (error) => {
      console.error('Push subscription failed:', error);
      toast.error('Failed to enable push notifications');
    }
  });

  // Unsubscribe from push notifications
  const unsubscribeMutation = useMutation({
    mutationFn: () => pushNotificationService.unsubscribeFromPush(),
    onSuccess: () => {
      setIsSubscribed(false);
      setPushToken(null);
      toast.success('Push notifications disabled');
      queryClient.invalidateQueries({ queryKey: ['push-subscriptions'] });
    },
    onError: () => {
      toast.error('Failed to disable push notifications');
    }
  });

  // Mark notification as read
  const markAsReadMutation = useMutation({
    mutationFn: (notificationId: number) => apiClient.markNotificationAsRead(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-stats'] });
    }
  });

  // Mark all notifications as read
  const markAllAsReadMutation = useMutation({
    mutationFn: () => apiClient.markAllNotificationsAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-stats'] });
      toast.success('All notifications marked as read');
    }
  });

  // Update notification preferences
  const updatePreferencesMutation = useMutation({
    mutationFn: (data: NotificationPreferenceUpdate) => apiClient.updateNotificationPreferences(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-preferences'] });
      toast.success('Notification preferences updated');
    },
    onError: () => {
      toast.error('Failed to update notification preferences');
    }
  });

  // Send test notification
  const sendTestNotificationMutation = useMutation({
    mutationFn: () => apiClient.sendTestNotification({
      title: 'Test Notification',
      body: 'This is a test notification from Afterword'
    }),
    onSuccess: () => {
      toast.success('Test notification sent!');
    },
    onError: () => {
      toast.error('Failed to send test notification');
    }
  });

  const subscribeToPush = useCallback(() => {
    subscribeMutation.mutate();
  }, [subscribeMutation]);

  const unsubscribeFromPush = useCallback(() => {
    unsubscribeMutation.mutate();
  }, [unsubscribeMutation]);

  const markAsRead = useCallback((notificationId: number) => {
    markAsReadMutation.mutate(notificationId);
  }, [markAsReadMutation]);

  const markAllAsRead = useCallback(() => {
    markAllAsReadMutation.mutate();
  }, [markAllAsReadMutation]);

  const updatePreferences = useCallback((data: NotificationPreferenceUpdate) => {
    updatePreferencesMutation.mutate(data);
  }, [updatePreferencesMutation]);

  const sendTestNotification = useCallback(() => {
    sendTestNotificationMutation.mutate();
  }, [sendTestNotificationMutation]);

  return {
    // Data
    notifications,
    notificationStats,
    preferences,
    isSubscribed,
    pushToken,
    
    // Loading states
    isLoadingNotifications,
    isLoadingStats,
    isLoadingPreferences,
    isSubscribing: subscribeMutation.isPending,
    isUnsubscribing: unsubscribeMutation.isPending,
    isUpdatingPreferences: updatePreferencesMutation.isPending,
    
    // Actions
    subscribeToPush,
    unsubscribeFromPush,
    markAsRead,
    markAllAsRead,
    updatePreferences,
    sendTestNotification,
    
    // Utilities
    isNotificationSupported: pushNotificationService.isNotificationSupported,
    hasPermission: pushNotificationService.hasPermission,
    unreadCount: notificationStats?.unread_count || 0,
    
    // Errors
    notificationsError
  };
};