import React, { useState, useRef, useEffect } from 'react';
import { 
  SparklesIcon,
  ChatBubbleLeftRightIcon,
  MagnifyingGlassIcon,
  QuestionMarkCircleIcon,
  LightBulbIcon,
  LinkIcon,
  DocumentTextIcon,
  ChartBarIcon,
  PaintBrushIcon,
  BoltIcon,
  SpeakerWaveIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

interface AIBubble {
  id: string;
  icon: React.ReactNode;
  label: string;
  description: string;
  action: () => void;
  color: string;
}

interface FloatingAIAssistantProps {
  currentPage?: 'dashboard' | 'content' | 'generate' | 'folder';
  contentData?: any;
  onAction?: (action: string, data?: any) => void;
}

export const FloatingAIAssistant: React.FC<FloatingAIAssistantProps> = ({
  currentPage = 'dashboard',
  contentData,
  onAction
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedBubble, setSelectedBubble] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Define AI bubbles based on context
  const getAIBubbles = (): AIBubble[] => {
    const baseBubbles: AIBubble[] = [
      {
        id: 'ask-ai',
        icon: <ChatBubbleLeftRightIcon className="h-5 w-5" />,
        label: 'Ask AI',
        description: 'Chat with AI about your content',
        action: () => handleBubbleAction('ask-ai'),
        color: 'bg-blue-500 hover:bg-blue-600'
      },
      {
        id: 'search-web',
        icon: <MagnifyingGlassIcon className="h-5 w-5" />,
        label: 'Search Web',
        description: 'Find related resources online',
        action: () => handleBubbleAction('search-web'),
        color: 'bg-green-500 hover:bg-green-600'
      },
      {
        id: 'generate-quiz',
        icon: <QuestionMarkCircleIcon className="h-5 w-5" />,
        label: 'Quiz',
        description: 'Create interactive quiz',
        action: () => handleBubbleAction('generate-quiz'),
        color: 'bg-purple-500 hover:bg-purple-600'
      },
      {
        id: 'key-insights',
        icon: <LightBulbIcon className="h-5 w-5" />,
        label: 'Insights',
        description: 'Extract key takeaways',
        action: () => handleBubbleAction('key-insights'),
        color: 'bg-yellow-500 hover:bg-yellow-600'
      }
    ];


    if (currentPage === 'dashboard') {
      baseBubbles.push(
        {
          id: 'find-related',
          icon: <LinkIcon className="h-5 w-5" />,
          label: 'Related',
          description: 'Find similar content',
          action: () => handleBubbleAction('find-related'),
          color: 'bg-orange-500 hover:bg-orange-600'
        },
        {
          id: 'quick-actions',
          icon: <BoltIcon className="h-5 w-5" />,
          label: 'Quick',
          description: 'Quick shortcuts',
          action: () => handleBubbleAction('quick-actions'),
          color: 'bg-red-500 hover:bg-red-600'
        }
      );
    }

    return baseBubbles.slice(0, 8); // Limit to 8 bubbles for better UX
  };

  const bubbles = getAIBubbles();

  const handleBubbleAction = (action: string) => {
    setSelectedBubble(action);
    setIsOpen(false);
    onAction?.(action, contentData);
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calculate bubble positions in a circular arc
  const getBubblePosition = (index: number, total: number) => {
    const radius = 65; // Reduced from 120 to bring bubbles closer
    const startAngle = -Math.PI / 4; // Start from top
    const endAngle = startAngle - Math.PI; // Arc of 180 degrees
    const angle = startAngle + (endAngle - startAngle) * (index / (total - 1));
    
    return {
      x: Math.cos(angle) * radius -20,
      y: Math.sin(angle) * radius - 20
    };
  };  return (
    <div ref={containerRef} className="fixed bottom-6 right-6 z-50">
      {/* Sub-bubbles */}
      <AnimatePresence>
        {isOpen && (
          <>
            {bubbles.map((bubble, index) => {
              const position = getBubblePosition(index, bubbles.length);
              return (
                <motion.div
                  key={bubble.id}
                  initial={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                  animate={{ 
                    scale: 1, 
                    x: position.x, 
                    y: position.y, 
                    opacity: 1 
                  }}
                  exit={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 260, 
                    damping: 20,
                    delay: index * 0.05
                  }}
                  className="absolute"
                  style={{
                    transformOrigin: 'center center'
                  }}
                >
                  <div className="relative group">
                    <button
                      onClick={bubble.action}
                      className={`
                        w-12 h-12 rounded-full text-white shadow-lg transform transition-all duration-200
                        hover:scale-110 active:scale-95 flex items-center justify-center
                        ${bubble.color}
                      `}
                      title={bubble.description}
                    >
                      <div className="w-5 h-5">
                        {bubble.icon}
                      </div>
                    </button>
                    
                    {/* Tooltip */}
                    <div className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
                      <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                        <div className="font-medium">{bubble.label}</div>
                        <div className="text-gray-300 text-xs">{bubble.description}</div>
                        {/* Tooltip arrow */}
                        <div className="absolute left-full top-1/2 transform -translate-y-1/2 border-l-4 border-l-gray-900 border-t-2 border-b-2 border-t-transparent border-b-transparent"></div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </>
        )}
      </AnimatePresence>

      {/* Main AI Assistant Button */}
      <motion.button
        onClick={toggleMenu}
        className={`
          w-16 h-16 rounded-full shadow-xl transform transition-all duration-300
          flex items-center justify-center relative overflow-hidden
          ${isOpen 
            ? 'bg-gray-700 hover:bg-gray-800 rotate-45' 
            : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 hover:scale-105'
          }
        `}
        whileTap={{ scale: 0.95 }}
        animate={{ rotate: isOpen ? 45 : 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 45 }}
              transition={{ duration: 0.15 }}
            >
              <XMarkIcon className="h-6 w-6 text-white" />
            </motion.div>
          ) : (
            <motion.div
              key="sparkles"
              initial={{ scale: 0, rotate: 45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: -45 }}
              transition={{ duration: 0.15 }}
              className="relative"
            >
              <SparklesIcon className="h-6 w-6 text-white" />
              {/* Pulse effect */}
              <div className="absolute inset-0 rounded-full bg-white opacity-20 animate-ping"></div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Gradient border animation */}
        <div className="absolute inset-0 rounded-full opacity-75">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 to-purple-400 animate-pulse"></div>
        </div>
      </motion.button>

      {/* Notification badge for new features */}
      {!isOpen && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">!</span>
        </div>
      )}
    </div>
  );
};
