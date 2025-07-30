import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChartBarIcon,
  CogIcon,
  UserIcon,
  BellIcon,
  ShieldCheckIcon,
  CreditCardIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { apiClient } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  formatWordCount,
  formatProcessingTime,
  getSubscriptionTierColor,
} from '../utils/helpers';

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('usage');

  const { data: usageStats } = useQuery({
    queryKey: ['usage-stats', 30],
    queryFn: () => apiClient.getUsageStats(30),
  });

  const tabs = [
    { id: 'usage', name: 'Usage Statistics', icon: ChartBarIcon },
    { id: 'profile', name: 'Profile', icon: UserIcon },
    { id: 'preferences', name: 'Preferences', icon: CogIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'security', name: 'Security', icon: ShieldCheckIcon },
    { id: 'billing', name: 'Billing', icon: CreditCardIcon },
  ];

  const renderUsageStats = () => {
    if (!usageStats) {
      return <div className="text-center py-8 text-gray-500">Loading usage statistics...</div>;
    }

    const stats = usageStats.usage_stats;
    const quotaUsage = usageStats.quota_usage;

    return (
      <div className="space-y-6">
        {/* Current Plan */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Plan</h3>
          <div className="flex items-center justify-between">
            <div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSubscriptionTierColor(user?.subscription_tier || 'free')}`}>
                {(user?.subscription_tier || 'free').toUpperCase()}
              </span>
              <p className="text-gray-600 mt-2">
                {user?.subscription_tier === 'free' ? 'Basic features with limited usage' :
                 user?.subscription_tier === 'essential' ? 'Enhanced features with increased limits' :
                 user?.subscription_tier === 'advanced' ? 'Advanced features with higher limits' :
                 'Full access to all features'}
              </p>
            </div>
            <button className="btn-primary">Upgrade Plan</button>
          </div>
        </div>

        {/* Usage Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card text-center">
            <div className="text-3xl font-bold text-blue-600">
              {stats.actions_by_type.generate_content || 0}
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">Content Generated</div>
            <div className="text-xs text-gray-500">This month</div>
          </div>
          
          <div className="card text-center">
            <div className="text-3xl font-bold text-green-600">
              {formatWordCount(
                Object.values(stats.content_types_generated).reduce((a: number, b: number) => a + b, 0) * 500
              )}
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">Words Generated</div>
            <div className="text-xs text-gray-500">Estimated total</div>
          </div>
          
          <div className="card text-center">
            <div className="text-3xl font-bold text-purple-600">
              {stats.total_processing_time > 0 ? formatProcessingTime(stats.total_processing_time) : '0s'}
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">Processing Time</div>
            <div className="text-xs text-gray-500">Total time</div>
          </div>
        </div>

        {/* Content Types */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Content Types Generated</h3>
          <div className="space-y-3">
            {Object.entries(stats.content_types_generated).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-gray-900 capitalize">{type.replace('_', ' ')}</span>
                <span className="text-gray-600">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Rate Limits */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Rate Limits</h3>
          {quotaUsage ? (
            <div className="space-y-4">
              {quotaUsage.content_generation && (
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Content Generation</span>
                    <span>{quotaUsage.content_generation.used || 0} / {quotaUsage.content_generation.limit || 0}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, ((quotaUsage.content_generation.used || 0) / (quotaUsage.content_generation.limit || 1)) * 100)}%`
                      }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Resets {quotaUsage.content_generation.reset_at ? new Date(quotaUsage.content_generation.reset_at).toLocaleDateString() : 'Unknown'}
                  </div>
                </div>
              )}

              {quotaUsage.api_requests && (
                <div>
                  <div className="flex justify-between text-sm">
                    <span>API Requests</span>
                    <span>{quotaUsage.api_requests.used || 0} / {quotaUsage.api_requests.limit || 0}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, ((quotaUsage.api_requests.used || 0) / (quotaUsage.api_requests.limit || 1)) * 100)}%`
                      }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Resets {quotaUsage.api_requests.reset_at ? new Date(quotaUsage.api_requests.reset_at).toLocaleDateString() : 'Unknown'}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              No quota information available
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'usage':
        return renderUsageStats();
      case 'profile':
        return (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h3>
            <p className="text-gray-600">Profile settings coming soon...</p>
          </div>
        );
      case 'preferences':
        return (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Preferences</h3>
            <p className="text-gray-600">Preference settings coming soon...</p>
          </div>
        );
      case 'notifications':
        return (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Notification Settings</h3>
            <p className="text-gray-600">Notification settings coming soon...</p>
          </div>
        );
      case 'security':
        return (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Security Settings</h3>
            <p className="text-gray-600">Security settings coming soon...</p>
          </div>
        );
      case 'billing':
        return (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Billing & Subscription</h3>
            <p className="text-gray-600">Billing settings coming soon...</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Settings</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <tab.icon className="h-5 w-5 mr-3" />
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}