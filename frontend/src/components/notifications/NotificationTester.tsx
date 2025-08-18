import { useState } from 'react';
import { pushNotificationService } from '../../services/pushNotificationService';
import { apiClient } from '../../lib/api';

export function NotificationTester() {
  const [isTestingBrowser, setIsTestingBrowser] = useState(false);
  const [isTestingService, setIsTestingService] = useState(false);
  const [isTestingAPI, setIsTestingAPI] = useState(false);

  const testBrowserNotification = async () => {
    setIsTestingBrowser(true);
    
    try {
      // Request permission if needed
      if ('Notification' in window && Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          alert('Notification permission denied');
          return;
        }
      }
      
      if ('Notification' in window && Notification.permission === 'granted') {
        // Create a notification with requireInteraction to make it persistent
        const notification = new Notification('Simple Test Notification', {
          body: 'This is a direct browser notification test - should appear outside browser',
          icon: '/icon-192x192.svg',
          tag: 'test-notification',
          requireInteraction: true, // This makes it stay until user interacts
          silent: false
        });
        
        notification.onclick = () => {
          console.log('Notification clicked');
          notification.close();
          window.focus(); // Bring browser to front
        };
        
        // Auto-close after 15 seconds if user doesn't interact
        setTimeout(() => {
          notification.close();
        }, 15000);
        
        console.log('Browser notification created:', notification);
      } else if ('Notification' in window) {
        alert('Notification permission not granted');
      } else {
        alert('This browser does not support notifications');
      }
    } catch (error) {
      console.error('Browser notification failed:', error);
      alert('Browser notification failed: ' + (error instanceof Error ? error.message : String(error)));
    }
    
    setTimeout(() => setIsTestingBrowser(false), 2000);
  };

  const testServiceWorkerNotification = async () => {
    setIsTestingService(true);
    
    try {
      // Method 1: Direct service worker notification (doesn't trigger push event)
      await pushNotificationService.showNotification({
        title: 'Test Service Worker Notification',
        body: 'This is a service worker notification test',
        icon: '/icon-192x192.svg',
        tag: 'test-sw-notification',
        data: {
          url: '/dashboard',
          test: true
        }
      });
      console.log('Direct service worker notification sent');
    } catch (error) {
      console.error('Service worker notification failed:', error);
      alert('Service worker notification failed: ' + (error instanceof Error ? error.message : String(error)));
    }
    
    setTimeout(() => setIsTestingService(false), 2000);
  };

  const testPushEventSimulation = async () => {
    setIsTestingService(true);
    
    try {
      // Method 2: Simulate a push event (this will trigger the push event handler)
      const registration = await navigator.serviceWorker.ready;
      
      if ('showNotification' in registration) {
        // Send a message to the service worker to simulate a push event
        if (registration.active) {
          registration.active.postMessage({
            type: 'SIMULATE_PUSH',
            data: JSON.stringify({
              title: 'Simulated Push Notification',
              body: 'This simulates a real push message with JSON data',
              icon: '/icon-192x192.svg',
              tag: 'simulated-push'
            })
          });
          console.log('Push event simulation sent to service worker');
        }
      }
    } catch (error) {
      console.error('Push simulation failed:', error);
      alert('Push simulation failed: ' + (error instanceof Error ? error.message : String(error)));
    }
    
    setTimeout(() => setIsTestingService(false), 2000);
  };

  const testBackendAPI = async () => {
    setIsTestingAPI(true);
    
    try {
      console.log('Testing backend notification API...');
      
      // Test the simple notification endpoint  
      const result = await apiClient.sendSimpleTestNotification();
      
      console.log('Backend API response:', result);
      
      if (result.sent !== false) {
        alert(`✅ Backend API Test Success!\n\nSent: ${result.sent}\nDevices sent to: ${result.devices_sent}/${result.total_devices}\nNotification ID: ${result.notification_id}\n\n${result.message}`);
      } else {
        alert(`❌ Backend API Test Failed!\n\n${result.message || 'Unknown error'}`);
      }
    } catch (error: any) {
      console.error('Backend API test failed:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Unknown error';
      alert(`❌ Backend API Test Failed!\n\nError: ${errorMessage}`);
    }
    
    setTimeout(() => setIsTestingAPI(false), 2000);
  };

  const testCustomNotification = async () => {
    setIsTestingAPI(true);
    
    try {
      const title = prompt('Notification Title:', '🔔 Custom Test Notification');
      const body = prompt('Notification Body:', 'This is a custom test notification from the backend API!');
      
      if (!title || !body) {
        setIsTestingAPI(false);
        return;
      }
      
      console.log('Testing custom notification API...');
      
      const result = await apiClient.sendTestNotification({
        title: title,
        body: body,
        icon_url: '/icon-192x192.svg',
        action_url: '/'
      });
      
      console.log('Custom notification API response:', result);
      
      if (result.sent !== false) {
        alert(`✅ Custom Notification Test Success!\n\nSent: ${result.sent}\nDevices sent to: ${result.devices_sent}/${result.total_devices}\nNotification ID: ${result.notification_id}\n\n${result.message}`);
      } else {
        alert(`❌ Custom Notification Test Failed!\n\n${result.message || 'Unknown error'}`);
      }
    } catch (error: any) {
      console.error('Custom notification test failed:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Unknown error';
      alert(`❌ Custom Notification Test Failed!\n\nError: ${errorMessage}`);
    }
    
    setTimeout(() => setIsTestingAPI(false), 2000);
  };

  const checkNotificationStatus = async () => {
    const status = {
      notificationSupported: 'Notification' in window,
      permission: Notification.permission,
      serviceWorkerSupported: 'serviceWorker' in navigator,
      pushManagerSupported: 'PushManager' in window,
      serviceWorkerRegistered: pushNotificationService.serviceWorkerRegistration !== null,
      pushServiceInitialized: pushNotificationService.isNotificationSupported,
      hasPermission: pushNotificationService.hasPermission
    };
    
    // Additional checks for macOS notification system
    const additionalChecks = {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      isMacOS: navigator.platform.toUpperCase().indexOf('MAC') >= 0,
      isChrome: navigator.userAgent.includes('Chrome'),
      isSafari: navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'),
      isFirefox: navigator.userAgent.includes('Firefox'),
      documentHidden: document.hidden,
      documentVisibilityState: document.visibilityState,
      windowFocused: document.hasFocus(),
    };

    // Check system notification settings
    let systemNotificationInfo = '';
    if (additionalChecks.isMacOS) {
      systemNotificationInfo = `
macOS users: If notifications aren't showing:
1. System Preferences > Notifications & Focus
2. Find your browser (Chrome/Safari/Firefox)
3. Ensure "Allow Notifications" is enabled
4. Set alert style to "Alerts" or "Banners"
5. Make sure "Do Not Disturb" is off`;
    }

    console.log('Notification Status:', status);
    console.log('Additional Checks:', additionalChecks);
    alert(`Notification Debug Info:
${JSON.stringify(status, null, 2)}

Additional Info:
${JSON.stringify(additionalChecks, null, 2)}

${systemNotificationInfo}`);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h3 className="text-lg font-semibold mb-4">Notification Testing</h3>
      <div className="space-y-3">
        <button
          onClick={checkNotificationStatus}
          className="w-full btn-secondary text-left"
        >
          Check Notification Status
        </button>
        
        <button
          onClick={testBrowserNotification}
          disabled={isTestingBrowser}
          className="w-full btn-primary"
        >
          {isTestingBrowser ? 'Testing...' : 'Test Direct Browser Notification'}
        </button>
        
        <button
          onClick={testServiceWorkerNotification}
          disabled={isTestingService}
          className="w-full btn-primary"
        >
          {isTestingService ? 'Testing...' : 'Test Service Worker Notification'}
        </button>
        
        <button
          onClick={testPushEventSimulation}
          disabled={isTestingService}
          className="w-full btn-secondary"
        >
          {isTestingService ? 'Testing...' : 'Test Push Event Simulation'}
        </button>
        
        <div className="border-t pt-3 mt-3">
          <h4 className="text-md font-medium mb-2 text-gray-700">Backend API Tests</h4>
          
          <button
            onClick={testBackendAPI}
            disabled={isTestingAPI}
            className="w-full btn-primary mb-2"
          >
            {isTestingAPI ? 'Testing...' : 'Test Backend Simple Notification'}
          </button>
          
          <button
            onClick={testCustomNotification}
            disabled={isTestingAPI}
            className="w-full btn-secondary"
          >
            {isTestingAPI ? 'Testing...' : 'Test Custom Notification'}
          </button>
        </div>
      </div>
      
      <div className="mt-4 text-sm text-gray-600">
        <p><strong>Direct Browser:</strong> Tests basic browser notification API</p>
        <p><strong>Service Worker:</strong> Tests notifications through service worker registration</p>
        <p><strong>Push Event Simulation:</strong> Tests the push event handler (like real FCM messages)</p>
        <hr className="my-2" />
        <p><strong>Backend Simple:</strong> Tests the backend API with predefined content</p>
        <p><strong>Custom Notification:</strong> Tests the backend API with custom title and body</p>
      </div>
    </div>
  );
}
