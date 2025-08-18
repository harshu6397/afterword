import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShareIcon,
  ClockIcon,
  EyeIcon,
  LockClosedIcon,
  LinkIcon,
  TrashIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmationModal } from '../components/modals/ConfirmationModal';
import { useConfirmation } from '../hooks/useConfirmation';
import { apiClient } from '../lib/api';
import { formatRelativeTime, formatExpirationTime, getErrorMessage, copyToClipboard } from '../utils/helpers';
import toast from 'react-hot-toast';

interface ShareLink {
  id: number;
  content_id: number;
  content_title: string;
  share_token: string;
  link_type: string;
  expires_at: string | null;
  max_views: number | null;
  current_views: number;
  is_active: boolean;
  created_at: string;
  last_accessed_at: string | null;
  share_url: string;
}

export default function SharedLinksPage() {
  const queryClient = useQueryClient();
  const { confirmation, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();

  const { data: shareLinks = [], isLoading, error } = useQuery({
    queryKey: ['share-links'],
    queryFn: () => apiClient.getMyShareLinks(),
  });

  const deleteShareLinkMutation = useMutation({
    mutationFn: (linkId: number) => apiClient.deleteShareLink(linkId),
    onSuccess: () => {
      toast.success('Share link deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['share-links'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ linkId, isActive }: { linkId: number; isActive: boolean }) =>
      apiClient.updateShareLink(linkId, { is_active: isActive }),
    onSuccess: () => {
      toast.success('Share link updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['share-links'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const handleDelete = (link: ShareLink) => {
    showConfirmation({
      title: 'Delete Share Link',
      message: `Are you sure you want to delete the share link for "${link.content_title}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
      onConfirm: () => deleteShareLinkMutation.mutate(link.id),
    });
  };

  const handleToggleActive = (link: ShareLink) => {
    toggleActiveMutation.mutate({
      linkId: link.id,
      isActive: !link.is_active,
    });
  };

  const copyToClipboardHandler = async (shareUrl: string) => {
    try {
      const fullUrl = `${window.location.origin}${shareUrl}`;
      const success = await copyToClipboard(fullUrl);
      if (success) {
        toast.success('Link copied to clipboard!');
      } else {
        toast.error('Failed to copy link');
      }
    } catch (error) {
      console.error('Copy to clipboard error:', error);
      toast.error('Failed to copy link');
    }
  };

  const getLinkTypeIcon = (linkType: string) => {
    switch (linkType.toUpperCase()) {
      case 'TEMPORARY':
        return <ClockIcon className="h-4 w-4 text-yellow-600" />;
      case 'PERMANENT':
        return <LinkIcon className="h-4 w-4 text-green-600" />;
      case 'PASSWORD_PROTECTED':
        return <LockClosedIcon className="h-4 w-4 text-red-600" />;
      default:
        return <ShareIcon className="h-4 w-4 text-gray-600" />;
    }
  };

  const getLinkTypeColor = (linkType: string) => {
    switch (linkType.toUpperCase()) {
      case 'TEMPORARY':
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
      case 'PERMANENT':
        return 'bg-green-50 text-green-800 border-green-200';
      case 'PASSWORD_PROTECTED':
        return 'bg-red-50 text-red-800 border-red-200';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const isViewLimitReached = (link: ShareLink) => {
    return link.max_views !== null && link.current_views >= link.max_views;
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-6 sm:h-8 bg-gray-200 rounded w-1/2 sm:w-1/3"></div>
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-24 sm:h-32 bg-gray-200 rounded"></div>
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-8 sm:py-12">
          <ExclamationTriangleIcon className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 text-red-500" />
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">Error Loading Share Links</h1>
          <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6 max-w-md mx-auto">
            Unable to load your shared links. Please try again.
          </p>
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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 sm:mb-8">
          <div className="mb-4 sm:mb-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Shared Links</h1>
            <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
              Manage all your shared content links in one place
            </p>
          </div>
        </div>

        {shareLinks.length === 0 ? (
          <div className="card text-center py-8 sm:py-12">
            <ShareIcon className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No shared links yet</h3>
            <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6 max-w-md mx-auto">
              Share your content with others by creating share links from the content detail pages.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {shareLinks.map((link: ShareLink) => {
              const expired = isExpired(link.expires_at);
              const viewLimitReached = isViewLimitReached(link);
              const isInactive = !link.is_active || expired || viewLimitReached;

              return (
                <div
                  key={link.id}
                  className={`card transition-all duration-200 ${
                    isInactive ? 'opacity-60 bg-gray-50' : 'hover:shadow-md'
                  }`}
                >
                  <div className="flex flex-col space-y-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-3">
                        <div className="flex items-center space-x-2 min-w-0 flex-1">
                          {getLinkTypeIcon(link.link_type)}
                          <h3 className="text-base sm:text-lg font-medium text-gray-900 truncate">
                            {link.content_title}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 sm:gap-2 flex-shrink-0">
                          <span
                            className={`px-2 py-1 text-xs rounded-full border ${getLinkTypeColor(
                              link.link_type
                            )}`}
                          >
                            {link.link_type.replace('_', ' ')}
                          </span>
                          {!link.is_active && (
                            <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                              Inactive
                            </span>
                          )}
                          {expired && (
                            <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-600 border border-red-200">
                              Expired
                            </span>
                          )}
                          {viewLimitReached && (
                            <span className="px-2 py-1 text-xs rounded-full bg-orange-100 text-orange-600 border border-orange-200">
                              View Limit Reached
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center text-xs sm:text-sm text-gray-500 gap-2 sm:gap-4">
                            <div className="flex items-center whitespace-nowrap">
                              <DocumentTextIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                              <span>Created {formatRelativeTime(link.created_at)}</span>
                            </div>
                            {link.expires_at && (
                              <div className="flex items-center whitespace-nowrap">
                                <ClockIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                                <span>
                                  {expired ? 'Expired' : 'Expires'} {formatExpirationTime(link.expires_at)}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center whitespace-nowrap">
                              <EyeIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                              <span>
                                {link.current_views} view{link.current_views !== 1 ? 's' : ''}
                                {link.max_views && ` / ${link.max_views}`}
                              </span>
                            </div>
                            {link.last_accessed_at && (
                              <div className="flex items-center whitespace-nowrap">
                                <span>Last accessed {formatRelativeTime(link.last_accessed_at)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <div className="flex-1 min-w-0 bg-gray-50 border border-gray-200 rounded px-3 py-2 text-xs sm:text-sm font-mono text-gray-700">
                          <div className="truncate">
                            {window.location.origin}{link.share_url}
                          </div>
                        </div>
                        <button
                          onClick={() => copyToClipboardHandler(link.share_url)}
                          className="btn-secondary text-xs sm:text-sm px-3 py-2 flex-shrink-0 w-full sm:w-auto"
                          disabled={isInactive}
                        >
                          Copy
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2">
                      <button
                        onClick={() => handleToggleActive(link)}
                        disabled={toggleActiveMutation.isPending || expired || viewLimitReached}
                        className={`text-xs sm:text-sm px-3 py-2 rounded transition-colors flex-shrink-0 ${
                          link.is_active && !expired && !viewLimitReached
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                        title={
                          expired
                            ? 'Cannot activate expired link'
                            : viewLimitReached
                            ? 'Cannot activate link that reached view limit'
                            : link.is_active
                            ? 'Deactivate link'
                            : 'Activate link'
                        }
                      >
                        {link.is_active && !expired && !viewLimitReached ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        onClick={() => handleDelete(link)}
                        disabled={deleteShareLinkMutation.isPending}
                        className="p-2 text-gray-400 hover:text-red-600 transition-colors flex-shrink-0"
                        title="Delete share link"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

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
          isLoading={deleteShareLinkMutation.isPending}
        />
      </div>
    </AppLayout>
  );
}