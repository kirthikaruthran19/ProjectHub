import { apiRequest } from './api';

import {
  Conversation,
  ChatMessage,
  CreateConversationPayload,
  SendMessagePayload,
  MessageReaction,
   ChatUser,
} from '../types/chat';

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Conversations

export const getConversations = async (): Promise<
  Conversation[] | PaginatedResponse<Conversation>
> => {
  return apiRequest('/chat/conversations/', 'GET');
};

export const getConversationDetails = async (
  conversationId: string
): Promise<Conversation> => {
  return apiRequest(`/chat/conversations/${conversationId}/`, 'GET');
};

export const createConversation = async (
  payload: CreateConversationPayload
): Promise<Conversation> => {
  return apiRequest('/chat/conversations/', 'POST', payload);
};

export const updateGroupConversation = async (
  conversationId: string,
  payload: {
    name?: string;
    description?: string;
  }
): Promise<Conversation> => {
  return apiRequest(
    `/chat/conversations/${conversationId}/update-group/`,
    'PATCH',
    payload
  );
};

export const addConversationMembers = async (
  conversationId: string,
  userIds: number[]
) => {
  return apiRequest(
    `/chat/conversations/${conversationId}/add-member/`,
    'POST',
    { user_ids: userIds }
  );
};

export const removeConversationMember = async (
  conversationId: string,
  userId: number
) => {
  return apiRequest(
    `/chat/conversations/${conversationId}/remove-member/`,
    'POST',
    { user_id: userId }
  );
};

export const leaveConversation = async (
  conversationId: string
) => {
  return apiRequest(
    `/chat/conversations/${conversationId}/leave/`,
    'POST',
    {}
  );
};

// Messages

export const getMessages = async (
  conversationId: string
): Promise<ChatMessage[] | PaginatedResponse<ChatMessage>> => {
  return apiRequest(
    `/chat/messages/?conversation=${conversationId}`,
    'GET'
  );
};

export const sendMessage = async (
  payload: SendMessagePayload
): Promise<ChatMessage> => {
  return apiRequest('/chat/messages/', 'POST', payload);
};

export const editMessage = async (
  messageId: number,
  content: string
): Promise<ChatMessage> => {
  return apiRequest(
    `/chat/messages/${messageId}/`,
    'PATCH',
    { content }
  );
};

export const deleteMessage = async (
  messageId: number
) => {
  return apiRequest(
    `/chat/messages/${messageId}/`,
    'DELETE'
  );
};

// Read receipts

export const markMessageAsRead = async (
  messageId: number
) => {
  return apiRequest(
    `/chat/messages/${messageId}/mark-read/`,
    'POST',
    {}
  );
};

// Reactions

export const addMessageReaction = async (
  messageId: number,
  reaction: string
): Promise<MessageReaction> => {
  return apiRequest(
    `/chat/messages/${messageId}/react/`,
    'POST',
    { reaction }
  );
};

export const removeMessageReaction = async (
  messageId: number,
  reaction: string
) => {
  return apiRequest(
    `/chat/messages/${messageId}/remove-reaction/`,
    'POST',
    { reaction }
  );
};

// Chat activity

export const getChatActivity = async () => {
  return apiRequest('/chat/activity/', 'GET');
};

// ============================================
// CHAT USER SEARCH
// ============================================

export interface ChatUserSearchResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ChatUser[];
}

export const searchChatUsers = async (
  search: string
): Promise<ChatUserSearchResponse> => {
  const endpoint = `/chat/users/?search=${encodeURIComponent(search)}`;

  return apiRequest<ChatUserSearchResponse>(
    endpoint,
    'GET'
  );
};

// ======================================================
// GROUP CHAT MANAGEMENT
// ======================================================

export interface UpdateGroupPayload {
  name?: string;
  description?: string;
}

export interface AddGroupMemberPayload {
  user_id: number;
}

// Get group conversation details
export const getGroupDetails = async (conversationId: string) => {
  return apiRequest<any>(
    `/chat/conversations/${conversationId}/`,
    'GET'
  );
};

// Update group name and description
export const updateGroupDetails = async (
  conversationId: string,
  payload: UpdateGroupPayload
) => {
  return apiRequest<any>(
    `/chat/conversations/${conversationId}/update_group/`,
    'PATCH',
    payload
  );
};

// Add a member to the group
export const addGroupMember = async (
  conversationId: string,
  userId: number
) => {
  return apiRequest<any>(
    `/chat/conversations/${conversationId}/add_member/`,
    'POST',
    {
      user_id: userId,
    }
  );
};

// Remove a member from the group
export const removeGroupMember = async (
  conversationId: string,
  userId: number
) => {
  return apiRequest<any>(
    `/chat/conversations/${conversationId}/remove_member/`,
    'POST',
    {
      user_id: userId,
    }
  );
};

// Leave group
export const leaveGroup = async (conversationId: string) => {
  return apiRequest<any>(
    `/chat/conversations/${conversationId}/leave/`,
    'POST'
  );
};