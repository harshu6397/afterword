import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  PlusIcon,
  DocumentTextIcon,
  ClockIcon,
  EyeIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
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

export default function DashboardPage() {
  const { user } = useAuth();

  // Fetch user's content
  const { data: contents = [], isLoading: contentsLoading, refetch: refetchContents } = useQuery({
    queryKey: ['my-contents'],
    queryFn: () => apiClient.getMyContents({ limit: 10 }),
  });

  // Fetch usage stats
  const { data: usageStats } = useQuery({
    queryKey: ['usage-stats'],
    queryFn: () => apiClient.getUsageStats(7), // Last 7 days
  });

  const handleDeleteContent = async (contentId: number) => {
    if (window.confirm('Are you sure you want to delete this content?')) {
      try {
        await apiClient.deleteContent(contentId);
        refetchContents();
      } catch (error) {
        console.error('Failed to delete content:', error);
      }
    }
  };

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const quickStats = usageStats ? [
    {
      name: 'Content Generated',
      value: usageStats.usage_stats.actions_by_type.generate_content || 0,
      subtext: 'This week',
    },
    {
      name: 'Total Words',
      value: formatWordCount(
        Object.values(usageStats.usage_stats.content_types_generated).reduce((a, b) => a + b, 0) * 500 // Rough estimate
      ),
      subtext: 'Generated',
    },
    {
      name: 'Processing Time',
      value: usageStats.usage_stats.total_processing_time > 0 
        ? formatProcessingTime(usageStats.usage_stats.total_processing_time)
        : '0s',
      subtext: 'Total time',
    },
  ] : [];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            {getWelcomeMessage()}, {user?.full_name || user?.username}!
          </h1>
          <p className="text-gray-600 mt-1">
            Ready to transform some YouTube videos into amazing content?
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Link
            to="/generate"
            className="card hover:shadow-lg transition-shadow duration-200 group cursor-pointer"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <PlusIcon className="h-8 w-8 text-blue-600 group-hover:text-blue-700" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900 group-hover:text-blue-700">
                  Generate Content
                </h3>
                <p className="text-gray-600 text-sm">
                  Turn YouTube videos into blogs, articles, or notes
                </p>
              </div>
            </div>
          </Link>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <DocumentTextIcon className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">My Content</h3>
                <p className="text-gray-600 text-sm">
                  {contents.length} piece{contents.length !== 1 ? 's' : ''} created
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSubscriptionTierColor(user?.subscription_tier || 'free')}`}>
                  {(user?.subscription_tier || 'free').toUpperCase()}
                </span>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">Subscription</h3>
                <p className="text-gray-600 text-sm">Current plan</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        {quickStats.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {quickStats.map((stat) => (
              <div key={stat.name} className="card text-center">
                <div className="text-2xl font-bold text-blue-600">{stat.value}</div>
                <div className="text-sm font-medium text-gray-900 mt-1">{stat.name}</div>
                <div className="text-xs text-gray-500">{stat.subtext}</div>
              </div>
            ))}
          </div>
        )}

        {/* Recent Content */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Recent Content</h2>
            <Link
              to="/generate"
              className="btn-primary text-sm"
            >
              <PlusIcon className="h-4 w-4 mr-1" />
              Create New
            </Link>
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
            <div className="text-center py-12">
              <DocumentTextIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No content yet</h3>
              <p className="text-gray-600 mb-6">
                Get started by generating your first piece of content from a YouTube video.
              </p>
              <Link to="/generate" className="btn-primary">
                Generate Your First Content
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {contents.map((content) => (
                <div
                  key={content.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${getContentTypeColor(
                            content.content_type
                          )}`}
                        >
                          {getContentTypeLabel(content.content_type)}
                        </span>
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${getStatusColor(
                            content.status
                          )}`}
                        >
                          {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                        </span>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-1 truncate">
                        {content.title}
                      </h3>
                      <div className="flex items-center text-sm text-gray-500 space-x-4">
                        <div className="flex items-center">
                          <ClockIcon className="h-4 w-4 mr-1" />
                          {formatRelativeTime(content.created_at)}
                        </div>
                        {content.word_count && (
                          <div>{formatWordCount(content.word_count)} words</div>
                        )}
                        {content.processing_time && (
                          <div>{formatProcessingTime(content.processing_time)} processing</div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <Link
                        to={`/content/${content.id}`}
                        className="p-2 text-gray-400 hover:text-gray-600"
                        title="View content"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDeleteContent(content.id)}
                        className="p-2 text-gray-400 hover:text-red-600"
                        title="Delete content"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}