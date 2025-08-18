import { apiClient } from '../lib/api';
import { vapidKey, vapidKeyFromEnv } from '../config/firebase';
import type { PushMessageData, NotificationPayload } from '../types/notifications';

class PushNotificationService {
  private isSupported: boolean = false;
  private permission: NotificationPermission = 'default';
  private registration: ServiceWorkerRegistration | null = null;

  constructor() {
    this.checkSupport();
  }

  private checkSupport(): void {
    this.isSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    this.permission = this.isSupported ? Notification.permission : 'denied';
  }

  async initialize(): Promise<boolean> {
    if (!this.isSupported) {
      console.warn('Push notifications are not supported in this browser');
      return false;
    }

    try {
      // Register service worker
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });
      
      // Wait for service worker to be ready
      await navigator.serviceWorker.ready;
      
      console.log('Service Worker registered successfully', this.registration);

      // Set up message listener for foreground notifications
      navigator.serviceWorker.addEventListener('message', this.handleServiceWorkerMessage.bind(this));

      this.isSupported = true;
      return true;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isSupported) {
      return false;
    }

    try {
      this.permission = await Notification.requestPermission();
      return this.permission === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async subscribeToPush(): Promise<string | null> {
    if (!this.registration || this.permission !== 'granted') {
      return null;
    }

    try {
      // Subscribe to push notifications using VAPID key (prefer env var for production)
      const activeVapidKey = vapidKeyFromEnv || vapidKey;
      console.log('Using VAPID key:', activeVapidKey);
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(activeVapidKey)
      });

      // Get the full subscription object
      const subscriptionJSON = subscription.toJSON();
      console.log('Push subscription successful:', subscriptionJSON);
      
      // Convert subscription to a token for identification (keep existing format for compatibility)
      const token = btoa(JSON.stringify(subscriptionJSON)).replace(/[+/=]/g, '');

      // Register with backend - include all Web Push subscription data
      await apiClient.registerFCMToken({
        token,
        device_type: 'WEB',
        device_name: `${navigator.platform} - ${navigator.userAgent.split(' ')[0]}`,
        endpoint: subscriptionJSON.endpoint,
        p256dh_key: subscriptionJSON.keys?.p256dh,
        auth_key: subscriptionJSON.keys?.auth,
        user_agent: navigator.userAgent
      });

      console.log('Push subscription successful');
      return token;
    } catch (error) {
      console.error('Push subscription failed:', error);
      return null;
    }
  }

  async unsubscribeFromPush(): Promise<boolean> {
    if (!this.registration) {
      return false;
    }

    try {
      const subscription = await this.registration.pushManager.getSubscription();
      if (subscription) {
        const token = btoa(JSON.stringify(subscription.toJSON())).replace(/[+/=]/g, '');
        
        // Unregister from backend first
        await apiClient.unregisterPushSubscription(token);
        
        // Then unsubscribe locally
        await subscription.unsubscribe();
        console.log('Push unsubscription successful');
      }
      return true;
    } catch (error) {
      console.error('Push unsubscription failed:', error);
      return false;
    }
  }

  async showNotification(payload: NotificationPayload): Promise<void> {
    if (!this.registration || this.permission !== 'granted') {
      return;
    }

    try {
      const options: NotificationOptions = {
        body: payload.body,
        icon: payload.icon || '/icon-192x192.svg',
        badge: payload.badge || '/badge-72x72.svg',
        tag: payload.tag,
        requireInteraction: payload.requireInteraction || false,
        silent: payload.silent || false,
        data: payload.data
      };

      // Add extended properties that may not be in the base type
      const extendedOptions = options as any;
      if (payload.image) {
        extendedOptions.image = payload.image;
      }
      if (payload.timestamp) {
        extendedOptions.timestamp = payload.timestamp;
      }
      if (payload.actions) {
        extendedOptions.actions = payload.actions;
      }

      await this.registration.showNotification(payload.title, extendedOptions);
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  }

  private handleServiceWorkerMessage(event: MessageEvent): void {
    if (event.data && event.data.type === 'push-notification') {
      const data: PushMessageData = event.data.payload;
      
      // Handle notification click actions
      if (data.url) {
        window.open(data.url, '_blank');
      }

      // Update UI with new notification
      this.notifyUI(data);
    }
  }

  private notifyUI(data: PushMessageData): void {
    // Dispatch custom event for UI components to listen to
    window.dispatchEvent(new CustomEvent('push-notification-received', {
      detail: data
    }));
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Getters
  get isNotificationSupported(): boolean {
    return this.isSupported;
  }

  get notificationPermission(): NotificationPermission {
    return this.permission;
  }

  get hasPermission(): boolean {
    return this.permission === 'granted';
  }

  get serviceWorkerRegistration(): ServiceWorkerRegistration | null {
    return this.registration;
  }
}

// Create and export singleton
export const pushNotificationService = new PushNotificationService();
export default pushNotificationService;