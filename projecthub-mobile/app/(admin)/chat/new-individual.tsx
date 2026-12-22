import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import {
  useRouter,
} from 'expo-router';

import {
  Ionicons,
} from '@expo/vector-icons';

import {
  ChatUser,
} from '../../../types/chat';

import {
  searchChatUsers,
  createConversation,
} from '../../../services/chatService';

import {
  useToast,
} from '../../../components/ToastProvider';

export default function NewIndividualChatScreen() {
  const router = useRouter();

  const { showToast } = useToast();

  const [search, setSearch] = useState('');

  const [users, setUsers] = useState<ChatUser[]>([]);

  const [loading, setLoading] = useState(true);

  const [creatingUserId, setCreatingUserId] =
    useState<number | null>(null);

  const [selectedUser, setSelectedUser] =
    useState<ChatUser | null>(null);

  const [nextPage, setNextPage] = useState<string | null>(null);

  const loadUsers = useCallback(async (query: string) => {
    setLoading(true);

    try {
      const response = await searchChatUsers(query);

      setUsers(response.results);
      setNextPage(response.next);
    } catch (error) {
      showToast('Unable to load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers(search);
    }, 350);

    return () => clearTimeout(timer);
  }, [search, loadUsers]);

  const startConversation = async (user: ChatUser) => {
    if (creatingUserId !== null) return;

    setSelectedUser(user);
    setCreatingUserId(user.id);

    try {
      const conversation = await createConversation({
        conversation_type: 'INDIVIDUAL',
        member_ids: [user.id],
      });

      showToast(
        'Conversation opened successfully.',
        'success'
      );

      router.replace({
        pathname: '/(admin)/chat/[id]' as any,
        params: {
          id: conversation.uuid,
        },
      });
    } catch (error) {
      showToast(
        'Unable to start conversation.',
        'error'
      );

      setSelectedUser(null);
    } finally {
      setCreatingUserId(null);
    }
  };

  const getFullName = (user: ChatUser) => {
    return (
      `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
      user.username
    );
  };

  const renderUser = ({ item }: { item: ChatUser }) => {
    const isCreating = creatingUserId === item.id;

    return (
      <TouchableOpacity
        style={styles.userCard}
        activeOpacity={0.75}
        onPress={() => startConversation(item)}
        disabled={creatingUserId !== null}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {getFullName(item).charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.userInfo}>
          <Text style={styles.userName}>
            {getFullName(item)}
          </Text>

          <Text style={styles.userEmail}>
            {item.email}
          </Text>

          <Text style={styles.username}>
            @{item.username}
          </Text>
        </View>

        {isCreating ? (
          <ActivityIndicator color="#3267D5" />
        ) : (
          <View style={styles.chatAction}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={19}
              color="#3267D5"
            />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color="#263B61"
          />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>
            New Individual Chat
          </Text>

          <Text style={styles.headerSubtitle}>
            Select a person to start a conversation
          </Text>
        </View>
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
          placeholder="Search name, username or email..."
          placeholderTextColor="#A0AABC"
          value={search}
          onChangeText={setSearch}
        />

        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearch('')}
          >
            <Ionicons
              name="close-circle"
              size={19}
              color="#8995A8"
            />
          </TouchableOpacity>
        )}
      </View>

      {/* USER LIST */}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Available People
        </Text>

        <Text style={styles.sectionCount}>
          {users.length} users
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color="#3267D5"
          />

          <Text style={styles.loadingText}>
            Searching users...
          </Text>
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderUser}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="people-outline"
                size={42}
                color="#A5B5CE"
              />

              <Text style={styles.emptyTitle}>
                No users found
              </Text>

              <Text style={styles.emptySubtitle}>
                Try searching with another name or email.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  header: {
    minHeight: 80,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9EEF6',
  },

  backButton: {
    width: 42,
    height: 42,
    justifyContent: 'center',
  },

  headerInfo: {
    flex: 1,
    marginLeft: 8,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#263B61',
  },

  headerSubtitle: {
    fontSize: 11,
    color: '#8995A8',
    marginTop: 5,
  },

  searchContainer: {
    height: 52,
    marginHorizontal: 18,
    marginTop: 20,
    marginBottom: 22,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E5EBF5',
    flexDirection: 'row',
    alignItems: 'center',
  },

  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    color: '#263B61',
    outlineStyle: 'none',
  } as any,

  sectionHeader: {
    marginHorizontal: 21,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#263B61',
  },

  sectionCount: {
    fontSize: 11,
    color: '#8995A8',
  },

  listContent: {
    paddingHorizontal: 17,
    paddingBottom: 30,
  },

  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E9EEF6',
  },

  avatar: {
    width: 49,
    height: 49,
    borderRadius: 16,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#3267D5',
  },

  userInfo: {
    flex: 1,
    marginLeft: 13,
  },

  userName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#263B61',
  },

  userEmail: {
    fontSize: 11,
    color: '#8995A8',
    marginTop: 4,
  },

  username: {
    fontSize: 10,
    color: '#A0AABC',
    marginTop: 3,
  },

  chatAction: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EDF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 12,
    color: '#8995A8',
  },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 90,
    paddingHorizontal: 30,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#263B61',
    marginTop: 15,
  },

  emptySubtitle: {
    fontSize: 12,
    color: '#8995A8',
    textAlign: 'center',
    marginTop: 7,
  },
});