import React, { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CameraIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import apiClient from '../../lib/api';

interface AvatarUploadProps {
  currentAvatarUrl?: string | null;
  userName: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showChangeButton?: boolean;
  onUploadSuccess?: (avatarUrl: string) => void;
  onUploadError?: (error: any) => void;
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-20 h-20',
  xl: 'w-32 h-32',
};

const iconSizeClasses = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
};

const textSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-2xl',
  xl: 'text-4xl',
};

export const AvatarUpload: React.FC<AvatarUploadProps> = ({
  currentAvatarUrl,
  userName,
  size = 'lg',
  showChangeButton = true,
  onUploadSuccess,
  onUploadError,
  className = '',
}) => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Avatar upload mutation
  const uploadAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      setIsUploading(true);
      
      // Upload avatar using S3 service
      const uploadResult = await apiClient.uploadAvatar(file);
      
      // Update user profile with the new avatar URL
      await apiClient.updateProfile({ avatar_url: uploadResult.public_url });
      
      return {
        avatar_url: uploadResult.public_url,
        file_id: uploadResult.file_id,
        file_key: uploadResult.file_key,
        old_avatar_deleted: uploadResult.old_avatar_deleted
      };
    },
    onSuccess: (result) => {
      // Update the cached user data
      queryClient.setQueryData(['user-profile'], (oldData: any) => ({
        ...oldData,
        avatar_url: result.avatar_url
      }));
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      
      toast.success(`Avatar uploaded successfully! ${result.old_avatar_deleted ? 'Old avatar was deleted.' : ''}`);
      onUploadSuccess?.(result.avatar_url);
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to upload avatar';
      toast.error(errorMessage);
      console.error('Avatar upload error:', error);
      onUploadError?.(error);
    },
    onSettled: () => {
      setIsUploading(false);
    },
  });

  const handleAvatarClick = () => {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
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

    uploadAvatarMutation.mutate(file);
  };

  const initials = userName?.charAt(0)?.toUpperCase() || '?';

  return (
    <div className={`flex-shrink-0 relative ${className}`}>
      <div className="relative group">
        {currentAvatarUrl ? (
          <img
            src={currentAvatarUrl}
            alt={userName}
            className={`${sizeClasses[size]} rounded-full object-cover ${isUploading ? 'opacity-50' : ''}`}
          />
        ) : (
          <div className={`${sizeClasses[size]} rounded-full bg-gray-200 flex items-center justify-center ${isUploading ? 'opacity-50' : ''}`}>
            <span className={`${textSizeClasses[size]} font-bold text-gray-600`}>
              {initials}
            </span>
          </div>
        )}
        
        {/* Upload overlay */}
        <div 
          onClick={handleAvatarClick}
          className={`absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${isUploading ? 'opacity-100' : ''}`}
        >
          {isUploading ? (
            <div className={`${iconSizeClasses[size]} border-2 border-white border-t-transparent rounded-full animate-spin`} />
          ) : (
            <CameraIcon className={`${iconSizeClasses[size]} text-white`} />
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
        disabled={isUploading}
      />
      
      {/* Upload button for mobile/accessibility */}
      {showChangeButton && (
        <button
          onClick={handleAvatarClick}
          disabled={isUploading}
          className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isUploading ? 'Uploading...' : 'Change Avatar'}
        </button>
      )}
    </div>
  );
};

export default AvatarUpload;
