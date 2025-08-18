import { useState } from 'react';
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
  CreditCardIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { getSubscriptionTierColor } from '../../utils/helpers';
import { SubscriptionModal } from '../modals/SubscriptionModal';
import { NotificationCenter } from '../notifications/NotificationCenter';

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
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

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
                <Link to="/dashboard" className="text-xl font-bold text-primary-600">
                  YT-Notes
                </Link>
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
                              className={`group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold ${
                                isActive
                                  ? 'bg-gray-50 text-primary-600'
                                  : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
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
                  {/* Mobile Subscription Banner */}
                  {user?.subscription_tier === 'free' && (
                    <div className="mb-4">
                      <button 
                        onClick={() => {
                          setSubscriptionModalOpen(true);
                          setSidebarOpen(false);
                        }}
                        className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white p-3 rounded-lg text-sm hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <CreditCardIcon className="h-4 w-4" />
                            <span className="font-medium">Upgrade to Pro</span>
                          </div>
                          <ChevronRightIcon className="h-4 w-4" />
                        </div>
                        <div className="text-xs text-blue-100 mt-1">
                          Unlock unlimited content generation
                        </div>
                      </button>
                    </div>
                  )}
                  
                  {/* Mobile User Profile */}
                  <div className="border-t border-gray-200 pt-4">
                    <Link 
                      to="/profile"
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center gap-x-4 p-2 text-sm font-semibold leading-6 text-gray-900 hover:bg-gray-50 transition-colors rounded-md"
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
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                          {user?.full_name || user?.username}
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <span
                            className={`px-2 py-0.5 text-xs rounded-full font-medium ${getSubscriptionTierColor(
                              user?.subscription_tier || 'free'
                            )}`}
                          >
                            {(user?.subscription_tier || 'free').charAt(0).toUpperCase() + (user?.subscription_tier || 'free').slice(1)}
                          </span>
                          {user?.is_verified ? (
                            <span className="text-green-500 text-xs">✓</span>
                          ) : (
                            <span className="text-yellow-500 text-xs">⚠</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleLogout();
                        }}
                        className="text-gray-400 hover:text-gray-600 p-1"
                        title="Logout"
                      >
                        <ArrowRightOnRectangleIcon className="h-4 w-4" />
                      </button>
                    </Link>
                  </div>
                </div>
              </nav>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-gray-200 bg-white px-6">
          <div className="flex h-16 shrink-0 items-center">
            <Link to="/dashboard" className="text-xl font-bold text-primary-600">
              YT-Notes
            </Link>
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
                          className={`group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold ${
                            isActive
                              ? 'bg-gray-50 text-primary-600'
                              : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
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
                {/* Subscription Banner */}
                {user?.subscription_tier === 'free' && (
                  <div className="mx-4 mb-4">
                    <button 
                      onClick={() => setSubscriptionModalOpen(true)}
                      className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white p-3 rounded-lg text-sm hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <CreditCardIcon className="h-4 w-4" />
                          <span className="font-medium">Upgrade to Pro</span>
                        </div>
                        <ChevronRightIcon className="h-4 w-4" />
                      </div>
                      <div className="text-xs text-blue-100 mt-1">
                        Unlock unlimited content generation
                      </div>
                    </button>
                  </div>
                )}
                
                {/* User Profile Section */}
                <div className="border-t border-gray-200 pt-4">
                  <Link 
                    to="/profile"
                    className="flex items-center gap-x-4 px-6 py-3 text-sm font-semibold leading-6 text-gray-900 hover:bg-gray-50 transition-colors"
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
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {user?.full_name || user?.username}
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <span
                          className={`px-2 py-0.5 text-xs rounded-full font-medium ${getSubscriptionTierColor(
                            user?.subscription_tier || 'free'
                          )}`}
                        >
                          {(user?.subscription_tier || 'free').charAt(0).toUpperCase() + (user?.subscription_tier || 'free').slice(1)}
                        </span>
                        {user?.is_verified ? (
                          <span className="text-green-500 text-xs">✓</span>
                        ) : (
                          <span className="text-yellow-500 text-xs">⚠</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        handleLogout();
                      }}
                      className="text-gray-400 hover:text-gray-600 p-1"
                      title="Logout"
                    >
                      <ArrowRightOnRectangleIcon className="h-4 w-4" />
                    </button>
                  </Link>
                </div>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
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
              {/* Notification Center */}
              <NotificationCenter />
              <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-gray-200" />

              {/* Profile dropdown */}
              <div className="relative">
                <div className="flex items-center space-x-3">
                  <div className="h-8 w-8 bg-gray-50 rounded-full flex items-center justify-center">
                    <UserIcon className="h-5 w-5 text-gray-600" />
                  </div>
                  <div className="hidden lg:block">
                    <div className="text-sm font-medium text-gray-900">
                      {user?.full_name || user?.username}
                    </div>
                    <div className="text-xs text-gray-500">{user?.email}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <main className="py-8">
          <div className="px-4 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>

      {/* Subscription Modal */}
      <SubscriptionModal 
        isOpen={subscriptionModalOpen} 
        onClose={() => setSubscriptionModalOpen(false)} 
      />
    </div>
  );
}