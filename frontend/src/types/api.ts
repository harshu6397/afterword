// API Response Types
export interface ApiResponse<T = any> {
  status: boolean;
  message: string;
  data?: T;
  status_code: number;
}

// Authentication Types
export interface User {
  id: number;
  email: string;
  username: string;
  full_name?: string;
  is_active: boolean;
  is_verified: boolean;
  role: 'admin' | 'user' | 'premium';
  subscription_tier: 'free' | 'essential' | 'advanced' | 'premium';
  created_at: string;
  updated_at?: string;
  last_login?: string;
  avatar_url?: string;
  bio?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  full_name?: string;
  bio?: string;
}

export interface UserUpdate {
  full_name?: string;
  bio?: string;
  avatar_url?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface TokenRefreshRequest {
  refresh_token: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirm {
  token: string;
  new_password: string;
}

export interface PasswordChangeRequest {
  current_password: string;
  new_password: string;
}

export interface EmailVerificationRequest {
  token: string;
}

// Content Types
export interface Content {
  id: number;
  user_id: number;
  folder_id?: number;
  title: string;
  youtube_url: string;
  content_type: 'blog' | 'notes' | 'article' | 'translation';
  status: 'processing' | 'completed' | 'failed' | 'draft';
  version_number?: number;
  transcript?: string;
  generated_content?: string;
  content_metadata?: string;
  is_public: boolean;
  is_favorite?: boolean;
  view_count?: number;
  share_token?: string;
  processing_time?: number;
  word_count?: number;
  current_version: number;
  created_at: string;
  updated_at?: string;
}

export interface ContentGenerationRequest {
  url: string;
  content_type: string;
  title?: string;
  folder_id?: number;
  custom_prompt?: string;
  language?: string;
  tone?: string;
  length?: string;
  audience?: string;
  format?: string;
}

export interface EditContentRequest {
  content_id: number;
  changes: string;
}

export interface ContentResponse {
  id: number;
  title: string;
  response: string;
  processing_time: number;
  word_count: number;
  status: string;
  share_token: string;
}

export interface ContentListItem {
  id: number;
  title: string;
  content_type: string;
  status: string;
  is_public: boolean;
  word_count?: number;
  youtube_url?: string;
  created_at: string;
  processing_time?: number;
}

// Folder Types
export interface FolderListItem {
  id: number;
  folder_name: string;
  content_type: string;
  youtube_url?: string;
  video_title?: string;
  total_versions: number;
  last_generated_at?: string;
  created_at: string;
}

export interface FolderDetail {
  folder: FolderListItem;
  contents: ContentListItem[];
  total_versions: number;
}

export interface GenerateVersionRequest {
  url?: string;
  title?: string;
  custom_prompt?: string;
  content_type?: string;
  language?: string;
  tone?: string;
  length?: string;
  audience?: string;
  format?: string;
}

export interface CreateFolderRequest {
  folder_name: string;
  content_type: string;
  youtube_url: string;
  video_title?: string;
}

export interface FolderCreationRequest {
  folder_name: string;
  content_type: 'blog' | 'article' | 'notes' | 'translation';
  youtube_url: string;
  video_title?: string;
}

// Version Control Types
export interface ContentVersion {
  version_number: number;
  change_description: string;
  word_count?: number;
  created_at: string;
}

export interface ContentHistory {
  content_id: number;
  title: string;
  current_version: number;
  versions: ContentVersion[];
}

export interface ContentVersionDetail {
  content_id: number;
  version_number: number;
  title: string;
  generated_content: string;
  content_metadata?: string;
  word_count?: number;
  change_description: string;
  created_at: string;
}

// Export Types
export interface ExportInfo {
  exists: boolean;
  file_path?: string;
  file_name?: string;
  file_size?: number;
  file_type?: string;
  created_at?: string;
}

export interface ExportResponse {
  content_id: number;
  export_type: 'pdf' | 'docx';
  file_info: ExportInfo;
  message: string;
}

// Usage Statistics Types
export interface UsageStats {
  period_days: number;
  total_actions: number;
  actions_by_type: Record<string, number>;
  content_types_generated: Record<string, number>;
  total_processing_time: number;
  average_processing_time: number;
  daily_usage: Record<string, number>;
}

export interface RateLimits {
  content_generation: string;
  content_editing: string;
  export: string;
  api_calls: string;
}

export interface QuotaUsage {
  content_generation: {
    used: number;
    limit: number;
    reset_at?: string;
  };
  api_requests: {
    used: number;
    limit: number;
    reset_at?: string;
  };
}

export interface UsageStatsResponse {
  usage_stats: UsageStats;
  subscription_tier: string;
  rate_limits: RateLimits;
  quota_usage: QuotaUsage;
}

// Error Types
export interface ApiError {
  message: string;
  status_code: number;
  detail?: string;
}

// Pagination Types
export interface PaginationParams {
  skip?: number;
  limit?: number;
}

// Recently Transcribed Videos Types
export interface RecentlyTranscribedVideo {
  id: number;
  title: string;
  youtube_url: string;
  content_type: string;
  status: string;
  processing_time?: number;
  word_count?: number;
  created_at: string;
  updated_at?: string;
  total_content_pieces: number;
  content_types_generated: string[];
  is_favorite?: boolean;
  view_count: number;
}

export interface RecentlyTranscribedVideosResponse {
  videos: RecentlyTranscribedVideo[];
  total_unique_videos: number;
}

// Chat Types (if needed)
export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  response: string;
}