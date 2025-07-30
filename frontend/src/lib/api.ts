import axios, { type AxiosInstance } from 'axios';
import toast from 'react-hot-toast';
import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserUpdate,
  PasswordResetConfirm,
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
  PaginationParams,
  FolderListItem,
  FolderDetail,
  GenerateVersionRequest,
} from '../types/api';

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

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            await this.refreshAccessToken();
            return this.client(originalRequest);
          } catch (refreshError) {
            this.logout();
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        // Handle rate limiting
        if (error.response?.status === 429) {
          toast.error('Rate limit exceeded. Please try again later.');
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
    const response = await this.client.post<AuthResponse>('/v1/login', data);
    const authData = response.data;
    this.saveTokens(authData.access_token, authData.refresh_token);
    return authData;
  }

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/v1/register', data);
    const authData = response.data;
    this.saveTokens(authData.access_token, authData.refresh_token);
    return authData;
  }

  async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await this.client.post<ApiResponse<{ access_token: string }>>(
      '/v1/refresh',
      { refresh_token: this.refreshToken }
    );

    const { access_token } = response.data.data!;
    this.accessToken = access_token;
    localStorage.setItem('access_token', access_token);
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
    const response = await this.client.get<User>('/v1/me');
    return response.data;
  }

  async getUserProfile(): Promise<User> {
    const response = await this.client.get<ApiResponse<User>>('/v1/profile');
    return response.data.data!;
  }

  async updateProfile(data: UserUpdate): Promise<User> {
    const response = await this.client.put<ApiResponse<User>>('/v1/profile', data);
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
    const response = await this.client.get<ContentListItem[]>('/v1/my-contents', {
      params,
    });
    return response.data;
  }

  async getContentById(contentId: number): Promise<Content> {
    const response = await this.client.get<Content>(`/v1/my-contents/${contentId}`);
    return response.data;
  }

  async getContent(contentId: number): Promise<Content> {
    const response = await this.client.get<Content>(`/v1/my-contents/${contentId}`);
    return response.data;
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
    const response = await this.client.get<FolderListItem[]>('/v1/folders', {
      params,
    });
    return response.data;
  }

  async getFolderContents(folderId: number, params?: PaginationParams): Promise<FolderDetail> {
    const response = await this.client.get<FolderDetail>(`/v1/folders/${folderId}`, {
      params,
    });
    return response.data;
  }

  async generateNewVersionInFolder(folderId: number, data: GenerateVersionRequest): Promise<Content> {
    const response = await this.client.post<Content>(`/v1/folders/${folderId}/generate`, data);
    return response.data;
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