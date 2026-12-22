import React, { useCallback, useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
  StatusBar,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { Ionicons } from '@expo/vector-icons';

import {
  getGroupDetails,
  updateGroupDetails,
  addGroupMember,
  removeGroupMember,
  leaveGroup,
  searchChatUsers,
} from '../../../../services/chatService';

import { useToast } from '../../../../components/ToastProvider';

interface GroupMember {
  id: number;
  user: number;
  user_details?: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  member_role: 'ADMIN' | 'MEMBER';
  is_active: boolean;
}

interface GroupDetails {
  id: number;
  uuid: string;
  conversation_type: string;
  name: string;
  description: string;
  members: GroupMember[];
  member_count: number;
  created_by: number;
}

interface ChatUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
}

type ModalType = 'edit' | 'add' | 'leave' | 'remove' | null;

export default function GroupDetailsScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const { showToast } = useToast();

  const [group, setGroup] = useState<GroupDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalType, setModalType] = useState<ModalType>(null);

  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');

  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<ChatUser[]>([]);

  const [selectedUser, setSelectedUser] =
    useState<GroupMember | null>(null);

  const loadGroup = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);

      const response = await getGroupDetails(id);

      setGroup(response);
      setGroupName(response.name || '');
      setDescription(response.description || '');
    } catch {
      showToast('Unable to load group details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const loadUsers = useCallback(async (query: string) => {
    try {
      const response = await searchChatUsers(query);

      const existingMemberIds = new Set(
        (group?.members || []).map((member) => member.user)
      );

      setUsers(
        (response.results || []).filter(
          (user: ChatUser) => !existingMemberIds.has(user.id)
        )
      );
    } catch {
      showToast('Unable to search employees.', 'error');
    }
  }, [group, showToast]);

  useEffect(() => {
    if (modalType !== 'add') return;

    const timer = setTimeout(() => {
      loadUsers(search);
    }, 350);

    return () => clearTimeout(timer);
  }, [search, modalType, loadUsers]);

  const getMemberName = (member: GroupMember) => {
    const user = member.user_details;

    if (!user) return `User #${member.user}`;

    return (
      `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
      user.username
    );
  };

  const getUserName = (user: ChatUser) => {
    return (
      `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
      user.username
    );
  };

  const handleUpdateGroup = async () => {
    if (!groupName.trim()) {
      showToast('Group name is required.', 'error');
      return;
    }

    try {
      setSaving(true);

      await updateGroupDetails(id, {
        name: groupName.trim(),
        description: description.trim(),
      });

      showToast('Group details updated.', 'success');

      setModalType(null);
      await loadGroup();
    } catch {
      showToast('Unable to update group details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (user: ChatUser) => {
    try {
      setSaving(true);

      await addGroupMember(id, user.id);

      showToast('Member added successfully.', 'success');

      setModalType(null);
      setSearch('');

      await loadGroup();
    } catch {
      showToast('Unable to add member.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!selectedUser) return;

    try {
      setSaving(true);

      await removeGroupMember(id, selectedUser.user);

      showToast('Member removed successfully.', 'success');

      setModalType(null);
      setSelectedUser(null);

      await loadGroup();
    } catch {
      showToast('Unable to remove member.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveGroup = async () => {
    try {
      setSaving(true);

      await leaveGroup(id);

      showToast('You left the group.', 'success');

      setModalType(null);
     router.replace('/(admin)/chat' as any);
    } catch {
      showToast('Unable to leave this group.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openRemoveModal = (member: GroupMember) => {
    setSelectedUser(member);
    setModalType('remove');
  };

  const closeModal = () => {
    if (saving) return;

    setModalType(null);
    setSelectedUser(null);
    setSearch('');
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#3267D5" />

        <Text style={styles.loadingText}>
          Loading group details...
        </Text>
      </View>
    );
  }

  if (!group) {
    return (
      <View style={styles.loadingScreen}>
        <Ionicons
          name="alert-circle-outline"
          size={40}
          color="#A5B5CE"
        />

        <Text style={styles.loadingText}>
          Group details are unavailable.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerBack}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color="#263B61"
          />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>
            Group Details
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage your group conversation
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* GROUP PROFILE */}

        <View style={styles.profileCard}>
          <View style={styles.groupAvatar}>
            <Ionicons
              name="people"
              size={37}
              color="#3267D5"
            />
          </View>

          <Text style={styles.groupName}>
            {group.name}
          </Text>

          <Text style={styles.groupDescription}>
            {group.description || 'No group description added.'}
          </Text>

          <View style={styles.memberCount}>
            <Ionicons
              name="people-outline"
              size={16}
              color="#3267D5"
            />

            <Text style={styles.memberCountText}>
              {group.member_count} Members
            </Text>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => {
              setGroupName(group.name);
              setDescription(group.description || '');
              setModalType('edit');
            }}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color="#FFFFFF"
            />

            <Text style={styles.editButtonText}>
              Edit Group
            </Text>
          </TouchableOpacity>
        </View>

        {/* MEMBER HEADER */}

        <View style={styles.memberSectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Group Members
            </Text>

            <Text style={styles.sectionSubtitle}>
              People participating in this conversation
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => {
              setSearch('');
              setModalType('add');
            }}
          >
            <Ionicons
              name="person-add-outline"
              size={17}
              color="#3267D5"
            />

            <Text style={styles.addButtonText}>
              Add
            </Text>
          </TouchableOpacity>
        </View>

        {/* MEMBER LIST */}

        <View style={styles.memberList}>
          {group.members
            .filter((member) => member.is_active)
            .map((member) => (
              <View
                key={member.id}
                style={styles.memberCard}
              >
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberAvatarText}>
                    {getMemberName(member)
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>

                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>
                    {getMemberName(member)}
                  </Text>

                  <Text style={styles.memberEmail}>
                    {member.user_details?.email || ''}
                  </Text>
                </View>

                <View style={styles.memberActions}>
                  {member.member_role === 'ADMIN' ? (
                    <View style={styles.adminBadge}>
                      <Text style={styles.adminBadgeText}>
                        Admin
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() => openRemoveModal(member)}
                      style={styles.removeButton}
                    >
                      <Ionicons
                        name="person-remove-outline"
                        size={19}
                        color="#D9485F"
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}

          {group.members.filter((member) => member.is_active)
            .length === 0 && (
              <Text style={styles.emptyText}>
                No active members found.
              </Text>
            )}
        </View>

        {/* LEAVE GROUP */}

        <TouchableOpacity
          style={styles.leaveButton}
          onPress={() => setModalType('leave')}
        >
          <Ionicons
            name="exit-outline"
            size={20}
            color="#D9485F"
          />

          <Text style={styles.leaveButtonText}>
            Leave Group
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* MODALS */}

      <Modal
        visible={modalType !== null}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* EDIT GROUP */}

            {modalType === 'edit' && (
              <>
                <Text style={styles.modalTitle}>
                  Edit Group
                </Text>

                <Text style={styles.modalLabel}>
                  Group Name
                </Text>

                <TextInput
                  style={styles.modalInput}
                  value={groupName}
                  onChangeText={setGroupName}
                  placeholder="Group name"
                  placeholderTextColor="#A0AABC"
                  maxLength={100}
                />

                <Text style={styles.modalLabel}>
                  Description
                </Text>

                <TextInput
                  style={[
                    styles.modalInput,
                    styles.modalDescription,
                  ]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Group description"
                  placeholderTextColor="#A0AABC"
                  multiline
                  maxLength={500}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={closeModal}
                    disabled={saving}
                  >
                    <Text style={styles.cancelButtonText}>
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={handleUpdateGroup}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.confirmButtonText}>
                        Save Changes
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* ADD MEMBER */}

            {modalType === 'add' && (
              <>
                <Text style={styles.modalTitle}>
                  Add Members
                </Text>

                <View style={styles.searchBox}>
                  <Ionicons
                    name="search-outline"
                    size={19}
                    color="#8995A8"
                  />

                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search employees..."
                    placeholderTextColor="#A0AABC"
                    value={search}
                    onChangeText={setSearch}
                  />
                </View>

                <ScrollView
                  style={styles.searchResults}
                  keyboardShouldPersistTaps="handled"
                >
                  {users.map((user) => (
                    <TouchableOpacity
                      key={user.id}
                      style={styles.searchUser}
                      onPress={() => handleAddMember(user)}
                      disabled={saving}
                    >
                      <View style={styles.smallAvatar}>
                        <Text style={styles.smallAvatarText}>
                          {getUserName(user)
                            .charAt(0)
                            .toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.memberInfo}>
                        <Text style={styles.memberName}>
                          {getUserName(user)}
                        </Text>

                        <Text style={styles.memberEmail}>
                          {user.email}
                        </Text>
                      </View>

                      <Ionicons
                        name="add-circle-outline"
                        size={23}
                        color="#3267D5"
                      />
                    </TouchableOpacity>
                  ))}

                  {users.length === 0 && (
                    <Text style={styles.emptyText}>
                      No available employees found.
                    </Text>
                  )}
                </ScrollView>

                <TouchableOpacity
                  style={styles.fullCancelButton}
                  onPress={closeModal}
                  disabled={saving}
                >
                  <Text style={styles.cancelButtonText}>
                    Close
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {/* REMOVE MEMBER */}

            {modalType === 'remove' && (
              <>
                <View style={styles.warningIcon}>
                  <Ionicons
                    name="person-remove-outline"
                    size={27}
                    color="#D9485F"
                  />
                </View>

                <Text style={styles.modalTitle}>
                  Remove Member?
                </Text>

                <Text style={styles.modalDescriptionText}>
                  Remove {selectedUser
                    ? getMemberName(selectedUser)
                    : 'this member'} from the group?
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={closeModal}
                    disabled={saving}
                  >
                    <Text style={styles.cancelButtonText}>
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dangerButton}
                    onPress={handleRemoveMember}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.confirmButtonText}>
                        Remove
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* LEAVE GROUP */}

            {modalType === 'leave' && (
              <>
                <View style={styles.warningIcon}>
                  <Ionicons
                    name="exit-outline"
                    size={27}
                    color="#D9485F"
                  />
                </View>

                <Text style={styles.modalTitle}>
                  Leave Group?
                </Text>

                <Text style={styles.modalDescriptionText}>
                  Are you sure you want to leave this group?
                  You may need an invitation to join again.
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={closeModal}
                    disabled={saving}
                  >
                    <Text style={styles.cancelButtonText}>
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dangerButton}
                    onPress={handleLeaveGroup}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.confirmButtonText}>
                        Leave Group
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F8FF',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#8995A8',
  },

  header: {
    minHeight: 76,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#E9EEF6',
  },

  headerBack: {
    width: 42,
    height: 42,
    justifyContent: 'center',
  },

  headerInfo: {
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
    marginTop: 4,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    alignItems: 'center',
    padding: 24,
    borderWidth: 1,
    borderColor: '#E9EEF6',
    marginBottom: 23,
  },

  groupAvatar: {
    width: 82,
    height: 82,
    borderRadius: 25,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  groupName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#263B61',
    textAlign: 'center',
  },

  groupDescription: {
    fontSize: 12,
    color: '#8995A8',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 19,
  },

  memberCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 15,
  },

  memberCountText: {
    color: '#3267D5',
    fontSize: 12,
    fontWeight: '700',
  },

  editButton: {
    height: 42,
    paddingHorizontal: 20,
    borderRadius: 11,
    backgroundColor: '#3267D5',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 19,
  },

  editButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  memberSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#263B61',
  },

  sectionSubtitle: {
    fontSize: 10,
    color: '#8995A8',
    marginTop: 5,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EAF1FF',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
  },

  addButtonText: {
    color: '#3267D5',
    fontSize: 12,
    fontWeight: '800',
  },

  memberList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E9EEF6',
    paddingHorizontal: 13,
  },

  memberCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F6',
  },

  memberAvatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  memberAvatarText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#3267D5',
  },

  memberInfo: {
    flex: 1,
    marginLeft: 12,
  },

  memberName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#263B61',
  },

  memberEmail: {
    fontSize: 10,
    color: '#8995A8',
    marginTop: 5,
  },

  memberActions: {
    marginLeft: 8,
  },

  adminBadge: {
    backgroundColor: '#EAF1FF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  adminBadgeText: {
    fontSize: 10,
    color: '#3267D5',
    fontWeight: '800',
  },

  removeButton: {
    width: 37,
    height: 37,
    alignItems: 'center',
    justifyContent: 'center',
  },

  leaveButton: {
    height: 53,
    marginTop: 22,
    borderRadius: 13,
    backgroundColor: '#FFF0F2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  leaveButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#D9485F',
  },

  emptyText: {
    textAlign: 'center',
    color: '#8995A8',
    fontSize: 12,
    padding: 22,
  },

  backButton: {
    marginTop: 15,
    backgroundColor: '#3267D5',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 39, 66, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 21,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#263B61',
    marginBottom: 18,
    textAlign: 'center',
  },

  modalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#52647F',
    marginBottom: 8,
  },

  modalInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#E4EAF4',
    borderRadius: 11,
    backgroundColor: '#FAFBFE',
    paddingHorizontal: 12,
    color: '#263B61',
    fontSize: 13,
    marginBottom: 16,
  },

  modalDescription: {
    minHeight: 85,
    paddingTop: 12,
    textAlignVertical: 'top',
  },

  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },

  cancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 11,
    backgroundColor: '#EEF2F8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: '#52647F',
    fontSize: 12,
    fontWeight: '800',
  },

  confirmButton: {
    flex: 1,
    height: 46,
    borderRadius: 11,
    backgroundColor: '#3267D5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  dangerButton: {
    flex: 1,
    height: 46,
    borderRadius: 11,
    backgroundColor: '#D9485F',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalDescriptionText: {
    color: '#74829A',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 13,
  },

  warningIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#FFF0F2',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },

  searchBox: {
    height: 46,
    borderRadius: 11,
    backgroundColor: '#F6F8FC',
    borderWidth: 1,
    borderColor: '#E4EAF4',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  searchInput: {
    flex: 1,
    marginLeft: 9,
    color: '#263B61',
    fontSize: 12,
  },

  searchResults: {
    maxHeight: 300,
    marginTop: 10,
  },

  searchUser: {
    minHeight: 65,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F6',
  },

  smallAvatar: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  smallAvatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3267D5',
  },

  fullCancelButton: {
    height: 44,
    backgroundColor: '#EEF2F8',
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 13,
  },
});