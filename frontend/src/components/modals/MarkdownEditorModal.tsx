import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { MarkdownEditor } from '../editor/MarkdownEditor';

interface MarkdownEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (content: string) => Promise<void> | void;
  initialContent: string;
  title?: string;
  isLoading?: boolean;
}

export const MarkdownEditorModal: React.FC<MarkdownEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialContent,
  title = 'Edit Content',
  isLoading = false
}) => {
  const [content, setContent] = useState(initialContent);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setContent(initialContent);
      setHasChanges(false);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    } else {
      // Restore body scroll when modal is closed
      document.body.style.overflow = 'unset';
    }

    // Cleanup function to restore scroll on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, initialContent]);

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    setHasChanges(newContent !== initialContent);
  };

  const handleSave = async () => {
    if (isSaving) return; // Prevent multiple saves
    
    setIsSaving(true);
    try {
      await Promise.resolve(onSave(content));
      setHasChanges(false); // Reset changes after successful save
      // Don't close the modal automatically - let the parent handle it
    } catch (error) {
      console.error('Save failed:', error);
      // Could show an error message here
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (isSaving) return; // Prevent closing while saving
    
    if (hasChanges) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to close without saving?'
      );
      if (!confirmed) return;
    }
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !isSaving) {
      handleClose();
    }
    // Save with Ctrl/Cmd + S
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      if (!isSaving) {
        handleSave();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      {/* Modal Container */}
      <div 
        className="bg-white rounded-lg shadow-xl w-full max-w-7xl h-full max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between bg-gray-50 border-b border-gray-200 px-6 py-4 rounded-t-lg">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              disabled={isLoading || isSaving}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading || isSaving || !hasChanges}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                isLoading || isSaving || !hasChanges
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isSaving ? 'Saving...' : isLoading ? 'Loading...' : 'Save Changes'}
            </button>
            <button
              onClick={handleClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              disabled={isLoading || isSaving}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-hidden">
          <MarkdownEditor
            value={content}
            onChange={handleContentChange}
            height="100%"
            placeholder="Start writing your content..."
            disabled={isLoading}
            className="h-full border-0 rounded-none"
          />
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 rounded-b-lg">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center space-x-4">
              <span>Press Ctrl+S (Cmd+S on Mac) to save</span>
              <span>•</span>
              <span>Press Escape to close</span>
            </div>
            {hasChanges && (
              <div className="flex items-center text-amber-600">
                <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
                <span>Unsaved changes</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarkdownEditorModal;
