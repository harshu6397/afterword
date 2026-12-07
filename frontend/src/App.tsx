import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { pushNotificationService } from './services/pushNotificationService';
import { ProtectedRoute, PublicRoute } from './components/auth/ProtectedRoute';

// Page imports
import HomePage from './pages/HomePage';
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
    <ThemeProvider>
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

              {/* Public home page (logged-in users get a "Go to dashboard" button) */}
              <Route path="/" element={<HomePage />} />

              {/* Unknown paths go home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>

          {/* Toast notifications */}
          <Toaster
            position="top-right"
            gutter={8}
            containerStyle={{
              top: 20,
              right: 20,
            }}
            toastOptions={{
              duration: 3000,
              style: {
                background: '#363636',
                color: '#fff',
                maxWidth: '400px',
                padding: '12px 16px',
                fontSize: '14px',
              },
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
                style: {
                  background: '#10b981',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
                style: {
                  background: '#ef4444',
                },
              },
            }}
          />
        </AuthProvider>
      </Router>
    </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
