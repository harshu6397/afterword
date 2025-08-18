import React from 'react';
import { Link } from 'react-router-dom';
import { PlayIcon, EyeIcon } from '@heroicons/react/24/outline';
import { YouTubePlayerCompact } from '../video/YouTubePlayer';
import { formatRelativeTime, getContentTypeColor, getContentTypeLabel } from '../../utils/helpers';
import type { ContentListItem } from '../../types/api';

interface RecentlyWatchedProps {
  contents: ContentListItem[];
  isLoading: boolean;
}

export const RecentlyWatched: React.FC<RecentlyWatchedProps> = ({ contents, isLoading }) => {
  // Filter contents that have YouTube URLs
  const videosWithUrls = contents.filter(content => content.youtube_url);

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Recently Watched Videos</h2>
            <p className="text-gray-600 mt-1">YouTube videos from your recent content</p>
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

  if (videosWithUrls.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Recently Watched Videos</h2>
            <p className="text-gray-600 mt-1">YouTube videos from your recent content</p>
          </div>
        </div>
        
        <div className="text-center py-12">
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
            <PlayIcon className="h-12 w-12 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-3">No videos yet</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Start creating content from YouTube videos to see them here
          </p>
          <Link
            to="/generate"
            className="btn-primary inline-flex items-center"
          >
            <PlayIcon className="h-4 w-4 mr-2" />
            Add Your First Video
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Recently Watched Videos</h2>
          <p className="text-gray-600 mt-1">YouTube videos from your recent content</p>
        </div>
        <Link
          to="/folders"
          className="btn-secondary text-sm"
        >
          View All
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {videosWithUrls.slice(0, 6).map((content) => (
          <div
            key={content.id}
            className="group bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all duration-200"
          >
            {/* Video Thumbnail */}
            <div className="relative">
              <YouTubePlayerCompact
                url={content.youtube_url!}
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
            </div>

            {/* Content Info */}
            <div className="p-4">
              <Link
                to={`/content/${content.id}`}
                className="block group-hover:text-blue-600 transition-colors"
              >
                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 leading-tight">
                  {content.title}
                </h3>
              </Link>
              
              <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                <span>{formatRelativeTime(content.created_at)}</span>
                {content.word_count && (
                  <span>{content.word_count} words</span>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between">
                <Link
                  to={`/content/${content.id}`}
                  className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  <EyeIcon className="h-4 w-4 mr-1" />
                  View Content
                </Link>
                
                <a
                  href={content.youtube_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-sm text-gray-500 hover:text-red-600 transition-colors"
                  title="Watch on YouTube"
                >
                  <PlayIcon className="h-4 w-4 mr-1" />
                  YouTube
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {videosWithUrls.length > 6 && (
        <div className="mt-6 text-center">
          <Link
            to="/folders"
            className="btn-secondary"
          >
            View All {videosWithUrls.length} Videos
          </Link>
        </div>
      )}
    </div>
  );
};
