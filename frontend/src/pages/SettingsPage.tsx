import { useState } from 'react';
import { AlertTriangle, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ChartBarIcon,
  CogIcon,
  UserIcon,
  BellIcon,
  ShieldCheckIcon,
  CreditCardIcon,
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { AppLayout } from '../components/layout/AppLayout';
import { SubscriptionModal } from '../components/modals/SubscriptionModal';
import { BillingManagement } from '../components/billing/BillingManagement';
import { apiClient } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  formatWordCount,
  formatProcessingTime,
  getSubscriptionTierColor,
} from '../utils/helpers';

// Form schemas
const profileSchema = z.object({
  full_name: z.string().optional(),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
  avatar_url: z.union([
    z.string().url({ message: 'Please enter a valid URL' }),
    z.literal('')
  ]).optional(),
});

const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  language: z.string(),
  timezone: z.string(),
  email_notifications: z.boolean(),
  push_notifications: z.boolean(),
  content_suggestions: z.boolean(),
});

const notificationSchema = z.object({
  email_content_ready: z.boolean(),
  email_weekly_summary: z.boolean(),
  email_product_updates: z.boolean(),
  push_content_ready: z.boolean(),
  push_reminders: z.boolean(),
});

const securitySchema = z.object({
  two_factor_enabled: z.boolean(),
  login_notifications: z.boolean(),
  session_timeout: z.number().min(5).max(1440), // 5 minutes to 24 hours
});

type ProfileForm = z.infer<typeof profileSchema>;
type PreferencesForm = z.infer<typeof preferencesSchema>;
type NotificationForm = z.infer<typeof notificationSchema>;
type SecurityForm = z.infer<typeof securitySchema>;

