import { useState } from 'react';
import { apiClient } from '../../lib/api';
import { pushNotificationService } from '../../services/pushNotificationService';

export function PushSubscriptionDebugger() {
  const [subscriptionInfo, setSubscriptionInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const checkSubscriptionStatus = async () => {
    setIsLoading(true);
    try {
      // Check local subscription status
      const localStatus = {
        hasPermission: pushNotificationService.hasPermission,
        isSupported: pushNotificationService.isNotificationSupported,
        registration: pushNotificationService.serviceWorkerRegistration !== null,
        permission: Notification.permission
      };

      // Try to get the current subscription
      let currentSubscription = null;
      if (pushNotificationService.serviceWorkerRegistration) {
        const registration = pushNotificationService.serviceWorkerRegistration;
        currentSubscription = await registration.pushManager.getSubscription();
      }

      // Try to get user's notification preferences from backend
      let userPreferences = null;
      try {
        // This endpoint might not exist yet, so we'll catch the error
        userPreferences = await apiClient.getNotificationPreferences();
      } catch (error) {
        userPreferences = { error: 'Could not fetch preferences' };
      }

      setSubscriptionInfo({
        localStatus,
        currentSubscription: currentSubscription ? {
          endpoint: currentSubscription.endpoint,
          keys: Object.keys(currentSubscription.toJSON()),
          options: currentSubscription.options
        } : null,
        userPreferences
      });

    } catch (error) {
      console.error('Failed to check subscription status:', error);
      setSubscriptionInfo({ error: String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const registerForPushNotifications = async () => {
    try {
      const token = await pushNotificationService.subscribeToPush();
      if (token) {
        alert('Successfully registered for push notifications! Token: ' + token.substring(0, 20) + '...');
        checkSubscriptionStatus(); // Refresh the status
      } else {
        alert('Failed to register for push notifications');
      }
    } catch (error) {
      console.error('Registration failed:', error);
      alert('Registration failed: ' + String(error));
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h3 className="text-lg font-semibold mb-4">Push Subscription Status</h3>
      
      <div className="space-y-3">
        <button
          onClick={checkSubscriptionStatus}
          disabled={isLoading}
          className="btn-primary"
        >
          {isLoading ? 'Checking...' : 'Check Subscription Status'}
        </button>

        <button
          onClick={registerForPushNotifications}
          className="btn-secondary"
        >
          Register for Push Notifications
        </button>
      </div>

      {subscriptionInfo && (
        <div className="mt-4 space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Subscription Information</h4>
            <pre className="text-xs text-gray-700 whitespace-pre-wrap overflow-auto max-h-64">
              {JSON.stringify(subscriptionInfo, null, 2)}
            </pre>
          </div>

          {!subscriptionInfo.currentSubscription && subscriptionInfo.localStatus?.hasPermission && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h4 className="text-sm font-medium text-yellow-800">Missing Push Subscription</h4>
              <p className="text-sm text-yellow-700 mt-1">
                You have notification permission but no active push subscription. 
                Click "Register for Push Notifications" to fix this.
              </p>
            </div>
          )}

          {!subscriptionInfo.localStatus?.hasPermission && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <h4 className="text-sm font-medium text-red-800">Permission Required</h4>
              <p className="text-sm text-red-700 mt-1">
                Notification permission is required for push notifications to work.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
