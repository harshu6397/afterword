// Service Worker for Push Notifications
const CACHE_NAME = 'afterword-v2';
const urlsToCache = [
  '/',
  '/manifest.json'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(urlsToCache);
      })
      .catch((error) => {
        console.log('Cache install failed:', error);
      })
  );
});

// Fetch event - serve from cache when offline
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        return response || fetch(event.request);
      })
  );
});

// Handle push notification logic (extracted for reuse)
function handlePushEvent(event) {
  console.log('Handling push event:', event);

  let notificationData = {
    title: 'Afterword',
    body: 'You have a new notification',
    icon: '/icon-192x192.svg',
    badge: '/badge-72x72.svg',
    tag: 'afterword-notification',
    data: {}
  };

  // Parse push data if available
  if (event.data) {
    try {
      let pushData;
      
      // Try to parse as JSON first (FCM messages)
      try {
        pushData = event.data.json();
      } catch (jsonError) {
        // If JSON parsing fails, try to get as text (local test messages)
        const textData = event.data.text();
        console.log('Push data as text:', textData);
        
        // If it's just plain text, create a simple notification
        if (textData && typeof textData === 'string') {
          pushData = {
            title: textData.includes('Test') ? 'Test Notification' : 'Notification',
            body: textData,
            icon: '/icon-192x192.svg',
            tag: 'text-notification'
          };
        } else {
          throw new Error('Could not parse push data');
        }
      }
      
      if (pushData) {
        notificationData = {
          title: pushData.title || notificationData.title,
          body: pushData.body || notificationData.body,
          icon: pushData.icon || notificationData.icon,
          image: pushData.image,
          badge: pushData.badge || notificationData.badge,
          tag: pushData.tag || notificationData.tag,
          requireInteraction: pushData.requireInteraction || false,
          silent: pushData.silent || false,
          data: pushData.data || {}
        };
      }
    } catch (error) {
      console.error('Error parsing push data:', error);
      // Use default notification data if parsing fails
    }
  }

  // Show notification
  console.log('About to show notification with data:', notificationData);
  console.log('Registration object:', self.registration);
  console.log('Notification permission:', Notification.permission);
  
  const notificationOptions = {
    body: notificationData.body,
    icon: notificationData.icon,
    image: notificationData.image,
    badge: notificationData.badge,
    tag: notificationData.tag,
    requireInteraction: true, // Force notifications to stay visible
    silent: false, // Ensure notifications make sound
    data: notificationData.data,
    timestamp: Date.now(), // Add timestamp for uniqueness
    actions: [
      {
        action: 'open',
        title: 'Open App',
        icon: '/icon-24x24.svg'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/close-24x24.svg'
      }
    ]
  };
  
  console.log('Notification options:', notificationOptions);
  
  return self.registration.showNotification(notificationData.title, notificationOptions)
    .then((result) => {
      console.log('Notification successfully queued for display, result:', result);
      console.log('Active notifications after show:', self.registration.getNotifications ? 'getNotifications available' : 'getNotifications not available');
      
      // Try to get active notifications to verify it was created
      if (self.registration.getNotifications) {
        return self.registration.getNotifications().then(notifications => {
          console.log('Active notifications count:', notifications.length);
          notifications.forEach((notif, index) => {
            console.log(`Notification ${index}:`, {
              title: notif.title,
              body: notif.body,
              tag: notif.tag,
              timestamp: notif.timestamp
            });
          });
        });
      }
    })
    .catch((error) => {
      console.error('Failed to show notification:', error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      throw error;
    });
}

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  const notificationPromise = handlePushEvent(event);
  event.waitUntil(notificationPromise);
});

// Notification click event - handle user interaction
self.addEventListener('notificationclick', (event) => {
  console.log('Notification click received:', event);

  event.notification.close();

  // Handle different actions
  if (event.action === 'close') {
    return;
  }

  // Default action or 'open' action
  const urlToOpen = event.notification.data?.url || '/dashboard';
  
  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((clientList) => {
      // Check if app is already open
      const existingClient = clientList.find(client => {
        return client.url.includes(self.location.origin);
      });

      if (existingClient) {
        // Focus existing window and navigate
        existingClient.focus();
        if (urlToOpen !== '/dashboard') {
          existingClient.navigate(urlToOpen);
        }
        
        // Send message to client about notification interaction
        existingClient.postMessage({
          type: 'push-notification',
          action: 'clicked',
          payload: event.notification.data
        });
      } else {
        // Open new window
        clients.openWindow(self.location.origin + urlToOpen);
      }
    })
  );
});

// Background sync event (for future offline support)
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  try {
    // Perform background sync operations
    console.log('Background sync completed');
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Message handler for simulated push events
self.addEventListener('message', (event) => {
  console.log('Service worker received message:', event.data);
  
  if (event.data && event.data.type === 'SIMULATE_PUSH') {
    // Simulate a push event by calling the push handler directly
    const simulatedPushEvent = {
      data: {
        json: () => JSON.parse(event.data.data),
        text: () => event.data.data
      }
    };
    
    // Call the push handler
    handlePushEvent(simulatedPushEvent);
  }
});