// Firebase Configuration Template
// Copy this file to firebase.ts and fill in your actual values

export const firebaseConfig = {
  apiKey: "AIzaSyA60pGsQX4JFEdYX7SkSd9PB2sNTJmW9gc",
  authDomain: "yt-notes-af09b.firebaseapp.com",
  projectId: "yt-notes-af09b",
  storageBucket: "yt-notes-af09b.firebasestorage.app",
  messagingSenderId: "685738165853",
  appId: "1:685738165853:web:133a17dec203f8a910afb4",
  measurementId: "G-3ERXJF7NG0"
};

// VAPID key from Firebase Console -> Project Settings -> Cloud Messaging -> Web Push Certificates
export const vapidKey = "BL9gvgBna0QfasehJJ9go2TeRD7CY3r9ob9rwN_Xy6HGU-6XHdYBhJhNRo4sofxXKFc9WcdX1JzEydOyaNoU0tI";

// Alternative: Use environment variables (recommended for production)xx
export const firebaseConfigFromEnv = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export const vapidKeyFromEnv = import.meta.env.VITE_FIREBASE_VAPID_KEY;