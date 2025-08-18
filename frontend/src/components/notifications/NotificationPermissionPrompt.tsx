import { useState, useEffect } from 'react';
import { BellIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { pushNotificationService } from '../../services/pushNotificationService';

interface NotificationPermissionPromptProps {
  onPermissionGranted?: () => void;
  onPermissionDenied?: () => void;
}

export function NotificationPermissionPrompt({ 
  onPermissionGranted, 
  onPermissionDenied 
}: NotificationPermissionPromptProps) {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    setPermission(pushNotificationService.notificationPermission);
  }, []);

  const handleRequestPermission = async () => {
    setIsRequesting(true);
    try {
      const granted = await pushNotificationService.requestPermission();
      setPermission(pushNotificationService.notificationPermission);
      
      if (granted) {
        onPermissionGranted?.();
      } else {
        onPermissionDenied?.();
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
      onPermissionDenied?.();
    } finally {
      setIsRequesting(false);
    }
  };

  if (permission === 'granted') {
    return null; // Don't show if already granted
  }

  if (permission === 'denied') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <div className="flex items-start">
          <ExclamationTriangleIcon className="h-5 w-5 text-red-400 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-red-800">Notifications Blocked</h3>
            <p className="text-sm text-red-700 mt-1">
              Browser notifications are currently blocked. To receive notifications:
            </p>
            <ol className="text-sm text-red-700 mt-2 ml-4 list-decimal">
              <li>Click the lock/info icon in your browser's address bar</li>
              <li>Set notifications to "Allow"</li>
              <li>Refresh this page</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
      <div className="flex items-start">
        <BellIcon className="h-5 w-5 text-blue-400 mt-0.5 mr-3 flex-shrink-0" />
        <div className="flex-1">
          <h3 className="text-sm font-medium text-blue-800">Enable Notifications</h3>
          <p className="text-sm text-blue-700 mt-1">
            Get notified when your content is ready, or when important updates happen.
          </p>
          <div className="mt-3">
            <button
              onClick={handleRequestPermission}
              disabled={isRequesting}
              className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {isRequesting ? 'Requesting...' : 'Enable Notifications'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
