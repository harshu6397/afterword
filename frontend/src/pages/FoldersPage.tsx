import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  FolderIcon,
  MagnifyingGlassIcon,
  DocumentIcon,
  ClockIcon,
  PlayIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { SubscriptionModal } from '../components/modals/SubscriptionModal';
import { apiClient } from '../lib/api';
import { formatRelativeTime, getContentTypeColor, getContentTypeLabel } from '../utils/helpers';

export default function FoldersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const navigate = useNavigate();

  const { data: folders = [], isLoading, error } = useQuery({
    queryKey: ['folders'],
    queryFn: () => apiClient.getFolders(),
  });

  // Filter folders based on search term
  const filteredFolders = folders.filter(folder =>
    folder.folder_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    folder.video_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    folder.content_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFolderClick = (folderId: number) => {
    navigate(`/folders/${folderId}`);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-48 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Folders</h1>
          <p className="text-gray-600 mb-6">There was an error loading your folders. Please try again.</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            Retry
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Folders</h1>
              <p className="text-gray-600 mt-1">
                Organize your content by folders. Each folder contains versions of content generated from a specific YouTube video.
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-500">
                {folders.length} folder{folders.length !== 1 ? 's' : ''}
              </div>
              <button
                onClick={() => navigate('/generate')}
                className="btn-primary flex items-center px-4 py-2"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Folder
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
              placeholder="Search folders..."
            />
          </div>
        </div>

        {/* Folders Grid */}
        {filteredFolders.length === 0 ? (
          <div className="text-center py-16">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-2xl flex items-center justify-center mb-6">
              <FolderIcon className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">
              {searchTerm ? 'No folders match your search' : 'No folders yet'}
            </h3>
            <p className="text-gray-600 mb-8 max-w-md mx-auto leading-relaxed">
              {searchTerm 
                ? 'Try adjusting your search terms or create a new folder by generating content.'
                : 'Organize your content by creating folders. Each YouTube video you process will create a new folder with all its versions.'
              }
            </p>
            <div className="flex justify-center space-x-4">
              {!searchTerm && (
                <button
                  onClick={() => navigate('/generate')}
                  className="btn-primary flex items-center px-6 py-3"
                >
                  <PlusIcon className="h-5 w-5 mr-2" />
                  Generate Your First Content
                </button>
              )}
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="btn-secondary flex items-center px-6 py-3"
                >
                  Clear Search
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFolders.map((folder) => (
              <div
                key={folder.id}
                onClick={() => handleFolderClick(folder.id)}
                className="relative group bg-white rounded-xl border border-gray-200 p-6 cursor-pointer hover:shadow-lg hover:border-blue-300 transition-all duration-200 hover:-translate-y-1"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0 p-2 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
                      <FolderIcon className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getContentTypeColor(folder.content_type.toLowerCase())}`}>
                        {getContentTypeLabel(folder.content_type.toLowerCase())}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Folder Name */}
                <div className="mb-3">
                  <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 leading-tight mb-2">
                    {folder.folder_name}
                  </h3>
                </div>

                {/* Video Title */}
                {folder.video_title && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <PlayIcon className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                        {folder.video_title}
                      </p>
                    </div>
                  </div>
                )}

                {/* Stats Row */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-1 text-sm text-gray-500">
                    <DocumentIcon className="h-4 w-4" />
                    <span className="font-medium">{folder.total_versions}</span>
                    <span>version{folder.total_versions !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex items-center space-x-1 text-sm text-gray-500">
                    <ClockIcon className="h-4 w-4" />
                    <span>{formatRelativeTime(folder.created_at)}</span>
                  </div>
                </div>

                {/* Last Updated */}
                {folder.last_generated_at && (
                  <div className="mt-2 text-xs text-gray-400">
                    Last updated: {formatRelativeTime(folder.last_generated_at)}
                  </div>
                )}

                {/* Hover Arrow */}
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => navigate('/generate')}
                className="btn-primary flex items-center"
              >
                <PlayIcon className="h-4 w-4 mr-2" />
                Generate New Content
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-secondary flex items-center"
              >
                <DocumentIcon className="h-4 w-4 mr-2" />
                View All Content
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Subscription Modal */}
      <SubscriptionModal 
        isOpen={showSubscriptionModal} 
        onClose={() => setShowSubscriptionModal(false)} 
      />
    </AppLayout>
  );
}