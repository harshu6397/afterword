import React, { useState, useEffect } from 'react';
import { Switch } from '@headlessui/react';
import { XMarkIcon, BellIcon, DevicePhoneMobileIcon } from '@heroicons/react/24/outline';
import { useNotifications } from '../../hooks';
import { clsx } from 'clsx';

interface NotificationSettingsProps {
  onClose: () => void;
}

export const NotificationSettings: React.FC<NotificationSettingsProps> = ({ onClose }) => {
  const {
    preferences,
    isLoadingPreferences,
    updatePreferences,
    isUpdatingPreferences,
    subscribeToPush,
    unsubscribeFromPush,
    isSubscribed,
    isSubscribing,
    isUnsubscribing,
    isNotificationSupported,
    hasPermission,
    sendTestNotification
  } = useNotifications();

  const [localPreferences, setLocalPreferences] = useState({
    content_generated: true,
    content_failed: true,
    subscription_updated: true,
    account_verified: true,
    share_link_accessed: true,
    system_announcements: true,
    reminders: true,
    push_notifications: true,
    email_notifications: true,
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '08:00',
  });

  // Update local preferences when server data loads
  useEffect(() => {
    if (preferences) {
      setLocalPreferences({
        content_generated: preferences.content_generated,
        content_failed: preferences.content_failed,
        subscription_updated: preferences.subscription_updated,
        account_verified: preferences.account_verified,
        share_link_accessed: preferences.share_link_accessed,
        system_announcements: preferences.system_announcements,
        reminders: preferences.reminders,
        push_notifications: preferences.push_notifications,
        email_notifications: preferences.email_notifications,
        quiet_hours_enabled: preferences.quiet_hours_enabled,
        quiet_hours_start: preferences.quiet_hours_start || '22:00',
        quiet_hours_end: preferences.quiet_hours_end || '08:00',
      });
    }
  }, [preferences]);

  const handlePreferenceChange = (key: string, value: boolean | string) => {
    const newPreferences = { ...localPreferences, [key]: value };
    setLocalPreferences(newPreferences);
    
    // Debounce the API call
    setTimeout(() => {
      updatePreferences({ [key]: value });
    }, 500);
  };

  const handlePushToggle = () => {
    if (isSubscribed) {
      unsubscribeFromPush();
    } else {
      subscribeToPush();
    }
  };

  if (isLoadingPreferences) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                <div className="h-6 bg-gray-200 rounded w-12"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-medium text-gray-900">Notification Settings</h4>
        <button
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded"
        >
          <XMarkIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4">
        {/* Push Notifications */}
        {isNotificationSupported && (
          <div className="border-b border-gray-100 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <DevicePhoneMobileIcon className="h-5 w-5 text-gray-400 mr-2" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Push Notifications</p>
                  <p className="text-xs text-gray-500">
                    {isSubscribed ? 'Enabled on this device' : 'Enable browser notifications'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={isSubscribed}
                  onChange={handlePushToggle}
                  disabled={isSubscribing || isUnsubscribing || !hasPermission}
                  className={clsx(
                    'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                    isSubscribed ? 'bg-blue-600' : 'bg-gray-200',
                    (isSubscribing || isUnsubscribing || !hasPermission) && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={clsx(
                      'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                      isSubscribed ? 'translate-x-5' : 'translate-x-0'
                    )}
                  />
                </Switch>
              </div>
            </div>
            
            {isSubscribed && (
              <div className="mt-2">
                <button
                  onClick={sendTestNotification}
                  className="text-xs text-blue-600 hover:text-blue-500 font-medium"
                >
                  Send Test Notification
                </button>
              </div>
            )}
            
            {!hasPermission && (
              <p className="mt-2 text-xs text-orange-600">
                Please allow notifications in your browser settings
              </p>
            )}
          </div>
        )}

        {/* Notification Types */}
        <div className="space-y-3">
          <h5 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Notification Types
          </h5>
          
          {[
            { key: 'content_generated', label: 'Content Generated', description: 'When your content is ready' },
            { key: 'content_failed', label: 'Content Failed', description: 'When content generation fails' },
            { key: 'subscription_updated', label: 'Subscription Updates', description: 'Changes to your subscription' },
            { key: 'account_verified', label: 'Account Verified', description: 'When your account is verified' },
            { key: 'share_link_accessed', label: 'Share Link Accessed', description: 'When someone views your shared content' },
            { key: 'system_announcements', label: 'System Announcements', description: 'Important system updates' },
            { key: 'reminders', label: 'Reminders', description: 'Helpful reminders and tips' },
          ].map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm text-gray-900">{label}</p>
                <p className="text-xs text-gray-500">{description}</p>
              </div>
              <Switch
                checked={localPreferences[key as keyof typeof localPreferences] as boolean}
                onChange={(value) => handlePreferenceChange(key, value)}
                disabled={isUpdatingPreferences}
                className={clsx(
                  'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                  localPreferences[key as keyof typeof localPreferences] ? 'bg-blue-600' : 'bg-gray-200',
                  isUpdatingPreferences && 'opacity-50 cursor-not-allowed'
                )}
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                    localPreferences[key as keyof typeof localPreferences] ? 'translate-x-5' : 'translate-x-0'
                  )}
                />
              </Switch>
            </div>
          ))}
        </div>

        {/* Delivery Methods */}
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <h5 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Delivery Methods
          </h5>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-900">Email Notifications</p>
              <p className="text-xs text-gray-500">Receive notifications via email</p>
            </div>
            <Switch
              checked={localPreferences.email_notifications}
              onChange={(value) => handlePreferenceChange('email_notifications', value)}
              disabled={isUpdatingPreferences}
              className={clsx(
                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                localPreferences.email_notifications ? 'bg-blue-600' : 'bg-gray-200',
                isUpdatingPreferences && 'opacity-50 cursor-not-allowed'
              )}
            >
              <span
                aria-hidden="true"
                className={clsx(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                  localPreferences.email_notifications ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </Switch>
          </div>
        </div>

        {/* Quiet Hours */}
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-900">Quiet Hours</p>
              <p className="text-xs text-gray-500">Don't send notifications during these hours</p>
            </div>
            <Switch
              checked={localPreferences.quiet_hours_enabled}
              onChange={(value) => handlePreferenceChange('quiet_hours_enabled', value)}
              disabled={isUpdatingPreferences}
              className={clsx(
                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                localPreferences.quiet_hours_enabled ? 'bg-blue-600' : 'bg-gray-200',
                isUpdatingPreferences && 'opacity-50 cursor-not-allowed'
              )}
            >
              <span
                aria-hidden="true"
                className={clsx(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                  localPreferences.quiet_hours_enabled ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </Switch>
          </div>
          
          {localPreferences.quiet_hours_enabled && (
            <div className="flex items-center space-x-3">
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">From</label>
                <input
                  type="time"
                  value={localPreferences.quiet_hours_start}
                  onChange={(e) => handlePreferenceChange('quiet_hours_start', e.target.value)}
                  disabled={isUpdatingPreferences}
                  className="block w-full text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">To</label>
                <input
                  type="time"
                  value={localPreferences.quiet_hours_end}
                  onChange={(e) => handlePreferenceChange('quiet_hours_end', e.target.value)}
                  disabled={isUpdatingPreferences}
                  className="block w-full text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};