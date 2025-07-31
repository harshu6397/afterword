import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftIcon,
  FolderIcon,
  PlusIcon,
  DocumentTextIcon,
  ClockIcon,
  EyeIcon,
  PlayIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { EnhancedVersionChangeModal } from '../components/modals/EnhancedVersionChangeModal';
import { apiClient } from '../lib/api';
import {
  formatRelativeTime,
  getContentTypeLabel,
  getContentTypeColor,
  getStatusColor,
  formatWordCount,
  formatProcessingTime,
  getErrorMessage,
} from '../utils/helpers';
import type { ContentListItem } from '../types/api';
import toast from 'react-hot-toast';

export default function FolderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sortBy, setSortBy] = useState<'created_at' | 'word_count'>('created_at');
  const [isChangeModalOpen, setIsChangeModalOpen] = useState(false);

  const { data: folderDetail, isLoading, error } = useQuery({
    queryKey: ['folder-detail', id],
    queryFn: () => apiClient.getFolderContents(parseInt(id!)),
    enabled: !!id,
  });

  const generateNewVersionMutation = useMutation({
    mutationFn: (options: {
      url?: string;
      changes: string;
      title?: string;
      contentType?: string;
      language?: string;
      tone?: string;
      length?: string;
      audience?: string;
      format?: string;
    }) => 
      apiClient.generateNewVersionInFolder(parseInt(id!), {
        url: options.url,
        title: options.title || `${folderDetail?.folder.folder_name} - New Version`,
        custom_prompt: options.changes,
        content_type: options.contentType,
        language: options.language,
        tone: options.tone,
        length: options.length,
        audience: options.audience,
        format: options.format
      }),
    onSuccess: (newContent) => {
      toast.success('New version generated successfully!');
      queryClient.invalidateQueries({ queryKey: ['folder-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      navigate(`/content/${newContent.id}`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const handleContentClick = (contentId: number) => {
    navigate(`/content/${contentId}`);
  };

  const handleGenerateNewVersion = () => {
    setIsChangeModalOpen(true);
  };

  const handleConfirmGeneration = (options: any) => {
    generateNewVersionMutation.mutate(options);
    setIsChangeModalOpen(false);
  };

  // Sort contents
  const sortedContents = folderDetail?.contents.slice().sort((a, b) => {
    if (sortBy === 'created_at') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    } else {
      return (b.word_count || 0) - (a.word_count || 0);
    }
  }) || [];

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !folderDetail) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Folder Not Found</h1>
          <p className="text-gray-600 mb-6">The folder you're looking for doesn't exist or has been deleted.</p>
          <button
            onClick={() => navigate('/folders')}
            className="btn-primary"
          >
            Back to Folders
          </button>
        </div>
      </AppLayout>
    );
  }

  const { folder, contents } = folderDetail;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/folders')}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back to Folders
          </button>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleGenerateNewVersion}
              disabled={generateNewVersionMutation.isPending}
              className="btn-primary flex items-center"
            >
              <SparklesIcon className="h-4 w-4 mr-2" />
              {generateNewVersionMutation.isPending ? 'Generating...' : 'Generate New Content'}
            </button>
          </div>
        </div>

        {/* Folder Info Card */}
        <div className="card mb-8">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <FolderIcon className="h-12 w-12 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{folder.folder_name}</h1>
                <span className={`px-2 py-1 text-xs rounded-full ${getContentTypeColor(folder.content_type.toLowerCase())}`}>
                  {getContentTypeLabel(folder.content_type.toLowerCase())}
                </span>
              </div>
              
              {folder.video_title && (
                <div className="flex items-center text-gray-600 mb-3">
                  <PlayIcon className="h-4 w-4 mr-2" />
                  <span className="text-sm">{folder.video_title}</span>
                </div>
              )}

              <div className="flex items-center text-sm text-gray-500 space-x-6">
                <div className="flex items-center">
                  <DocumentTextIcon className="h-4 w-4 mr-1" />
                  <span>{folder.total_versions} version{folder.total_versions !== 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 mr-1" />
                  <span>Created {formatRelativeTime(folder.created_at)}</span>
                </div>
                {folder.last_generated_at && (
                  <div className="flex items-center">
                    <SparklesIcon className="h-4 w-4 mr-1" />
                    <span>Last updated {formatRelativeTime(folder.last_generated_at)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content List */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Content Versions</h2>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-600">Sort by:</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'created_at' | 'word_count')}
                  className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="created_at">Date Created</option>
                  <option value="word_count">Word Count</option>
                </select>
              </div>
            </div>
          </div>

          {contents.length === 0 ? (
            <div className="text-center py-12">
              <DocumentTextIcon className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No content versions found</h3>
              <p className="text-gray-600 mb-6">
                This folder doesn't contain any content versions yet.
              </p>
              <button
                onClick={handleGenerateNewVersion}
                disabled={generateNewVersionMutation.isPending}
                className="btn-primary flex items-center mx-auto"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Generate First Version
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedContents.map((content: ContentListItem, index: number) => (
                <div
                  key={content.id}
                  onClick={() => handleContentClick(content.id)}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 cursor-pointer transition-all duration-200"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-sm">
                          V{sortedContents.length - index}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="text-base font-medium text-gray-900 truncate">
                          {content.title}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(content.status)}`}>
                          {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                        </span>
                      </div>
                      
                      <div className="flex items-center text-sm text-gray-500 space-x-4">
                        <div className="flex items-center">
                          <ClockIcon className="h-3 w-3 mr-1" />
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
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-right text-sm text-gray-500">
                      <div className="flex items-center">
                        <EyeIcon className="h-4 w-4 mr-1" />
                        <span>View Content</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Enhanced Version Change Modal */}
        <EnhancedVersionChangeModal
          isOpen={isChangeModalOpen}
          onClose={() => setIsChangeModalOpen(false)}
          onConfirm={handleConfirmGeneration}
          isLoading={generateNewVersionMutation.isPending}
          folderName={folder?.folder_name || ''}
          currentContentType={folder?.content_type.toLowerCase()}
        />
      </div>
    </AppLayout>
  );
}