import { useState, Fragment } from 'react';
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import {
  XMarkIcon,
  ShareIcon,
  ClockIcon,
  EyeIcon,
  LockClosedIcon,
  LinkIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import { copyToClipboard } from '../../utils/helpers';
import toast from 'react-hot-toast';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentId: number;
  contentTitle: string;
}

interface ShareLinkForm {
  linkType: 'TEMPORARY' | 'PERMANENT' | 'PASSWORD_PROTECTED';
  password: string;
  expiresInHours: number;
  maxViews: number | null;
  allowDownload: boolean;
}

export function ShareModal({ isOpen, onClose, contentId, contentTitle }: ShareModalProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<ShareLinkForm>({
    linkType: 'TEMPORARY',
    password: '',
    expiresInHours: 24,
    maxViews: null,
    allowDownload: false,
  });
  const [shareUrl, setShareUrl] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);

  const createShareLinkMutation = useMutation({
    mutationFn: (data: any) => apiClient.createShareLink(data),
    onSuccess: (result) => {
      const fullUrl = `${window.location.origin}/shared/${result.share_token}`;
      setShareUrl(fullUrl);
      toast.success('Share link created successfully!');
      queryClient.invalidateQueries({ queryKey: ['share-links'] });
    },
    onError: (error: any) => {
      let errorMessage = 'Failed to create share link';
      
      // Extract error message from different possible locations
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.linkType === 'PASSWORD_PROTECTED' && !formData.password.trim()) {
      toast.error('Password is required for password protected links');
      return;
    }

    createShareLinkMutation.mutate({
      content_id: contentId,
      link_type: formData.linkType,
      password: formData.linkType === 'PASSWORD_PROTECTED' ? formData.password : undefined,
      expires_in_hours: formData.linkType === 'TEMPORARY' ? formData.expiresInHours : undefined,
      max_views: formData.maxViews,
      allow_download: formData.allowDownload,
    });
  };

  const copyToClipboardHandler = async () => {
    try {
      // Ensure we have the full URL
      const fullUrl = shareUrl.startsWith('http') 
        ? shareUrl 
        : `${window.location.origin}${shareUrl}`;
      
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

  const resetForm = () => {
    setFormData({
      linkType: 'TEMPORARY',
      password: '',
      expiresInHours: 24,
      maxViews: null,
      allowDownload: false,
    });
    setShareUrl('');
    setShowPassword(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </TransitionChild>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <DialogPanel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <DialogTitle as="h3" className="text-lg font-semibold text-gray-900">
                    <div className="flex items-center">
                      <ShareIcon className="h-5 w-5 text-blue-600 mr-2" />
                      Share Content
                    </div>
                  </DialogTitle>
                  <button
                    onClick={handleClose}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-gray-600">
                    Creating share link for: <span className="font-medium">{contentTitle}</span>
                  </p>
                </div>

                {shareUrl ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-green-800">
                          <LinkIcon className="h-5 w-5 mr-2" />
                          <span className="font-medium">Share link created!</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={shareUrl}
                            readOnly
                            className="flex-1 text-sm bg-white border border-gray-300 rounded px-3 py-2"
                          />
                          <button
                            onClick={copyToClipboardHandler}
                            className="btn-primary text-sm px-3 py-2"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between">
                      <button
                        onClick={resetForm}
                        className="btn-secondary"
                      >
                        Create Another
                      </button>
                      <button
                        onClick={handleClose}
                        className="btn-primary"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Link Type Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Link Type
                      </label>
                      <div className="space-y-2">
                        <label className="flex items-center">
                          <input
                            type="radio"
                            value="TEMPORARY"
                            checked={formData.linkType === 'TEMPORARY'}
                            onChange={(e) => setFormData({...formData, linkType: e.target.value as any})}
                            className="mr-2"
                          />
                          <ClockIcon className="h-4 w-4 mr-2 text-yellow-600" />
                          <span className="text-sm">Temporary (expires after set time)</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            value="PERMANENT"
                            checked={formData.linkType === 'PERMANENT'}
                            onChange={(e) => setFormData({...formData, linkType: e.target.value as any})}
                            className="mr-2"
                          />
                          <LinkIcon className="h-4 w-4 mr-2 text-green-600" />
                          <span className="text-sm">Permanent (never expires)</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            value="PASSWORD_PROTECTED"
                            checked={formData.linkType === 'PASSWORD_PROTECTED'}
                            onChange={(e) => setFormData({...formData, linkType: e.target.value as any})}
                            className="mr-2"
                          />
                          <LockClosedIcon className="h-4 w-4 mr-2 text-red-600" />
                          <span className="text-sm">Password protected</span>
                        </label>
                      </div>
                    </div>

                    {/* Expiration Time */}
                    {formData.linkType === 'TEMPORARY' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Expires In (Hours)
                        </label>
                        <select
                          value={formData.expiresInHours}
                          onChange={(e) => setFormData({...formData, expiresInHours: parseInt(e.target.value)})}
                          className="input-field"
                        >
                          <option value={1}>1 hour</option>
                          <option value={6}>6 hours</option>
                          <option value={24}>24 hours</option>
                          <option value={72}>3 days</option>
                          <option value={168}>1 week</option>
                        </select>
                      </div>
                    )}

                    {/* Password */}
                    {formData.linkType === 'PASSWORD_PROTECTED' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={formData.password}
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                            className="input-field pr-10"
                            placeholder="Enter password for access"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* View Limit */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Maximum Views (Optional)
                      </label>
                      <input
                        type="number"
                        value={formData.maxViews || ''}
                        onChange={(e) => setFormData({...formData, maxViews: e.target.value ? parseInt(e.target.value) : null})}
                        className="input-field"
                        placeholder="Leave empty for unlimited views"
                        min="1"
                      />
                    </div>

                    {/* Allow Download */}
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.allowDownload}
                        onChange={(e) => setFormData({...formData, allowDownload: e.target.checked})}
                        className="mr-2"
                      />
                      <DocumentArrowDownIcon className="h-4 w-4 mr-2 text-gray-600" />
                      <span className="text-sm text-gray-700">Allow downloading content</span>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex justify-end space-x-3 pt-4">
                      <button
                        type="button"
                        onClick={handleClose}
                        className="btn-secondary"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={createShareLinkMutation.isPending}
                        className="btn-primary flex items-center"
                      >
                        {createShareLinkMutation.isPending && (
                          <div className="loading-spinner mr-2" />
                        )}
                        Create Share Link
                      </button>
                    </div>
                  </form>
                )}
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}