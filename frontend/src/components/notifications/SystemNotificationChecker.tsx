import { useState } from 'react';
import { ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

export function SystemNotificationChecker() {
  const [isChecking, setIsChecking] = useState(false);
  const [systemInfo, setSystemInfo] = useState<any>(null);

  const checkSystemNotifications = async () => {
    setIsChecking(true);
    
    try {
      // Gather comprehensive system information
      const info: any = {
        // Browser detection
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        isMacOS: navigator.platform.toUpperCase().indexOf('MAC') >= 0,
        isChrome: navigator.userAgent.includes('Chrome'),
        isSafari: navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'),
        isFirefox: navigator.userAgent.includes('Firefox'),
        
        // Document state
        documentHidden: document.hidden,
        documentVisibilityState: document.visibilityState,
        windowFocused: document.hasFocus(),
        
        // Notification API support
        notificationSupported: 'Notification' in window,
        notificationPermission: Notification.permission,
        
        // Service Worker support
        serviceWorkerSupported: 'serviceWorker' in navigator,
        pushManagerSupported: 'PushManager' in window,
        
        // Additional checks
        screenOrientation: screen.orientation ? screen.orientation.type : 'unknown',
        connectionType: (navigator as any).connection ? (navigator as any).connection.effectiveType : 'unknown',
        doNotTrack: navigator.doNotTrack,
        cookieEnabled: navigator.cookieEnabled,
      };

      // Test creating a basic notification
      if (info.notificationSupported && info.notificationPermission === 'granted') {
        try {
          const testNotification = new Notification('System Test Notification', {
            body: 'Testing if system notifications work',
            icon: '/icon-192x192.svg',
            requireInteraction: true,
            silent: false,
            tag: 'system-test-' + Date.now()
          });

          testNotification.onshow = () => {
            console.log('Notification shown successfully');
            info.notificationShowEvent = true;
            setTimeout(() => testNotification.close(), 5000);
          };

          testNotification.onerror = (error) => {
            console.error('Notification error:', error);
            info.notificationError = String(error);
          };

          testNotification.onclick = () => {
            console.log('Notification clicked');
            testNotification.close();
          };

        } catch (notifError) {
          info.notificationCreateError = String(notifError);
        }
      }

      setSystemInfo(info);
    } catch (error) {
      console.error('System check failed:', error);
      setSystemInfo({ error: String(error) });
    } finally {
      setIsChecking(false);
    }
  };

  const getMacOSInstructions = () => (
    <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
      <div className="flex items-start">
        <InformationCircleIcon className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
        <div>
          <h4 className="text-sm font-medium text-yellow-800">macOS Notification Setup</h4>
          <ol className="text-sm text-yellow-700 mt-2 space-y-1 list-decimal list-inside">
            <li>Open <strong>System Preferences</strong> (or System Settings on newer macOS)</li>
            <li>Go to <strong>Notifications & Focus</strong></li>
            <li>Find your browser in the list (Chrome, Safari, Firefox, etc.)</li>
            <li>Make sure <strong>"Allow Notifications"</strong> is enabled</li>
            <li>Set alert style to <strong>"Alerts"</strong> or <strong>"Banners"</strong></li>
            <li>Ensure <strong>"Show in Notification Center"</strong> is checked</li>
            <li>Make sure <strong>"Do Not Disturb"</strong> is off</li>
            <li>Try closing and reopening your browser</li>
          </ol>
        </div>
      </div>
    </div>
  );

  const getFirefoxInstructions = () => (
    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-start">
        <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
        <div>
          <h4 className="text-sm font-medium text-blue-800">Firefox Additional Steps</h4>
          <ol className="text-sm text-blue-700 mt-2 space-y-1 list-decimal list-inside">
            <li>Type <code>about:preferences#privacy</code> in the address bar</li>
            <li>Scroll to <strong>"Permissions"</strong> section</li>
            <li>Click <strong>"Settings..."</strong> next to Notifications</li>
            <li>Make sure this site is set to <strong>"Allow"</strong></li>
            <li>Also check Firefox's notification settings in macOS System Preferences</li>
          </ol>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h3 className="text-lg font-semibold mb-4">System Notification Checker</h3>
      
      <button
        onClick={checkSystemNotifications}
        disabled={isChecking}
        className="btn-primary mb-4"
      >
        {isChecking ? 'Checking...' : 'Run System Check'}
      </button>

      {systemInfo && (
        <div className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">System Information</h4>
            <pre className="text-xs text-gray-700 whitespace-pre-wrap overflow-auto max-h-64">
              {JSON.stringify(systemInfo, null, 2)}
            </pre>
          </div>

          {systemInfo.isMacOS && getMacOSInstructions()}
          
          {systemInfo.isFirefox && getFirefoxInstructions()}

          {systemInfo.notificationPermission !== 'granted' && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-medium text-red-800">Permission Issue</h4>
                  <p className="text-sm text-red-700 mt-1">
                    Notification permission is "{systemInfo.notificationPermission}". 
                    Notifications won't work without "granted" permission.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
