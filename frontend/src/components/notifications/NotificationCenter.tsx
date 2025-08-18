import React, { useState } from 'react';
import { BellIcon, CheckIcon, Cog6ToothIcon } from '@heroicons/react/24/outline';
import { Menu, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { useNotifications } from '../../hooks';
import { NotificationList } from './NotificationList';
import { NotificationSettings } from './NotificationSettings';
import { clsx } from 'clsx';

export const NotificationCenter: React.FC = () => {
  const [showSettings, setShowSettings] = useState(false);
  const {
    notifications,
    notificationStats,
    isLoadingNotifications,
    markAllAsRead,
    unreadCount,
    isNotificationSupported,
    hasPermission
  } = useNotifications();

  const handleMarkAllAsRead = () => {
    if (unreadCount > 0) {
      markAllAsRead();
    }
  };

  return (
    <div className="relative">
      <Menu as="div" className="relative inline-block text-left">
        <div>
          <Menu.Button className="relative inline-flex items-center p-2 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded-md">
            <span className="sr-only">View notifications</span>
            <BellIcon className="h-6 w-6" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Menu.Button>
        </div>

        <Transition
          as={Fragment}
          enter="transition ease-out duration-100"
          enterFrom="transform opacity-0 scale-95"
          enterTo="transform opacity-100 scale-100"
          leave="transition ease-in duration-75"
          leaveFrom="transform opacity-100 scale-100"
          leaveTo="transform opacity-0 scale-95"
        >
          <Menu.Items className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:max-w-sm origin-top-right bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none overflow-hidden">
            <div className="overflow-hidden w-full">
              {/* Header */}
              <div className="px-4 py-3 border-b border-gray-100">
                <div className="flex items-center justify-between min-w-0 w-full">
                  <h3 className="text-lg font-medium text-gray-900 truncate flex-shrink-0">Notifications</h3>
                  <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded whitespace-nowrap"
                        title="Mark all as read"
                      >
                        <CheckIcon className="h-4 w-4 mr-1 flex-shrink-0" />
                        <span className="hidden sm:inline">Mark All Read</span>
                        <span className="sm:hidden">Read</span>
                      </button>
                    )}
                    {/* <button
                      onClick={() => setShowSettings(!showSettings)}
                      className="p-1 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded"
                      title="Notification settings"
                    >
                      <Cog6ToothIcon className="h-5 w-5" />
                    </button> */}
                  </div>
                </div>
                
                {/* Stats */}
                {notificationStats && (
                  <div className="mt-2 text-sm text-gray-500 truncate">
                    {unreadCount > 0 ? (
                      <span>{unreadCount} unread of {notificationStats.total_count} total</span>
                    ) : (
                      <span>All caught up! {notificationStats.total_count} total notifications</span>
                    )}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="max-h-80 overflow-y-auto overflow-x-hidden">
                {showSettings ? (
                  <NotificationSettings onClose={() => setShowSettings(false)} />
                ) : (
                  <>
                    {/* Permission Warning */}
                    {isNotificationSupported && !hasPermission && (
                      <div className="px-4 py-3 bg-yellow-50 border-b border-yellow-100">
                        <div className="flex items-center min-w-0">
                          <BellIcon className="h-5 w-5 text-yellow-400 mr-2 flex-shrink-0" />
                          <p className="text-sm text-yellow-800 truncate">
                            Enable notifications to stay updated
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Notifications List */}
                    <NotificationList
                      notifications={notifications}
                      isLoading={isLoadingNotifications}
                      compact={true}
                    />

                    {/* Empty State */}
                    {!isLoadingNotifications && notifications.length === 0 && (
                      <div className="px-4 py-8 text-center">
                        <BellIcon className="mx-auto h-12 w-12 text-gray-300" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No notifications</h3>
                        <p className="mt-1 text-sm text-gray-500 break-words">
                          You're all caught up! New notifications will appear here.
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              {!showSettings && notifications.length > 5 && (
                <div className="px-4 py-3 border-t border-gray-100">
                  <button
                    onClick={() => {
                      // Navigate to full notifications page
                      window.location.href = '/notifications';
                    }}
                    className="w-full text-center text-sm text-blue-600 hover:text-blue-500 font-medium py-1 rounded transition-colors truncate"
                  >
                    View All Notifications
                  </button>
                </div>
              )}
            </div>
          </Menu.Items>
        </Transition>
      </Menu>
    </div>
  );
};