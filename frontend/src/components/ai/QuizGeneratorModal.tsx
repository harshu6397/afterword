import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  QuestionMarkCircleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

interface QuizGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  contextData?: {
    contentTitle?: string;
    contentType?: string;
    contentId?: number;
    contentText?: string;
  };
}

export const QuizGeneratorModal: React.FC<QuizGeneratorModalProps> = ({
  isOpen,
  onClose,
  contextData,
}) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const generateQuiz = async () => {
    setIsGenerating(true);
    try {
      // TODO: Replace with actual AI API call
      const generatedQuestions = await mockQuizGeneration(contextData?.contentTitle || 'content');
      setQuestions(generatedQuestions);
      setCurrentQuestionIndex(0);
      setSelectedAnswers({});
      setShowResults(false);
      setQuizCompleted(false);
    } catch (error) {
      console.error('Quiz generation error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswerSelect = (questionId: string, answerIndex: number) => {
    if (quizCompleted) return;
    
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setQuizCompleted(true);
      setShowResults(true);
    }
  };

  const resetQuiz = () => {
    setSelectedAnswers({});
    setCurrentQuestionIndex(0);
    setShowResults(false);
    setQuizCompleted(false);
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach(question => {
      if (selectedAnswers[question.id] === question.correctAnswer) {
        correct++;
      }
    });
    return { correct, total: questions.length };
  };

  const currentQuestion = questions[currentQuestionIndex];
  const score = calculateScore();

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
              <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <QuestionMarkCircleIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold">AI Quiz Generator</h2>
                        <p className="text-purple-100 text-sm">
                          {contextData?.contentTitle 
                            ? `Quiz: ${contextData.contentTitle}`
                            : 'Test your knowledge'
                          }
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

                {/* Content */}
                <div className="p-6">
                  {questions.length === 0 ? (
                    /* Generate Quiz Button */
                    <div className="text-center py-12">
                      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-full p-8 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                        <QuestionMarkCircleIcon className="h-12 w-12 text-purple-600" />
                      </div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-3">
                        Ready to test your knowledge?
                      </h3>
                      <p className="text-gray-600 mb-8 max-w-md mx-auto">
                        Generate an interactive quiz based on your content to reinforce learning and test understanding.
                      </p>
                      <button
                        onClick={generateQuiz}
                        disabled={isGenerating}
                        className="btn-primary inline-flex items-center space-x-2 disabled:opacity-50"
                      >
                        {isGenerating ? (
                          <>
                            <ArrowPathIcon className="h-5 w-5 animate-spin" />
                            <span>Generating Quiz...</span>
                          </>
                        ) : (
                          <>
                            <QuestionMarkCircleIcon className="h-5 w-5" />
                            <span>Generate Quiz</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : showResults ? (
                    /* Results */
                    <div className="text-center py-8">
                      <div className="mb-6">
                        <div className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-4 ${
                          score.correct / score.total >= 0.7 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-orange-100 text-orange-600'
                        }`}>
                          <span className="text-2xl font-bold">
                            {Math.round((score.correct / score.total) * 100)}%
                          </span>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-2">
                          Quiz Complete!
                        </h3>
                        <p className="text-gray-600">
                          You got {score.correct} out of {score.total} questions correct
                        </p>
                      </div>

                      {/* Detailed Results */}
                      <div className="space-y-4 mb-8">
                        {questions.map((question, index) => {
                          const userAnswer = selectedAnswers[question.id];
                          const isCorrect = userAnswer === question.correctAnswer;
                          
                          return (
                            <div key={question.id} className="text-left p-4 border rounded-lg">
                              <div className="flex items-start space-x-3">
                                <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                                  isCorrect ? 'bg-green-100' : 'bg-red-100'
                                }`}>
                                  {isCorrect ? (
                                    <CheckCircleIcon className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <XCircleIcon className="h-4 w-4 text-red-600" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-900 mb-2">
                                    Question {index + 1}: {question.question}
                                  </h4>
                                  <p className="text-sm text-gray-600">
                                    Your answer: {question.options[userAnswer]}
                                  </p>
                                  <p className="text-sm text-green-600">
                                    Correct answer: {question.options[question.correctAnswer]}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex space-x-4 justify-center">
                        <button
                          onClick={resetQuiz}
                          className="btn-secondary"
                        >
                          Retake Quiz
                        </button>
                        <button
                          onClick={generateQuiz}
                          className="btn-primary"
                        >
                          Generate New Quiz
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Quiz Question */
                    <div>
                      {/* Progress */}
                      <div className="mb-6">
                        <div className="flex justify-between text-sm text-gray-600 mb-2">
                          <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
                          <span>{Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% Complete</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-purple-600 to-pink-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Question */}
                      <div className="mb-8">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">
                          {currentQuestion?.question}
                        </h3>
                        
                        <div className="space-y-3">
                          {currentQuestion?.options.map((option, index) => {
                            const isSelected = selectedAnswers[currentQuestion.id] === index;
                            
                            return (
                              <button
                                key={index}
                                onClick={() => handleAnswerSelect(currentQuestion.id, index)}
                                className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                                  isSelected
                                    ? 'border-purple-500 bg-purple-50 text-purple-900'
                                    : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50'
                                }`}
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                                    isSelected
                                      ? 'border-purple-500 bg-purple-500'
                                      : 'border-gray-300'
                                  }`}>
                                    {isSelected && (
                                      <div className="w-2 h-2 bg-white rounded-full" />
                                    )}
                                  </div>
                                  <span className="font-medium">{option}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Navigation */}
                      <div className="flex justify-between">
                        <button
                          onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                          disabled={currentQuestionIndex === 0}
                          className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <button
                          onClick={nextQuestion}
                          disabled={selectedAnswers[currentQuestion?.id] === undefined}
                          className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {currentQuestionIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
                        </button>
                      </div>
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

// Mock quiz generation function (replace with actual AI API call)
const mockQuizGeneration = async (contentTitle: string): Promise<QuizQuestion[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 2000));

  const questions: QuizQuestion[] = [
    {
      id: '1',
      question: `What is the main topic covered in "${contentTitle}"?`,
      options: [
        'Basic fundamentals and introduction',
        'Advanced techniques and optimization',
        'Best practices and real-world applications',
        'Troubleshooting and debugging methods'
      ],
      correctAnswer: 0,
      explanation: 'This question tests understanding of the content\'s primary focus.'
    },
    {
      id: '2',
      question: 'Which of the following is a key takeaway from this content?',
      options: [
        'Always use the latest tools and frameworks',
        'Understanding core concepts is more important than memorizing syntax',
        'Complex solutions are always better than simple ones',
        'Theory is more valuable than practical application'
      ],
      correctAnswer: 1,
      explanation: 'The content emphasizes the importance of fundamental understanding.'
    },
    {
      id: '3',
      question: 'What would be the best next step after studying this content?',
      options: [
        'Move to an unrelated topic immediately',
        'Practice the concepts with hands-on exercises',
        'Memorize all the details without applying them',
        'Skip to advanced topics without reviewing'
      ],
      correctAnswer: 1,
      explanation: 'Practical application reinforces learning and builds competency.'
    },
    {
      id: '4',
      question: 'How can you best apply the knowledge from this content?',
      options: [
        'Only in theoretical discussions',
        'In real projects and practical scenarios',
        'By teaching others immediately',
        'By avoiding similar content in the future'
      ],
      correctAnswer: 1,
      explanation: 'Real-world application is the best way to solidify understanding.'
    },
    {
      id: '5',
      question: 'What makes this content valuable for learning?',
      options: [
        'It covers only advanced topics',
        'It provides a structured approach to the subject',
        'It avoids practical examples',
        'It focuses only on theory'
      ],
      correctAnswer: 1,
      explanation: 'Structured learning approaches help build understanding systematically.'
    }
  ];

  return questions;
};

export default QuizGeneratorModal;
