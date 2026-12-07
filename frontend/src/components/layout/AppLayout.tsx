import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  HomeIcon,
  PlusIcon,
  FolderIcon,
  UserIcon,
  Cog6ToothIcon,
  ShareIcon,
  Bars3Icon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { SubscriptionModal } from '../modals/SubscriptionModal';
import { NotificationCenter } from '../notifications/NotificationCenter';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { AIChatModal } from '../ai/AIChatModal';
import { WebSearchModal } from '../ai/WebSearchModal';
import { QuizGeneratorModal } from '../ai/QuizGeneratorModal';

interface AppLayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Generate Content', href: '/generate', icon: PlusIcon },
  { name: 'My Folders', href: '/folders', icon: FolderIcon },
  { name: 'Shared Links', href: '/shared-links', icon: ShareIcon },
  { name: 'Profile', href: '/profile', icon: UserIcon },
  { name: 'Settings', href: '/settings', icon: Cog6ToothIcon },
];

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  
  // AI Modal States
  const [aiChatModalOpen, setAiChatModalOpen] = useState(false);
  const [webSearchModalOpen, setWebSearchModalOpen] = useState(false);
  const [quizGeneratorModalOpen, setQuizGeneratorModalOpen] = useState(false);
  
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    setProfileDropdownOpen(false);
  };

  // Determine current page type for AI Assistant
  const getCurrentPageType = () => {
    const pathname = location.pathname;
    if (pathname === '/dashboard') return 'dashboard';
    if (pathname === '/generate') return 'generate';
    if (pathname.startsWith('/content/')) return 'content';
    if (pathname.startsWith('/folders')) return 'folder';
    return 'dashboard';
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div className={`relative z-50 lg:hidden ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-900/80" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-0 flex">
          <div className="relative mr-16 flex w-full max-w-xs flex-1">
            <div className="absolute left-full top-0 flex w-16 justify-center pt-5">
              <button
                type="button"
                className="-m-2.5 p-2.5"
                onClick={() => setSidebarOpen(false)}
              >
                <span className="sr-only">Close sidebar</span>
                <XMarkIcon className="h-6 w-6 text-white" />
              </button>
            </div>
            <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-white px-6 pb-2">
              <div className="flex h-16 shrink-0 items-center">
                <Logo to="/dashboard" />
              </div>
              <nav className="flex flex-1 flex-col">
                <ul role="list" className="flex flex-1 flex-col gap-y-7">
                  <li>
                    <ul role="list" className="-mx-2 space-y-1">
                      {navigation.map((item) => {
                        const isActive = location.pathname === item.href;
                        return (
                          <li key={item.name}>
                            <Link
                              to={item.href}
                              className={`group relative flex gap-x-3 rounded-xl px-3 py-2 text-sm leading-6 font-medium transition ${
                                isActive
                                  ? 'bg-gray-100 text-gray-900 before:absolute before:-left-2 before:top-2 before:bottom-2 before:w-1 before:rounded-full before:bg-blue-500'
                                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <item.icon className="h-6 w-6 shrink-0" />
                              {item.name}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                </ul>
                
                {/* Mobile User Section */}
                <div className="mt-auto">
                  {/* Beautiful Mobile Premium Banner */}
                  {user?.subscription_tier === 'free' ? (
                    <div className="mb-4">
                      <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 text-white p-4 rounded-xl shadow-xl relative overflow-hidden group">
                        {/* Decorative crown with sparkles */}
                        <div className="absolute -top-1 -right-1 opacity-30">
                          <svg className="w-8 h-8 text-yellow-300" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M5 16L3 12l5.5 3L12 7l3.5 8L21 12l-2 4H5z"/>
                            <path d="M5 18h14v2H5z"/>
                          </svg>
                        </div>
                        
                        {/* Sparkle decorations */}
                        <div className="absolute top-2 left-2 opacity-60">
                          <svg className="w-3 h-3 text-yellow-200 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2l2.09 6.26L20 10l-5.91 1.74L12 18l-2.09-6.26L4 10l5.91-1.74L12 2z"/>
                          </svg>
                        </div>
                        
                        <div className="relative z-10">
                          <div className="flex items-center space-x-2 mb-2">
                            <svg className="w-5 h-5 text-yellow-300" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M5 16L3 12l5.5 3L12 7l3.5 8L21 12l-2 4H5z"/>
                              <path d="M5 18h14v2H5z"/>
                            </svg>
                            <h3 className="font-bold text-lg">Get Premium</h3>
                          </div>
                          
                          <p className="text-sm text-purple-100 mb-3">
                            Unlock unlimited AI features & priority support!
                          </p>
                          
                          <button 
                            onClick={() => {
                              setSubscriptionModalOpen(true);
                              setSidebarOpen(false);
                            }}
                            className="w-full bg-white text-purple-600 font-bold py-2.5 px-3 rounded-lg hover:bg-purple-50 transition-all duration-200 flex items-center justify-center space-x-2"
                          >
                            <span>Get Premium</span>
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4">
                      <div className="bg-gradient-to-br from-emerald-500 via-green-500 to-teal-600 text-white p-3 rounded-xl shadow-lg border border-emerald-400/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="bg-white/20 p-1.5 rounded-lg">
                              <svg className="w-4 h-4 text-yellow-300" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M5 16L3 12l5.5 3L12 7l3.5 8L21 12l-2 4H5z"/>
                                <path d="M5 18h14v2H5z"/>
                              </svg>
                            </div>
                            <div>
                              <h3 className="font-bold text-sm">Premium</h3>
                              <p className="text-xs text-emerald-100 capitalize">
                                {user?.subscription_tier}
                              </p>
                            </div>
                          </div>
                          <div className="bg-white/20 px-2 py-0.5 rounded-full">
                            <span className="text-xs font-medium">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </nav>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-gray-200 bg-gray-50 px-6">
          <div className="flex h-16 shrink-0 items-center">
            <Logo to="/dashboard" />
          </div>
          <nav className="flex flex-1 flex-col">
            <ul role="list" className="flex flex-1 flex-col gap-y-7">
              <li>
                <ul role="list" className="-mx-2 space-y-1">
                  {navigation.map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                      <li key={item.name}>
                        <Link
                          to={item.href}
                          className={`group relative flex gap-x-3 rounded-xl px-3 py-2 text-sm leading-6 font-medium transition ${
                            isActive
                              ? 'bg-gray-100 text-gray-900 before:absolute before:-left-2 before:top-2 before:bottom-2 before:w-1 before:rounded-full before:bg-blue-500'
                              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                          }`}
                        >
                          <item.icon className="h-6 w-6 shrink-0" />
                          {item.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
              <li className="-mx-6 mt-auto">
                {/* Beautiful Premium Banner */}
                {user?.subscription_tier === 'free' ? (
                  <div className="mx-4 mb-4">
                    <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 text-white p-5 rounded-2xl shadow-xl relative overflow-hidden group hover:shadow-2xl transition-all duration-300">
                      {/* Animated background elements */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      
                      {/* Decorative crown with sparkles */}
                      <div className="absolute -top-2 -right-2 opacity-30">
                        <svg className="w-12 h-12 text-yellow-300" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M5 16L3 12l5.5 3L12 7l3.5 8L21 12l-2 4H5z"/>
                          <path d="M5 18h14v2H5z"/>
                        </svg>
                      </div>
                      
                      {/* Sparkle decorations */}
                      <div className="absolute top-3 left-3 opacity-60">
                        <svg className="w-4 h-4 text-yellow-200 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2l2.09 6.26L20 10l-5.91 1.74L12 18l-2.09-6.26L4 10l5.91-1.74L12 2z"/>
                        </svg>
                      </div>
                      <div className="absolute bottom-8 right-4 opacity-40">
                        <svg className="w-3 h-3 text-pink-200 animate-pulse" style={{animationDelay: '0.5s'}} fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2l2.09 6.26L20 10l-5.91 1.74L12 18l-2.09-6.26L4 10l5.91-1.74L12 2z"/>
                        </svg>
                      </div>
                      
                      <div className="relative z-10">
                        <div className="flex items-center space-x-2 mb-2">
                          <svg className="w-6 h-6 text-yellow-300" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M5 16L3 12l5.5 3L12 7l3.5 8L21 12l-2 4H5z"/>
                            <path d="M5 18h14v2H5z"/>
                          </svg>
                          <h3 className="font-bold text-xl">Unlock Premium</h3>
                        </div>
                        
                        <p className="text-sm text-purple-100 mb-4 leading-relaxed">
                          Get unlimited access to AI features, advanced exports, and priority support!
                        </p>
                        
                        {/* Feature icons */}
                        <div className="flex items-center space-x-4 mb-4 text-xs text-purple-100">
                          <div className="flex items-center space-x-1">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                            </svg>
                            <span>Unlimited AI</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                            </svg>
                            <span>Priority Support</span>
                          </div>
                        </div>
                        
                        <button 
                          onClick={() => setSubscriptionModalOpen(true)}
                          className="w-full bg-white text-purple-600 font-bold py-3 px-4 rounded-xl hover:bg-purple-50 transition-all duration-200 transform hover:scale-[1.02] hover:shadow-lg flex items-center justify-center space-x-2"
                        >
                          <span>Get Premium</span>
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mx-4 mb-4">
                    <div className="bg-gradient-to-br from-emerald-500 via-green-500 to-teal-600 text-white p-4 rounded-xl shadow-lg border border-emerald-400/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="bg-white/20 p-2 rounded-lg">
                            <svg className="w-5 h-5 text-yellow-300" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M5 16L3 12l5.5 3L12 7l3.5 8L21 12l-2 4H5z"/>
                              <path d="M5 18h14v2H5z"/>
                            </svg>
                          </div>
                          <div>
                            <h3 className="font-bold text-sm">Premium Member</h3>
                            <p className="text-xs text-emerald-100 capitalize">
                              {user?.subscription_tier} Plan
                            </p>
                          </div>
                        </div>
                        <div className="bg-white/20 px-2 py-1 rounded-full">
                          <span className="text-xs font-medium">Active</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            </ul>
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-gray-50/85 px-4 backdrop-blur-md sm:gap-x-6 sm:px-6 lg:px-8 dark:!bg-[#0b0e14]/80">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-gray-700 lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <span className="sr-only">Open sidebar</span>
            <Bars3Icon className="h-6 w-6" />
          </button>

          <div className="h-6 w-px bg-gray-200 lg:hidden" />

          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="relative flex flex-1">
              {/* This could be a search bar in the future */}
            </div>
            <div className="flex items-center gap-x-4 lg:gap-x-6">
              <ThemeToggle />
              {/* Notification Center */}
              <NotificationCenter />
              <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-gray-200" />

              {/* Profile dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center space-x-3 text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.full_name || user.username}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-8 w-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-bold">
                        {(user?.full_name || user?.username || 'U').charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div className="hidden lg:block text-left">
                    <div className="text-sm font-medium text-gray-900">
                      {user?.full_name || user?.username}
                    </div>
                    <div className="text-xs text-gray-500">{user?.email}</div>
                  </div>
                  <ChevronDownIcon className="hidden lg:block h-4 w-4 text-gray-400" />
                </button>

                {/* Dropdown menu */}
                {profileDropdownOpen && (
                  <div className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                    <Link
                      to="/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <UserIcon className="mr-3 h-4 w-4" />
                      Your Profile
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <Cog6ToothIcon className="mr-3 h-4 w-4" />
                      Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <ArrowRightOnRectangleIcon className="mr-3 h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <main className="app-main py-8">
          <div className="px-4 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>

      {/* Subscription Modal */}
      <SubscriptionModal 
        isOpen={subscriptionModalOpen} 
        onClose={() => setSubscriptionModalOpen(false)} 
      />

      {/* AI Modals */}
      <AIChatModal
        isOpen={aiChatModalOpen}
        onClose={() => setAiChatModalOpen(false)}
        contextData={{
          currentPage: getCurrentPageType(),
          contentTitle: "Sample Content", // TODO: Get actual content title
          contentType: "blog" // TODO: Get actual content type
        }}
      />

      <WebSearchModal
        isOpen={webSearchModalOpen}
        onClose={() => setWebSearchModalOpen(false)}
        contextData={{
          currentPage: getCurrentPageType(),
          contentTitle: "Sample Content", // TODO: Get actual content title
          contentType: "blog" // TODO: Get actual content type
        }}
      />

      <QuizGeneratorModal
        isOpen={quizGeneratorModalOpen}
        onClose={() => setQuizGeneratorModalOpen(false)}
        contextData={{
          contentTitle: "Sample Content", // TODO: Get actual content title
          contentType: "blog", // TODO: Get actual content type
          contentId: 1 // TODO: Get actual content ID
        }}
      />

    </div>
  );
}