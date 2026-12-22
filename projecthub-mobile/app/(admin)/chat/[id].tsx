import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { Ionicons } from '@expo/vector-icons';

import {
  Conversation,
  ChatMessage,
  ChatWebSocketEvent,
} from '../../../types/chat';

import {
  getConversationDetails,
  getMessages,
  sendMessage,
} from '../../../services/chatService';

import { chatSocket } from '../../../services/chatSocket';

import { getAccessToken } from '../../../services/api';

import { useToast } from '../../../components/ToastProvider';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  primary: '#3267D5',
  primaryDark: '#2454BD',
  primaryLight: '#E8F0FF',

  background: '#F5F8FF',
  white: '#FFFFFF',

  navy: '#263B61',
  text: '#344563',
  muted: '#8995A8',

  border: '#E9EEF6',

  success: '#15966B',
};

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function ChatConversationScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const { showToast } = useToast();

  // --------------------------------------------------
  // REFS
  // --------------------------------------------------

  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const mountedRef = useRef(true);

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [conversation, setConversation] =
    useState<Conversation | null>(null);

  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const [messageText, setMessageText] = useState('');

  const [loading, setLoading] = useState(true);

  const [sending, setSending] = useState(false);

  const [socketConnected, setSocketConnected] =
    useState(false);

  const [typingUser, setTypingUser] = useState('');

  // ==================================================
  // MESSAGE RESPONSE NORMALIZER
  // ==================================================

  const getMessageList = (
    response:
      | ChatMessage[]
      | {
          results: ChatMessage[];
        }
  ): ChatMessage[] => {
    return Array.isArray(response)
      ? response
      : response.results || [];
  };

  // ==================================================
  // LOAD CONVERSATION
  // ==================================================

  const loadConversation = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    try {
      const [conversationData, messageData] =
        await Promise.all([
          getConversationDetails(id),
          getMessages(id),
        ]);

      if (!mountedRef.current) {
        return;
      }

      setConversation(conversationData);

      const messageList = getMessageList(messageData);

      setMessages(messageList);

    } catch (error: any) {
      console.error(
        'Load conversation error:',
        error
      );

      if (mountedRef.current) {
        showToast(
          error?.message || 'Unable to load conversation.',
          'error'
        );
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [id, showToast]);

  // ==================================================
  // SOCKET EVENTS
  // ==================================================

  const handleSocketEvent = useCallback(
    (event: ChatWebSocketEvent) => {
      switch (event.type) {

        // --------------------------------------------
        // NEW MESSAGE
        // --------------------------------------------

        case 'new_message': {
          const message = event.message as
            | ChatMessage
            | undefined;

          if (!message) {
            loadConversation();
            return;
          }

          setMessages(previous => {
            const exists = previous.some(
              item => item.id === message.id
            );

            if (exists) {
              return previous;
            }

            return [...previous, message];
          });

          setTimeout(() => {
            flatListRef.current?.scrollToEnd({
              animated: true,
            });
          }, 100);

          break;
        }

        // --------------------------------------------
        // TYPING INDICATOR
        // --------------------------------------------

        case 'typing': {
          const username =
            event.username as string | undefined;

          if (username) {
            setTypingUser(`${username} is typing...`);

            if (typingTimer.current) {
              clearTimeout(typingTimer.current);
            }

            typingTimer.current = setTimeout(() => {
              setTypingUser('');
            }, 2500);
          }

          break;
        }

        // --------------------------------------------
        // MESSAGE READ
        // --------------------------------------------

        case 'message_read': {
          // Read receipt handling can be added here
          // when the backend broadcasts read events.
          break;
        }

        default:
          break;
      }
    },
    [loadConversation]
  );

  // ==================================================
  // INITIAL LOAD
  // ==================================================

  useEffect(() => {
    mountedRef.current = true;

    loadConversation();

    return () => {
      mountedRef.current = false;

      chatSocket.disconnect();

      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
      }
    };
  }, [id, loadConversation]);

  // ==================================================
  // WEBSOCKET CONNECTION
  // ==================================================

  useEffect(() => {
    if (!conversation?.uuid) {
      return;
    }

    let active = true;

    const connectSocket = async () => {
      try {
        const token = await getAccessToken();

        if (!token || !active) {
          return;
        }

        chatSocket.connect(
          conversation.uuid,
          token,
          handleSocketEvent
        );

        if (active) {
          setSocketConnected(
            chatSocket.isConnected()
          );
        }

      } catch (error) {
        console.error(
          'Chat connection failed:',
          error
        );

        if (active) {
          setSocketConnected(false);
        }
      }
    };

    connectSocket();

    return () => {
      active = false;

      chatSocket.disconnect();

      setSocketConnected(false);
    };
  }, [conversation?.uuid, handleSocketEvent]);

  // ==================================================
  // REFRESH CONVERSATION
  // ==================================================

  const handleRefresh = async () => {
    await loadConversation();
  };

  // ==================================================
  // OPEN GROUP DETAILS
  // ==================================================

  const handleOpenGroupDetails = () => {
    if (!conversation || !id) {
      return;
    }

    if (conversation.conversation_type !== 'GROUP') {
      return;
    }

    router.push({
      pathname: '/(admin)/chat/[id]/group-details' as any,
      params: {
        id: String(id),
      },
    });
  };

  // ==================================================
  // SEND MESSAGE
  // ==================================================

  const handleSendMessage = async () => {
    const content = messageText.trim();

    if (
      !content ||
      !conversation ||
      sending
    ) {
      return;
    }

    setSending(true);

    try {
      if (chatSocket.isConnected()) {
        chatSocket.sendMessage(content);

        setMessageText('');

      } else {
        const response = await sendMessage({
          conversation: conversation.id,
          message_type: 'TEXT',
          content,
        });

        setMessages(previous => {
          const exists = previous.some(
            item => item.id === response.id
          );

          if (exists) {
            return previous;
          }

          return [...previous, response];
        });

        setMessageText('');
      }

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({
          animated: true,
        });
      }, 150);

    } catch (error: any) {
      console.error(
        'Send message error:',
        error
      );

      showToast(
        error?.message || 'Unable to send message.',
        'error'
      );

    } finally {
      setSending(false);
    }
  };

  // ==================================================
  // TYPING
  // ==================================================

  const handleTyping = (value: string) => {
    setMessageText(value);

    if (chatSocket.isConnected()) {
      chatSocket.sendTypingStatus();
    }
  };

  // ==================================================
  // MESSAGE TIME
  // ==================================================

  const formatMessageTime = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return '';
    }

    return parsedDate.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ==================================================
  // CONVERSATION TITLE
  // ==================================================

  const getConversationTitle = () => {
    if (!conversation) {
      return 'Chat';
    }

    if (
      conversation.conversation_type === 'GROUP'
    ) {
      return conversation.name || 'Group Conversation';
    }

    const members = conversation.members || [];

    const otherMember = members.find(
      member =>
        member.user.id !== conversation.created_by?.id
    );

    if (otherMember?.user) {
      const user = otherMember.user;

      return (
        `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
        user.username
      );
    }

    return 'Individual Conversation';
  };

  // ==================================================
  // RENDER MESSAGE
  // ==================================================

  const renderMessage = ({
    item,
  }: {
    item: ChatMessage;
  }) => {
    /*
      NOTE:
      This preserves your existing ownership comparison.
      For accurate own-message alignment, compare sender.id
      with the authenticated user's ID, not created_by.id.
    */

    const isOwnMessage =
      item.sender.id === conversation?.created_by?.id;

    return (
      <View
        style={[
          styles.messageRow,
          isOwnMessage && styles.ownMessageRow,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isOwnMessage
              ? styles.ownMessageBubble
              : styles.otherMessageBubble,
          ]}
        >

          {/* GROUP SENDER */}

          {!isOwnMessage &&
            conversation?.conversation_type === 'GROUP' && (
              <Text style={styles.senderName}>
                {item.sender.first_name ||
                  item.sender.username}
              </Text>
            )}

          {/* MESSAGE CONTENT */}

          <Text
            style={[
              styles.messageText,
              isOwnMessage && styles.ownMessageText,
              item.is_deleted && styles.deletedMessageText,
            ]}
          >
            {item.is_deleted
              ? 'This message was deleted'
              : item.content}
          </Text>

          {/* MESSAGE FOOTER */}

          <View style={styles.messageFooter}>

            {item.is_edited && (
              <Text
                style={[
                  styles.editedLabel,
                  isOwnMessage && styles.ownTimeText,
                ]}
              >
                Edited
              </Text>
            )}

            <Text
              style={[
                styles.messageTime,
                isOwnMessage && styles.ownTimeText,
              ]}
            >
              {formatMessageTime(item.created_at)}
            </Text>

          </View>
        </View>
      </View>
    );
  };

  // ==================================================
  // LOADING SCREEN
  // ==================================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading conversation...
        </Text>
      </View>
    );
  }

  // ==================================================
  // CONVERSATION NOT FOUND
  // ==================================================

  if (!conversation) {
    return (
      <View style={styles.loadingContainer}>

        <View style={styles.errorIcon}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={35}
            color={COLORS.muted}
          />
        </View>

        <Text style={styles.errorText}>
          Conversation not found.
        </Text>

        <TouchableOpacity
          style={styles.backToChatsButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={17}
            color={COLORS.white}
          />

          <Text style={styles.backText}>
            Back to Chats
          </Text>
        </TouchableOpacity>

      </View>
    );
  }

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
      keyboardVerticalOffset={
        Platform.OS === 'ios' ? 90 : 0
      }
    >
      <StatusBar barStyle="dark-content" />

      {/* ============================================
          HEADER
      ============================================ */}

      <View style={styles.header}>

        {/* BACK */}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={COLORS.navy}
          />
        </TouchableOpacity>

        {/* AVATAR */}

        <View style={styles.headerAvatar}>
          <Ionicons
            name={
              conversation.conversation_type === 'GROUP'
                ? 'people'
                : 'person'
            }
            size={21}
            color={COLORS.primary}
          />
        </View>

        {/* CONVERSATION INFO */}

        <View style={styles.headerInfo}>
          <Text
            style={styles.headerTitle}
            numberOfLines={1}
          >
            {getConversationTitle()}
          </Text>

          <View style={styles.connectionRow}>

            <View
              style={[
                styles.connectionDot,
                socketConnected
                  ? styles.connectedDot
                  : styles.disconnectedDot,
              ]}
            />

            <Text style={styles.headerSubtitle}>
              {conversation.conversation_type === 'GROUP'
                ? `${conversation.members?.length || 0} members`
                : socketConnected
                ? 'Connected'
                : 'Connecting...'}
            </Text>

          </View>
        </View>

        {/* GROUP DETAILS BUTTON */}

        {conversation.conversation_type === 'GROUP' && (
          <TouchableOpacity
            style={styles.headerAction}
            onPress={handleOpenGroupDetails}
            activeOpacity={0.7}
          >
            <Ionicons
              name="information-circle-outline"
              size={24}
              color={COLORS.primary}
            />
          </TouchableOpacity>
        )}

        {/* REFRESH BUTTON */}

        <TouchableOpacity
          style={styles.headerAction}
          onPress={handleRefresh}
          activeOpacity={0.7}
        >
          <Ionicons
            name="refresh-outline"
            size={21}
            color={COLORS.navy}
          />
        </TouchableOpacity>

      </View>

      {/* ============================================
          MESSAGES
      ============================================ */}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => String(item.id)}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          flatListRef.current?.scrollToEnd({
            animated: false,
          });
        }}
        ListEmptyComponent={
          <View style={styles.emptyMessages}>

            <View style={styles.emptyIcon}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={35}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              No messages yet
            </Text>

            <Text style={styles.emptySubtitle}>
              Start the conversation by sending a message.
            </Text>

          </View>
        }
      />

      {/* ============================================
          TYPING INDICATOR
      ============================================ */}

      {typingUser ? (
        <View style={styles.typingContainer}>
          <View style={styles.typingDot} />

          <Text style={styles.typingText}>
            {typingUser}
          </Text>
        </View>
      ) : null}

      {/* ============================================
          MESSAGE INPUT
      ============================================ */}

      <View style={styles.inputContainer}>

        <View style={styles.inputBox}>
          <TextInput
            style={styles.messageInput}
            placeholder="Type your message..."
            placeholderTextColor="#9AA7B9"
            value={messageText}
            onChangeText={handleTyping}
            multiline
            maxLength={5000}
            editable={!sending}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.sendButton,
            (!messageText.trim() || sending) &&
              styles.disabledSendButton,
          ]}
          onPress={handleSendMessage}
          disabled={!messageText.trim() || sending}
          activeOpacity={0.8}
        >
          {sending ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Ionicons
              name="send"
              size={19}
              color={COLORS.white}
            />
          )}
        </TouchableOpacity>

      </View>

    </KeyboardAvoidingView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // HEADER

  header: {
    minHeight: 75,
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  backButton: {
    width: 38,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerAvatar: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 9,
  },

  headerInfo: {
    flex: 1,
    minWidth: 0,
  },

  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },

  headerSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },

  connectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },

  connectionDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    marginRight: 6,
  },

  connectedDot: {
    backgroundColor: COLORS.success,
  },

  disconnectedDot: {
    backgroundColor: '#D98A25',
  },

  headerAction: {
    width: 38,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },

  // MESSAGE LIST

  messageList: {
    paddingHorizontal: 15,
    paddingVertical: 20,
    flexGrow: 1,
  },

  messageRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 13,
  },

  ownMessageRow: {
    justifyContent: 'flex-end',
  },

  messageBubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 17,
  },

  ownMessageBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 5,
  },

  otherMessageBubble: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  senderName: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 5,
  },

  messageText: {
    fontSize: 14,
    color: COLORS.navy,
    lineHeight: 21,
  },

  ownMessageText: {
    color: COLORS.white,
  },

  deletedMessageText: {
    fontStyle: 'italic',
    opacity: 0.7,
  },

  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 5,
    gap: 6,
  },

  messageTime: {
    fontSize: 9,
    color: '#95A1B3',
  },

  ownTimeText: {
    color: '#DCE7FF',
  },

  editedLabel: {
    fontSize: 9,
    color: '#95A1B3',
  },

  // EMPTY STATE

  emptyMessages: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
    minHeight: 250,
  },

  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 14,
  },

  emptySubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 19,
  },

  // TYPING

  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 8,
  },

  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginRight: 8,
  },

  typingText: {
    fontSize: 11,
    color: COLORS.primary,
  },

  // INPUT

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },

  inputBox: {
    flex: 1,
    minHeight: 47,
    maxHeight: 120,
    borderRadius: 15,
    backgroundColor: '#F3F6FC',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  messageInput: {
    fontSize: 14,
    color: COLORS.navy,
    paddingVertical: 10,
    outlineStyle: 'none',
  } as any,

  sendButton: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledSendButton: {
    opacity: 0.5,
  },

  // LOADING / ERROR

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    padding: 25,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 12,
  },

  errorIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  errorText: {
    fontSize: 16,
    color: COLORS.navy,
    fontWeight: '700',
  },

  backToChatsButton: {
    marginTop: 17,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  backText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

});