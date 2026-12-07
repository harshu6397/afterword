import { useState, useEffect } from 'react';
import { BarChart3, Gem } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmationModal } from '../components/modals/ConfirmationModal';
import { SubscriptionModal } from '../components/modals/SubscriptionModal';
import { DashboardCharts } from '../components/charts/DashboardCharts';
import { RecentActivity } from '../components/dashboard/RecentActivity';
import { useConfirmation } from '../hooks/useConfirmation';
import { apiClient } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  getSubscriptionTierColor,
} from '../utils/helpers';

export default function DashboardPage() {
  const { user } = useAuth();
  const { confirmation, hideConfirmation, handleConfirm } = useConfirmation();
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
  const { data: contentStats } = useQuery({
    queryKey: ['content-stats'],
    queryFn: () => apiClient.getContentStats(),
  });

  // Fetch usage stats
  const { data: usageStats } = useQuery({
    queryKey: ['usage-stats'],
    queryFn: () => apiClient.getUsageStats(7), // Last 7 days
  });

  // Extract data from content stats
  const totalContentCount = contentStats?.total_count || 0;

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
                {getWelcomeMessage()}, {user?.full_name || user?.username}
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
              <span className="stat-num text-green-600">{totalContentCount}</span>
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
                <Gem className="h-5 w-5 text-white" aria-hidden="true" />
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
                <BarChart3 className="h-5 w-5 text-white" aria-hidden="true" />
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

        {/* Recent Activity - Combined Videos and Content */}
        <div className="mb-8">
          <RecentActivity />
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