import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  LightBulbIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ChartBarIcon,
  ClockIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline';

interface Insight {
  id: string;
  type: 'key_point' | 'action_item' | 'important_quote' | 'difficulty' | 'summary';
  title: string;
  content: string;
  importance: 'high' | 'medium' | 'low';
}

interface InsightsModalProps {
  isOpen: boolean;
  onClose: () => void;
  contextData?: {
    contentTitle?: string;
    contentType?: string;
    contentText?: string;
    contentId?: number;
  };
}

export const InsightsModal: React.FC<InsightsModalProps> = ({
  isOpen,
  onClose,
  contextData,
}) => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Generate insights when modal opens
  useEffect(() => {
    if (isOpen && contextData?.contentText) {
      generateInsights();
    }
  }, [isOpen, contextData?.contentText]);

  const generateInsights = async () => {
    setIsGenerating(true);
    
    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock insights based on content
    const mockInsights: Insight[] = [
      {
        id: '1',
        type: 'key_point',
        title: 'Main Concept',
        content: 'The primary focus of this content is understanding the core principles and their practical applications.',
        importance: 'high'
      },
      {
        id: '2',
        type: 'action_item',
        title: 'Next Steps',
        content: 'Practice implementing these concepts in a real-world project to solidify understanding.',
        importance: 'high'
      },
      {
        id: '3',
        type: 'important_quote',
        title: 'Key Quote',
        content: '"Understanding the fundamentals is crucial before moving to advanced topics."',
        importance: 'medium'
      },
      {
        id: '4',
        type: 'difficulty',
        title: 'Complexity Assessment',
        content: 'This content is suitable for intermediate level learners with some prior knowledge.',
        importance: 'medium'
      },
      {
        id: '5',
        type: 'summary',
        title: 'Quick Summary',
        content: 'A comprehensive overview of essential concepts with practical examples and real-world applications.',
        importance: 'low'
      }
    ];

    setInsights(mockInsights);
    setIsGenerating(false);
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'key_point':
        return <LightBulbIcon className="h-5 w-5" />;
      case 'action_item':
        return <CheckCircleIcon className="h-5 w-5" />;
      case 'important_quote':
        return <InformationCircleIcon className="h-5 w-5" />;
      case 'difficulty':
        return <ChartBarIcon className="h-5 w-5" />;
      case 'summary':
        return <AcademicCapIcon className="h-5 w-5" />;
      default:
        return <LightBulbIcon className="h-5 w-5" />;
    }
  };

  const getInsightColor = (type: string, importance: string) => {
    const colors = {
      key_point: importance === 'high' ? 'bg-yellow-100 border-yellow-300 text-yellow-800' : 'bg-yellow-50 border-yellow-200 text-yellow-700',
      action_item: importance === 'high' ? 'bg-green-100 border-green-300 text-green-800' : 'bg-green-50 border-green-200 text-green-700',
      important_quote: 'bg-blue-50 border-blue-200 text-blue-700',
      difficulty: 'bg-purple-50 border-purple-200 text-purple-700',
      summary: 'bg-gray-50 border-gray-200 text-gray-700'
    };
    return colors[type as keyof typeof colors] || colors.summary;
  };

  const categories = [
    { id: 'all', label: 'All Insights', count: insights.length },
    { id: 'key_point', label: 'Key Points', count: insights.filter(i => i.type === 'key_point').length },
    { id: 'action_item', label: 'Action Items', count: insights.filter(i => i.type === 'action_item').length },
    { id: 'important_quote', label: 'Important Quotes', count: insights.filter(i => i.type === 'important_quote').length },
  ];

  const filteredInsights = selectedCategory === 'all' 
    ? insights 
    : insights.filter(insight => insight.type === selectedCategory);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[80vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-100 rounded-xl">
                <LightBulbIcon className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Content Insights</h2>
                <p className="text-sm text-gray-600">
                  AI-generated insights for: {contextData?.contentTitle || 'Content'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <XMarkIcon className="h-6 w-6 text-gray-500" />
            </button>
          </div>

          {/* Category Tabs */}
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <div className="flex space-x-1 overflow-x-auto">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`
                    px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors
                    ${selectedCategory === category.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                    }
                  `}
                >
                  {category.label}
                  {category.count > 0 && (
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                      selectedCategory === category.id ? 'bg-blue-500' : 'bg-gray-200'
                    }`}>
                      {category.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Analyzing Content...</h3>
                <p className="text-gray-600 text-center max-w-md">
                  Our AI is extracting key insights, action items, and important points from your content.
                </p>
              </div>
            ) : filteredInsights.length === 0 ? (
              <div className="text-center py-16">
                <LightBulbIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Insights Found</h3>
                <p className="text-gray-600">
                  {selectedCategory === 'all' 
                    ? 'Try generating content first to get AI insights.'
                    : `No ${categories.find(c => c.id === selectedCategory)?.label.toLowerCase()} found.`
                  }
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInsights.map((insight, index) => (
                  <motion.div
                    key={insight.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`
                      p-4 rounded-xl border-2 ${getInsightColor(insight.type, insight.importance)}
                    `}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0 mt-1">
                        {getInsightIcon(insight.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">{insight.title}</h4>
                          <span className={`
                            px-2 py-1 rounded-full text-xs font-medium
                            ${insight.importance === 'high' ? 'bg-red-100 text-red-700' :
                              insight.importance === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-gray-100 text-gray-700'
                            }
                          `}>
                            {insight.importance}
                          </span>
                        </div>
                        <p className="leading-relaxed">{insight.content}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <ClockIcon className="h-4 w-4" />
              <span>Generated just now</span>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={generateInsights}
                disabled={isGenerating}
                className="btn-secondary text-sm"
              >
                {isGenerating ? 'Generating...' : 'Regenerate'}
              </button>
              <button
                onClick={onClose}
                className="btn-primary text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
