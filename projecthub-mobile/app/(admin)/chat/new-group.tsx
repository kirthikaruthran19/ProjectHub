import React, { useCallback, useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  ScrollView,
} from 'react-native';

import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ChatUser } from '../../../types/chat';

import {
  searchChatUsers,
  createConversation,
} from '../../../services/chatService';

import { useToast } from '../../../components/ToastProvider';

export default function NewGroupChatScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [search, setSearch] = useState('');

  const [users, setUsers] = useState<ChatUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<ChatUser[]>([]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const loadUsers = useCallback(async (query: string) => {
    setLoading(true);

    try {
      const response = await searchChatUsers(query);
      setUsers(response.results || []);
    } catch (error) {
      showToast('Unable to load employees.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers(search);
    }, 350);

    return () => clearTimeout(timer);
  }, [search, loadUsers]);

  const getFullName = (user: ChatUser) => {
    return (
      `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
      user.username
    );
  };

  const isSelected = (userId: number) => {
    return selectedUsers.some((user) => user.id === userId);
  };

  const toggleUser = (user: ChatUser) => {
    setSelectedUsers((previous) => {
      const exists = previous.some(
        (item) => item.id === user.id
      );

      if (exists) {
        return previous.filter(
          (item) => item.id !== user.id
        );
      }

      return [...previous, user];
    });
  };

  const removeSelectedUser = (userId: number) => {
    setSelectedUsers((previous) =>
      previous.filter((user) => user.id !== userId)
    );
  };

  const handleCreateGroup = async () => {
    const cleanName = groupName.trim();

    if (!cleanName) {
      showToast('Please enter a group name.', 'error');
      return;
    }

    if (selectedUsers.length < 2) {
      showToast(
        'Select at least two members for the group.',
        'error'
      );
      return;
    }

    if (creating) return;

    setCreating(true);

    try {
      const conversation = await createConversation({
        conversation_type: 'GROUP',
        name: cleanName,
        description: description.trim(),
        member_ids: selectedUsers.map((user) => user.id),
      });

      showToast('Group created successfully.', 'success');

      router.replace({
        pathname: '/(admin)/chat/[id]' as any,
        params: {
          id: conversation.uuid,
        },
      });
    } catch (error) {
      showToast('Unable to create group. Please try again.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const renderUser = ({ item }: { item: ChatUser }) => {
    const selected = isSelected(item.id);

    return (
      <TouchableOpacity
        style={[
          styles.userCard,
          selected && styles.selectedUserCard,
        ]}
        onPress={() => toggleUser(item)}
        activeOpacity={0.75}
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
        </View>

        <Ionicons
          name={selected ? 'checkbox' : 'square-outline'}
          size={23}
          color={selected ? '#3267D5' : '#A5B1C2'}
        />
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
            Create Group
          </Text>

          <Text style={styles.headerSubtitle}>
            Create a conversation with your team
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* GROUP DETAILS */}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Group Information
          </Text>

          <Text style={styles.label}>
            Group Name *
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Enter group name"
            placeholderTextColor="#9AA7B9"
            value={groupName}
            onChangeText={setGroupName}
            maxLength={100}
          />

          <Text style={styles.label}>
            Description
          </Text>

          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Enter group description"
            placeholderTextColor="#9AA7B9"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={500}
          />
        </View>

        {/* SELECTED MEMBERS */}

        <View style={styles.sectionCard}>
          <View style={styles.memberHeader}>
            <Text style={styles.sectionTitle}>
              Selected Members
            </Text>

            <View style={styles.countBadge}>
              <Text style={styles.countText}>
                {selectedUsers.length}
              </Text>
            </View>
          </View>

          {selectedUsers.length === 0 ? (
            <Text style={styles.emptySelection}>
              No members selected yet.
            </Text>
          ) : (
            <View style={styles.selectedMembers}>
              {selectedUsers.map((user) => (
                <View
                  key={user.id}
                  style={styles.selectedChip}
                >
                  <Text style={styles.selectedChipText}>
                    {getFullName(user)}
                  </Text>

                  <TouchableOpacity
                    onPress={() => removeSelectedUser(user.id)}
                  >
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color="#3267D5"
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* EMPLOYEE SEARCH */}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Add Members
          </Text>

          <View style={styles.searchContainer}>
            <Ionicons
              name="search-outline"
              size={20}
              color="#8995A8"
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Search employees..."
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

          <View style={styles.userListContainer}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator
                  size="large"
                  color="#3267D5"
                />

                <Text style={styles.loadingText}>
                  Loading employees...
                </Text>
              </View>
            ) : (
              <FlatList
                data={users}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderUser}
                scrollEnabled={false}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <View style={styles.emptyUsers}>
                    <Ionicons
                      name="people-outline"
                      size={35}
                      color="#A5B5CE"
                    />

                    <Text style={styles.emptyUsersText}>
                      No employees found.
                    </Text>
                  </View>
                }
              />
            )}
          </View>
        </View>

        {/* CREATE BUTTON */}

        <TouchableOpacity
          style={[
            styles.createButton,
            creating && styles.disabledButton,
          ]}
          onPress={handleCreateGroup}
          disabled={creating}
          activeOpacity={0.85}
        >
          {creating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name="people"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.createButtonText}>
                Create Group
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  header: {
    minHeight: 78,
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

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 35,
  },

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E9EEF6',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#263B61',
    marginBottom: 17,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#52647F',
    marginBottom: 8,
  },

  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4EAF4',
    backgroundColor: '#FAFBFE',
    paddingHorizontal: 13,
    fontSize: 13,
    color: '#263B61',
    marginBottom: 17,
  },

  descriptionInput: {
    minHeight: 90,
    paddingTop: 13,
    textAlignVertical: 'top',
  },

  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  countBadge: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  countText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#3267D5',
  },

  emptySelection: {
    fontSize: 12,
    color: '#98A4B6',
  },

  selectedMembers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#EDF3FF',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 11,
  },

  selectedChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3267D5',
  },

  searchContainer: {
    height: 49,
    paddingHorizontal: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E4EAF4',
    backgroundColor: '#FAFBFE',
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

  userListContainer: {
    marginTop: 12,
  },

  userCard: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F6',
  },

  selectedUserCard: {
    backgroundColor: '#F3F7FF',
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#3267D5',
  },

  userInfo: {
    flex: 1,
    marginLeft: 12,
  },

  userName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#263B61',
  },

  userEmail: {
    fontSize: 10,
    color: '#8995A8',
    marginTop: 4,
  },

  loadingContainer: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 10,
    fontSize: 12,
    color: '#8995A8',
  },

  emptyUsers: {
    alignItems: 'center',
    paddingVertical: 25,
  },

  emptyUsersText: {
    fontSize: 12,
    color: '#8995A8',
    marginTop: 10,
  },

  createButton: {
    height: 53,
    backgroundColor: '#3267D5',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 5,
  },

  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.6,
  },
});