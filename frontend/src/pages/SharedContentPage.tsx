import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  DocumentTextIcon,
  ClockIcon,
  EyeIcon,
  LockClosedIcon,
  DocumentArrowDownIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { apiClient } from '../lib/api';
import {
  formatRelativeTime,
  formatExpirationTime,
  getContentTypeLabel,
  getContentTypeColor,
  formatWordCount,
  formatProcessingTime,
} from '../utils/helpers';
import toast from 'react-hot-toast';

export default function SharedContentPage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [password, setPassword] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [isPasswordRequired, setIsPasswordRequired] = useState(false);

  const { data: content, isLoading, error, refetch } = useQuery({
    queryKey: ['shared-content', shareToken],
    queryFn: () => apiClient.getSharedContent(shareToken!),
    enabled: !!shareToken && !isPasswordRequired,
    retry: false,
  });

  useEffect(() => {
    if (error) {
      const errorMessage = (error as any)?.response?.data?.detail || (error as any)?.message;
      if (errorMessage?.includes('Password required')) {
        setIsPasswordRequired(true);
        setShowPasswordForm(true);
      }
    }
  }, [error]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      toast.error('Please enter a password');
      return;
    }

    try {
      const result = await apiClient.accessProtectedContent(shareToken!, password);
      setIsPasswordRequired(false);
      setShowPasswordForm(false);
      // Manually set the result or refetch
      refetch();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.detail || error?.message;
      toast.error(errorMessage || 'Invalid password');
    }
  };

  const handleDownload = () => {
    if (!content) return;
    
    const element = document.createElement('a');
    const file = new Blob([content.generated_content], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${content.title}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    toast.success('Content downloaded successfully!');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-gray-600">Loading shared content...</p>
        </div>
      </div>
    );
  }

  if (showPasswordForm) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
          <div className="text-center mb-6">
            <LockClosedIcon className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Password Protected</h1>
            <p className="text-gray-600">This content is password protected. Please enter the password to access it.</p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter password"
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Access Content
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (error && !isPasswordRequired) {
    const errorMessage = (error as any)?.response?.data?.detail || (error as any)?.message;
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Content Not Available</h1>
          <p className="text-gray-600 mb-4">
            {errorMessage?.includes('expired') ? 'This share link has expired.' :
             errorMessage?.includes('maximum views') ? 'This share link has reached its maximum views.' :
             errorMessage?.includes('not found') ? 'This share link is no longer valid.' :
             'Unable to access this content.'}
          </p>
          <p className="text-sm text-gray-500">
            Please contact the person who shared this link for assistance.
          </p>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <DocumentTextIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Content not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{content.title}</h1>
                <span className={`px-2 py-1 text-xs rounded-full ${getContentTypeColor(content.content_type.toLowerCase())}`}>
                  {getContentTypeLabel(content.content_type.toLowerCase())}
                </span>
              </div>
              
              <div className="flex items-center text-sm text-gray-500 space-x-6">
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 mr-1" />
                  <span>Created {formatRelativeTime(content.created_at)}</span>
                </div>
                {content.word_count && (
                  <div className="flex items-center">
                    <DocumentTextIcon className="h-4 w-4 mr-1" />
                    <span>{formatWordCount(content.word_count)} words</span>
                  </div>
                )}
                {content.processing_time && (
                  <div className="flex items-center">
                    <span>{formatProcessingTime(content.processing_time)} processing</span>
                  </div>
                )}
                {content.share_info.views && (
                  <div className="flex items-center">
                    <EyeIcon className="h-4 w-4 mr-1" />
                    <span>{content.share_info.views} views</span>
                    {content.share_info.max_views && (
                      <span className="text-gray-400"> / {content.share_info.max_views}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            {content.allow_download && (
              <button
                onClick={handleDownload}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 flex items-center"
              >
                <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                Download
              </button>
            )}
          </div>

          {/* Share Info */}
          {content.share_info && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center text-blue-800 text-sm">
                <div className="flex items-center mr-4">
                  <span className="font-medium">Link Type:</span>
                  <span className="ml-1 capitalize">{content.share_info.link_type.toLowerCase()}</span>
                </div>
                {content.share_info.expires_at && (
                  <div className="flex items-center">
                    <span className="font-medium">Expires:</span>
                    <span className="ml-1">{formatExpirationTime(content.share_info.expires_at)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="prose max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content.generated_content}
            </ReactMarkdown>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>This content was shared using Afterword</p>
        </div>
      </div>
    </div>
  );
}