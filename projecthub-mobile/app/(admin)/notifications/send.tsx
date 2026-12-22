import React, { useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useToast } from '../../../components/ToastProvider';

import { sendNotification } from '../../../services/notificationService';

import type {
  NotificationPayload,
  NotificationRecipientMode,
  NotificationRole,
  NotificationType,
} from '../../../types/notification';

// --------------------------------------------------
// COLORS
// --------------------------------------------------

const COLORS = {
  background: '#F4F7FC',
  white: '#FFFFFF',
  navy: '#172B4D',
  muted: '#8290A5',
  blue: '#356AE6',
  border: '#E5EAF2',
  red: '#D94A59',
  green: '#16845B',
};

// --------------------------------------------------
// OPTIONS
// --------------------------------------------------

const ROLES: { label: string; value: NotificationRole }[] = [
  { label: 'Administrator', value: 'ADMIN' },
  { label: 'Project Manager', value: 'PROJECT_MANAGER' },
  { label: 'Team Lead', value: 'TEAM_LEAD' },
  { label: 'Employee', value: 'EMPLOYEE' },
];

const TYPES: {
  label: string;
  value: NotificationType;
  color: string;
}[] = [
  { label: 'Information', value: 'INFO', color: '#356AE6' },
  { label: 'Success', value: 'SUCCESS', color: '#16845B' },
  { label: 'Warning', value: 'WARNING', color: '#C77A17' },
  { label: 'Urgent', value: 'URGENT', color: '#D94A59' },
];

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function SendNotificationScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [recipientMode, setRecipientMode] =
    useState<NotificationRecipientMode>('INDIVIDUAL');

  const [recipientId, setRecipientId] = useState('');
  const [recipientRole, setRecipientRole] =
    useState<NotificationRole>('EMPLOYEE');

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notificationType, setNotificationType] =
    useState<NotificationType>('INFO');

  const [relatedUrl, setRelatedUrl] = useState('');

  const [loading, setLoading] = useState(false);

  const [showRoleOptions, setShowRoleOptions] = useState(false);
  const [showTypeOptions, setShowTypeOptions] = useState(false);

  // --------------------------------------------------
  // VALIDATION
  // --------------------------------------------------

  const validateForm = () => {
    if (!title.trim()) {
      showToast('Please enter a notification title.', 'error');
      return false;
    }

    if (!message.trim()) {
      showToast('Please enter a notification message.', 'error');
      return false;
    }

    if (recipientMode === 'INDIVIDUAL') {
      const id = Number(recipientId);

      if (!recipientId.trim() || !Number.isInteger(id) || id <= 0) {
        showToast('Enter a valid recipient user ID.', 'error');
        return false;
      }
    }

    if (
      relatedUrl.trim() &&
      (!relatedUrl.startsWith('/') ||
        relatedUrl.startsWith('//') ||
        relatedUrl.includes('://'))
    ) {
      showToast('Enter a valid internal application route.', 'error');
      return false;
    }

    return true;
  };

  // --------------------------------------------------
  // SEND NOTIFICATION
  // --------------------------------------------------

  const handleSend = async () => {
    if (loading || !validateForm()) return;

    const payload: NotificationPayload = {
      recipient_mode: recipientMode,
      title: title.trim(),
      message: message.trim(),
      notification_type: notificationType,
      related_url: relatedUrl.trim(),
    };

    if (recipientMode === 'INDIVIDUAL') {
      payload.recipient_id = Number(recipientId);
    } else {
      payload.recipient_role = recipientRole;
    }

    try {
      setLoading(true);

      const response = await sendNotification(payload);

      showToast(
        response.message ||
          `Notification sent to ${response.recipient_count} recipient(s).`,
        'success'
      );

      router.replace('/(admin)/notifications');
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to send notification.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // SELECTOR
  // --------------------------------------------------

  const renderOption = (
    label: string,
    selected: boolean,
    onPress: () => void,
    color?: string
  ) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.optionButton,
        selected && styles.optionButtonSelected,
      ]}
    >
      {color ? (
        <View
          style={[
            styles.colorDot,
            { backgroundColor: color },
          ]}
        />
      ) : null}

      <Text
        style={[
          styles.optionText,
          selected && styles.optionTextSelected,
        ]}
      >
        {label}
      </Text>

      {selected && (
        <Ionicons
          name="checkmark-circle"
          size={18}
          color={COLORS.blue}
        />
      )}
    </Pressable>
  );

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.pageContent}>

          {/* HEADER */}

          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Pressable
                onPress={() => router.back()}
                style={styles.backButton}
              >
                <Ionicons
                  name="arrow-back"
                  size={20}
                  color={COLORS.navy}
                />
              </Pressable>

              <View style={styles.headerText}>
                <Text style={styles.eyebrow}>
                  COMMUNICATION CENTER
                </Text>

                <Text style={styles.heading}>
                  Send Notification
                </Text>

                <Text style={styles.subtitle}>
                  Create and distribute workspace updates.
                </Text>
              </View>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons
                name="paper-plane-outline"
                size={25}
                color={COLORS.blue}
              />
            </View>
          </View>

          {/* RECIPIENT */}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name="people-outline"
                  size={19}
                  color={COLORS.blue}
                />
              </View>

              <View>
                <Text style={styles.sectionTitle}>
                  Recipients
                </Text>

                <Text style={styles.sectionDescription}>
                  Choose who should receive this notification.
                </Text>
              </View>
            </View>

            <Text style={styles.label}>
              Recipient type
            </Text>

            <View style={styles.modeContainer}>
              <Pressable
                onPress={() => setRecipientMode('INDIVIDUAL')}
                style={[
                  styles.modeButton,
                  recipientMode === 'INDIVIDUAL' &&
                    styles.modeButtonActive,
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={19}
                  color={
                    recipientMode === 'INDIVIDUAL'
                      ? COLORS.blue
                      : COLORS.muted
                  }
                />

                <Text
                  style={[
                    styles.modeText,
                    recipientMode === 'INDIVIDUAL' &&
                      styles.modeTextActive,
                  ]}
                >
                  Individual
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setRecipientMode('ROLE')}
                style={[
                  styles.modeButton,
                  recipientMode === 'ROLE' &&
                    styles.modeButtonActive,
                ]}
              >
                <Ionicons
                  name="people-outline"
                  size={19}
                  color={
                    recipientMode === 'ROLE'
                      ? COLORS.blue
                      : COLORS.muted
                  }
                />

                <Text
                  style={[
                    styles.modeText,
                    recipientMode === 'ROLE' &&
                      styles.modeTextActive,
                  ]}
                >
                  By Role
                </Text>
              </Pressable>
            </View>

            {recipientMode === 'INDIVIDUAL' ? (
              <>
                <Text style={styles.label}>
                  Recipient User ID *
                </Text>

                <TextInput
                  value={recipientId}
                  onChangeText={(value) =>
                    setRecipientId(value.replace(/[^0-9]/g, ''))
                  }
                  placeholder="Enter user ID"
                  placeholderTextColor="#A0AABC"
                  keyboardType="number-pad"
                  style={styles.input}
                />

                <Text style={styles.helperText}>
                  Enter the User ID of an active account.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.label}>
                  Select role *
                </Text>

                <Pressable
                  onPress={() => setShowRoleOptions(!showRoleOptions)}
                  style={styles.dropdown}
                >
                  <Text style={styles.dropdownText}>
                    {ROLES.find(
                      (role) => role.value === recipientRole
                    )?.label}
                  </Text>

                  <Ionicons
                    name={
                      showRoleOptions
                        ? 'chevron-up'
                        : 'chevron-down'
                    }
                    size={19}
                    color={COLORS.muted}
                  />
                </Pressable>

                {showRoleOptions && (
                  <View style={styles.dropdownOptions}>
                    {ROLES.map((role) =>
                      renderOption(
                        role.label,
                        recipientRole === role.value,
                        () => {
                          setRecipientRole(role.value);
                          setShowRoleOptions(false);
                        }
                      )
                    )}
                  </View>
                )}

                <Text style={styles.helperText}>
                  Notification will be sent to all active users
                  belonging to this role.
                </Text>
              </>
            )}
          </View>

          {/* MESSAGE DETAILS */}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name="document-text-outline"
                  size={19}
                  color={COLORS.blue}
                />
              </View>

              <View>
                <Text style={styles.sectionTitle}>
                  Notification details
                </Text>

                <Text style={styles.sectionDescription}>
                  Write the notification content.
                </Text>
              </View>
            </View>

            <Text style={styles.label}>
              Notification title *
            </Text>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Enter notification title"
              placeholderTextColor="#A0AABC"
              maxLength={200}
              style={styles.input}
            />

            <Text style={styles.characterCount}>
              {title.length}/200
            </Text>

            <Text style={styles.label}>
              Message *
            </Text>

            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Write your notification message..."
              placeholderTextColor="#A0AABC"
              multiline
              textAlignVertical="top"
              maxLength={5000}
              style={[styles.input, styles.messageInput]}
            />

            <Text style={styles.characterCount}>
              {message.length}/5000
            </Text>

            <Text style={styles.label}>
              Notification type *
            </Text>

            <Pressable
              onPress={() => setShowTypeOptions(!showTypeOptions)}
              style={styles.dropdown}
            >
              <View style={styles.selectedType}>
                <View
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: TYPES.find(
                        (type) => type.value === notificationType
                      )?.color,
                    },
                  ]}
                />

                <Text style={styles.dropdownText}>
                  {TYPES.find(
                    (type) => type.value === notificationType
                  )?.label}
                </Text>
              </View>

              <Ionicons
                name={
                  showTypeOptions
                    ? 'chevron-up'
                    : 'chevron-down'
                }
                size={19}
                color={COLORS.muted}
              />
            </Pressable>

            {showTypeOptions && (
              <View style={styles.dropdownOptions}>
                {TYPES.map((type) =>
                  renderOption(
                    type.label,
                    notificationType === type.value,
                    () => {
                      setNotificationType(type.value);
                      setShowTypeOptions(false);
                    },
                    type.color
                  )
                )}
              </View>
            )}

            <Text style={styles.label}>
              Related application route
            </Text>

            <TextInput
              value={relatedUrl}
              onChangeText={setRelatedUrl}
              placeholder="/(employee)/tasks/12"
              placeholderTextColor="#A0AABC"
              autoCapitalize="none"
              style={styles.input}
            />

            <Text style={styles.helperText}>
              Optional. Enter an internal application route to open
              when the recipient taps the notification.
            </Text>
          </View>

          {/* PREVIEW */}

          <View style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <Ionicons
                name="eye-outline"
                size={19}
                color={COLORS.blue}
              />

              <Text style={styles.previewHeading}>
                Notification preview
              </Text>
            </View>

            <View style={styles.previewContent}>
              <View style={styles.previewIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={21}
                  color={COLORS.blue}
                />
              </View>

              <View style={styles.previewText}>
                <Text style={styles.previewTitle}>
                  {title.trim() || 'Notification title'}
                </Text>

                <Text style={styles.previewMessage}>
                  {message.trim() ||
                    'Your notification message will appear here.'}
                </Text>

                <Text style={styles.previewTime}>
                  Just now
                </Text>
              </View>
            </View>
          </View>

          {/* ACTIONS */}

          <View style={styles.actions}>
            <Pressable
              disabled={loading}
              onPress={() => router.back()}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              disabled={loading}
              onPress={handleSend}
              style={[
                styles.sendButton,
                loading && styles.disabledButton,
              ]}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <>
                  <Ionicons
                    name="paper-plane-outline"
                    size={17}
                    color="#FFFFFF"
                  />

                  <Text style={styles.sendButtonText}>
                    Send Notification
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          <View style={styles.bottomSpace} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: 0,
    backgroundColor: COLORS.background,
  },

  scroll: {
    flex: 1,
    minHeight: 0,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 35,
  },

  pageContent: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 25,
  },

  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    gap: 14,
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
    minWidth: 0,
  },

  eyebrow: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
  },

  heading: {
    color: COLORS.navy,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 5,
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  headerIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    backgroundColor: '#EAF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // CARDS

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    marginBottom: 18,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 23,
  },

  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EDF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '800',
  },

  sectionDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },

  // INPUTS

  label: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 18,
  },

  input: {
    width: '100%',
    minHeight: 47,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFE',
    paddingHorizontal: 14,
    color: COLORS.navy,
    fontSize: 13,
    outlineStyle: 'none',
  } as any,

  messageInput: {
    height: 125,
    paddingTop: 13,
    paddingBottom: 13,
  },

  characterCount: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: 'right',
    marginTop: 6,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
  },

  // RECIPIENT MODE

  modeContainer: {
    flexDirection: 'row',
    gap: 10,
  },

  modeButton: {
    flex: 1,
    minHeight: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: '#FBFCFE',
  },

  modeButtonActive: {
    backgroundColor: '#EDF3FF',
    borderColor: COLORS.blue,
  },

  modeText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },

  modeTextActive: {
    color: COLORS.blue,
  },

  // DROPDOWNS

  dropdown: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: '#FBFCFE',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  dropdownText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '600',
  },

  selectedType: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  dropdownOptions: {
    marginTop: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: COLORS.white,
  },

  optionButton: {
    minHeight: 45,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F6',
  },

  optionButtonSelected: {
    backgroundColor: '#F2F6FF',
  },

  optionText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  optionTextSelected: {
    color: COLORS.blue,
  },

  colorDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },

  // PREVIEW

  previewCard: {
    backgroundColor: '#EDF3FF',
    borderRadius: 17,
    padding: 19,
    marginBottom: 19,
    borderWidth: 1,
    borderColor: '#DCE7FF',
  },

  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 16,
  },

  previewHeading: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  previewContent: {
    backgroundColor: COLORS.white,
    borderRadius: 13,
    padding: 15,
    flexDirection: 'row',
    gap: 12,
  },

  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EDF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewText: {
    flex: 1,
    minWidth: 0,
  },

  previewTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  previewMessage: {
    color: '#66758B',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 6,
  },

  previewTime: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 8,
  },

  // ACTIONS

  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },

  cancelButton: {
    minHeight: 47,
    minWidth: 100,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },

  cancelText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },

  sendButton: {
    minHeight: 47,
    minWidth: 180,
    borderRadius: 11,
    backgroundColor: COLORS.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 18,
  },

  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.6,
  },

  bottomSpace: {
    height: 30,
  },
});