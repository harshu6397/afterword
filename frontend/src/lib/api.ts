import axios, { type AxiosInstance } from 'axios';
import toast from 'react-hot-toast';
import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserUpdate,
  PasswordResetConfirm,
  PasswordChangeRequest,
  User,
  Content,
  ContentGenerationRequest,
  EditContentRequest,
  ContentResponse,
  ContentListItem,
  ContentHistory,
  ContentVersionDetail,
  ExportResponse,
  UsageStatsResponse,
  RecentlyTranscribedVideosResponse,
  PaginationParams,
  FolderListItem,
  FolderDetail,
  GenerateVersionRequest,
} from '../types/api';
import type {
  SubscriptionPlan,
  SubscriptionStatus,
  UsageLimits,
  CheckoutSession,
  BillingHistoryItem,
} from '../types/subscription';
import type {
  PushSubscription,
  PushSubscriptionCreate,
  PushSubscriptionUpdate,
  NotificationPreference,
  NotificationPreferenceUpdate,
  Notification,
  NotificationListItem,
  NotificationStats,
  FCMTokenRequest,
  TestNotificationRequest,
  SendNotificationRequest,
  BulkNotificationResponse,
} from '../types/notifications';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/backend/api';

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Load tokens from localStorage
    this.loadTokens();

    // Request interceptor to add auth header
    this.client.interceptors.request.use(
      (config) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Don't attempt token refresh for auth endpoints (login, register, etc.)
        const authEndpoints = ['/v1/login', '/v1/register', '/v1/refresh', '/v1/verify-email', '/v1/request-password-reset', '/v1/reset-password'];
        const isAuthEndpoint = authEndpoints.some(endpoint => originalRequest.url?.includes(endpoint));

        if (error.response?.status === 401 && 
            !originalRequest._retry && 
            !isAuthEndpoint &&
            this.refreshToken) {
          originalRequest._retry = true;

          try {
            await this.refreshAccessToken();
            return this.client(originalRequest);
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            this.logout();
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        // Handle rate limiting
        if (error.response?.status === 429) {
          toast.error('Rate limit exceeded. Please try again later.');
        }

        // Handle payment required (subscription limits)
        if (error.response?.status === 402) {
          // The error detail is now a simple string message
          // Don't show toast here, let the component handle it
        }

        return Promise.reject(error);
      }
    );
  }

  private loadTokens() {
    this.accessToken = localStorage.getItem('access_token');
    this.refreshToken = localStorage.getItem('refresh_token');
  }

  private saveTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
  }

  private clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }

  // Authentication Methods
  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await this.client.post<ApiResponse<AuthResponse>>('/v1/login', data);
    const authData = response.data.data!;
    this.saveTokens(authData.access_token, authData.refresh_token);
    return authData;
  }

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await this.client.post<ApiResponse<AuthResponse>>('/v1/register', data);
    const authData = response.data.data!;
    this.saveTokens(authData.access_token, authData.refresh_token);
    return authData;
  }

  async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) {
      const error = new Error('No refresh token available');
      console.error('Token refresh failed:', error.message);
      throw error;
    }

    try {
      // Make the refresh request without triggering the interceptor
      const response = await axios.post<ApiResponse<{ access_token: string }>>(
        `${API_BASE_URL}/v1/refresh`,
        { refresh_token: this.refreshToken },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const { access_token } = response.data.data!;
      this.accessToken = access_token;
      localStorage.setItem('access_token', access_token);
    } catch (error) {
      console.error('Token refresh request failed:', error);
      // Clear tokens if refresh fails
      this.clearTokens();
      throw error;
    }
  }

  async logout(): Promise<void> {
    this.clearTokens();
  }

  async verifyEmail(token: string): Promise<void> {
    await this.client.post<ApiResponse>('/v1/verify-email', { token });
  }

  async requestPasswordReset(email: string): Promise<void> {
    await this.client.post<ApiResponse>('/v1/request-password-reset', { email });
  }

  async resetPassword(data: PasswordResetConfirm): Promise<void> {
    await this.client.post<ApiResponse>('/v1/reset-password', data);
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<ApiResponse<User>>('/v1/me');
    return response.data.data!;
  }

  async getUserProfile(): Promise<User> {
    const response = await this.client.get<ApiResponse<User>>('/v1/profile');
    return response.data.data!;
  }

  async updateProfile(data: UserUpdate): Promise<User> {
    const response = await this.client.put<ApiResponse<User>>('/v1/profile', data);
    return response.data.data!;
  }

  async changePassword(data: PasswordChangeRequest): Promise<void> {
    await this.client.post<ApiResponse>('/v1/change-password', data);
  }

  async deleteAccount(): Promise<void> {
    await this.client.delete<ApiResponse>('/v1/account');
  }

  // Subscription Methods
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    const response = await this.client.get<ApiResponse<SubscriptionPlan[]>>('/v1/subscription/plans');
    return response.data.data!;
  }

  async getSubscriptionStatus(): Promise<SubscriptionStatus> {
    const response = await this.client.get<ApiResponse<SubscriptionStatus>>('/v1/subscription/status');
    return response.data.data!;
  }

  async getUsageLimits(): Promise<UsageLimits> {
    const response = await this.client.get<ApiResponse<UsageLimits>>('/v1/subscription/usage');
    return response.data.data!;
  }

  async checkUsageLimit(action: string): Promise<{ can_perform: boolean; message: string; action: string }> {
    const response = await this.client.get<ApiResponse<{ can_perform: boolean; message: string; action: string }>>(`/v1/subscription/usage/check/${action}`);
    return response.data.data!;
  }

  async createCheckoutSession(planId: string, billingCycle: 'monthly' | 'yearly'): Promise<CheckoutSession> {
    const response = await this.client.post<ApiResponse<CheckoutSession>>('/v1/subscription/checkout', {
      plan_id: planId,
      billing_cycle: billingCycle,
    });
    return response.data.data!;
  }

  // Stripe Integration Methods
  async createStripeCheckoutSession(data: {
    subscription_tier: string;
    success_url: string;
    cancel_url: string;
  }): Promise<{ checkout_url: string; session_id: string }> {
    const response = await this.client.post<ApiResponse<{ checkout_url: string; session_id: string }>>(
      '/v1/create-checkout-session',
      data
    );
    return response.data.data!;
  }

  async createBillingPortalSession(data: {
    return_url: string;
  }): Promise<{ portal_url: string }> {
    const response = await this.client.post<ApiResponse<{ portal_url: string }>>(
      '/v1/create-billing-portal-session',
      data
    );
    return response.data.data!;
  }

  async getStripeSubscriptionStatus(): Promise<{
    has_subscription: boolean;
    tier: string;
    subscriptions: any[];
  }> {
    const response = await this.client.get<ApiResponse<{
      has_subscription: boolean;
      tier: string;
      subscriptions: any[];
    }>>('/v1/subscription-status');
    return response.data.data!;
  }

  async getPaymentMethods(): Promise<{ payment_methods: any[] }> {
    const response = await this.client.get<ApiResponse<{ payment_methods: any[] }>>('/v1/payment-methods');
    return response.data.data!;
  }

  async getInvoices(limit: number = 10): Promise<{ invoices: any[] }> {
    const response = await this.client.get<ApiResponse<{ invoices: any[] }>>('/v1/invoices', {
      params: { limit }
    });
    return response.data.data!;
  }

  async cancelStripeSubscription(subscriptionId: string, atPeriodEnd: boolean = true): Promise<any> {
    const response = await this.client.post<ApiResponse<any>>('/v1/cancel-subscription', {
      subscription_id: subscriptionId,
      at_period_end: atPeriodEnd
    });
    return response.data.data!;
  }

  async cancelSubscription(): Promise<void> {
    await this.client.post<ApiResponse>('/v1/subscription/manage', {
      action: 'cancel'
    });
  }

  async getBillingHistory(): Promise<BillingHistoryItem[]> {
    const response = await this.client.get<ApiResponse<BillingHistoryItem[]>>('/v1/subscription/billing/history');
    return response.data.data!;
  }

  // Content Methods
  async generateContent(data: ContentGenerationRequest): Promise<ContentResponse> {
    const response = await this.client.post<ApiResponse<ContentResponse>>(
      '/v1/generate-content',
      data
    );
    return response.data.data!;
  }

  async editContent(data: EditContentRequest): Promise<ContentResponse> {
    const response = await this.client.post<ApiResponse<ContentResponse>>(
      '/v1/edit-content',
      data
    );
    return response.data.data!;
  }

  async getMyContents(params?: PaginationParams): Promise<ContentListItem[]> {
    const response = await this.client.get<ApiResponse<ContentListItem[]>>('/v1/my-contents', {
      params,
    });
    return response.data.data!;
  }

  async getContentById(contentId: number): Promise<Content> {
    const response = await this.client.get<ApiResponse<Content>>(`/v1/my-contents/${contentId}`);
    return response.data.data!;
  }

  async getContent(contentId: number): Promise<Content> {
    const response = await this.client.get<ApiResponse<Content>>(`/v1/my-contents/${contentId}`);
    return response.data.data!;
  }

  async updateContent(contentId: number, data: { generated_content: string }): Promise<Content> {
    const response = await this.client.put<ApiResponse<Content>>(`/v1/my-contents/${contentId}`, data);
    return response.data.data!;
  }

  async getContentVersions(contentId: number): Promise<ContentListItem[]> {
    const response = await this.client.get<ApiResponse<ContentListItem[]>>(`/v1/my-contents/${contentId}/history`);
    return response.data.data!;
  }

  async exportContent(contentId: number, format: string): Promise<Blob> {
    const response = await this.client.post<Blob>(`/v1/my-contents/${contentId}/export/${format}`, {}, {
      responseType: 'blob',
    });
    return response.data;
  }

  async deleteContent(contentId: number): Promise<void> {
    await this.client.delete<ApiResponse>(`/v1/my-contents/${contentId}`);
  }

  // Version Control Methods
  async getContentHistory(contentId: number): Promise<ContentHistory> {
    const response = await this.client.get<ApiResponse<ContentHistory>>(
      `/v1/my-contents/${contentId}/history`
    );
    return response.data.data!;
  }

  async getContentVersion(contentId: number, versionNumber: number): Promise<ContentVersionDetail> {
    const response = await this.client.get<ApiResponse<ContentVersionDetail>>(
      `/v1/my-contents/${contentId}/versions/${versionNumber}`
    );
    return response.data.data!;
  }

  async restoreContentVersion(contentId: number, versionNumber: number): Promise<void> {
    await this.client.post<ApiResponse>(
      `/v1/my-contents/${contentId}/restore/${versionNumber}`
    );
  }

  // Export Methods
  async exportToPdf(contentId: number): Promise<ExportResponse> {
    const response = await this.client.post<ApiResponse<ExportResponse>>(
      `/v1/my-contents/${contentId}/export/pdf`
    );
    return response.data.data!;
  }

  async exportToDocx(contentId: number): Promise<ExportResponse> {
    const response = await this.client.post<ApiResponse<ExportResponse>>(
      `/v1/my-contents/${contentId}/export/docx`
    );
    return response.data.data!;
  }

  // Folder Management
  async getFolders(params?: PaginationParams): Promise<FolderListItem[]> {
    const response = await this.client.get<ApiResponse<FolderListItem[]>>('/v1/folders', {
      params,
    });
    return response.data.data!;
  }

  async getFolderContents(folderId: number, params?: PaginationParams): Promise<FolderDetail> {
    const response = await this.client.get<ApiResponse<FolderDetail>>(`/v1/folders/${folderId}`, {
      params,
    });
    return response.data.data!;
  }

  async generateNewVersionInFolder(folderId: number, data: GenerateVersionRequest): Promise<Content> {
    const response = await this.client.post<ApiResponse<Content>>(`/v1/folders/${folderId}/generate`, data);
    return response.data.data!;
  }

  async generateContentInFolder(data: ContentGenerationRequest): Promise<ContentResponse> {
    const response = await this.client.post<ApiResponse<ContentResponse>>(
      '/v1/generate-content',
      data
    );
    return response.data.data!;
  }

  // Usage Statistics
  async getUsageStats(days: number = 30): Promise<UsageStatsResponse> {
    const response = await this.client.get<ApiResponse<UsageStatsResponse>>('/v1/usage-stats', {
      params: { days },
    });
    return response.data.data!;
  }

  async getContentStats(): Promise<{
    total_count: number;
    recent_content: ContentListItem[];
  }> {
    const response = await this.client.get<ApiResponse<{
      total_count: number;
      recent_content: ContentListItem[];
    }>>('/v1/stats');
    return response.data.data!;
  }

  async getRecentlyTranscribedVideos(limit: number = 6): Promise<RecentlyTranscribedVideosResponse> {
    const response = await this.client.get<ApiResponse<RecentlyTranscribedVideosResponse>>(
      '/v1/recently-transcribed-videos',
      {
        params: { limit }
      }
    );
    return response.data.data!;
  }

  // Share Link Methods
  async createShareLink(data: {
    content_id: number;
    link_type: string;
    password?: string;
    expires_in_hours?: number;
    max_views?: number;
    allow_download?: boolean;
  }): Promise<any> {
    const response = await this.client.post<ApiResponse<any>>('/v1/create-share-link', data);
    return response.data.data!;
  }

  async getMyShareLinks(params?: { skip?: number; limit?: number }): Promise<any[]> {
    const response = await this.client.get<ApiResponse<any[]>>('/v1/my-share-links', { params });
    return response.data.data!;
  }

  async updateShareLink(shareId: number, data: {
    is_active?: boolean;
    expires_in_hours?: number;
    max_views?: number;
    allow_download?: boolean;
  }): Promise<any> {
    const response = await this.client.put<ApiResponse<any>>(`/v1/share-links/${shareId}`, data);
    return response.data.data!;
  }

  async deleteShareLink(shareId: number): Promise<any> {
    const response = await this.client.delete<ApiResponse<any>>(`/v1/share-links/${shareId}`);
    return response.data.data!;
  }

  async getSharedContent(shareToken: string): Promise<any> {
    const response = await this.client.get<ApiResponse<any>>(`/v1/shared/${shareToken}`);
    return response.data.data!;
  }

  async accessProtectedContent(shareToken: string, password: string): Promise<any> {
    const response = await this.client.post<ApiResponse<any>>(`/v1/shared/${shareToken}/access`, { password });
    return response.data.data!;
  }

  // Push Notification Methods
  async registerPushSubscription(data: PushSubscriptionCreate): Promise<PushSubscription> {
    const response = await this.client.post<ApiResponse<PushSubscription>>('/v1/push/subscribe', data);
    return response.data.data!;
  }

  async unregisterPushSubscription(deviceToken: string): Promise<void> {
    await this.client.delete<ApiResponse>(`/v1/push/unsubscribe/${encodeURIComponent(deviceToken)}`);
  }

  async getPushSubscriptions(): Promise<PushSubscription[]> {
    const response = await this.client.get<ApiResponse<PushSubscription[]>>('/v1/push/subscriptions');
    return response.data.data!;
  }

  async updatePushSubscription(subscriptionId: number, data: PushSubscriptionUpdate): Promise<PushSubscription> {
    const response = await this.client.put<ApiResponse<PushSubscription>>(`/v1/push/subscriptions/${subscriptionId}`, data);
    return response.data.data!;
  }

  async registerFCMToken(data: FCMTokenRequest): Promise<PushSubscription> {
    const response = await this.client.post<ApiResponse<PushSubscription>>('/v1/fcm/register', data);
    return response.data.data!;
  }

  // Notification Management Methods
  async getNotifications(params?: {
    skip?: number;
    limit?: number;
    unread_only?: boolean;
  }): Promise<NotificationListItem[]> {
    const response = await this.client.get<ApiResponse<NotificationListItem[]>>('/v1/notifications', {
      params,
    });
    return response.data.data!;
  }

  async markNotificationAsRead(notificationId: number): Promise<void> {
    await this.client.put<ApiResponse>(`/v1/notifications/${notificationId}/read`);
  }

  async markAllNotificationsAsRead(): Promise<void> {
    await this.client.put<ApiResponse>('/v1/notifications/read-all');
  }

  async getNotificationStats(): Promise<NotificationStats> {
    const response = await this.client.get<ApiResponse<NotificationStats>>('/v1/notifications/stats');
    return response.data.data!;
  }

  // Notification Preferences Methods
  async getNotificationPreferences(): Promise<NotificationPreference> {
    const response = await this.client.get<ApiResponse<NotificationPreference>>('/v1/preferences');
    return response.data.data!;
  }

  async updateNotificationPreferences(data: NotificationPreferenceUpdate): Promise<NotificationPreference> {
    const response = await this.client.put<ApiResponse<NotificationPreference>>('/v1/preferences', data);
    return response.data.data!;
  }

  // Test Notification Methods
  async sendTestNotification(data: TestNotificationRequest): Promise<any> {
    const response = await this.client.post<ApiResponse<any>>('/v1/notifications/test', data);
    return response.data.data!;
  }

  async sendSimpleTestNotification(): Promise<any> {
    const response = await this.client.post<ApiResponse<any>>('/v1/notifications/test/simple');
    return response.data.data!;
  }

  // Admin Methods (require admin privileges)
  async sendBulkNotification(data: SendNotificationRequest): Promise<BulkNotificationResponse> {
    const response = await this.client.post<ApiResponse<BulkNotificationResponse>>('/v1/admin/send', data);
    return response.data.data!;
  }

  async getSystemNotificationStats(): Promise<any> {
    const response = await this.client.get<ApiResponse<any>>('/v1/admin/stats');
    return response.data.data!;
  }

  // AI Chat Methods
  async createAIChatSession(data: {
    content_id?: number;
    session_title?: string;
    context_data?: any;
  }): Promise<{
    id: number;
    user_id: number;
    content_id?: number;
    session_title: string;
    context_data?: any;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  }> {
    const response = await this.client.post<ApiResponse<any>>('/v1/ai/chat/sessions', data);
    return response.data.data!;
  }

  async getAIChatSessions(limit: number = 20): Promise<any[]> {
    const response = await this.client.get<ApiResponse<any[]>>(`/v1/ai/chat/sessions?limit=${limit}`);
    return response.data.data!;
  }

  async sendAIChatMessage(sessionId: number, data: {
    message_text: string;
    message_type?: string;
  }): Promise<{
    user_message: any;
    ai_message: any;
  }> {
    const response = await this.client.post<ApiResponse<any>>(`/v1/ai/chat/sessions/${sessionId}/messages`, data);
    return response.data.data!;
  }

  async getAIChatMessages(sessionId: number, limit: number = 50): Promise<any[]> {
    const response = await this.client.get<ApiResponse<any[]>>(`/v1/ai/chat/sessions/${sessionId}/messages?limit=${limit}`);
    return response.data.data!;
  }

  async getAIChatSessionDetails(sessionId: number): Promise<any> {
    const response = await this.client.get<ApiResponse<any>>(`/v1/ai/chat/sessions/${sessionId}`);
    return response.data.data!;
  }

  async deleteAIChatSession(sessionId: number): Promise<void> {
    await this.client.delete<ApiResponse>(`/v1/ai/chat/sessions/${sessionId}`);
  }

  // ===== S3 Upload Methods =====
  
  async uploadFileToS3(
    file: File,
    options: {
      folder?: string;
      description?: string;
      category?: string;
      tags?: string[];
      is_public?: boolean;
    } = {}
  ): Promise<{
    success: boolean;
    file_id: number;
    file_key: string;
    public_url: string;
    s3_url: string;
    bucket: string;
    size: number;
    content_type: string;
    checksum: string;
    upload_duration: number;
    metadata: Record<string, any>;
    created_at: string;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', options.folder || 'uploads');
    
    if (options.description) {
      formData.append('description', options.description);
    }
    
    if (options.category) {
      formData.append('category', options.category);
    }
    
    if (options.tags && options.tags.length > 0) {
      formData.append('tags', options.tags.join(','));
    }
    
    formData.append('is_public', String(options.is_public || false));

    const response = await this.client.post('/v1/s3/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  }

  async uploadAvatar(file: File): Promise<{
    success: boolean;
    file_id: number;
    file_key: string;
    public_url: string;
    user_id: number;
    old_avatar_deleted: boolean;
    created_at: string;
  }> {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      throw new Error('Please select an image file');
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('File size must be less than 5MB');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await this.client.post('/v1/s3/upload-avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  }

  async getCurrentAvatar(): Promise<{ avatar_url: string | null }> {
    const response = await this.client.get('/v1/s3/avatar');
    return response.data;
  }

  async listS3Files(options: {
    folder?: string;
    limit?: number;
  } = {}): Promise<{
    success: boolean;
    files: Array<{
      file_id: number;
      file_key: string;
      original_filename: string;
      public_url: string;
      file_size: number;
      file_type: string;
      created_at: string;
    }>;
    total_count: number;
  }> {
    const params = new URLSearchParams();
    if (options.folder) params.append('folder', options.folder);
    if (options.limit) params.append('limit', String(options.limit));

    const response = await this.client.get(`/v1/s3/files?${params.toString()}`);
    return response.data;
  }

  async deleteS3File(fileKey: string): Promise<{
    success: boolean;
    message: string;
    file_key: string;
    deleted_at: string;
  }> {
    const response = await this.client.delete(`/v1/s3/file/${encodeURIComponent(fileKey)}`);
    return response.data;
  }

  async checkS3Health(): Promise<{
    status: string;
    service: string;
    bucket: string;
    region: string;
  }> {
    const response = await this.client.get('/v1/s3/health');
    return response.data;
  }

  // Utility methods
  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }
}

// Create and export a singleton instance
export const apiClient = new ApiClient();
export default apiClient;