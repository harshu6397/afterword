import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility function to merge Tailwind classes
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format date utilities
export function formatDate(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'just now';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  }

  return formatDate(date);
}

export function formatExpirationTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diffInSeconds = Math.floor((d.getTime() - now.getTime()) / 1000);

  // If already expired (negative diff)
  if (diffInSeconds <= 0) {
    const pastDiffInSeconds = Math.abs(diffInSeconds);
    if (pastDiffInSeconds < 60) {
      return 'just now';
    }
    const pastDiffInMinutes = Math.floor(pastDiffInSeconds / 60);
    if (pastDiffInMinutes < 60) {
      return `${pastDiffInMinutes} minute${pastDiffInMinutes > 1 ? 's' : ''} ago`;
    }
    const pastDiffInHours = Math.floor(pastDiffInMinutes / 60);
    if (pastDiffInHours < 24) {
      return `${pastDiffInHours} hour${pastDiffInHours > 1 ? 's' : ''} ago`;
    }
    const pastDiffInDays = Math.floor(pastDiffInHours / 24);
    return `${pastDiffInDays} day${pastDiffInDays > 1 ? 's' : ''} ago`;
  }

  // Future dates
  if (diffInSeconds < 60) {
    return 'in less than a minute';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `in ${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''}`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `in ${diffInHours} hour${diffInHours > 1 ? 's' : ''}`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `in ${diffInDays} day${diffInDays > 1 ? 's' : ''}`;
  }

  return formatDate(date);
}

// Content utilities
export function getContentTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    blog: 'Blog Post',
    article: 'Article',
    notes: 'Notes',
    translation: 'Translation',
  };
  return labels[type] || type;
}

export function getContentTypeColor(type: string): string {
  const colors: Record<string, string> = {
    blog: 'bg-blue-100 text-blue-800',
    article: 'bg-green-100 text-green-800',
    notes: 'bg-yellow-100 text-yellow-800',
    translation: 'bg-purple-100 text-purple-800',
  };
  return colors[type] || 'bg-gray-100 text-gray-800';
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    completed: 'bg-green-100 text-green-800',
    processing: 'bg-yellow-100 text-yellow-800',
    failed: 'bg-red-100 text-red-800',
    draft: 'bg-gray-100 text-gray-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function getSubscriptionTierColor(tier: string): string {
  const colors: Record<string, string> = {
    free: 'bg-gray-100 text-gray-800',
    essential: 'bg-blue-100 text-blue-800',
    advanced: 'bg-purple-100 text-purple-800',
    premium: 'bg-yellow-100 text-yellow-800',
  };
  return colors[tier] || 'bg-gray-100 text-gray-800';
}

// String utilities
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}

export function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// URL utilities
export function isValidYouTubeUrl(url: string): boolean {
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
  return youtubeRegex.test(url);
}

export function extractYouTubeVideoId(url: string): string | null {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

// File utilities
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Processing time utilities
export function formatProcessingTime(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);

  if (remainingSeconds === 0) {
    return `${minutes}m`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}

// Word count utilities
export function formatWordCount(count: number): string {
  if (count < 1000) {
    return count.toString();
  }

  const k = count / 1000;
  return `${k.toFixed(1)}k`;
}

// Rate limit utilities
export function parseRateLimit(limit: string): { count: number; period: string } | null {
  if (limit === 'unlimited') {
    return null;
  }

  const match = limit.match(/^(\d+)\/(.+)$/);
  if (!match) {
    return null;
  }

  return {
    count: parseInt(match[1]),
    period: match[2],
  };
}

// Error handling utilities
export function getErrorMessage(error: any): string {
  if (typeof error === 'string') {
    return error;
  }

  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.response?.data?.detail) {
    return error.response.data.detail;
  }

  if (error?.message) {
    return error.message;
  }

  return 'An unexpected error occurred';
}

// Copy to clipboard utility with fallback
export async function copyToClipboard(text: string): Promise<boolean> {
  console.log('Attempting to copy to clipboard:', text);
  console.log('Secure context:', window.isSecureContext);
  console.log('Clipboard available:', !!navigator.clipboard);
  
  try {
    // Try modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      console.log('Successfully copied using modern clipboard API');
      return true;
    } else {
      console.log('Modern clipboard API not available, using fallback');
      // Fallback for non-secure contexts or older browsers
      return copyToClipboardFallback(text);
    }
  } catch (error) {
    console.error('Modern clipboard API failed:', error);
    // Try fallback method
    console.log('Trying fallback method');
    return copyToClipboardFallback(text);
  }
}

// Fallback clipboard method using document.execCommand
function copyToClipboardFallback(text: string): boolean {
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    
    // Make the textarea invisible but still interactable
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    textArea.style.opacity = '0';
    textArea.style.pointerEvents = 'none';
    textArea.style.zIndex = '-1';
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, 99999); // For mobile devices
    
    const result = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    console.log('Fallback clipboard result:', result);
    return result;
  } catch (error) {
    console.error('Fallback clipboard method failed:', error);
    return false;
  }
}

// Local storage utilities
export function getFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error reading from localStorage key "${key}":`, error);
    return defaultValue;
  }
}

export function setToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing to localStorage key "${key}":`, error);
  }
}

export function removeFromStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing from localStorage key "${key}":`, error);
  }
}