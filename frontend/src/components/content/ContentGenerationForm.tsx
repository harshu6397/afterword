import { useState, useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { PlayIcon, DocumentTextIcon, NewspaperIcon, LanguageIcon, FolderIcon } from '@heroicons/react/24/outline';
import { apiClient } from '../../lib/api';
import { isValidYouTubeUrl, getErrorMessage } from '../../utils/helpers';
import { FolderSelectionModal } from '../modals/FolderSelectionModal';
import { SubscriptionModal } from '../modals/SubscriptionModal';
import toast from 'react-hot-toast';

const contentGenerationSchema = z.object({
  url: z.string().min(1, 'YouTube URL is required').refine(isValidYouTubeUrl, {
    message: 'Please enter a valid YouTube URL',
  }),
  content_type: z.enum(['blog', 'article', 'notes', 'translation'], {
    message: 'Please select a content type',
  }),
  title: z.string().optional(),
  folder_id: z.number().optional(),
  language: z.string().optional(),
}).refine((data) => {
  // If content type is translation, language is required
  if (data.content_type === 'translation' && (!data.language || data.language === '')) {
    return false;
  }
  return true;
}, {
  message: 'Language is required for translation content',
  path: ['language'],
});

type ContentGenerationFormData = z.infer<typeof contentGenerationSchema>;

const contentTypes = [
  {
    id: 'blog',
    name: 'Blog Post',
    description: 'SEO-optimized blog post with engaging structure',
    icon: NewspaperIcon,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'article',
    name: 'Article',
    description: 'Professional article with clear formatting',
    icon: DocumentTextIcon,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  {
    id: 'notes',
    name: 'Study Notes',
    description: 'Structured notes for learning and review',
    icon: DocumentTextIcon,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
  },
  {
    id: 'translation',
    name: 'Translation',
    description: 'Translate content to different languages',
    icon: LanguageIcon,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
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
  { code: 'zh', name: 'Chinese (Mandarin)' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'nl', name: 'Dutch' },
  { code: 'sv', name: 'Swedish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'da', name: 'Danish' },
  { code: 'fi', name: 'Finnish' },
  { code: 'pl', name: 'Polish' },
  { code: 'tr', name: 'Turkish' },
  { code: 'th', name: 'Thai' },
];

/** A link pasted on the home page before signing in (see HomePage). Read once. */
const PENDING_URL_KEY = 'afterword-pending-url';
function takePendingUrl(): string {
  const url = sessionStorage.getItem(PENDING_URL_KEY) ?? '';
  sessionStorage.removeItem(PENDING_URL_KEY);
  return url;
}

export function ContentGenerationForm() {
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [selectedFolderName, setSelectedFolderName] = useState<string>('');
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [videoTitle, setVideoTitle] = useState<string>('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    getValues,
  } = useForm<ContentGenerationFormData>({
    resolver: zodResolver(contentGenerationSchema),
    defaultValues: { url: takePendingUrl() },
  });

  const generateContentMutation = useMutation({
    mutationFn: async (data: ContentGenerationFormData) => {
      if (selectedFolderId) {
        // If existing folder is selected, generate content in that folder
        const content = await apiClient.generateNewVersionInFolder(selectedFolderId, {
          title: data.title || videoTitle
        });
        // Convert Content to ContentResponse format
        return {
          id: content.id,
          title: content.title,
          response: content.generated_content || '',
          processing_time: content.processing_time || 0,
          word_count: content.word_count || 0,
          status: content.status,
          share_token: content.share_token || ''
        };
      } else {
        // Generate new content (this will create a new folder automatically based on URL and content type)
        return apiClient.generateContent({
          ...data,
          folder_id: selectedFolderId || undefined // Only pass folder_id if explicitly selected
        });
      }
    },
    onSuccess: (result) => {
      toast.success('Content generation started successfully!');
      queryClient.invalidateQueries({ queryKey: ['my-contents'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      navigate(`/content/${result.id}`);
    },
    onError: (error: any) => {
      const errorMessage = getErrorMessage(error);
      
      // Handle subscription limit errors (402 Payment Required)
      if (error?.response?.status === 402) {
        toast.error(errorMessage);
        setTimeout(() => setShowSubscriptionModal(true), 1000);
        return;
      }
      
      // Handle rate limit errors (429 Too Many Requests)
      if (error?.response?.status === 429) {
        toast.error(errorMessage);
        return;
      }
      
      // Handle other errors
      toast.error(errorMessage);
      
      // Check if it's a usage limit error from message content
      if (errorMessage.toLowerCase().includes('limit') || 
          errorMessage.toLowerCase().includes('upgrade')) {
        setTimeout(() => setShowSubscriptionModal(true), 1000);
      }
    },
  });

  const watchUrl = watch('url');

  // Extract video title from YouTube URL and clear folder selection when URL changes
  useEffect(() => {
    if (watchUrl && isValidYouTubeUrl(watchUrl)) {
      // Extract video ID from URL
      const videoIdMatch = watchUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
      if (videoIdMatch) {
        const videoId = videoIdMatch[1];
        setVideoTitle(`YouTube Video (${videoId})`);
      }
      // Clear folder selection when URL changes to avoid using wrong folder
      clearFolderSelection();
    } else {
      setVideoTitle('');
      clearFolderSelection();
    }
  }, [watchUrl]);

  const onSubmit = (data: ContentGenerationFormData) => {
    // If a folder is selected, use it, otherwise let the backend create a new folder automatically
    generateContentMutation.mutate(data);
  };

  const handleFolderSelect = (folderId: number | null, isNewFolder: boolean, folderData?: any) => {
    if (isNewFolder && folderData) {
      // Set folder data for new folder creation (don't generate yet)
      setSelectedFolderId(null);
      setSelectedFolderName(folderData.folder_name);
      // Store folder data for later use when form is submitted
      setValue('title', getValues().title || folderData.folder_name);
    } else if (folderId) {
      // Set selected existing folder (don't generate yet)
      setSelectedFolderId(folderId);
      setSelectedFolderName('');
    }
  };

  const clearFolderSelection = () => {
    setSelectedFolderId(null);
    setSelectedFolderName('');
  };

  const handleTypeSelect = (typeId: string) => {
    setSelectedType(typeId);
    setValue('content_type', typeId as 'blog' | 'article' | 'notes' | 'translation');
    
    // Clear language selection if switching away from translation
    if (typeId !== 'translation') {
      setSelectedLanguage('');
      setValue('language', '');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="card">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Generate Content</h2>
          <p className="text-gray-600">
            Transform any YouTube video into high-quality written content
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* YouTube URL Input */}
          <div>
            <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-2">
              YouTube URL <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <PlayIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                {...register('url')}
                type="url"
                id="url"
                className="input-field pl-10"
                placeholder="https://www.youtube.com/watch?v=..."
                disabled={generateContentMutation.isPending}
              />
            </div>
            {errors.url && (
              <p className="mt-1 text-sm text-red-600">{errors.url.message}</p>
            )}
            {watchUrl && isValidYouTubeUrl(watchUrl) && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-green-600"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Valid YouTube link</p>
            )}
          </div>

          {/* Content Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-4">
              Content Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contentTypes.map((type) => (
                <div
                  key={type.id}
                  className={`relative cursor-pointer rounded-lg border p-4 transition-all duration-200 ${
                    selectedType === type.id
                      ? 'border-blue-500 ring-2 ring-blue-500 ring-opacity-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => handleTypeSelect(type.id)}
                >
                  <div className="flex items-start">
                    <div className={`flex-shrink-0 ${type.bgColor} rounded-lg p-2`}>
                      <type.icon className={`h-6 w-6 ${type.color}`} />
                    </div>
                    <div className="ml-4 flex-1">
                      <h3 className="text-lg font-medium text-gray-900">{type.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                    </div>
                    {selectedType === type.id && (
                      <div className="absolute top-2 right-2">
                        <div className="h-5 w-5 bg-blue-500 rounded-full flex items-center justify-center">
                          <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20">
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
            {errors.content_type && (
              <p className="mt-2 text-sm text-red-600">{errors.content_type.message}</p>
            )}
          </div>

          {/* Language Selection - Only show for translation content type */}
          {selectedType === 'translation' && (
            <div>
              <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-2">
                Target Language <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LanguageIcon className="h-5 w-5 text-gray-400" />
                </div>
                <select
                  {...register('language')}
                  id="language"
                  value={selectedLanguage}
                  onChange={(e) => {
                    setSelectedLanguage(e.target.value);
                    setValue('language', e.target.value);
                  }}
                  className="input-field pl-10 appearance-none"
                  disabled={generateContentMutation.isPending}
                  required={selectedType === 'translation'}
                >
                  <option value="">Select target language...</option>
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              {errors.language && (
                <p className="mt-1 text-sm text-red-600">{errors.language.message}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Choose the language you want the content to be translated to.
              </p>
            </div>
          )}

          {/* Folder Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Folder Selection <span className="text-gray-500 text-xs">(Optional)</span>
            </label>
            <p className="text-xs text-gray-500 mb-3">
              Leave empty to create a new folder automatically, or select an existing folder to add a new version.
            </p>
            <div className="space-y-3">
              {selectedFolderId || selectedFolderName ? (
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center">
                    <FolderIcon className="h-5 w-5 text-green-600 mr-2" />
                    <span className="text-sm font-medium text-green-900">
                      {selectedFolderName || `Folder ID: ${selectedFolderId}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearFolderSelection}
                    className="text-sm text-green-700 hover:text-green-900"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsFolderModalOpen(true)}
                  className="w-full flex items-center justify-center p-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
                  disabled={!watchUrl || !isValidYouTubeUrl(watchUrl) || !selectedType}
                >
                  <FolderIcon className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">
                    {!watchUrl || !isValidYouTubeUrl(watchUrl) 
                      ? 'Enter valid YouTube URL first'
                      : !selectedType 
                      ? 'Select content type first'
                      : 'Select existing folder (or skip to create new)'
                    }
                  </span>
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Content will be organized in folders. You can select an existing folder or create a new one.
            </p>
          </div>

          {/* Custom Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Custom Title (Optional)
            </label>
            <input
              {...register('title')}
              type="text"
              id="title"
              className="input-field"
              placeholder="Leave empty to auto-generate title"
              disabled={generateContentMutation.isPending}
            />
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={
                generateContentMutation.isPending || 
                !selectedType || 
                (selectedType === 'translation' && !selectedLanguage)
              }
              className="btn-primary flex items-center px-8 py-3 text-base"
            >
              {generateContentMutation.isPending && (
                <div className="loading-spinner mr-2" />
              )}
              {generateContentMutation.isPending ? 'Generating...' : 
               !selectedType ? 'Select Content Type to Continue' : 
               selectedType === 'translation' && !selectedLanguage ? 'Select Language to Continue' :
               selectedFolderId ? 'Generate New Version' : 'Generate Content'}
            </button>
          </div>
        </form>

        {/* Info Section */}
        <div className="mt-8 pt-8 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">How it works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                <span className="text-blue-600 font-bold text-xs">1</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Extract Audio</h4>
                <p className="text-gray-600">We extract the audio from your YouTube video</p>
              </div>
            </div>
            <div className="flex items-start">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                <span className="text-blue-600 font-bold text-xs">2</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Generate Transcript</h4>
                <p className="text-gray-600">AI converts speech to text with high accuracy</p>
              </div>
            </div>
            <div className="flex items-start">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                <span className="text-blue-600 font-bold text-xs">3</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Transform Content</h4>
                <p className="text-gray-600">Create polished content in your chosen format</p>
              </div>
            </div>
          </div>
        </div>

        {/* Folder Selection Modal */}
        <FolderSelectionModal
          isOpen={isFolderModalOpen}
          onClose={() => setIsFolderModalOpen(false)}
          onFolderSelect={handleFolderSelect}
          youtubeUrl={watchUrl || ''}
          contentType={selectedType}
          videoTitle={videoTitle}
        />
        
        {/* Subscription Modal */}
        <SubscriptionModal 
          isOpen={showSubscriptionModal} 
          onClose={() => setShowSubscriptionModal(false)} 
        />
      </div>
    </div>
  );
}