import { useState, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import {
  XMarkIcon,
  SparklesIcon,
  LightBulbIcon,
  DocumentTextIcon,
  NewspaperIcon,
  LanguageIcon,
  AcademicCapIcon,
  ChatBubbleLeftRightIcon,
  UsersIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

interface EnhancedVersionChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (options: ContentGenerationOptions) => void;
  isLoading?: boolean;
  folderName: string;
  currentContentType?: string;
}

interface ContentGenerationOptions {
  url?: string;
  changes: string;
  title?: string;
  contentType?: string;
  language?: string;
  tone?: string;
  length?: string;
  audience?: string;
  format?: string;
}

const contentTypes = [
  {
    id: 'blog',
    name: 'Blog Post',
    description: 'SEO-optimized blog post with engaging structure',
    icon: NewspaperIcon,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  {
    id: 'article',
    name: 'Article',
    description: 'Professional article with clear formatting',
    icon: DocumentTextIcon,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
  },
  {
    id: 'notes',
    name: 'Study Notes',
    description: 'Structured notes for learning and review',
    icon: AcademicCapIcon,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
  },
  {
    id: 'translation',
    name: 'Translation',
    description: 'Translate content to different languages',
    icon: LanguageIcon,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
  },
];

const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
];

const tones = [
  { id: 'professional', name: 'Professional', description: 'Formal and business-like' },
  { id: 'casual', name: 'Casual', description: 'Friendly and conversational' },
  { id: 'academic', name: 'Academic', description: 'Scholarly and analytical' },
  { id: 'creative', name: 'Creative', description: 'Engaging and imaginative' },
  { id: 'technical', name: 'Technical', description: 'Precise and detailed' },
  { id: 'humorous', name: 'Humorous', description: 'Light-hearted and fun' },
];

const lengths = [
  { id: 'short', name: 'Short', description: '300-500 words' },
  { id: 'medium', name: 'Medium', description: '500-1000 words' },
  { id: 'long', name: 'Long', description: '1000-2000 words' },
  { id: 'detailed', name: 'Very Detailed', description: '2000+ words' },
];

const audiences = [
  { id: 'beginner', name: 'Beginner', description: 'New to the topic' },
  { id: 'intermediate', name: 'Intermediate', description: 'Some knowledge' },
  { id: 'advanced', name: 'Advanced', description: 'Expert level' },
  { id: 'general', name: 'General Public', description: 'Broad audience' },
];

const formats = [
  { id: 'standard', name: 'Standard', description: 'Traditional format' },
  { id: 'qa', name: 'Q&A Format', description: 'Question and answer style' },
  { id: 'tutorial', name: 'Tutorial', description: 'Step-by-step guide' },
  { id: 'list', name: 'Listicle', description: 'List-based content' },
  { id: 'comparison', name: 'Comparison', description: 'Compare different aspects' },
];

const suggestionPrompts = [
  "Make it more concise and focused",
  "Add more examples and practical applications",
  "Improve the structure and flow",
  "Make it more beginner-friendly",
  "Add more technical details",
  "Focus on a specific aspect in more detail",
  "Update with latest information and trends",
  "Add actionable takeaways and next steps"
];

export function EnhancedVersionChangeModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  folderName,
  currentContentType = 'blog',
}: EnhancedVersionChangeModalProps) {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [changes, setChanges] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [selectedContentType, setSelectedContentType] = useState(currentContentType);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [selectedTone, setSelectedTone] = useState('professional');
  const [selectedLength, setSelectedLength] = useState('medium');
  const [selectedAudience, setSelectedAudience] = useState('general');
  const [selectedFormat, setSelectedFormat] = useState('standard');
  const [activeTab, setActiveTab] = useState<'changes' | 'options'>('changes');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!changes.trim()) return;
    
    const options: ContentGenerationOptions = {
      url: youtubeUrl.trim() || undefined,
      changes: changes.trim(),
      title: customTitle.trim(),
      contentType: selectedContentType,
      language: selectedLanguage,
      tone: selectedTone,
      length: selectedLength,
      audience: selectedAudience,
      format: selectedFormat,
    };
    
    onConfirm(options);
  };

  const handleClose = () => {
    if (!isLoading) {
      setChanges('');
      setCustomTitle('');
      setSelectedContentType(currentContentType);
      setSelectedLanguage('en');
      setSelectedTone('professional');
      setSelectedLength('medium');
      setSelectedAudience('general');
      setSelectedFormat('standard');
      setActiveTab('changes');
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
              <Dialog.Panel className="w-full max-w-4xl transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <SparklesIcon className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                        Generate Enhanced Version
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

                {/* Tabs */}
                <div className="flex border-b border-gray-200">
                  <button
                    onClick={() => setActiveTab('changes')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'changes'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Changes & Content
                  </button>
                  <button
                    onClick={() => setActiveTab('options')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'options'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Style & Options
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="max-h-[70vh] overflow-y-auto">
                  {activeTab === 'changes' && (
                    <div className="p-6 space-y-6">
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

                      {/* Content Type Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Content Type
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {contentTypes.map((type) => (
                            <div
                              key={type.id}
                              className={`relative cursor-pointer rounded-lg border p-3 transition-all duration-200 ${
                                selectedContentType === type.id
                                  ? `${type.borderColor} ring-2 ring-opacity-50 ${type.bgColor}`
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                              onClick={() => setSelectedContentType(type.id)}
                            >
                              <div className="flex items-center">
                                <div className={`flex-shrink-0 ${type.bgColor} rounded-lg p-2 mr-3`}>
                                  <type.icon className={`h-5 w-5 ${type.color}`} />
                                </div>
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900">{type.name}</h4>
                                  <p className="text-xs text-gray-600 mt-1">{type.description}</p>
                                </div>
                                {selectedContentType === type.id && (
                                  <div className="absolute top-2 right-2">
                                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                      <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                          fillRule="evenodd"
                                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                          clipRule="evenodd"
                                        />
                                      </svg>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* YouTube URL */}
                      <div>
                        <label htmlFor="youtubeUrl" className="block text-sm font-medium text-gray-700 mb-2">
                          YouTube URL (optional)
                        </label>
                        <p className="text-xs text-gray-500 mb-2">
                          Leave empty to create version of existing content, or enter different URL to add new content to this folder
                        </p>
                        <input
                          id="youtubeUrl"
                          type="url"
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://www.youtube.com/watch?v=..."
                          disabled={isLoading}
                        />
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
                    </div>
                  )}

                  {activeTab === 'options' && (
                    <div className="p-6 space-y-6">
                      {/* Language Selection */}
                      <div>
                        <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-2">
                          <LanguageIcon className="h-4 w-4 inline mr-1" />
                          Language
                        </label>
                        <select
                          id="language"
                          value={selectedLanguage}
                          onChange={(e) => setSelectedLanguage(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          disabled={isLoading}
                        >
                          {languages.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                              {lang.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Tone Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          <ChatBubbleLeftRightIcon className="h-4 w-4 inline mr-1" />
                          Tone
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {tones.map((tone) => (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => setSelectedTone(tone.id)}
                              disabled={isLoading}
                              className={`p-3 text-left rounded-lg border transition-colors ${
                                selectedTone === tone.id
                                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
                              }`}
                            >
                              <div className="font-medium text-sm">{tone.name}</div>
                              <div className="text-xs text-gray-500 mt-1">{tone.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Length Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          <ClockIcon className="h-4 w-4 inline mr-1" />
                          Content Length
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {lengths.map((length) => (
                            <button
                              key={length.id}
                              type="button"
                              onClick={() => setSelectedLength(length.id)}
                              disabled={isLoading}
                              className={`p-3 text-center rounded-lg border transition-colors ${
                                selectedLength === length.id
                                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
                              }`}
                            >
                              <div className="font-medium text-sm">{length.name}</div>
                              <div className="text-xs text-gray-500 mt-1">{length.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Audience Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          <UsersIcon className="h-4 w-4 inline mr-1" />
                          Target Audience
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {audiences.map((audience) => (
                            <button
                              key={audience.id}
                              type="button"
                              onClick={() => setSelectedAudience(audience.id)}
                              disabled={isLoading}
                              className={`p-3 text-center rounded-lg border transition-colors ${
                                selectedAudience === audience.id
                                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
                              }`}
                            >
                              <div className="font-medium text-sm">{audience.name}</div>
                              <div className="text-xs text-gray-500 mt-1">{audience.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Format Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          <DocumentTextIcon className="h-4 w-4 inline mr-1" />
                          Content Format
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {formats.map((format) => (
                            <button
                              key={format.id}
                              type="button"
                              onClick={() => setSelectedFormat(format.id)}
                              disabled={isLoading}
                              className={`p-3 text-left rounded-lg border transition-colors ${
                                selectedFormat === format.id
                                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
                              }`}
                            >
                              <div className="font-medium text-sm">{format.name}</div>
                              <div className="text-xs text-gray-500 mt-1">{format.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex justify-end space-x-3 p-6 pt-0">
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
                      {isLoading ? 'Generating...' : 'Generate Enhanced Version'}
                    </button>
                  </div>
                </form>

                {/* Help Text */}
                <div className="px-6 pb-6">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">Tips for better results:</h4>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li>• Be specific about what you want to change or improve</li>
                      <li>• Choose appropriate tone and audience for your content</li>
                      <li>• Select the right content type and format for your goals</li>
                      <li>• Consider the target language and desired length</li>
                    </ul>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}