export default function SettingsPage() {
  const { choice: themeChoice, setChoice: setThemeChoice } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('usage');
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const { data: usageStats } = useQuery({
    queryKey: ['usage-stats', 30],
    queryFn: () => apiClient.getUsageStats(30),
  });


  // Initialize all forms at the top level to avoid hook order issues
  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      bio: user?.bio || '',
      avatar_url: user?.avatar_url || '',
    }
  });

  const preferencesForm = useForm<PreferencesForm>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      theme: 'system',
      language: 'en',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      email_notifications: true,
      push_notifications: false,
      content_suggestions: true,
    }
  });

  const notificationForm = useForm<NotificationForm>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      email_content_ready: true,
      email_weekly_summary: true,
      email_product_updates: false,
      push_content_ready: false,
      push_reminders: false,
    }
  });

  const securityForm = useForm<SecurityForm>({
    resolver: zodResolver(securitySchema),
    defaultValues: {
      two_factor_enabled: false,
      login_notifications: true,
      session_timeout: 60, // 1 hour
    }
  });

  // Mutations
  const updateProfileMutation = useMutation({
    mutationFn: (data: ProfileForm) => apiClient.updateProfile(data),
    onSuccess: () => {
      toast.success('Profile updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      setEditingProfile(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    },
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: async (data: PreferencesForm) => {
      // Simulate API call - in real app this would save to backend
      await new Promise(resolve => setTimeout(resolve, 500));
      return data;
    },
    onSuccess: () => {
      toast.success('Preferences updated successfully!');
    },
    onError: () => {
      toast.error('Failed to update preferences');
    },
  });

  const updateNotificationsMutation = useMutation({
    mutationFn: async (data: NotificationForm) => {
      // Simulate API call - in real app this would save to backend
      await new Promise(resolve => setTimeout(resolve, 500));
      return data;
    },
    onSuccess: () => {
      toast.success('Notification settings updated successfully!');
    },
    onError: () => {
      toast.error('Failed to update notification settings');
    },
  });

  const updateSecurityMutation = useMutation({
    mutationFn: async (data: SecurityForm) => {
      // Simulate API call - in real app this would save to backend
      await new Promise(resolve => setTimeout(resolve, 500));
      return data;
    },
    onSuccess: () => {
      toast.success('Security settings updated successfully!');
    },
    onError: () => {
      toast.error('Failed to update security settings');
    },
  });

  const tabs = [
    { id: 'usage', name: 'Usage Statistics', icon: ChartBarIcon },
    { id: 'profile', name: 'Profile', icon: UserIcon },
    { id: 'preferences', name: 'Preferences', icon: CogIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'security', name:'Security', icon: ShieldCheckIcon },
    { id: 'billing', name: 'Billing', icon: CreditCardIcon },
  ];


  const renderUsageStats = () => {
    if (!usageStats) {
      return <div className="text-center py-8 text-gray-500">Loading usage statistics...</div>;
    }

    const stats = usageStats.usage_stats;
    const quotaUsage = usageStats.quota_usage;

    return (
      <div className="space-y-6">
        {/* Current Plan */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Plan</h3>
          <div className="flex items-center justify-between">
            <div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSubscriptionTierColor(user?.subscription_tier || 'free')}`}>
                {(user?.subscription_tier || 'free').toUpperCase()}
              </span>
              <p className="text-gray-600 mt-2">
                {user?.subscription_tier === 'free' ? 'Basic features with limited usage' :
                 user?.subscription_tier === 'essential' ? 'Enhanced features with increased limits' :
                 user?.subscription_tier === 'advanced' ? 'Advanced features with higher limits' :
                 'Full access to all features'}
              </p>
            </div>
            <button 
              onClick={() => setShowSubscriptionModal(true)}
              className="btn-primary"
            >
              {user?.subscription_tier === 'free' ? 'Upgrade Plan' : 'Manage Plan'}
            </button>
          </div>
        </div>

        {/* Usage Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card text-center">
            <div className="stat-num text-blue-600">
              {stats.actions_by_type.generate_content || 0}
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">Content Generated</div>
            <div className="text-xs text-gray-500">This month</div>
          </div>
          
          <div className="card text-center">
            <div className="stat-num text-green-600">
              {formatWordCount(
                Object.values(stats.content_types_generated).reduce((a: number, b: number) => a + b, 0) * 500
              )}
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">Words Generated</div>
            <div className="text-xs text-gray-500">Estimated total</div>
          </div>
          
          <div className="card text-center">
            <div className="stat-num text-purple-600">
              {stats.total_processing_time > 0 ? formatProcessingTime(stats.total_processing_time) : '0s'}
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">Processing Time</div>
            <div className="text-xs text-gray-500">Total time</div>
          </div>
        </div>

        {/* Content Types */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Content Types Generated</h3>
          <div className="space-y-3">
            {Object.entries(stats.content_types_generated).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-gray-900 capitalize">{type.replace('_', ' ')}</span>
                <span className="text-gray-600">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Rate Limits */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Rate Limits</h3>
          {quotaUsage ? (
            <div className="space-y-4">
              {quotaUsage.content_generation && (
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Content Generation</span>
                    <span>{quotaUsage.content_generation.used || 0} / {quotaUsage.content_generation.limit || 0}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, ((quotaUsage.content_generation.used || 0) / (quotaUsage.content_generation.limit || 1)) * 100)}%`
                      }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Resets {quotaUsage.content_generation.reset_at ? new Date(quotaUsage.content_generation.reset_at).toLocaleDateString() : 'Unknown'}
                  </div>
                </div>
              )}

              {quotaUsage.api_requests && (
                <div>
                  <div className="flex justify-between text-sm">
                    <span>API Requests</span>
                    <span>{quotaUsage.api_requests.used || 0} / {quotaUsage.api_requests.limit || 0}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, ((quotaUsage.api_requests.used || 0) / (quotaUsage.api_requests.limit || 1)) * 100)}%`
                      }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Resets {quotaUsage.api_requests.reset_at ? new Date(quotaUsage.api_requests.reset_at).toLocaleDateString() : 'Unknown'}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              No quota information available
            </div>
          )}
        </div>
      </div>
    );
  };

  const onSubmitProfile = (data: ProfileForm) => {
    updateProfileMutation.mutate(data);
  };

  const renderProfileSettings = () => {

    return (
      <div className="space-y-6">
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Profile Information</h3>
            {!editingProfile && (
              <button
                onClick={() => setEditingProfile(true)}
                className="btn-secondary text-sm"
              >
                Edit Profile
              </button>
            )}
          </div>

          {editingProfile ? (
            <form onSubmit={profileForm.handleSubmit(onSubmitProfile)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  {...profileForm.register('full_name')}
                  type="text"
                  className="input-field"
                  placeholder="Enter your full name"
                />
                {profileForm.formState.errors.full_name && (
                  <p className="text-red-600 text-sm mt-1">
                    {profileForm.formState.errors.full_name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bio
                </label>
                <textarea
                  {...profileForm.register('bio')}
                  rows={3}
                  className="input-field"
                  placeholder="Tell us about yourself..."
                />
                {profileForm.formState.errors.bio && (
                  <p className="text-red-600 text-sm mt-1">
                    {profileForm.formState.errors.bio.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Avatar URL
                </label>
                <input
                  {...profileForm.register('avatar_url')}
                  type="url"
                  className="input-field"
                  placeholder="https://example.com/avatar.jpg"
                />
                {profileForm.formState.errors.avatar_url && (
                  <p className="text-red-600 text-sm mt-1">
                    {profileForm.formState.errors.avatar_url.message}
                  </p>
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="btn-primary flex items-center"
                >
                  {updateProfileMutation.isPending && (
                    <div className="loading-spinner mr-2" />
                  )}
                  {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.full_name || user.username}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                    <span className="text-xl font-bold text-gray-600">
                      {(user?.full_name || user?.username || '').charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div>
                  <h4 className="text-lg font-medium text-gray-900">
                    {user?.full_name || 'No name set'}
                  </h4>
                  <p className="text-gray-600">@{user?.username}</p>
                </div>
              </div>
              
              {user?.bio ? (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Bio</p>
                  <p className="text-gray-600">{user.bio}</p>
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No bio set</p>
              )}
            </div>
          )}
        </div>

        {/* Account Status */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Email Verification</p>
                <p className="text-sm text-gray-600">{user?.email}</p>
              </div>
              <div className="text-right">
                {user?.is_verified ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800">
                    <CheckIcon className="w-4 h-4 mr-1" />
                    Verified
                  </span>
                ) : (
                  <div className="space-y-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                      <XMarkIcon className="w-4 h-4 mr-1" />
                      Unverified
                    </span>
                    <button className="block text-sm text-blue-600 hover:text-blue-800 underline">
                      Resend Verification
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Account Type</p>
                <p className="text-sm text-gray-600">Current subscription tier</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSubscriptionTierColor(user?.subscription_tier || 'free')}`}>
                {(user?.subscription_tier || 'free').toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const onSubmitPreferences = (data: PreferencesForm) => {
    updatePreferencesMutation.mutate(data);
  };

  const renderPreferencesSettings = () => {

    return (
      <div className="space-y-6">
        <form onSubmit={preferencesForm.handleSubmit(onSubmitPreferences)} className="space-y-6">
          {/* Theme Settings */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Appearance</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Theme
                </label>
                {/* Applies immediately and is saved in this browser (same as the header toggle). */}
                <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
                  {([
                    { value: 'light', label: 'Light', Icon: Sun },
                    { value: 'dark', label: 'Dark', Icon: Moon },
                    { value: 'system', label: 'System', Icon: Monitor },
                  ] as const).map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={themeChoice === value}
                      onClick={() => setThemeChoice(value)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-colors ${
                        themeChoice === value
                          ? 'border-blue-500 bg-blue-50 text-gray-900'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Language & Region */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Language & Region</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Language
                </label>
                <select
                  {...preferencesForm.register('language')}
                  className="input-field"
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                  <option value="it">Italian</option>
                  <option value="pt">Portuguese</option>
                  <option value="ru">Russian</option>
                  <option value="ja">Japanese</option>
                  <option value="ko">Korean</option>
                  <option value="zh">Chinese</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timezone
                </label>
                <select
                  {...preferencesForm.register('timezone')}
                  className="input-field"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time</option>
                  <option value="America/Chicago">Central Time</option>
                  <option value="America/Denver">Mountain Time</option>
                  <option value="America/Los_Angeles">Pacific Time</option>
                  <option value="Europe/London">London</option>
                  <option value="Europe/Paris">Paris</option>
                  <option value="Europe/Berlin">Berlin</option>
                  <option value="Asia/Tokyo">Tokyo</option>
                  <option value="Asia/Shanghai">Shanghai</option>
                  <option value="Australia/Sydney">Sydney</option>
                </select>
              </div>
            </div>
          </div>

          {/* Content Preferences */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Content Preferences</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Content Suggestions</p>
                  <p className="text-sm text-gray-600">
                    Get personalized recommendations for content generation
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...preferencesForm.register('content_suggestions')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Email Notifications</p>
                  <p className="text-sm text-gray-600">
                    Receive updates about your content and account via email
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...preferencesForm.register('email_notifications')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Push Notifications</p>
                  <p className="text-sm text-gray-600">
                    Get real-time notifications in your browser
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...preferencesForm.register('push_notifications')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updatePreferencesMutation.isPending}
              className="btn-primary flex items-center"
            >
              {updatePreferencesMutation.isPending && (
                <div className="loading-spinner mr-2" />
              )}
              {updatePreferencesMutation.isPending ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const onSubmitNotifications = (data: NotificationForm) => {
    updateNotificationsMutation.mutate(data);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        toast.success('Browser notifications enabled!');
      } else {
        toast.error('Notification permission denied');
      }
    } else {
      toast.error('Your browser does not support notifications');
    }
  };

  const renderNotificationSettings = () => {

    return (
      <div className="space-y-6">
        <form onSubmit={notificationForm.handleSubmit(onSubmitNotifications)} className="space-y-6">
          {/* Email Notifications */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Email Notifications</h3>
              <div className="text-sm text-gray-500">
                Sent to {user?.email}
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Content Ready</p>
                  <p className="text-sm text-gray-600">
                    Get notified when your content generation is complete
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...notificationForm.register('email_content_ready')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Weekly Summary</p>
                  <p className="text-sm text-gray-600">
                    Receive a weekly summary of your content and usage
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...notificationForm.register('email_weekly_summary')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Product Updates</p>
                  <p className="text-sm text-gray-600">
                    Stay informed about new features and improvements
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...notificationForm.register('email_product_updates')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Push Notifications */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Push Notifications</h3>
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Enable in Browser
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start">
                  <AlertTriangle className="mr-2 mt-0.5 h-4 w-4 shrink-0 text-yellow-600" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-yellow-800">
                      Browser Permission Required
                    </p>
                    <p className="text-sm text-yellow-700">
                      You need to allow notifications in your browser settings to receive push notifications.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Content Ready</p>
                  <p className="text-sm text-gray-600">
                    Get instant notifications when content is generated
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...notificationForm.register('push_content_ready')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Reminders</p>
                  <p className="text-sm text-gray-600">
                    Get reminded to check your content and create new posts
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...notificationForm.register('push_reminders')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Notification Preferences</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Quiet Hours</h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Set hours when you don't want to receive notifications
                  </p>
                  <div className="flex items-center space-x-2">
                    <input
                      type="time"
                      defaultValue="22:00"
                      className="input-field text-sm"
                    />
                    <span className="text-gray-500">to</span>
                    <input
                      type="time"
                      defaultValue="08:00"
                      className="input-field text-sm"
                    />
                  </div>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Frequency</h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Control how often you receive notifications
                  </p>
                  <select className="input-field text-sm">
                    <option value="instant">Instant</option>
                    <option value="daily">Daily Summary</option>
                    <option value="weekly">Weekly Summary</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updateNotificationsMutation.isPending}
              className="btn-primary flex items-center"
            >
              {updateNotificationsMutation.isPending && (
                <div className="loading-spinner mr-2" />
              )}
              {updateNotificationsMutation.isPending ? 'Saving...' : 'Save Notification Settings'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const onSubmitSecurity = (data: SecurityForm) => {
    updateSecurityMutation.mutate(data);
  };

  const renderSecuritySettings = () => {

    return (
      <div className="space-y-6">
        <form onSubmit={securityForm.handleSubmit(onSubmitSecurity)} className="space-y-6">
          {/* Password & Authentication */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Password & Authentication</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Change Password</p>
                  <p className="text-sm text-gray-600">Update your account password</p>
                </div>
                <button type="button" className="btn-secondary text-sm">
                  Change Password
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-600">
                    Add an extra layer of security to your account
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-500">
                    {securityForm.watch('two_factor_enabled') ? 'Enabled' : 'Disabled'}
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      {...securityForm.register('two_factor_enabled')}
                      type="checkbox"
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>

              {securityForm.watch('two_factor_enabled') && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-800 mb-1">
                    Two-Factor Authentication Setup Required
                  </p>
                  <p className="text-sm text-blue-700 mb-3">
                    You'll need to scan a QR code with your authenticator app to complete setup.
                  </p>
                  <button type="button" className="text-sm text-blue-600 hover:text-blue-800 underline">
                    Setup Authenticator App
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Login Security */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Login Security</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Login Notifications</p>
                  <p className="text-sm text-gray-600">
                    Get notified when someone logs into your account
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    {...securityForm.register('login_notifications')}
                    type="checkbox"
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Session Timeout (minutes)
                </label>
                <select
                  {...securityForm.register('session_timeout', { valueAsNumber: true })}
                  className="input-field"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={120}>2 hours</option>
                  <option value={240}>4 hours</option>
                  <option value={480}>8 hours</option>
                  <option value={1440}>24 hours</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Automatically log out after this period of inactivity
                </p>
              </div>
            </div>
          </div>

          {/* Active Sessions */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Sessions</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Current Session</p>
                  <p className="text-sm text-gray-600">
                    Chrome on MacOS • {new Date().toLocaleDateString()}
                  </p>
                </div>
                <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                  Active
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Mobile Device</p>
                  <p className="text-sm text-gray-600">
                    Safari on iPhone • 2 days ago
                  </p>
                </div>
                <button className="text-sm text-red-600 hover:text-red-800">
                  Revoke
                </button>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-200">
              <button type="button" className="text-sm text-red-600 hover:text-red-800">
                Revoke All Other Sessions
              </button>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updateSecurityMutation.isPending}
              className="btn-primary flex items-center"
            >
              {updateSecurityMutation.isPending && (
                <div className="loading-spinner mr-2" />
              )}
              {updateSecurityMutation.isPending ? 'Saving...' : 'Save Security Settings'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const renderBillingSettings = () => {
    return (
      <div className="space-y-6">
        {/* Upgrade Plan Button */}
        <div className="flex justify-end">
          <button
            onClick={() => setShowSubscriptionModal(true)}
            className="btn-primary"
          >
            {user?.subscription_tier === 'free' ? 'Upgrade Plan' : 'Change Plan'}
          </button>
        </div>
        
        {/* Stripe Billing Management */}
        <BillingManagement />
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'usage':
        return renderUsageStats();
      case 'profile':
        return renderProfileSettings();
      case 'preferences':
        return renderPreferencesSettings();
      case 'notifications':
        return renderNotificationSettings();
      case 'security':
        return renderSecuritySettings();
      case 'billing':
        return renderBillingSettings();
      default:
        return null;
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Settings</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <tab.icon className="h-5 w-5 mr-3" />
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            {renderTabContent()}
          </div>
        </div>
      </div>
      
      {/* Subscription Modal */}
      <SubscriptionModal 
        isOpen={showSubscriptionModal} 
        onClose={() => setShowSubscriptionModal(false)} 
      />
    </AppLayout>
  );
}