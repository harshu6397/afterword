import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  PaperAirplaneIcon,
  SparklesIcon,
  UserIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import { aiChatService, type AIChatSession, type AIChatMessage } from '../../services/aiChatService';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface AIChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  contextData?: {
    currentPage?: string;
    contentId?: number;
    contentTitle?: string;
    contentType?: string;
    contentText?: string;
    youtubeUrl?: string;
  };
}

export const AIChatModal: React.FC<AIChatModalProps> = ({
  isOpen,
  onClose,
  contextData,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatSession, setChatSession] = useState<AIChatSession | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize chat session when modal opens
  useEffect(() => {
    if (isOpen && !chatSession) {
      initializeChatSession();
    }
  }, [isOpen, chatSession]);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && chatSession) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, chatSession]);

  const initializeChatSession = async () => {
    setIsInitializing(true);
    try {
      const sessionData = {
        content_id: contextData?.contentId,
        session_title: contextData?.contentTitle 
          ? `Chat about ${contextData.contentTitle}`
          : 'AI Chat Session',
        context_data: {
          currentPage: contextData?.currentPage,
          contentTitle: contextData?.contentTitle,
          contentType: contextData?.contentType,
          youtubeUrl: contextData?.youtubeUrl,
          contentPreview: contextData?.contentText?.substring(0, 1000),
        },
      };

      const session = await aiChatService.createSession(sessionData);
      setChatSession(session);
      
      // Add welcome message
      addWelcomeMessage();
    } catch (error) {
      console.error('Failed to create chat session:', error);
      toast.error('Failed to start chat session');
      onClose();
    } finally {
      setIsInitializing(false);
    }
  };

  const addWelcomeMessage = () => {
    const welcomeText = getWelcomeMessage();
    const welcomeMessage: Message = {
      id: Date.now().toString(),
      text: welcomeText,
      isUser: false,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  };

  const getWelcomeMessage = () => {
    if (contextData?.currentPage === 'content' && contextData?.contentTitle) {
      return `Hi! I'm here to help you with "${contextData.contentTitle}". What would you like to know about this content?`;
    }
    
    const greetings = [
      "Hi! I'm your AI assistant. How can I help you today?",
      "Hello! I'm here to help with your YouTube content. What would you like to know?",
      "Hey there! Ready to explore your content together? Ask me anything!",
      "Hi! I can help you understand, analyze, or work with your content. What's on your mind?",
    ];
    
    return greetings[Math.floor(Math.random() * greetings.length)];
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading || !chatSession) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await aiChatService.sendMessage(chatSession.id, {
        message_text: inputText.trim(),
        message_type: 'text',
      });
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.ai_message.message_text,
        isUser: false,
        timestamp: new Date(response.ai_message.created_at),
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('AI response error:', error);
      toast.error('Failed to get AI response');
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "I'm sorry, I encountered an error. Please try again.",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = async () => {
    setMessages([]);
    
    if (chatSession) {
      try {
        // Create a new session
        await initializeChatSession();
      } catch (error) {
        console.error('Failed to reset chat session:', error);
        addWelcomeMessage();
      }
    } else {
      addWelcomeMessage();
    }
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
              <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <ChatBubbleLeftRightIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold">AI Assistant</h2>
                        <p className="text-blue-100 text-sm">
                          {contextData?.contentTitle 
                            ? `Discussing: ${contextData.contentTitle}`
                            : 'Ask me anything about your content'
                          }
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={clearChat}
                        className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                        title="Clear chat"
                      >
                        <SparklesIcon className="h-5 w-5" />
                      </button>
                      <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                        title="Close"
                      >
                        <XMarkIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="h-96 overflow-y-auto p-6 space-y-4 bg-gray-50">
                  {isInitializing ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                          <SparklesIcon className="h-4 w-4 text-white animate-pulse" />
                        </div>
                        <p className="text-gray-500">Initializing AI chat...</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {messages.map((message) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`flex items-start space-x-3 max-w-[80%] ${
                            message.isUser ? 'flex-row-reverse space-x-reverse' : ''
                          }`}>
                            {/* Avatar */}
                            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                              message.isUser 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                            }`}>
                              {message.isUser ? (
                                <UserIcon className="h-4 w-4" />
                              ) : (
                                <SparklesIcon className="h-4 w-4" />
                              )}
                            </div>

                            {/* Message bubble */}
                            <div className={`rounded-2xl px-4 py-3 ${
                              message.isUser
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-gray-200 text-gray-900'
                            }`}>
                              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                {message.text}
                              </p>
                              <p className={`text-xs mt-2 ${
                                message.isUser ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {message.timestamp.toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      ))}

                      {/* Loading indicator */}
                      {isLoading && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex justify-start"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                              <SparklesIcon className="h-4 w-4 text-white" />
                            </div>
                            <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3">
                              <div className="flex space-x-1">
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-6 border-t border-gray-200 bg-white">
                  <div className="flex items-end space-x-4">
                    <div className="flex-1">
                      <input
                        ref={inputRef}
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={isInitializing ? "Initializing..." : "Ask me anything..."}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        disabled={isLoading || isInitializing}
                      />
                    </div>
                    <button
                      onClick={handleSendMessage}
                      disabled={!inputText.trim() || isLoading || isInitializing || !chatSession}
                      className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <PaperAirplaneIcon className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Quick action buttons */}
                  {!isInitializing && chatSession && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {getQuickActions().map((action) => (
                        <button
                          key={action.text}
                          onClick={() => setInputText(action.text)}
                          disabled={isLoading}
                          className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 disabled:opacity-50 transition-colors"
                        >
                          {action.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// Quick action suggestions based on context
const getQuickActions = () => {
  return [
    { text: "Summarize the main points" },
    { text: "What are the key takeaways?" },
    { text: "Explain the most important concepts" },
    { text: "Create a quiz from this content" },
    { text: "What should I focus on?" },
  ];
};

export default AIChatModal;
