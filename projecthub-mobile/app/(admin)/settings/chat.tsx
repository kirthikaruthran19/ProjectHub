import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';

import {
  getChatSettings,
  updateChatSettings,
} from '../../../services/systemSettingsService';

import { ChatSettings } from '../../../types/systemSettings';
import { useToast } from '../../../components/ToastProvider';

type ChatForm = {
  chat_enabled: boolean;
  allow_individual_chat: boolean;
  allow_group_chat: boolean;
  allow_file_sharing: boolean;
  allow_image_sharing: boolean;
  allow_group_creation: boolean;
  allow_message_edit: boolean;
  allow_message_delete: boolean;
  max_group_members: number;
  max_file_size_mb: number;
};

const INITIAL_FORM: ChatForm = {
  chat_enabled: true,
  allow_individual_chat: true,
  allow_group_chat: true,
  allow_file_sharing: true,
  allow_image_sharing: true,
  allow_group_creation: true,
  allow_message_edit: true,
  allow_message_delete: true,
  max_group_members: 100,
  max_file_size_mb: 10,
};

interface ToggleRowProps {
  title: string;
  description: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}

export default function ChatSettingsScreen() {
  const { showToast } = useToast();

  const [form, setForm] = useState<ChatForm>(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getChatSettings();
      const data: ChatSettings = response.data;

      setForm({
        chat_enabled: data.chat_enabled,
        allow_individual_chat: data.allow_individual_chat,
        allow_group_chat: data.allow_group_chat,
        allow_file_sharing: data.allow_file_sharing,
        allow_image_sharing: data.allow_image_sharing,
        allow_group_creation: data.allow_group_creation,
        allow_message_edit: data.allow_message_edit,
        allow_message_delete: data.allow_message_delete,
        max_group_members: data.max_group_members,
        max_file_size_mb: data.max_file_size_mb,
      });
    } catch {
      showToast('Unable to load chat settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const updateField = <K extends keyof ChatForm>(
    field: K,
    value: ChatForm[K]
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (
      !Number.isInteger(form.max_group_members) ||
      form.max_group_members < 2 ||
      form.max_group_members > 500
    ) {
      showToast(
        'Group members must be between 2 and 500.',
        'error'
      );
      return false;
    }

    if (
      !Number.isInteger(form.max_file_size_mb) ||
      form.max_file_size_mb < 1 ||
      form.max_file_size_mb > 100
    ) {
      showToast(
        'File size must be between 1 MB and 100 MB.',
        'error'
      );
      return false;
    }

    if (
      form.chat_enabled &&
      !form.allow_individual_chat &&
      !form.allow_group_chat
    ) {
      showToast(
        'Enable at least one chat type.',
        'error'
      );
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);

      await updateChatSettings(form);

      showToast(
        'Chat settings updated successfully.',
        'success'
      );

      await loadSettings();
    } catch {
      showToast(
        'Unable to update chat settings.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const renderToggle = ({
    title,
    description,
    value,
    disabled = false,
    onValueChange,
  }: ToggleRowProps) => (
    <View style={styles.toggleRow}>
      <View style={styles.toggleInfo}>
        <Text
          style={[
            styles.settingTitle,
            disabled && styles.disabledText,
          ]}
        >
          {title}
        </Text>

        <Text style={styles.settingDescription}>
          {description}
        </Text>
      </View>

      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{
          false: '#D7DFEA',
          true: '#A9C4FF',
        }}
        thumbColor={value ? '#356AE6' : '#FFFFFF'}
      />
    </View>
  );

  const renderNumberInput = (
    title: string,
    description: string,
    field: 'max_group_members' | 'max_file_size_mb',
    suffix: string,
    minimum: number,
    maximum: number
  ) => (
    <View style={styles.numberRow}>
      <View style={styles.numberInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>
          {description}
        </Text>
      </View>

      <View style={styles.numberControl}>
        <TouchableOpacity
          style={styles.stepButton}
          onPress={() =>
            updateField(
              field,
              Math.max(minimum, form[field] - 1)
            )
          }
        >
          <Ionicons
            name="remove"
            size={17}
            color="#356AE6"
          />
        </TouchableOpacity>

        <TextInput
          style={styles.numberInput}
          value={String(form[field])}
          keyboardType="number-pad"
          selectTextOnFocus
          onChangeText={value => {
            if (value === '') {
              updateField(field, 0);
              return;
            }

            if (/^\d+$/.test(value)) {
              updateField(field, Number(value));
            }
          }}
        />

        <TouchableOpacity
          style={styles.stepButton}
          onPress={() =>
            updateField(
              field,
              Math.min(maximum, form[field] + 1)
            )
          }
        >
          <Ionicons
            name="add"
            size={17}
            color="#356AE6"
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.unitText}>{suffix}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#356AE6"
        />

        <Text style={styles.loadingText}>
          Loading chat settings...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View style={styles.pageHeader}>
          <View style={styles.headerIcon}>
            <Ionicons
              name="chatbubbles-outline"
              size={24}
              color="#8B5CE5"
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>
              Chat Settings
            </Text>

            <Text style={styles.pageSubtitle}>
              Configure workspace communication and messaging permissions.
            </Text>
          </View>
        </View>

        {/* CHAT MASTER CONTROL */}

        <View
          style={[
            styles.masterCard,
            !form.chat_enabled && styles.masterCardDisabled,
          ]}
        >
          <View style={styles.masterTop}>
            <View style={styles.masterIcon}>
              <Ionicons
                name="chatbubbles"
                size={25}
                color="#FFFFFF"
              />
            </View>

            <View style={styles.masterInfo}>
              <Text style={styles.masterTitle}>
                Workspace Chat
              </Text>

              <Text style={styles.masterDescription}>
                Control messaging availability across ProjectHub.
              </Text>
            </View>
          </View>

          <View style={styles.masterDivider} />

          <View style={styles.masterBottom}>
            <View>
              <Text style={styles.masterStatusLabel}>
                CURRENT STATUS
              </Text>

              <Text style={styles.masterStatus}>
                {form.chat_enabled ? 'Chat Enabled' : 'Chat Disabled'}
              </Text>
            </View>

            <Switch
              value={form.chat_enabled}
              onValueChange={value =>
                updateField('chat_enabled', value)
              }
              trackColor={{
                false: 'rgba(255,255,255,0.3)',
                true: '#A9C4FF',
              }}
              thumbColor={
                form.chat_enabled ? '#FFFFFF' : '#D8E0EE'
              }
            />
          </View>
        </View>

        {!form.chat_enabled && (
          <View style={styles.warningBox}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#B7791F"
            />

            <Text style={styles.warningText}>
              Chat is disabled. Messaging options below will not
              be available until you enable workspace chat.
            </Text>
          </View>
        )}

        {/* MESSAGING TYPES */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="people-outline"
                size={19}
                color="#356AE6"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Messaging Types
              </Text>

              <Text style={styles.sectionDescription}>
                Choose the communication methods available.
              </Text>
            </View>
          </View>

          {renderToggle({
            title: 'Individual Chat',
            description: 'Allow one-to-one conversations.',
            value: form.allow_individual_chat,
            disabled: !form.chat_enabled,
            onValueChange: value =>
              updateField('allow_individual_chat', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Group Chat',
            description: 'Allow conversations with multiple members.',
            value: form.allow_group_chat,
            disabled: !form.chat_enabled,
            onValueChange: value =>
              updateField('allow_group_chat', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Group Creation',
            description: 'Allow authorized users to create groups.',
            value: form.allow_group_creation,
            disabled: !form.chat_enabled || !form.allow_group_chat,
            onValueChange: value =>
              updateField('allow_group_creation', value),
          })}
        </View>

        {/* SHARING PERMISSIONS */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, styles.sharingIcon]}>
              <Ionicons
                name="attach-outline"
                size={19}
                color="#159B78"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Sharing Permissions
              </Text>

              <Text style={styles.sectionDescription}>
                Control files and media shared in conversations.
              </Text>
            </View>
          </View>

          {renderToggle({
            title: 'File Sharing',
            description: 'Allow document and file attachments.',
            value: form.allow_file_sharing,
            disabled: !form.chat_enabled,
            onValueChange: value =>
              updateField('allow_file_sharing', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Image Sharing',
            description: 'Allow image attachments in messages.',
            value: form.allow_image_sharing,
            disabled: !form.chat_enabled,
            onValueChange: value =>
              updateField('allow_image_sharing', value),
          })}
        </View>

        {/* MESSAGE MANAGEMENT */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, styles.messageIcon]}>
              <Ionicons
                name="create-outline"
                size={19}
                color="#8B5CE5"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Message Management
              </Text>

              <Text style={styles.sectionDescription}>
                Configure message editing and deletion permissions.
              </Text>
            </View>
          </View>

          {renderToggle({
            title: 'Edit Messages',
            description: 'Allow users to edit their sent messages.',
            value: form.allow_message_edit,
            disabled: !form.chat_enabled,
            onValueChange: value =>
              updateField('allow_message_edit', value),
          })}

          <View style={styles.divider} />

          {renderToggle({
            title: 'Delete Messages',
            description: 'Allow users to delete their sent messages.',
            value: form.allow_message_delete,
            disabled: !form.chat_enabled,
            onValueChange: value =>
              updateField('allow_message_delete', value),
          })}
        </View>

        {/* LIMITS */}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, styles.limitsIcon]}>
              <Ionicons
                name="options-outline"
                size={19}
                color="#D97706"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Usage Limits
              </Text>

              <Text style={styles.sectionDescription}>
                Set group and attachment limits.
              </Text>
            </View>
          </View>

          {renderNumberInput(
            'Maximum Group Members',
            'Maximum members allowed in one group.',
            'max_group_members',
            'members',
            2,
            500
          )}

          <View style={styles.divider} />

          {renderNumberInput(
            'Maximum File Size',
            'Maximum allowed attachment size.',
            'max_file_size_mb',
            'MB',
            1,
            100
          )}
        </View>

        {/* SAVE */}

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name="save-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.saveButtonText}>
                Save Chat Settings
              </Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.bottomNote}>
          <Ionicons
            name="shield-checkmark-outline"
            size={15}
            color="#8794A8"
          />

          <Text style={styles.bottomNoteText}>
            Changes are recorded in Settings Activity History.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FE',
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 45,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FE',
  },

  loadingText: {
    marginTop: 12,
    color: '#718096',
    fontSize: 13,
  },

  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  headerIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#F1EAFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  pageTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#172B4D',
  },

  pageSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: '#8290A5',
    marginTop: 4,
  },

  masterCard: {
    backgroundColor: '#244E9B',
    borderRadius: 19,
    padding: 19,
    marginBottom: 17,
    shadowColor: '#244E9B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },

  masterCardDisabled: {
    backgroundColor: '#64748B',
  },

  masterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  masterIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  masterInfo: {
    flex: 1,
  },

  masterTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  masterDescription: {
    color: '#DCE8FF',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },

  masterDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginVertical: 17,
  },

  masterBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  masterStatusLabel: {
    color: '#C7D9FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  masterStatus: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 5,
  },

  warningBox: {
    backgroundColor: '#FFF8E9',
    borderRadius: 11,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 17,
  },

  warningText: {
    flex: 1,
    color: '#986B23',
    fontSize: 11,
    lineHeight: 17,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#EAF0F8',
    shadowColor: '#183153',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 2,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 13,
  },

  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EAF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  sharingIcon: {
    backgroundColor: '#E7F8F2',
  },

  messageIcon: {
    backgroundColor: '#F1EAFF',
  },

  limitsIcon: {
    backgroundColor: '#FFF4E5',
  },

  sectionTitle: {
    color: '#1D3557',
    fontSize: 15,
    fontWeight: '800',
  },

  sectionDescription: {
    color: '#8A97AA',
    fontSize: 11,
    marginTop: 4,
  },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },

  toggleInfo: {
    flex: 1,
  },

  settingTitle: {
    color: '#304563',
    fontSize: 12,
    fontWeight: '700',
  },

  settingDescription: {
    color: '#8A97AA',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },

  disabledText: {
    color: '#AAB4C3',
  },

  divider: {
    height: 1,
    backgroundColor: '#EDF1F7',
  },

  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 8,
  },

  numberInfo: {
    flex: 1,
  },

  numberControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F7FC',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E3EAF4',
  },

  stepButton: {
    width: 29,
    height: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },

  numberInput: {
    width: 42,
    height: 35,
    color: '#243B5C',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    padding: 0,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E3EAF4',
  },

  unitText: {
    minWidth: 48,
    color: '#8794A8',
    fontSize: 10,
  },

  saveButton: {
    height: 52,
    backgroundColor: '#356AE6',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 5,
    shadowColor: '#356AE6',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.17,
    shadowRadius: 8,
    elevation: 4,
  },

  saveButtonDisabled: {
    opacity: 0.65,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  bottomNote: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 18,
  },

  bottomNoteText: {
    color: '#8794A8',
    fontSize: 10,
    textAlign: 'center',
  },
});