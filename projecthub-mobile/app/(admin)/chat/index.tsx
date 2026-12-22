import React, {
  useCallback,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import {
  Conversation,
} from '../../../types/chat';

import {
  getConversations,
} from '../../../services/chatService';

import {
  useToast,
} from '../../../components/ToastProvider';

type ChatFilter = 'ALL' | 'INDIVIDUAL' | 'GROUP';

export default function AdminChatScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  

  const [activeFilter, setActiveFilter] =
    useState<ChatFilter>('ALL');

  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = async () => {
    try {
      const response = await getConversations();

      const results = Array.isArray(response)
        ? response
        : response.results;

      setConversations(results);
    } catch (error) {
      showToast(
        'Unable to load conversations.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [])
  );

  const getConversationName = (
    conversation: Conversation
  ) => {
    if (conversation.conversation_type === 'GROUP') {
      return conversation.name || 'Unnamed Group';
    }

    // The API should provide the other participant's details.
    // Do not assume the conversation creator is always the logged-in user.
    const otherMember = conversation.members?.find(
      (member) =>
        member.user?.id !== conversation.created_by?.id
    );

    if (otherMember?.user) {
      const firstName = otherMember.user.first_name || '';
      const lastName = otherMember.user.last_name || '';

      return (
        `${firstName} ${lastName}`.trim() ||
        otherMember.user.username
      );
    }

    return conversation.name || 'Individual Chat';
  };

  const filteredConversations = React.useMemo(() => {
    let result = [...conversations];

    if (activeFilter !== 'ALL') {
      result = result.filter(
        (item) => item.conversation_type === activeFilter
      );
    }

    const searchText = search.trim().toLowerCase();

    if (searchText) {
      result = result.filter((item) => {
        const name = getConversationName(item).toLowerCase();
        const description = item.description?.toLowerCase() || '';

        return (
          name.includes(searchText) ||
          description.includes(searchText)
        );
      });
    }

    return result.sort((a, b) => {
      const dateA = a.last_message_at
        ? new Date(a.last_message_at).getTime()
        : new Date(a.created_at).getTime();

      const dateB = b.last_message_at
        ? new Date(b.last_message_at).getTime()
        : new Date(b.created_at).getTime();

      return dateB - dateA;
    });
  }, [conversations, activeFilter, search]);

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  const handleFilter = (filter: ChatFilter) => {
    setActiveFilter(filter);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadConversations();
  };

  const getConversationInitial = (
    conversation: Conversation
  ) => {
    return getConversationName(conversation)
      .charAt(0)
      .toUpperCase();
  };

  const getLastMessage = (
    conversation: Conversation
  ) => {
    const message = conversation.last_message;

    if (!message) {
      return 'Start a conversation';
    }

    if (message.is_deleted) {
      return 'This message was deleted';
    }

    if (message.message_type === 'IMAGE') {
      return 'Photo';
    }

    if (message.message_type === 'FILE') {
      return 'Attachment';
    }

    return message.content || 'New message';
  };

  const formatTime = (date?: string | null) => {
    if (!date) return '';

    const messageDate = new Date(date);

    if (Number.isNaN(messageDate.getTime())) {
      return '';
    }

    const today = new Date();

    const isToday =
      messageDate.toDateString() === today.toDateString();

    if (isToday) {
      return messageDate.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    return messageDate.toLocaleDateString([], {
      day: '2-digit',
      month: 'short',
    });
  };

  const renderConversation = ({
    item,
  }: {
    item: Conversation;
  }) => {
    const isGroup =
      item.conversation_type === 'GROUP';

    return (
      <TouchableOpacity
        style={styles.conversationCard}
        activeOpacity={0.75}
        onPress={() => {
          router.push({
  pathname: '/(admin)/chat/[id]' as any,
  params: {
    id: item.uuid,
  },
});
        }}
      >
        <View style={styles.avatarContainer}>
          <View
            style={[
              styles.avatar,
              isGroup && styles.groupAvatar,
            ]}
          >
            <Text style={styles.avatarText}>
              {getConversationInitial(item)}
            </Text>
          </View>

          <View
            style={[
              styles.onlineIndicator,
              isGroup && styles.groupIndicator,
            ]}
          />
        </View>

        <View style={styles.conversationContent}>
          <View style={styles.conversationTop}>
            <Text
              style={styles.conversationName}
              numberOfLines={1}
            >
              {getConversationName(item)}
            </Text>

            <Text style={styles.messageTime}>
              {formatTime(item.last_message_at)}
            </Text>
          </View>

          <View style={styles.conversationBottom}>
            <View style={styles.messagePreviewContainer}>
              {isGroup && (
                <Ionicons
                  name="people-outline"
                  size={13}
                  color="#8B96A8"
                  style={{ marginRight: 4 }}
                />
              )}

              <Text
                style={styles.messagePreview}
                numberOfLines={1}
              >
                {getLastMessage(item)}
              </Text>
            </View>

            <View style={styles.messageStatus}>
              <Text style={styles.memberCount}>
                {item.members?.length || 0}
              </Text>

              <Ionicons
                name="people-outline"
                size={13}
                color="#8B96A8"
              />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name="chatbubbles-outline"
          size={38}
          color="#3267D5"
        />
      </View>

      <Text style={styles.emptyTitle}>
        No conversations found
      </Text>

      <Text style={styles.emptySubtitle}>
        Start a conversation with your team
        members or create a group.
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#3267D5"
        />

        <Text style={styles.loadingText}>
          Loading conversations...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        
      />

      {/* HEADER */}

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            Chat Management
          </Text>

          <Text style={styles.headerSubtitle}>
            Connect and collaborate with your team
          </Text>
        </View>

        <TouchableOpacity
          style={styles.headerIcon}
          onPress={onRefresh}
        >
          <Ionicons
            name="refresh-outline"
            size={21}
            color="#263B61"
          />
        </TouchableOpacity>
      </View>

      {/* SEARCH */}

      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={20}
          color="#8995A8"
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search conversations..."
          placeholderTextColor="#A0AABC"
          value={search}
          onChangeText={handleSearch}
        />

        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => handleSearch('')}
          >
            <Ionicons
              name="close-circle"
              size={19}
              color="#8995A8"
            />
          </TouchableOpacity>
        )}
      </View>

      {/* FILTERS */}

      <View style={styles.filterContainer}>
        {(
          [
            'ALL',
            'INDIVIDUAL',
            'GROUP',
          ] as ChatFilter[]
        ).map((filter) => {
          const selected = activeFilter === filter;

          const label =
            filter === 'ALL'
              ? 'All Chats'
              : filter === 'INDIVIDUAL'
              ? 'Individual'
              : 'Groups';

          return (
            <TouchableOpacity
              key={filter}
              onPress={() => handleFilter(filter)}
              style={[
                styles.filterButton,
                selected && styles.activeFilterButton,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.activeFilterText,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* CONVERSATION COUNT */}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Conversations
        </Text>

        <Text style={styles.conversationCount}>
          {filteredConversations.length} chats
        </Text>
      </View>

      {/* CONVERSATION LIST */}

      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.uuid}
        renderItem={renderConversation}
        contentContainerStyle={[
          styles.listContent,
          filteredConversations.length === 0 &&
            styles.emptyListContent,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#3267D5"
          />
        }
        ListEmptyComponent={renderEmptyState}
      />

      {/* CREATE CHAT ACTIONS */}

      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.individualButton}
          onPress={() =>
            router.push('/(admin)/chat/new-individual' as any)
          }
        >
          <Ionicons
            name="person-add-outline"
            size={19}
            color="#3267D5"
          />

          <Text style={styles.individualButtonText}>
            Individual
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.groupButton}
          onPress={() =>
            router.push('/(admin)/chat/new-group' as any)
          }
        >
          <Ionicons
            name="people-outline"
            size={19}
            color="#FFFFFF"
          />

          <Text style={styles.groupButtonText}>
            Create Group
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172B4D',
  },

  headerSubtitle: {
    fontSize: 13,
    color: '#8491A5',
    marginTop: 5,
  },

  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8EDF5',
  },

  searchContainer: {
    height: 51,
    marginHorizontal: 20,
    paddingHorizontal: 15,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EDF5',
  },

  searchInput: {
    flex: 1,
    marginLeft: 11,
    fontSize: 14,
    color: '#263B61',
    outlineStyle: 'none',
  } as any,

  filterContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 22,
    backgroundColor: '#EAF0FA',
    padding: 5,
    borderRadius: 13,
  },

  filterButton: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 10,
  },

  activeFilterButton: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#172B4D',
    shadowOpacity: 0.07,
    shadowRadius: 5,
    elevation: 2,
  },

  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7D8BA1',
  },

  activeFilterText: {
    color: '#3267D5',
    fontWeight: '800',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 22,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#263B61',
  },

  conversationCount: {
    fontSize: 12,
    color: '#8995A8',
  },

  listContent: {
    paddingHorizontal: 17,
    paddingBottom: 110,
  },

  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 15,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#EDF1F7',
  },

  avatarContainer: {
    position: 'relative',
    marginRight: 13,
  },

  avatar: {
    width: 49,
    height: 49,
    borderRadius: 17,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  groupAvatar: {
    backgroundColor: '#EDEAFF',
  },

  avatarText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#3267D5',
  },

  onlineIndicator: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#20B887',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  groupIndicator: {
    backgroundColor: '#8B78E8',
  },

  conversationContent: {
    flex: 1,
  },

  conversationTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  conversationName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: '#263B61',
    marginRight: 8,
  },

  messageTime: {
    fontSize: 10,
    color: '#9AA5B5',
  },

  conversationBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },

  messagePreviewContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  messagePreview: {
    flex: 1,
    fontSize: 12,
    color: '#8995A8',
  },

  messageStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },

  memberCount: {
    fontSize: 11,
    color: '#8995A8',
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  emptyIcon: {
    width: 78,
    height: 78,
    borderRadius: 25,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#263B61',
  },

  emptySubtitle: {
    fontSize: 13,
    color: '#8995A8',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },

  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  bottomActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 19,
    paddingTop: 13,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E9EEF6',
    flexDirection: 'row',
    gap: 11,
  },

  individualButton: {
    flex: 1,
    height: 49,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#D9E5FA',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  individualButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3267D5',
  },

  groupButton: {
    flex: 1.3,
    height: 49,
    borderRadius: 13,
    backgroundColor: '#3267D5',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  groupButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F8FF',
  },

  loadingText: {
    fontSize: 13,
    color: '#8491A5',
    marginTop: 12,
  },
});