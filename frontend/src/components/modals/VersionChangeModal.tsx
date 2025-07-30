import { useState, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import {
  XMarkIcon,
  SparklesIcon,
  LightBulbIcon,
} from '@heroicons/react/24/outline';

interface VersionChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (changes: string, title?: string) => void;
  isLoading?: boolean;
  folderName: string;
}

const suggestionPrompts = [
  "Make it more concise and focused",
  "Add more examples and practical applications",
  "Improve the structure and flow",
  "Make it more beginner-friendly",
  "Add more technical details",
  "Convert to a different format (e.g., Q&A, tutorial)",
  "Focus on a specific aspect in more detail",
  "Update with latest information and trends"
];

export function VersionChangeModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  folderName,
}: VersionChangeModalProps) {
  const [changes, setChanges] = useState('');
  const [customTitle, setCustomTitle] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!changes.trim()) return;
    
    onConfirm(changes.trim(), customTitle.trim());
  };

  const handleClose = () => {
    if (!isLoading) {
      setChanges('');
      setCustomTitle('');
      onClose();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setChanges(suggestion);
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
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
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <SparklesIcon className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                        Generate New Version
                      </Dialog.Title>
                      <p className="text-sm text-gray-600">{folderName}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleClose}
                    disabled={isLoading}
                    className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Changes Input */}
                  <div>
                    <label htmlFor="changes" className="block text-sm font-medium text-gray-700 mb-2">
                      What changes do you want to make? <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="changes"
                      value={changes}
                      onChange={(e) => setChanges(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      placeholder="Describe the changes you want to make to the existing content..."
                      disabled={isLoading}
                      required
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Be specific about what you want to improve, add, or modify in the content.
                    </p>
                  </div>

                  {/* Quick Suggestions */}
                  <div>
                    <div className="flex items-center space-x-2 mb-3">
                      <LightBulbIcon className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-medium text-gray-700">Quick suggestions:</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {suggestionPrompts.map((suggestion, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => handleSuggestionClick(suggestion)}
                          disabled={isLoading}
                          className="text-left p-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded border border-gray-200 hover:border-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Title */}
                  <div>
                    <label htmlFor="customTitle" className="block text-sm font-medium text-gray-700 mb-2">
                      Custom title (optional)
                    </label>
                    <input
                      id="customTitle"
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Leave empty to auto-generate title"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={handleClose}
                      disabled={isLoading}
                      className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading || !changes.trim()}
                      className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading && (
                        <div className="loading-spinner mr-2" />
                      )}
                      <SparklesIcon className="h-4 w-4 mr-2" />
                      {isLoading ? 'Generating...' : 'Generate New Version'}
                    </button>
                  </div>
                </form>

                {/* Help Text */}
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <h4 className="text-sm font-medium text-blue-900 mb-2">Tips for better results:</h4>
                  <ul className="text-xs text-blue-700 space-y-1">
                    <li>• Be specific about what you want to change or improve</li>
                    <li>• Mention the target audience if relevant (beginners, experts, etc.)</li>
                    <li>• Specify the desired tone or style changes</li>
                    <li>• Include any new information or perspectives to add</li>
                  </ul>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}