import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Eye, 
  Edit, 
  Code,
  Link,
  List,
  Code2,
  Bold,
  Italic,
  Heading,
  ListOrdered,
  Image,
  Quote,
  Table,
  Undo,
  Redo,
  Type,
  Minus,
  CheckSquare,
  Maximize2,
  X
} from 'lucide-react';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  height?: string;
}

type ViewMode = 'edit' | 'preview' | 'split';

interface HistoryState {
  content: string;
  cursor: number;
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value,
  onChange,
  placeholder = 'Start writing your content...',
  disabled = false,
  className = '',
  height = '500px'
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [localValue, setLocalValue] = useState(value);
  const [history, setHistory] = useState<HistoryState[]>([{ content: value, cursor: 0 }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [showUrlDialog, setShowUrlDialog] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFloatingToolbar, setShowFloatingToolbar] = useState(false);
  const [floatingToolbarPosition, setFloatingToolbarPosition] = useState({ top: 0, left: 0 });
  const [lastMousePosition, setLastMousePosition] = useState({ x: 0, y: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const floatingToolbarRef = useRef<HTMLDivElement>(null);
  const historyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate stats
  const wordCount = localValue.trim() ? localValue.trim().split(/\s+/).length : 0;
  const charCount = localValue.length;
  const lineCount = localValue.split('\n').length;

  useEffect(() => {
    setLocalValue(value);
    setHistory([{ content: value, cursor: 0 }]);
    setHistoryIndex(0);
  }, [value]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (historyTimeoutRef.current) {
        clearTimeout(historyTimeoutRef.current);
      }
    };
  }, []);

  const saveToHistory = useCallback((content: string, cursor: number) => {
    const newState = { content, cursor };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    
    // Limit history to 50 entries
    if (newHistory.length > 50) {
      newHistory.shift();
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    } else {
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
  }, [history, historyIndex]);

  const handleChange = (newValue: string) => {
    setLocalValue(newValue);
    onChange(newValue);
    
    // Save to history with debouncing to avoid too many entries
    const cursor = textareaRef.current?.selectionStart || 0;
    
    // Clear any existing timeout
    if (historyTimeoutRef.current) {
      clearTimeout(historyTimeoutRef.current);
    }
    
    // Set new timeout
    historyTimeoutRef.current = setTimeout(() => {
      saveToHistory(newValue, cursor);
    }, 1000); // Increased delay to reduce history spam
  };

  const undo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const state = history[newIndex];
      setLocalValue(state.content);
      onChange(state.content);
      setHistoryIndex(newIndex);
      
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.setSelectionRange(state.cursor, state.cursor);
          textareaRef.current.focus();
        }
      }, 0);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const state = history[newIndex];
      setLocalValue(state.content);
      onChange(state.content);
      setHistoryIndex(newIndex);
      
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.setSelectionRange(state.cursor, state.cursor);
          textareaRef.current.focus();
        }
      }, 0);
    }
  };

  const insertText = (before: string, after: string = '', placeholder: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = localValue.substring(start, end);
    const textToInsert = selectedText || placeholder;
    const newText = localValue.substring(0, start) + before + textToInsert + after + localValue.substring(end);
    
    // Clear any pending history timeout to save immediately for formatting operations
    if (historyTimeoutRef.current) {
      clearTimeout(historyTimeoutRef.current);
      historyTimeoutRef.current = null;
    }
    
    // Save current state to history before making changes
    const currentCursor = textarea.selectionStart;
    saveToHistory(localValue, currentCursor);
    
    setLocalValue(newText);
    onChange(newText);
    
    // Set cursor position
    setTimeout(() => {
      if (selectedText) {
        // If text was selected, place cursor after the formatted text
        const newPosition = start + before.length + textToInsert.length + after.length;
        textarea.setSelectionRange(newPosition, newPosition);
      } else {
        // If no text was selected, select the placeholder text for easy replacement
        const startPos = start + before.length;
        const endPos = startPos + textToInsert.length;
        textarea.setSelectionRange(startPos, endPos);
      }
      textarea.focus();
      
      // Save the new state to history after formatting
      const finalCursor = textarea.selectionStart;
      saveToHistory(newText, finalCursor);
    }, 0);
  };

  const formatBold = () => insertText('**', '**', 'bold text');
  const formatItalic = () => insertText('*', '*', 'italic text');
  const formatCode = () => insertText('`', '`', 'code');
  const formatLink = () => setShowUrlDialog(true);
  const formatImage = () => setShowImageDialog(true);
  const formatUnorderedList = () => insertText('\n- ', '', 'list item');
  const formatOrderedList = () => insertText('\n1. ', '', 'list item');
  const formatHeading = () => insertText('\n## ', '', 'heading');
  const formatQuote = () => insertText('\n> ', '', 'quote text');
  const formatCodeBlock = () => insertText('\n```\n', '\n```\n', 'code here');
  const formatTable = () => insertText('\n| Header 1 | Header 2 |\n|----------|----------|\n| Cell 1   | Cell 2   |\n', '', '');
  const formatHorizontalRule = () => insertText('\n---\n', '', '');
  const formatStrikethrough = () => insertText('~~', '~~', 'strikethrough text');
  const formatTaskList = () => insertText('\n- [ ] ', '', 'task item');

  const insertUrl = (url: string, text: string = '') => {
    const linkText = text || 'link text';
    insertText(`[${linkText}](${url})`, '', '');
    setShowUrlDialog(false);
  };

  const insertImage = (url: string, alt: string = '', title: string = '') => {
    const altText = alt || 'image description';
    const titleAttr = title ? ` "${title}"` : '';
    insertText(`![${altText}](${url}${titleAttr})`, '', '');
    setShowImageDialog(false);
  };

  // Floating toolbar functions
  const handleTextSelection = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = localValue.substring(start, end);

    if (selected.length > 0 && selected.trim().length > 0) {
      // Calculate position for floating toolbar
      setTimeout(() => {
        let toolbarTop, toolbarLeft;
        
        if (lastMousePosition.x > 0) {
          // Use mouse position if available
          toolbarTop = Math.max(10, lastMousePosition.y - 60);
          toolbarLeft = Math.min(window.innerWidth - 200, Math.max(100, lastMousePosition.x));
        } else {
          // Fallback to textarea center
          const textareaRect = textarea.getBoundingClientRect();
          toolbarTop = Math.max(10, textareaRect.top - 60);
          toolbarLeft = textareaRect.left + (textareaRect.width / 2);
        }
        
        setFloatingToolbarPosition({ top: toolbarTop, left: toolbarLeft });
        setShowFloatingToolbar(true);
      }, 10);
    } else {
      setShowFloatingToolbar(false);
    }
  };

  // Track mouse position for better toolbar positioning
  const handleMouseMove = (e: React.MouseEvent) => {
    setLastMousePosition({ x: e.clientX, y: e.clientY });
  };

  const hideFloatingToolbar = () => {
    setShowFloatingToolbar(false);
  };

  // Hide floating toolbar on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        floatingToolbarRef.current &&
        !floatingToolbarRef.current.contains(event.target as Node) &&
        textareaRef.current &&
        !textareaRef.current.contains(event.target as Node)
      ) {
        hideFloatingToolbar();
      }
    };

    if (showFloatingToolbar) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showFloatingToolbar]);

  // Enhanced formatting functions for floating toolbar
  const formatBoldSelected = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    formatBold();
    hideFloatingToolbar();
  };

  const formatItalicSelected = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    formatItalic();
    hideFloatingToolbar();
  };

  const formatCodeSelected = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    formatCode();
    hideFloatingToolbar();
  };

  const formatStrikethroughSelected = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    formatStrikethrough();
    hideFloatingToolbar();
  };

  const formatLinkSelected = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    formatLink();
    hideFloatingToolbar();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const { ctrlKey, metaKey, key } = e;
    const isMod = ctrlKey || metaKey;

    if (isMod) {
      switch (key) {
        case 'b':
          e.preventDefault();
          formatBold();
          break;
        case 'i':
          e.preventDefault();
          formatItalic();
          break;
        case 'k':
          e.preventDefault();
          formatLink();
          break;
        case 'z':
          if (e.shiftKey) {
            e.preventDefault();
            redo();
          } else {
            e.preventDefault();
            undo();
          }
          break;
        case 'y':
          e.preventDefault();
          redo();
          break;
        case '`':
          e.preventDefault();
          formatCode();
          break;
      }
    }

    // Handle Tab for indentation
    if (key === 'Tab') {
      e.preventDefault();
      const textarea = e.target as HTMLTextAreaElement;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      if (e.shiftKey) {
        // Shift+Tab: Remove indentation
        const lines = localValue.split('\n');
        const startLine = localValue.substring(0, start).split('\n').length - 1;
        const endLine = localValue.substring(0, end).split('\n').length - 1;
        
        for (let i = startLine; i <= endLine; i++) {
          if (lines[i].startsWith('  ')) {
            lines[i] = lines[i].substring(2);
          } else if (lines[i].startsWith('\t')) {
            lines[i] = lines[i].substring(1);
          }
        }
        
        handleChange(lines.join('\n'));
      } else {
        // Tab: Add indentation
        insertText('  ', '', '');
      }
    }
  };

  const renderEditor = () => (
    <div className="h-full flex flex-col bg-white">
      {/* Formatting Toolbar */}
      <div className="flex items-center space-x-1 p-2 border-b border-gray-200 bg-gray-50 overflow-x-auto">
        {/* Undo/Redo */}
        <button
          onClick={undo}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Undo (Ctrl+Z)"
          disabled={disabled || historyIndex === 0}
        >
          <Undo className="h-4 w-4" />
        </button>
        <button
          onClick={redo}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Redo (Ctrl+Y)"
          disabled={disabled || historyIndex >= history.length - 1}
        >
          <Redo className="h-4 w-4" />
        </button>
        
        <div className="w-px h-4 bg-gray-300 mx-1" />
        
        {/* Text Formatting */}
        <button
          onClick={formatBold}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Bold (Ctrl+B)"
          disabled={disabled}
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          onClick={formatItalic}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Italic (Ctrl+I)"
          disabled={disabled}
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          onClick={formatStrikethrough}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors text-sm"
          title="Strikethrough"
          disabled={disabled}
        >
          <Type className="h-4 w-4" />
        </button>
        
        <div className="w-px h-4 bg-gray-300 mx-1" />
        
        {/* Headings and Structure */}
        <button
          onClick={formatHeading}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Heading"
          disabled={disabled}
        >
          <Heading className="h-4 w-4" />
        </button>
        <button
          onClick={formatQuote}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Quote"
          disabled={disabled}
        >
          <Quote className="h-4 w-4" />
        </button>
        <button
          onClick={formatCode}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Inline Code"
          disabled={disabled}
        >
          <Code2 className="h-4 w-4" />
        </button>
        <button
          onClick={formatCodeBlock}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Code Block"
          disabled={disabled}
        >
          <Code className="h-4 w-4" />
        </button>
        
        <div className="w-px h-4 bg-gray-300 mx-1" />
        
        {/* Lists and Tasks */}
        <button
          onClick={formatUnorderedList}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Bullet List"
          disabled={disabled}
        >
          <List className="h-4 w-4" />
        </button>
        <button
          onClick={formatOrderedList}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Numbered List"
          disabled={disabled}
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          onClick={formatTaskList}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Task List"
          disabled={disabled}
        >
          <CheckSquare className="h-4 w-4" />
        </button>
        
        <div className="w-px h-4 bg-gray-300 mx-1" />
        
        {/* Links and Media */}
        <button
          onClick={formatLink}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Insert Link"
          disabled={disabled}
        >
          <Link className="h-4 w-4" />
        </button>
        <button
          onClick={formatImage}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Insert Image"
          disabled={disabled}
        >
          <Image className="h-4 w-4" />
        </button>
        
        <div className="w-px h-4 bg-gray-300 mx-1" />
        
        {/* Table and Layout */}
        <button
          onClick={formatTable}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Insert Table"
          disabled={disabled}
        >
          <Table className="h-4 w-4" />
        </button>
        <button
          onClick={formatHorizontalRule}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Horizontal Rule"
          disabled={disabled}
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>
      
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={localValue}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onSelect={handleTextSelection}
          onMouseUp={handleTextSelection}
          onMouseMove={handleMouseMove}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full h-full p-4 border-0 resize-none focus:outline-none font-mono text-sm leading-relaxed bg-white placeholder-gray-400"
          style={{ minHeight: height }}
          spellCheck="false"
        />
      </div>
    </div>
  );

  const renderPreview = () => (
    <div className="h-full overflow-auto bg-gray-50">
      <div className="p-4 prose prose-sm max-w-none 
        prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900 
        prose-code:text-blue-600 prose-code:bg-blue-50 prose-code:px-1 prose-code:py-0.5 prose-code:rounded
        prose-pre:bg-gray-900 prose-pre:text-gray-100 
        prose-blockquote:border-l-blue-500 prose-blockquote:bg-blue-50 prose-blockquote:pl-4 prose-blockquote:py-2
        prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline
        prose-table:text-sm prose-th:bg-gray-50 prose-th:font-semibold
        prose-img:rounded-lg prose-img:shadow-md
        prose-hr:border-gray-300">
        <ReactMarkdown 
          remarkPlugins={[remarkGfm]}
          components={{
            code({ className, children, ...props }: any) {
              const isInline = !className || !className.includes('language-');
              return isInline ? (
                <code className="text-blue-600 bg-blue-50 px-1 py-0.5 rounded text-sm" {...props}>
                  {children}
                </code>
              ) : (
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                  <code className={className} {...props}>
                    {children}
                  </code>
                </pre>
              );
            },
            table({ children }: any) {
              return (
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-300">
                    {children}
                  </table>
                </div>
              );
            }
          }}
        >
          {localValue || '*Nothing to preview*'}
        </ReactMarkdown>
      </div>
    </div>
  );

  const editorContent = (
    <div className={`border border-gray-300 rounded-lg overflow-hidden ${className}`}>
      {/* Header with view mode controls */}
      <div className="flex items-center justify-between bg-gray-50 border-b border-gray-200 px-4 py-2">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-700 font-medium">Markdown Editor</span>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setViewMode('edit')}
            className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
              viewMode === 'edit'
                ? 'bg-blue-100 text-blue-700 border border-blue-200'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
            disabled={disabled}
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
              viewMode === 'preview'
                ? 'bg-blue-100 text-blue-700 border border-blue-200'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
            disabled={disabled}
          >
            <Eye className="h-4 w-4 mr-1" />
            Preview
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
              viewMode === 'split'
                ? 'bg-blue-100 text-blue-700 border border-blue-200'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
            disabled={disabled}
          >
            <Code className="h-4 w-4 mr-1" />
            Split
          </button>
          <button
            onClick={() => setIsFullscreen(true)}
            className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors ml-2"
            title="Open in fullscreen"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="bg-white" style={{ height }}>
        {viewMode === 'edit' && renderEditor()}
        
        {viewMode === 'preview' && renderPreview()}
        
        {viewMode === 'split' && (
          <div className="flex h-full">
            {/* Editor Pane */}
            <div className="w-1/2 border-r border-gray-200 flex flex-col">
              {renderEditor()}
            </div>
            
            {/* Preview Pane */}
            <div className="w-1/2 flex flex-col">
              {renderPreview()}
            </div>
          </div>
        )}
      </div>

      {/* Footer with stats */}
      <div className="bg-gray-50 border-t border-gray-200 px-4 py-2">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center">
            <span>Supports GitHub Flavored Markdown</span>
            <span className="mx-2">•</span>
            <span>**bold**, *italic*, `code`, [links](url), ![images](url), and more</span>
          </div>
          <div className="flex items-center space-x-4">
            <span>{wordCount} words</span>
            <span>{charCount} characters</span>
            <span>{lineCount} lines</span>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      {showUrlDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Insert Link</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target as HTMLFormElement);
              const url = formData.get('url') as string;
              const text = formData.get('text') as string;
              insertUrl(url, text);
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
                  <input
                    type="url"
                    name="url"
                    placeholder="https://example.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link Text</label>
                  <input
                    type="text"
                    name="text"
                    placeholder="Link text (optional)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowUrlDialog(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Insert Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showImageDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Insert Image</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target as HTMLFormElement);
              const url = formData.get('url') as string;
              const alt = formData.get('alt') as string;
              const title = formData.get('title') as string;
              insertImage(url, alt, title);
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                  <input
                    type="url"
                    name="url"
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alt Text</label>
                  <input
                    type="text"
                    name="alt"
                    placeholder="Image description"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title (optional)</label>
                  <input
                    type="text"
                    name="title"
                    placeholder="Image title"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowImageDialog(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Insert Image
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  // Fullscreen modal
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between bg-gray-50 border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">Markdown Editor</h2>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setViewMode('edit')}
                className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
                  viewMode === 'edit'
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </button>
              <button
                onClick={() => setViewMode('preview')}
                className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
                  viewMode === 'preview'
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Eye className="h-4 w-4 mr-1" />
                Preview
              </button>
              <button
                onClick={() => setViewMode('split')}
                className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
                  viewMode === 'split'
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Code className="h-4 w-4 mr-1" />
                Split
              </button>
            </div>
            <button
              onClick={() => setIsFullscreen(false)}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
              title="Exit fullscreen"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-hidden">
          {viewMode === 'edit' && renderEditor()}
          
          {viewMode === 'preview' && renderPreview()}
          
          {viewMode === 'split' && (
            <div className="flex h-full">
              <div className="w-1/2 border-r border-gray-200 flex flex-col">
                {renderEditor()}
              </div>
              <div className="w-1/2 flex flex-col">
                {renderPreview()}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-3">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center">
              <span>GitHub Flavored Markdown supported</span>
              <span className="mx-2">•</span>
              <span>Use keyboard shortcuts: Ctrl+B (bold), Ctrl+I (italic), Ctrl+K (link)</span>
            </div>
            <div className="flex items-center space-x-6">
              <span>{wordCount} words</span>
              <span>{charCount} characters</span>
              <span>{lineCount} lines</span>
            </div>
          </div>
        </div>

        {/* Floating Toolbar */}
        {showFloatingToolbar && (
          <div
            ref={floatingToolbarRef}
            className="fixed z-50 bg-gray-900 text-white rounded-lg shadow-xl px-1 py-1 flex items-center space-x-1 animate-in fade-in-0 zoom-in-95 duration-200 border border-gray-700"
            style={{
              top: `${Math.max(10, floatingToolbarPosition.top)}px`,
              left: `${floatingToolbarPosition.left}px`,
              transform: 'translateX(-50%)',
            }}
          >
            {/* Small arrow pointing down */}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
            
            <button
              onMouseDown={formatBoldSelected}
              className="p-2 text-white hover:bg-gray-700 rounded transition-colors duration-150 group"
              title="Bold (Ctrl+B)"
            >
              <Bold className="h-4 w-4" />
            </button>
            <button
              onMouseDown={formatItalicSelected}
              className="p-2 text-white hover:bg-gray-700 rounded transition-colors duration-150 group"
              title="Italic (Ctrl+I)"
            >
              <Italic className="h-4 w-4" />
            </button>
            <button
              onMouseDown={formatCodeSelected}
              className="p-2 text-white hover:bg-gray-700 rounded transition-colors duration-150 group"
              title="Code"
            >
              <Code2 className="h-4 w-4" />
            </button>
            <button
              onMouseDown={formatStrikethroughSelected}
              className="p-2 text-white hover:bg-gray-700 rounded transition-colors duration-150 group"
              title="Strikethrough"
            >
              <Type className="h-4 w-4" />
            </button>
            <div className="w-px h-5 bg-gray-600 mx-1" />
            <button
              onMouseDown={formatLinkSelected}
              className="p-2 text-white hover:bg-gray-700 rounded transition-colors duration-150 group"
              title="Link (Ctrl+K)"
            >
              <Link className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dialogs for fullscreen mode */}
        {showUrlDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
              <h3 className="text-lg font-semibold mb-4">Insert Link</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                const url = formData.get('url') as string;
                const text = formData.get('text') as string;
                insertUrl(url, text);
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
                    <input
                      type="url"
                      name="url"
                      placeholder="https://example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Link Text</label>
                    <input
                      type="text"
                      name="text"
                      placeholder="Link text (optional)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowUrlDialog(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Insert Link
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showImageDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
              <h3 className="text-lg font-semibold mb-4">Insert Image</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                const url = formData.get('url') as string;
                const alt = formData.get('alt') as string;
                const title = formData.get('title') as string;
                insertImage(url, alt, title);
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                    <input
                      type="url"
                      name="url"
                      placeholder="https://example.com/image.jpg"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Alt Text</label>
                    <input
                      type="text"
                      name="alt"
                      placeholder="Image description"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title (optional)</label>
                    <input
                      type="text"
                      name="title"
                      placeholder="Image title"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowImageDialog(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Insert Image
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return editorContent;
};

export default MarkdownEditor;
