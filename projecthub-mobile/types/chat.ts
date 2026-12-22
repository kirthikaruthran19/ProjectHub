export type ConversationType = 'INDIVIDUAL' | 'GROUP';

export type ConversationMemberRole = 'ADMIN' | 'MEMBER';

export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';

export interface ChatUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  profile_image?: string | null;
}

export interface ConversationMember {
  id: number;
  user: ChatUser;
  member_role: ConversationMemberRole;
  joined_at: string;
  last_read_at?: string | null;
  is_active: boolean;
}

export interface MessageAttachment {
  id: number;
  file: string;
  original_name: string;
  file_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface MessageReaction {
  id: number;
  user: ChatUser;
  reaction: string;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  uuid: string;
  conversation: string;
  sender: ChatUser;
  message_type: MessageType;
  content: string;
  reply_to?: number | null;
  reply_details?: ChatMessage | null;
  is_edited: boolean;
  is_deleted: boolean;
  edited_at?: string | null;
  created_at: string;
  attachments?: MessageAttachment[];
  reactions?: MessageReaction[];
  read_receipts?: unknown[];
}

export interface Conversation {
  id: number;
  uuid: string;
  conversation_type: ConversationType;
  name?: string | null;
  description?: string | null;
  group_image?: string | null;
  created_by: ChatUser;
  members: ConversationMember[];
  is_active: boolean;
  last_message_at?: string | null;
  last_message?: ChatMessage | null;
  created_at: string;
  updated_at: string;
}

export interface CreateConversationPayload {
  conversation_type: ConversationType;
  name?: string;
  description?: string;
  member_ids: number[];
}

export interface SendMessagePayload {
  conversation: number;
  message_type?: MessageType;
  content: string;
  reply_to?: number | null;
}

export interface ChatWebSocketEvent {
  type: string;
  [key: string]: unknown;
}