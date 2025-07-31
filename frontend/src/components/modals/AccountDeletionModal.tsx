import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { XMarkIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import apiClient from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

interface AccountDeletionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AccountDeletionModal({ isOpen, onClose }: AccountDeletionModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const { logout } = useAuth();

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiClient.deleteAccount(),
    onSuccess: () => {
      toast.success('Account deleted successfully');
      logout();
      // Redirect will happen automatically due to logout
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to delete account');
      setIsDeleting(false);
    },
  });

  const handleDelete = () => {
    if (confirmText !== 'DELETE') {
      toast.error('Please type "DELETE" to confirm');
      return;
    }
    
    setIsDeleting(true);
    deleteAccountMutation.mutate();
  };

  const handleClose = () => {
    setConfirmText('');
    setIsDeleting(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-red-200">
          <div className="flex items-center space-x-2">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
            <h2 className="text-xl font-semibold text-red-900">Delete Account</h2>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={isDeleting}
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="text-sm text-red-800">
                <p className="font-semibold mb-2">This action cannot be undone!</p>
                <p>Deleting your account will:</p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Permanently delete your profile and account data</li>
                  <li>Remove all your generated content and folders</li>
                  <li>Delete all your shared links</li>
                  <li>Cancel any active subscriptions</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                To confirm deletion, type <span className="font-bold text-red-600">DELETE</span> below:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="input-field"
                placeholder="Type DELETE to confirm"
                disabled={isDeleting}
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                onClick={handleDelete}
                disabled={isDeleting || confirmText !== 'DELETE'}
                className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isDeleting ? 'Deleting Account...' : 'Delete My Account'}
              </button>
              <button
                onClick={handleClose}
                disabled={isDeleting}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}