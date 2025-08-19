import { apiClient } from '../lib/api';

export interface AIChatSession {
  id: number;
  user_id: number;
  content_id?: number;
  session_title: string;
  context_data?: any;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AIChatMessage {
  id: number;
  session_id: number;
  message_text: string;
  is_user_message: boolean;
  message_type: string;
  message_metadata?: any;
  created_at: string;
}

export interface CreateChatSessionRequest {
  content_id?: number;
  session_title?: string;
  context_data?: any;
}

export interface SendMessageRequest {
  message_text: string;
  message_type?: string;
}

export interface ChatConversation {
  user_message: AIChatMessage;
  ai_message: AIChatMessage;
}

class AIChatService {
  // Create a new chat session
  async createSession(data: CreateChatSessionRequest): Promise<AIChatSession> {
    return await apiClient.createAIChatSession(data);
  }

  // Get user's chat sessions
  async getUserSessions(limit: number = 20): Promise<AIChatSession[]> {
    return await apiClient.getAIChatSessions(limit);
  }

  // Send a message and get AI response
  async sendMessage(sessionId: number, data: SendMessageRequest): Promise<ChatConversation> {
    return await apiClient.sendAIChatMessage(sessionId, data);
  }

  // Get session messages history
  async getSessionMessages(sessionId: number, limit: number = 50): Promise<AIChatMessage[]> {
    return await apiClient.getAIChatMessages(sessionId, limit);
  }

  // Get session details
  async getSessionDetails(sessionId: number): Promise<AIChatSession> {
    return await apiClient.getAIChatSessionDetails(sessionId);
  }

  // Delete a session
  async deleteSession(sessionId: number): Promise<void> {
    await apiClient.deleteAIChatSession(sessionId);
  }
}

export const aiChatService = new AIChatService();
