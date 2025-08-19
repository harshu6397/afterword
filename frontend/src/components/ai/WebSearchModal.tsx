import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  MagnifyingGlassIcon,
  GlobeAltIcon,
  ArrowTopRightOnSquareIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

interface SearchResult {
  id: string;
  title: string;
  url: string;
  description: string;
  domain: string;
}

interface WebSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  contextData?: {
    currentPage?: string;
    contentTitle?: string;
    contentType?: string;
  };
}

export const WebSearchModal: React.FC<WebSearchModalProps> = ({
  isOpen,
  onClose,
  contextData,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Initialize with context-aware search suggestions
  useEffect(() => {
    if (isOpen && contextData?.contentTitle) {
      const suggestions = generateSearchSuggestions(contextData.contentTitle);
      setRecentSearches(suggestions);
    }
  }, [isOpen, contextData]);

  const generateSearchSuggestions = (contentTitle: string) => {
    const baseTitle = contentTitle.replace(/[^\w\s]/gi, '').toLowerCase();
    return [
      `${baseTitle} tutorial`,
      `${baseTitle} explained`,
      `${baseTitle} examples`,
      `${baseTitle} best practices`,
      `${baseTitle} documentation`,
    ];
  };

  const handleSearch = async (query: string = searchQuery) => {
    if (!query.trim()) return;

    setIsLoading(true);
    try {
      // TODO: Replace with actual search API
      const results = await mockWebSearch(query);
      setSearchResults(results);
      
      // Add to recent searches
      setRecentSearches(prev => {
        const updated = [query, ...prev.filter(s => s !== query)].slice(0, 5);
        return updated;
      });
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const openUrl = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-50 overflow-y-auto"
          >
            <div className="flex min-h-full items-center justify-center p-4">
              <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-green-600 to-teal-600 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <GlobeAltIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold">Smart Web Search</h2>
                        <p className="text-green-100 text-sm">
                          Find related resources and information
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* Search Bar */}
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="flex-1 relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Search for tutorials, documentation, examples..."
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    <button
                      onClick={() => handleSearch()}
                      disabled={!searchQuery.trim() || isLoading}
                      className="px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                      Search
                    </button>
                  </div>

                  {/* Quick suggestions */}
                  {recentSearches.length > 0 && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium text-gray-700 mb-2">
                        {contextData?.contentTitle ? 'Suggested searches:' : 'Recent searches:'}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.map((suggestion, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              setSearchQuery(suggestion);
                              handleSearch(suggestion);
                            }}
                            className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Results */}
                <div className="max-h-96 overflow-y-auto">
                  {isLoading ? (
                    <div className="p-12 text-center">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                      <p className="mt-4 text-gray-600">Searching the web...</p>
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="p-6 space-y-4">
                      {searchResults.map((result) => (
                        <motion.div
                          key={result.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="group p-4 border border-gray-200 rounded-xl hover:border-green-300 hover:shadow-md transition-all cursor-pointer"
                          onClick={() => openUrl(result.url)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h3 className="font-semibold text-gray-900 group-hover:text-green-600 transition-colors">
                                  {result.title}
                                </h3>
                                <ArrowTopRightOnSquareIcon className="h-4 w-4 text-gray-400 group-hover:text-green-500 transition-colors" />
                              </div>
                              <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                                {result.description}
                              </p>
                              <div className="flex items-center space-x-2 text-xs text-gray-500">
                                <GlobeAltIcon className="h-3 w-3" />
                                <span>{result.domain}</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : searchQuery && !isLoading ? (
                    <div className="p-12 text-center">
                      <GlobeAltIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-600">No results found. Try a different search term.</p>
                    </div>
                  ) : (
                    <div className="p-12 text-center">
                      <MagnifyingGlassIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-600">Enter a search term to find related resources</p>
                    </div>
                  )}
                </div>

                {/* Footer with tips */}
                <div className="bg-gray-50 p-4 border-t border-gray-200">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <ClockIcon className="h-4 w-4" />
                    <span>Tip: Search for tutorials, documentation, or examples related to your content</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// Mock web search function (replace with actual search API)
const mockWebSearch = async (query: string): Promise<SearchResult[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1500));

  const mockResults: SearchResult[] = [
    {
      id: '1',
      title: `${query} - Complete Tutorial and Guide`,
      url: `https://example.com/tutorial/${query.replace(/\s+/g, '-')}`,
      description: `Learn everything you need to know about ${query} with this comprehensive tutorial. Includes examples, best practices, and step-by-step instructions.`,
      domain: 'example.com',
    },
    {
      id: '2',
      title: `Official ${query} Documentation`,
      url: `https://docs.example.com/${query.replace(/\s+/g, '-')}`,
      description: `Official documentation for ${query}. Find API references, configuration options, and detailed explanations of all features.`,
      domain: 'docs.example.com',
    },
    {
      id: '3',
      title: `${query} Examples and Use Cases`,
      url: `https://examples.com/${query.replace(/\s+/g, '-')}`,
      description: `Real-world examples and use cases for ${query}. See how other developers and teams are implementing these concepts.`,
      domain: 'examples.com',
    },
    {
      id: '4',
      title: `Best Practices for ${query}`,
      url: `https://bestpractices.dev/${query.replace(/\s+/g, '-')}`,
      description: `Industry best practices and common patterns for ${query}. Learn from experienced developers and avoid common pitfalls.`,
      domain: 'bestpractices.dev',
    },
    {
      id: '5',
      title: `${query} Community Discussion`,
      url: `https://community.example.com/topics/${query.replace(/\s+/g, '-')}`,
      description: `Join the community discussion about ${query}. Get help, share knowledge, and connect with other learners.`,
      domain: 'community.example.com',
    },
  ];

  return mockResults;
};

export default WebSearchModal;
