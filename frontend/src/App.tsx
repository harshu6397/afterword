import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { pushNotificationService } from './services/pushNotificationService';
import { ProtectedRoute, PublicRoute } from './components/auth/ProtectedRoute';

// Page imports
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EmailVerificationPage from './pages/EmailVerificationPage';
import DashboardPage from './pages/DashboardPage';
import ContentGenerationPage from './pages/ContentGenerationPage';
import ContentDetailPage from './pages/ContentDetailPage';
import FoldersPage from './pages/FoldersPage';
import FolderDetailPage from './pages/FolderDetailPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import SharedContentPage from './pages/SharedContentPage';
import SharedLinksPage from './pages/SharedLinksPage';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  // Initialize push notification service
  useEffect(() => {
    pushNotificationService.initialize().catch(console.error);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <div className="min-h-screen bg-gray-50">
            <Routes>
              {/* Public routes */}
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <RegisterPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/verify-email"
                element={<EmailVerificationPage />}
              />
              
              {/* Public shared content route */}
              <Route
                path="/shared/:shareToken"
                element={<SharedContentPage />}
              />

              {/* Protected routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requireVerification>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/generate"
                element={
                  <ProtectedRoute requireVerification>
                    <ContentGenerationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/content/:id"
                element={
                  <ProtectedRoute requireVerification>
                    <ContentDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/folders"
                element={
                  <ProtectedRoute requireVerification>
                    <FoldersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/folders/:id"
                element={
                  <ProtectedRoute requireVerification>
                    <FolderDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/shared-links"
                element={
                  <ProtectedRoute requireVerification>
                    <SharedLinksPage />
                  </ProtectedRoute>
                }
              />

              {/* Redirect root to login for now to avoid loops */}
              <Route path="/" element={<Navigate to="/login" replace />} />

              {/* Catch all route - redirect to login */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </div>

          {/* Toast notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
