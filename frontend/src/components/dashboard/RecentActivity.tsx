import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  EyeIcon, 
  DocumentTextIcon,
  ClockIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { YouTubePlayerCompact } from '../video/YouTubePlayer';
import { apiClient } from '../../lib/api';
import { 
  formatRelativeTime, 
  getContentTypeColor, 
  getContentTypeLabel,
  formatWordCount,
  getStatusColor
} from '../../utils/helpers';

interface RecentActivityProps {
  isLoading?: boolean;
}

export const RecentActivity: React.FC<RecentActivityProps> = ({ isLoading = false }) => {
  // Fetch recent content
  const { data: contentStats, isLoading: contentLoading } = useQuery({
    queryKey: ['content-stats'],
    queryFn: () => apiClient.getContentStats(),
  });

  const recentContent = contentStats?.recent_content || [];
  const isLoadingData = contentLoading || isLoading;

  if (isLoadingData) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Recent Activity</h2>
            <p className="text-gray-600 mt-1">Your latest content with videos</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg aspect-video mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (recentContent.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Recent Activity</h2>
            <p className="text-gray-600 mt-1">Your latest content with videos</p>
          </div>
        </div>
        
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
      </div>
    );
  }

  return (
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recentContent.map((content) => (
          <div
            key={content.id}
            className="group bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all duration-200"
          >
            {/* YouTube Video at the top if available */}
            {content.youtube_url && (
              <div className="relative">
                <YouTubePlayerCompact
                  url={content.youtube_url}
                  title={content.title}
                  className="w-full"
                />
                
                {/* Content Type Badge */}
                <div className="absolute top-2 left-2">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${getContentTypeColor(
                      content.content_type
                    )}`}
                  >
                    {getContentTypeLabel(content.content_type)}
                  </span>
                </div>

                {/* Status Badge */}
                <div className="absolute top-2 right-2">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                      content.status
                    )}`}
                  >
                    {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                  </span>
                </div>
              </div>
            )}

            {/* Content Info */}
            <div className="p-6">
              {/* If no YouTube URL, show badges here */}
              {!content.youtube_url && (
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
                </div>
              )}

              <Link
                to={`/content/${content.id}`}
                className="block group-hover:text-blue-600 transition-colors"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-3 line-clamp-2 leading-tight">
                  {content.title}
                </h3>
              </Link>
              
              {/* Statistics */}
              <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 mr-1" />
                  {formatRelativeTime(content.created_at)}
                </div>
                {content.word_count && (
                  <div className="font-medium">{formatWordCount(content.word_count)} words</div>
                )}
              </div>

              {/* Processing time if available */}
              {content.processing_time && (
                <div className="text-xs text-gray-400 mb-4">
                  {(content.processing_time / 1000).toFixed(1)}s processing
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between">
                <Link
                  to={`/content/${content.id}`}
                  className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  <EyeIcon className="h-4 w-4 mr-1" />
                  View Content
                </Link>
                
                {/* Show YouTube link if available */}
                {content.youtube_url && (
                  <a
                    href={content.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm text-gray-500 hover:text-red-600 transition-colors"
                    title="Watch on YouTube"
                  >
                    <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                    YouTube
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Show more link */}
      {recentContent.length >= 3 && (
        <div className="mt-6 text-center">
          <Link
            to="/folders"
            className="btn-secondary"
          >
            View All Content
          </Link>
        </div>
      )}
    </div>
  );
};
