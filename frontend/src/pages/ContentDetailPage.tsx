import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeftIcon,
  PencilIcon,
  DocumentArrowDownIcon,
  ClockIcon,
  EyeIcon,
  TrashIcon,
  BookmarkIcon,
  SparklesIcon,
  ShareIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { YouTubePlayer } from '../components/video/YouTubePlayer';
import { EnhancedVersionChangeModal } from '../components/modals/EnhancedVersionChangeModal';
import { ConfirmationModal } from '../components/modals/ConfirmationModal';
import { ShareModal } from '../components/modals/ShareModal';
import { FloatingAIAssistant } from '../components/ai/FloatingAIAssistant';
import { AIChatModal } from '../components/ai/AIChatModal';
import { WebSearchModal } from '../components/ai/WebSearchModal';
import { QuizGeneratorModal } from '../components/ai/QuizGeneratorModal';
import { InsightsModal } from '../components/ai/InsightsModal';
import { useConfirmation } from '../hooks/useConfirmation';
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

export default function ContentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState('');
  const [isAIUpdateModalOpen, setIsAIUpdateModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  
  // AI Modal state - only one modal can be open at a time
  const [activeAIModal, setActiveAIModal] = useState<'chat' | 'search' | 'quiz' | 'insights' | null>(null);
  
  const { confirmation, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();

  const { data: content, isLoading, error } = useQuery({
    queryKey: ['content', id],
    queryFn: () => apiClient.getContent(parseInt(id!)),
    enabled: !!id,
  });

  const { data: versions = [] } = useQuery({
    queryKey: ['content-versions', id],
    queryFn: () => apiClient.getContentVersions(parseInt(id!)),
    enabled: !!id,
  });

  const updateContentMutation = useMutation({
    mutationFn: ({ contentId, data }: { contentId: number; data: { generated_content: string } }) =>
      apiClient.updateContent(contentId, data),
    onSuccess: () => {
      toast.success('Content updated successfully!');
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['content', id] });
      queryClient.invalidateQueries({ queryKey: ['content-versions', id] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const deleteContentMutation = useMutation({
    mutationFn: (contentId: number) => apiClient.deleteContent(contentId),
    onSuccess: () => {
      toast.success('Content deleted successfully!');
      navigate('/dashboard');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const exportContentMutation = useMutation({
    mutationFn: ({ contentId, format }: { contentId: number; format: string }) =>
      apiClient.exportContent(contentId, format),
    onSuccess: (blob, { format }) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${content?.title || 'content'}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success(`Content exported as ${format.toUpperCase()}!`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const updateWithAIMutation = useMutation({
    mutationFn: async ({ folderId, contentData, changes, customTitle }: { 
      folderId?: number; 
      contentData?: any; 
      changes: string; 
      customTitle?: string; 
    }) => {
      if (folderId) {
        // Use folder-based generation for content with folders
        const newContent = await apiClient.generateNewVersionInFolder(folderId, {
          title: customTitle || `${content?.title} - Updated Version`,
          custom_prompt: changes
        });
        // Convert Content to ContentResponse format
        return {
          id: newContent.id,
          title: newContent.title,
          response: newContent.generated_content || '',
          processing_time: newContent.processing_time || 0,
          word_count: newContent.word_count || 0,
          status: newContent.status,
          share_token: newContent.share_token || ''
        };
      } else {
        // Use regular content generation for content without folders
        return apiClient.generateContent({
          url: contentData.youtube_url,
          content_type: contentData.content_type,
          title: customTitle || `${contentData.title} - Updated Version`,
          custom_prompt: changes
        });
      }
    },
    onSuccess: (newContent) => {
      toast.success('New AI-updated version created successfully!');
      queryClient.invalidateQueries({ queryKey: ['content', id] });
      queryClient.invalidateQueries({ queryKey: ['content-versions', id] });
      queryClient.invalidateQueries({ queryKey: ['my-contents'] });
      // Navigate to the new version
      navigate(`/content/${newContent.id}`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const handleSave = () => {
    if (!content || !editedContent.trim()) return;
    
    updateContentMutation.mutate({
      contentId: content.id,
      data: { generated_content: editedContent },
    });
  };

  const handleDelete = () => {
    if (!content) return;
    
    showConfirmation({
      title: 'Delete Content',
      message: 'Are you sure you want to delete this content? This action cannot be undone and will permanently remove all versions of this content.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
      onConfirm: () => deleteContentMutation.mutate(content.id),
    });
  };

  const handleExport = (format: string) => {
    if (!content) return;
    exportContentMutation.mutate({ contentId: content.id, format });
  };

  const handleUpdateWithAI = () => {
    if (!content) {
      toast.error('Content not found');
      return;
    }
    
    setIsAIUpdateModalOpen(true);
  };

  const handleConfirmAIUpdate = (options: any) => {
    if (!content) return;
    
    // Build the custom prompt with all the enhanced options
    let enhancedPrompt = options.changes;
    
    if (options.contentType && options.contentType !== content.content_type.toLowerCase()) {
      enhancedPrompt += ` Convert this to a ${options.contentType} format.`;
    }
    
    if (options.language && options.language !== 'en') {
      const languageNames: Record<string, string> = {
        'es': 'Spanish', 'fr': 'French', 'de': 'German', 'it': 'Italian',
        'pt': 'Portuguese', 'ru': 'Russian', 'ja': 'Japanese', 'ko': 'Korean',
        'zh': 'Chinese', 'ar': 'Arabic', 'hi': 'Hindi'
      };
      enhancedPrompt += ` Write this in ${languageNames[options.language] || options.language}.`;
    }
    
    if (options.tone && options.tone !== 'professional') {
      enhancedPrompt += ` Use a ${options.tone} tone.`;
    }
    
    if (options.length && options.length !== 'medium') {
      const lengthMap: Record<string, string> = {
        'short': 'concise (300-500 words)',
        'long': 'detailed (1000-2000 words)',
        'detailed': 'very detailed (2000+ words)'
      };
      enhancedPrompt += ` Make it ${lengthMap[options.length] || options.length}.`;
    }
    
    if (options.audience && options.audience !== 'general') {
      enhancedPrompt += ` Target it for ${options.audience} level readers.`;
    }
    
    if (options.format && options.format !== 'standard') {
      const formatMap: Record<string, string> = {
        'qa': 'question and answer',
        'tutorial': 'step-by-step tutorial',
        'list': 'list or listicle',
        'comparison': 'comparison'
      };
      enhancedPrompt += ` Use a ${formatMap[options.format] || options.format} format.`;
    }
    
    if (content.folder_id) {
      // Use folder-based approach for content with folders
      updateWithAIMutation.mutate({ 
        folderId: content.folder_id, 
        changes: enhancedPrompt, 
        customTitle: options.title 
      });
    } else {
      // Use regular generation for content without folders (legacy content)
      updateWithAIMutation.mutate({ 
        contentData: {
          youtube_url: content.youtube_url,
          content_type: content.content_type,
          title: content.title
        },
        changes: enhancedPrompt,
        customTitle: options.title
      });
    }
    
    setIsAIUpdateModalOpen(false);
  };

  const startEditing = () => {
    setIsEditing(true);
    setEditedContent(content?.generated_content || '');
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditedContent('');
  };

  // Handle AI Assistant actions with content context
  const handleAIAction = (action: string) => {
    console.log('AI Action triggered:', action, 'Content context:', content);
    
    // Close any open modal first
    setActiveAIModal(null);
    
    // Open the appropriate modal after a brief delay
    setTimeout(() => {
      switch (action) {
        case 'ask-ai':
          setActiveAIModal('chat');
          break;
        case 'search-web':
          setActiveAIModal('search');
          break;
        case 'generate-quiz':
          setActiveAIModal('quiz');
          break;
        case 'key-insights':
          setActiveAIModal('insights');
          break;
        case 'content-analysis':
          toast.success('Content analysis feature coming soon!');
          break;
        case 'format-options':
          toast.success('Format options feature coming soon!');
          break;
        default:
          toast.success(`AI feature ${action} coming soon!`);
      }
    }, 100);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-4 bg-gray-200 rounded w-full"></div>
            <div className="h-4 bg-gray-200 rounded w-full"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !content) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Content Not Found</h1>
          <p className="text-gray-600 mb-6">The content you're looking for doesn't exist or has been deleted.</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary"
          >
            Back to Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back to Dashboard
          </button>
          
          <div className="flex items-center space-x-2">
            {!isEditing && (
              <>
                <button
                  onClick={startEditing}
                  className="btn-secondary flex items-center"
                  disabled={content.status === 'processing'}
                >
                  <PencilIcon className="h-4 w-4 mr-1" />
                  Edit
                </button>
                
                <div className="relative group">
                  <button className="btn-secondary flex items-center">
                    <DocumentArrowDownIcon className="h-4 w-4 mr-1" />
                    Export
                  </button>
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 hidden group-hover:block z-10">
                    <div className="py-1">
                      <button
                        onClick={() => handleExport('pdf')}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        disabled={exportContentMutation.isPending}
                      >
                        Export as PDF
                      </button>
                      <button
                        onClick={() => handleExport('docx')}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        disabled={exportContentMutation.isPending}
                      >
                        Export as DOCX
                      </button>
                      <button
                        onClick={() => handleExport('txt')}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        disabled={exportContentMutation.isPending}
                      >
                        Export as TXT
                      </button>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={handleUpdateWithAI}
                  className="btn-primary flex items-center"
                  disabled={updateWithAIMutation.isPending || content.status === 'processing' || !content.youtube_url}
                  title={!content.youtube_url ? 'No YouTube URL available for updating' : 'Create a new AI-updated version'}
                >
                  <SparklesIcon className="h-4 w-4 mr-1" />
                  {updateWithAIMutation.isPending ? 'Updating...' : 'Update with AI'}
                </button>
                
                <button
                  onClick={() => setIsShareModalOpen(true)}
                  className="btn-secondary flex items-center"
                  disabled={content.status === 'processing'}
                >
                  <ShareIcon className="h-4 w-4 mr-1" />
                  Share
                </button>
                
                <button
                  onClick={handleDelete}
                  className="btn-danger flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-1" />
                  Delete
                </button>
              </>
            )}
            
            {isEditing && (
              <>
                <button
                  onClick={handleSave}
                  className="btn-primary"
                  disabled={updateContentMutation.isPending || !editedContent.trim()}
                >
                  {updateContentMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  onClick={cancelEditing}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content Header */}
        <div className="card mb-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <span className={`px-2 py-1 text-xs rounded-full ${getContentTypeColor(content.content_type)}`}>
                  {getContentTypeLabel(content.content_type)}
                </span>
                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(content.status)}`}>
                  {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                </span>
                {content.is_favorite && (
                  <BookmarkIcon className="h-4 w-4 text-yellow-500" />
                )}
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{content.title}</h1>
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
                <div className="flex items-center">
                  <EyeIcon className="h-4 w-4 mr-1" />
                  {content.view_count || 0} views
                </div>
              </div>
            </div>
          </div>
          
          {content.youtube_url && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Source Video</h3>
              <YouTubePlayer
                url={content.youtube_url}
                title={content.title}
                className="w-full"
                showTitle={false}
              />
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="card mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Content</h2>
          
          {isEditing ? (
            <textarea
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              className="w-full h-96 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Edit your content here..."
            />
          ) : (
            <div className="prose prose-lg max-w-none">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
              >
                {content.generated_content || 'No content available'}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Version History */}
        {versions.length > 0 && (
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Version History</h2>
            <div className="space-y-3">
              {versions.map((version: ContentListItem, index: number) => (
                <div
                  key={version.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-medium text-gray-900">
                      Version {versions.length - index}
                    </span>
                    <span className="text-sm text-gray-500">
                      {formatRelativeTime(version.created_at)}
                    </span>
                    {version.id === content.id && (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500">
                      {formatWordCount(version.word_count || 0)} words
                    </span>
                    {version.id !== content.id && (
                      <button
                        onClick={() => navigate(`/content/${version.id}`)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        View
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Enhanced AI Update Modal */}
        <EnhancedVersionChangeModal
          isOpen={isAIUpdateModalOpen}
          onClose={() => setIsAIUpdateModalOpen(false)}
          onConfirm={handleConfirmAIUpdate}
          isLoading={updateWithAIMutation.isPending}
          folderName={content?.title || 'Content'}
          currentContentType={content?.content_type.toLowerCase()}
        />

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
          isLoading={deleteContentMutation.isPending}
        />

        {/* Share Modal */}
        {content && (
          <ShareModal
            isOpen={isShareModalOpen}
            onClose={() => setIsShareModalOpen(false)}
            contentId={content.id}
            contentTitle={content.title}
          />
        )}

        {/* AI Chat Modal */}
        <AIChatModal
          isOpen={activeAIModal === 'chat'}
          onClose={() => setActiveAIModal(null)}
          contextData={{
            currentPage: 'content',
            contentId: content.id,
            contentTitle: content.title,
            contentType: content.content_type,
            contentText: content.generated_content,
            youtubeUrl: content.youtube_url
          }}
        />

        {/* Web Search Modal */}
        <WebSearchModal
          isOpen={activeAIModal === 'search'}
          onClose={() => setActiveAIModal(null)}
          contextData={{
            currentPage: 'content',
            contentTitle: content.title,
            contentType: content.content_type
          }}
        />

        {/* Quiz Generator Modal */}
        <QuizGeneratorModal
          isOpen={activeAIModal === 'quiz'}
          onClose={() => setActiveAIModal(null)}
          contextData={{
            contentTitle: content.title,
            contentType: content.content_type,
            contentId: content.id,
            contentText: content.generated_content
          }}
        />

        {/* Insights Modal */}
        <InsightsModal
          isOpen={activeAIModal === 'insights'}
          onClose={() => setActiveAIModal(null)}
          contextData={{
            contentTitle: content.title,
            contentType: content.content_type,
            contentText: content.generated_content,
            contentId: content.id
          }}
        />

        {/* Floating AI Assistant - Only show on content pages */}
        <FloatingAIAssistant
          currentPage="content"
          contentData={content}
          onAction={handleAIAction}
        />
      </div>
    </AppLayout>
  );
}