import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CameraIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { AppLayout } from '../components/layout/AppLayout';
import { PasswordChangeModal } from '../components/modals/PasswordChangeModal';
import { AccountDeletionModal } from '../components/modals/AccountDeletionModal';
import { SubscriptionModal } from '../components/modals/SubscriptionModal';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../lib/api';
import type { UserUpdate } from '../types/api';

const profileUpdateSchema = z.object({
  full_name: z.string().optional(),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
  avatar_url: z.union([
    z.string().url({ message: 'Please enter a valid URL' }),
    z.literal('')
  ]).optional(),
});

type ProfileUpdateForm = z.infer<typeof profileUpdateSchema>;

const subscriptionTierColors = {
  free: 'bg-gray-100 text-gray-800',
  essential: 'bg-blue-100 text-blue-800',
  advanced: 'bg-purple-100 text-purple-800',
  premium: 'bg-yellow-100 text-yellow-800',
};

export default function ProfilePage() {
  const { user: authUser } = useAuth();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch full profile data
  const { data: user, isLoading } = useQuery({
    queryKey: ['user-profile'],
    queryFn: () => apiClient.getUserProfile(),
    enabled: !!authUser,
  });

  // Get usage stats
  const { data: usageStats } = useQuery({
    queryKey: ['usage-stats'],
    queryFn: () => apiClient.getUsageStats(30),
    enabled: !!authUser,
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: UserUpdate) => apiClient.updateProfile(data),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(['user-profile'], updatedUser);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      toast.success('Profile updated successfully!');
      setIsEditing(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    },
  });

  // Avatar upload mutation
  const uploadAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('avatar', file);
      // For now, we'll simulate upload and use a placeholder service
      // In a real app, you'd upload to a service like Cloudinary, AWS S3, etc.
      
      // Create a temporary URL for immediate preview
      const tempUrl = URL.createObjectURL(file);
      
      // Simulate upload delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Return the temp URL - in production this would be the actual uploaded URL
      return { avatar_url: tempUrl };
    },
    onSuccess: (result) => {
      updateProfileMutation.mutate({ avatar_url: result.avatar_url });
      toast.success('Avatar uploaded successfully!');
    },
    onError: (error: any) => {
      toast.error('Failed to upload avatar');
      console.error('Avatar upload error:', error);
    },
    onSettled: () => {
      setUploadingAvatar(false);
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateForm>({
    resolver: zodResolver(profileUpdateSchema),
  });

  // Reset form when user data loads or editing mode changes
  useEffect(() => {
    if (user && isEditing) {
      reset({
        full_name: user.full_name || '',
        bio: user.bio || '',
        avatar_url: user.avatar_url || '',
      });
    }
  }, [user, isEditing, reset]);

  const onSubmit = (data: ProfileUpdateForm) => {
    // Filter out empty strings
    const updateData: UserUpdate = {};
    if (data.full_name) updateData.full_name = data.full_name;
    if (data.bio) updateData.bio = data.bio;
    if (data.avatar_url) updateData.avatar_url = data.avatar_url;

    updateProfileMutation.mutate(updateData);
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploadingAvatar(true);
    uploadAvatarMutation.mutate(file);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="card space-y-4">
              <div className="h-20 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto">
          <div className="card text-center">
            <p className="text-red-600">Failed to load profile data</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="btn-primary"
            >
              Edit Profile
            </button>
          )}
        </div>

        {/* Profile Information */}
        <div className="card">
          <div className="flex items-start space-x-6">
            {/* Avatar */}
            <div className="flex-shrink-0 relative">
              <div className="relative group">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.full_name || user.username}
                    className="w-20 h-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center">
                    <span className="text-2xl font-bold text-gray-600">
                      {(user.full_name || user.username).charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                
                {/* Upload overlay */}
                <div 
                  onClick={handleAvatarClick}
                  className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {uploadingAvatar ? (
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <CameraIcon className="w-6 h-6 text-white" />
                  )}
                </div>
              </div>
              
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploadingAvatar}
              />
              
              {/* Upload button for mobile/accessibility */}
              <button
                onClick={handleAvatarClick}
                disabled={uploadingAvatar}
                className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploadingAvatar ? 'Uploading...' : 'Change Avatar'}
              </button>
            </div>

            {/* Profile Details */}
            <div className="flex-grow">
              {isEditing ? (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name
                    </label>
                    <input
                      {...register('full_name')}
                      type="text"
                      className="input-field"
                      placeholder="Enter your full name"
                    />
                    {errors.full_name && (
                      <p className="text-red-600 text-sm mt-1">{errors.full_name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bio
                    </label>
                    <textarea
                      {...register('bio')}
                      rows={3}
                      className="input-field"
                      placeholder="Tell us about yourself..."
                    />
                    {errors.bio && (
                      <p className="text-red-600 text-sm mt-1">{errors.bio.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Avatar URL
                    </label>
                    <input
                      {...register('avatar_url')}
                      type="url"
                      className="input-field"
                      placeholder="https://example.com/avatar.jpg"
                    />
                    {errors.avatar_url && (
                      <p className="text-red-600 text-sm mt-1">{errors.avatar_url.message}</p>
                    )}
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-primary"
                    >
                      {isSubmitting ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        reset();
                      }}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {user.full_name || user.username}
                    </h2>
                    <p className="text-gray-600">@{user.username}</p>
                  </div>

                  {user.bio && (
                    <p className="text-gray-700">{user.bio}</p>
                  )}

                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span>📧 {user.email}</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${subscriptionTierColors[user.subscription_tier]}`}>
                      {user.subscription_tier.charAt(0).toUpperCase() + user.subscription_tier.slice(1)}
                    </span>
                    {user.is_verified ? (
                      <span className="text-green-600 flex items-center">
                        ✓ Verified
                      </span>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <span className="text-yellow-600 flex items-center">
                          ⚠ Unverified
                        </span>
                        <button className="text-xs text-blue-600 hover:text-blue-800 underline">
                          Resend Verification
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Account Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">User ID:</span>
                <span className="font-mono">#{user.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Role:</span>
                <span className="capitalize">{user.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Member since:</span>
                <span>{formatDate(user.created_at)}</span>
              </div>
              {user.last_login && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Last login:</span>
                  <span>{formatDate(user.last_login)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Usage Statistics */}
          {usageStats && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Usage Statistics (30 days)</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Actions:</span>
                  <span className="font-semibold">{usageStats.usage_stats.total_actions || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Content:</span>
                  <span className="font-semibold">{usageStats?.usage_stats?.total_actions || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Content Generated:</span>
                  <span className="font-semibold">{usageStats.usage_stats.actions_by_type?.['generate_content'] || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Content Edited:</span>
                  <span className="font-semibold">{usageStats.usage_stats.actions_by_type?.['edit_content'] || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Processing Time:</span>
                  <span className="font-semibold">{usageStats.usage_stats.average_processing_time?.toFixed(2) || 0}s</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subscription Management */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Subscription & Billing</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Current Plan</p>
                <p className="text-sm text-gray-600">
                  {user.subscription_tier.charAt(0).toUpperCase() + user.subscription_tier.slice(1)} Tier
                </p>
              </div>
              <div className="text-right">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${subscriptionTierColors[user.subscription_tier]}`}>
                  {user.subscription_tier.toUpperCase()}
                </span>
                {user.subscription_tier === 'free' && (
                  <button 
                    onClick={() => setShowSubscriptionModal(true)}
                    className="block mt-2 text-sm text-blue-600 hover:text-blue-800 underline"
                  >
                    Upgrade Plan
                  </button>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Usage Limits</p>
                <p className="text-sm text-gray-600">View your current usage and limits</p>
              </div>
              <button 
                onClick={() => setShowSubscriptionModal(true)}
                className="btn-secondary text-sm"
              >
                View Usage
              </button>
            </div>
          </div>
        </div>

        {/* Security Section */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Security</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Password</p>
                <p className="text-sm text-gray-600">Last updated: Unknown</p>
              </div>
              <button 
                onClick={() => setShowPasswordModal(true)}
                className="btn-secondary text-sm"
              >
                Change Password
              </button>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Two-Factor Authentication</p>
                <p className="text-sm text-gray-600">Add an extra layer of security</p>
              </div>
              <button className="btn-secondary text-sm" disabled>
                Coming Soon
              </button>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Management</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Export Data</p>
                <p className="text-sm text-gray-600">Download all your content and account data</p>
              </div>
              <button className="btn-secondary text-sm">
                Export Data
              </button>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Privacy Settings</p>
                <p className="text-sm text-gray-600">Manage your privacy preferences</p>
              </div>
              <button className="btn-secondary text-sm">
                Manage Privacy
              </button>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="card border-red-200">
          <h3 className="text-lg font-semibold text-red-900 mb-4">Danger Zone</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
              <div>
                <p className="font-medium text-red-900">Delete Account</p>
                <p className="text-sm text-red-600">Permanently delete your account and all associated data</p>
              </div>
              <button 
                onClick={() => setShowDeleteModal(true)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700 transition-colors"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>

        {/* Modals */}
        <PasswordChangeModal 
          isOpen={showPasswordModal} 
          onClose={() => setShowPasswordModal(false)} 
        />
        <AccountDeletionModal 
          isOpen={showDeleteModal} 
          onClose={() => setShowDeleteModal(false)} 
        />
        <SubscriptionModal 
          isOpen={showSubscriptionModal} 
          onClose={() => setShowSubscriptionModal(false)} 
        />
      </div>
    </AppLayout>
  );
}