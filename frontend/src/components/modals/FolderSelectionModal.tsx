import { useState, useEffect, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { useQuery } from '@tanstack/react-query';
import {
  XMarkIcon,
  FolderIcon,
  PlusIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { apiClient } from '../../lib/api';
import { formatRelativeTime } from '../../utils/helpers';
import toast from 'react-hot-toast';

interface FolderSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFolderSelect: (folderId: number | null, isNewFolder: boolean, folderData?: any) => void;
  youtubeUrl: string;
  contentType: string;
  videoTitle?: string;
}

export function FolderSelectionModal({
  isOpen,
  onClose,
  onFolderSelect,
  youtubeUrl,
  contentType,
  videoTitle,
}: FolderSelectionModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<number | null>(null);

  const { data: folders = [], isLoading } = useQuery({
    queryKey: ['folders'],
    queryFn: () => apiClient.getFolders(),
    enabled: isOpen,
  });

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setIsCreatingNew(false);
      setNewFolderName('');
      setSelectedFolder(null);
      // Auto-generate folder name from video title if available
      if (videoTitle) {
        const contentTypeFormatted = contentType.charAt(0).toUpperCase() + contentType.slice(1);
        setNewFolderName(`${videoTitle} - ${contentTypeFormatted}`);
      }
    }
  }, [isOpen, videoTitle, contentType]);

  // Filter folders based on search term
  const filteredFolders = folders.filter(folder =>
    folder.folder_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    folder.video_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Check if this YouTube URL already has a folder for this content type
  const existingFolder = folders.find(folder => 
    folder.youtube_url === youtubeUrl && 
    folder.content_type.toLowerCase() === contentType.toLowerCase()
  );

  const handleSubmit = () => {
    if (isCreatingNew) {
      if (!newFolderName.trim()) {
        toast.error('Please enter a folder name');
        return;
      }
      
      onFolderSelect(null, true, {
        folder_name: newFolderName.trim(),
        youtube_url: youtubeUrl,
        content_type: contentType,
        video_title: videoTitle,
      });
    } else if (selectedFolder) {
      onFolderSelect(selectedFolder, false);
    } else {
      toast.error('Please select a folder or create a new one');
      return;
    }
    
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleCancel}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                    Select or Create Folder
                  </Dialog.Title>
                  <button
                    onClick={handleCancel}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                {/* Existing Folder Warning */}
                {existingFolder && (
                  <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start">
                      <FolderIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div>
                        <h4 className="text-sm font-medium text-blue-900">
                          Folder Already Exists
                        </h4>
                        <p className="text-sm text-blue-700 mt-1">
                          A folder for this YouTube URL and content type already exists: <strong>{existingFolder.folder_name}</strong>
                        </p>
                        <p className="text-sm text-blue-600 mt-1">
                          New content will create additional versions in this folder.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Create New Folder Section */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-gray-900">Create New Folder</h4>
                    <button
                      onClick={() => setIsCreatingNew(!isCreatingNew)}
                      className={`btn-secondary text-sm flex items-center ${
                        isCreatingNew ? 'bg-blue-50 text-blue-700 border-blue-200' : ''
                      }`}
                    >
                      <PlusIcon className="h-4 w-4 mr-1" />
                      {isCreatingNew ? 'Cancel' : 'New Folder'}
                    </button>
                  </div>

                  {isCreatingNew && (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="folderName" className="block text-sm font-medium text-gray-700 mb-1">
                          Folder Name
                        </label>
                        <input
                          id="folderName"
                          type="text"
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          className="input-field"
                          placeholder="Enter folder name..."
                          autoFocus
                        />
                      </div>
                      <div className="text-xs text-gray-500">
                        <p><strong>Content Type:</strong> {contentType.charAt(0).toUpperCase() + contentType.slice(1)}</p>
                        {videoTitle && <p><strong>Video:</strong> {videoTitle}</p>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Existing Folders Section */}
                {!isCreatingNew && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3">Select Existing Folder</h4>
                    
                    {/* Search */}
                    <div className="relative mb-4">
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

                    {/* Folders List */}
                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {isLoading ? (
                        <div className="text-center py-8">
                          <div className="loading-spinner mx-auto" />
                          <p className="text-sm text-gray-500 mt-2">Loading folders...</p>
                        </div>
                      ) : filteredFolders.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <FolderIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                          <p className="text-sm">
                            {searchTerm ? 'No folders match your search' : 'No folders found'}
                          </p>
                          <p className="text-xs mt-1">Create a new folder to get started</p>
                        </div>
                      ) : (
                        filteredFolders.map((folder) => (
                          <div
                            key={folder.id}
                            className={`cursor-pointer rounded-lg border p-3 transition-all duration-200 ${
                              selectedFolder === folder.id
                                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500 ring-opacity-50'
                                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                            }`}
                            onClick={() => setSelectedFolder(folder.id)}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-start space-x-3">
                                <FolderIcon className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                                <div>
                                  <h5 className="text-sm font-medium text-gray-900">
                                    {folder.folder_name}
                                  </h5>
                                  <p className="text-xs text-gray-500 mt-1">
                                    {folder.content_type} • {folder.total_versions} version{folder.total_versions !== 1 ? 's' : ''}
                                  </p>
                                  {folder.video_title && (
                                    <p className="text-xs text-gray-400 mt-1 truncate">
                                      {folder.video_title}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="text-xs text-gray-400">
                                {formatRelativeTime(folder.created_at)}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={handleCancel}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmit}
                    className="btn-primary"
                    disabled={!isCreatingNew && !selectedFolder}
                  >
                    {isCreatingNew ? 'Create & Continue' : 'Select Folder'}
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}