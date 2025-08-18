import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  DocumentTextIcon,
  ClockIcon,
  EyeIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmationModal } from '../components/modals/ConfirmationModal';
import { SubscriptionModal } from '../components/modals/SubscriptionModal';
import { DashboardCharts } from '../components/charts/DashboardCharts';
import { useConfirmation } from '../hooks/useConfirmation';
import { apiClient } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  formatRelativeTime,
  getContentTypeLabel,
  getContentTypeColor,
  getStatusColor,
  getSubscriptionTierColor,
  formatWordCount,
  formatProcessingTime,
} from '../utils/helpers';
import { NotificationTester } from '../components/notifications/NotificationTester';
import { SystemNotificationChecker } from '../components/notifications/SystemNotificationChecker';
import { PushSubscriptionDebugger } from '../components/notifications/PushSubscriptionDebugger';

export default function DashboardPage() {
  const { user } = useAuth();
  const { confirmation, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // Handle checkout success/cancel
  useEffect(() => {
    const checkout = searchParams.get('checkout');
    if (checkout === 'success') {
      toast.success('Payment successful! Your subscription has been activated.');
      // Remove the checkout parameter from URL
      setSearchParams(prev => {
        prev.delete('checkout');
        return prev;
      });
    } else if (checkout === 'cancelled') {
      toast.error('Payment was cancelled. You can try again anytime.');
      // Remove the checkout parameter from URL
      setSearchParams(prev => {
        prev.delete('checkout');
        return prev;
      });
    }
  }, [searchParams, setSearchParams]);

  // Fetch user's content statistics
  const { data: contentStats, isLoading: contentStatsLoading, refetch: refetchContentStats } = useQuery({
    queryKey: ['content-stats'],
    queryFn: () => apiClient.getContentStats(),
  });

  // Fetch usage stats
  const { data: usageStats } = useQuery({
    queryKey: ['usage-stats'],
    queryFn: () => apiClient.getUsageStats(7), // Last 7 days
  });

  // Extract data from content stats
  const contents = contentStats?.recent_content || [];
  const totalContentCount = contentStats?.total_count || 0;
  const contentsLoading = contentStatsLoading;

  const handleDeleteContent = async (contentId: number) => {
    showConfirmation({
      title: 'Delete Content',
      message: 'Are you sure you want to delete this content? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await apiClient.deleteContent(contentId);
          refetchContentStats();
        } catch (error) {
          console.error('Failed to delete content:', error);
        }
      },
    });
  };

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };


  return (
    <AppLayout>
      {/* <NotificationTester /> */}
      
      <div className="max-w-7xl mx-auto">
        {/* <PushSubscriptionDebugger /> */}
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-black opacity-10"></div>
            <div className="relative">
              <h1 className="text-3xl font-bold mb-2">
                {getWelcomeMessage()}, {user?.full_name || user?.username}! 👋
              </h1>
              <p className="text-blue-100 text-lg">
                Ready to transform some YouTube videos into amazing content?
              </p>
              <div className="mt-4 flex items-center space-x-4 text-blue-200 text-sm">
                <span className={`px-3 py-1 rounded-full font-medium ${getSubscriptionTierColor(user?.subscription_tier || 'free')}`}>
                  {(user?.subscription_tier || 'free').toUpperCase()} Plan
                </span>
                <span>{totalContentCount} content pieces created</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Link
            to="/generate"
            className="group relative bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 rounded-xl p-6 transition-all duration-200 hover:shadow-lg border border-blue-200"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-600 rounded-lg group-hover:bg-blue-700 transition-colors">
                <PlusIcon className="h-6 w-6 text-white" />
              </div>
              <span className="text-blue-600 group-hover:text-blue-700 font-semibold text-sm">Start →</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Generate Content
            </h3>
            <p className="text-gray-600 text-sm">
              Turn YouTube videos into blogs, articles, or notes
            </p>
          </Link>

          <Link
            to="/folders"
            className="group bg-white hover:bg-gray-50 rounded-xl p-6 transition-all duration-200 hover:shadow-lg border border-gray-200"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-600 rounded-lg">
                <DocumentTextIcon className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-green-600">{totalContentCount}</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              My Content
            </h3>
            <p className="text-gray-600 text-sm">
              {totalContentCount} piece{totalContentCount !== 1 ? 's' : ''} created
            </p>
          </Link>

          <div 
            className="group bg-white hover:bg-gray-50 rounded-xl p-6 transition-all duration-200 hover:shadow-lg border border-gray-200 cursor-pointer" 
            onClick={() => setShowSubscriptionModal(true)}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-600 rounded-lg">
                <span className="text-white font-bold text-lg">💎</span>
              </div>
              {user?.subscription_tier === 'free' && (
                <span className="text-blue-600 group-hover:text-blue-700 font-semibold text-sm">Upgrade →</span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Subscription
            </h3>
            <p className="text-gray-600 text-sm">
              {(user?.subscription_tier || 'free').toUpperCase()} Plan
            </p>
          </div>

          <Link
            to="/settings?tab=billing"
            className="group bg-white hover:bg-gray-50 rounded-xl p-6 transition-all duration-200 hover:shadow-lg border border-gray-200"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-yellow-600 rounded-lg">
                <span className="text-white font-bold text-lg">📊</span>
              </div>
              <span className="text-yellow-600 group-hover:text-yellow-700 font-semibold text-sm">View →</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Analytics
            </h3>
            <p className="text-gray-600 text-sm">
              Usage stats & billing
            </p>
          </Link>
        </div>

        {/* Charts and Analytics */}
        <DashboardCharts usageStats={usageStats} />

        {/* Recent Content */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Recent Content</h2>
              <p className="text-gray-600 mt-1">Your latest content generations</p>
            </div>
            <div className="flex space-x-3">
              <Link
                to="/folders"
                className="btn-secondary text-sm"
              >
                View All
              </Link>
              <Link
                to="/generate"
                className="btn-primary text-sm"
              >
                <PlusIcon className="h-4 w-4 mr-1" />
                Create New
              </Link>
            </div>
          </div>

          {contentsLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                  <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : contents.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <DocumentTextIcon className="h-12 w-12 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Ready to get started?</h3>
              <p className="text-gray-600 mb-8 max-w-md mx-auto text-lg">
                Transform your first YouTube video into amazing content. It only takes a few seconds!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/generate" className="btn-primary text-lg px-8 py-3">
                  <PlusIcon className="h-5 w-5 mr-2" />
                  Generate Your First Content
                </Link>
                <Link to="/folders" className="btn-secondary text-lg px-8 py-3">
                  Browse Examples
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {contents.map((content) => (
                <div
                  key={content.id}
                  className="group bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg hover:border-blue-300 transition-all duration-200"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-3 py-1 text-xs font-medium rounded-full ${getContentTypeColor(
                          content.content_type
                        )}`}
                      >
                        {getContentTypeLabel(content.content_type)}
                      </span>
                      <span
                        className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                          content.status
                        )}`}
                      >
                        {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        to={`/content/${content.id}`}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View content"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDeleteContent(content.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete content"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  <Link to={`/content/${content.id}`} className="block">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {content.title}
                    </h3>
                    
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <div className="flex items-center">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        {formatRelativeTime(content.created_at)}
                      </div>
                      {content.word_count && (
                        <div className="font-medium">{formatWordCount(content.word_count)} words</div>
                      )}
                    </div>
                    
                    {content.processing_time && (
                      <div className="text-xs text-gray-400 mt-2">
                        {formatProcessingTime(content.processing_time)} processing
                      </div>
                    )}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmation.isOpen}
        onClose={hideConfirmation}
        onConfirm={handleConfirm}
        title={confirmation.title}
        message={confirmation.message}
        confirmText={confirmation.confirmText}
        cancelText={confirmation.cancelText}
        variant={confirmation.variant}
      />
      
      {/* Subscription Modal */}
      <SubscriptionModal 
        isOpen={showSubscriptionModal} 
        onClose={() => setShowSubscriptionModal(false)} 
      />
    </AppLayout>
  );
}