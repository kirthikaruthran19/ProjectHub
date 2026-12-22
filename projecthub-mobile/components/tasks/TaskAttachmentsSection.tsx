import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as DocumentPicker from 'expo-document-picker';

import {
  deleteTaskAttachment,
  getTaskAttachments,
  uploadTaskAttachment,
} from '../../services/taskCollaborationService';

import type { TaskAttachment } from '../../types/task';

import { useToast } from '../ToastProvider';

interface TaskAttachmentsSectionProps {
  taskId: number;
}

export default function TaskAttachmentsSection({
  taskId,
}: TaskAttachmentsSectionProps) {
  const { showToast } = useToast();

  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [selectedAttachment, setSelectedAttachment] =
    useState<TaskAttachment | null>(null);

  const loadAttachments = useCallback(async () => {
    try {
      setLoading(true);

      const response: unknown = await getTaskAttachments(taskId);

      let attachmentList: TaskAttachment[] = [];

      if (Array.isArray(response)) {
        attachmentList = response as TaskAttachment[];
      } else if (
        response !== null &&
        typeof response === 'object' &&
        'results' in response
      ) {
        const results = (response as { results?: unknown }).results;

        if (Array.isArray(results)) {
          attachmentList = results as TaskAttachment[];
        }
      }

      setAttachments(attachmentList);
    } catch (error) {
      console.error('Load attachments error:', error);
      showToast('Unable to load attachments.', 'error');
    } finally {
      setLoading(false);
    }
  }, [taskId, showToast]);

  useEffect(() => {
    loadAttachments();
  }, [loadAttachments]);

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes <= 0) return 'Unknown size';

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileExtension = (filename: string) => {
    const parts = filename.split('.');
    return parts.length > 1 ? parts.pop()?.toUpperCase() ?? 'FILE' : 'FILE';
  };

  const getFileColor = (extension: string) => {
    switch (extension.toLowerCase()) {
      case 'pdf':
        return '#DC2626';

      case 'doc':
      case 'docx':
        return '#2563EB';

      case 'xls':
      case 'xlsx':
      case 'csv':
        return '#15803D';

      case 'png':
      case 'jpg':
      case 'jpeg':
        return '#7C3AED';

      case 'zip':
        return '#D97706';

      default:
        return '#475569';
    }
  };

  const handleUpload = async () => {
    if (uploading) return;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'text/csv',
          'text/plain',
          'image/png',
          'image/jpeg',
          'application/zip',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      if (asset.size && asset.size > 10 * 1024 * 1024) {
        showToast('File size must not exceed 10 MB.', 'error');
        return;
      }

      setUploading(true);

      const fileToUpload =
        Platform.OS === 'web' && asset.file
          ? asset.file
          : {
              uri: asset.uri,
              name: asset.name,
              type: asset.mimeType || 'application/octet-stream',
            };

      await uploadTaskAttachment(taskId, fileToUpload);

      showToast('Attachment uploaded successfully.', 'success');

      await loadAttachments();
    } catch (error) {
      console.error('Upload attachment error:', error);
      showToast('Unable to upload attachment.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const openAttachment = async (item: TaskAttachment) => {
    try {
      if (!item.file_url) {
        showToast('Attachment URL is unavailable.', 'error');
        return;
      }

      await Linking.openURL(item.file_url);
    } catch (error) {
      console.error('Open attachment error:', error);
      showToast('Unable to open attachment.', 'error');
    }
  };

  const confirmDelete = (item: TaskAttachment) => {
    setSelectedAttachment(item);
    setDeleteModalVisible(true);
  };

  const handleDelete = async () => {
    if (!selectedAttachment) return;

    try {
      await deleteTaskAttachment(taskId, selectedAttachment.id);

      setAttachments((previous) =>
        previous.filter(
          (item) => item.id !== selectedAttachment.id
        )
      );

      showToast('Attachment deleted successfully.', 'success');
    } catch (error) {
      console.error('Delete attachment error:', error);
      showToast('Unable to delete attachment.', 'error');
    } finally {
      setDeleteModalVisible(false);
      setSelectedAttachment(null);
    }
  };

  const renderAttachment = ({
    item,
  }: {
    item: TaskAttachment;
  }) => {
    const extension = getFileExtension(item.original_filename);

    return (
      <View style={styles.attachmentCard}>
        <View
          style={[
            styles.fileBadge,
            { backgroundColor: `${getFileColor(extension)}15` },
          ]}
        >
          <Text
            style={[
              styles.fileBadgeText,
              { color: getFileColor(extension) },
            ]}
          >
            {extension}
          </Text>
        </View>

        <View style={styles.fileInformation}>
          <Text
            style={styles.fileName}
            numberOfLines={2}
          >
            {item.original_filename}
          </Text>

          <Text style={styles.fileMetadata}>
            {formatFileSize(item.file_size)}
            {'  ·  '}
            {item.uploaded_by_name || 'Unknown user'}
          </Text>

          <Text style={styles.uploadDate}>
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.fileActions}>
          <Pressable
            style={styles.openButton}
            onPress={() => openAttachment(item)}
          >
            <Text style={styles.openButtonText}>Open</Text>
          </Pressable>

          <Pressable
            style={styles.deleteButton}
            onPress={() => confirmDelete(item)}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerInformation}>
          <Text style={styles.title}>Attachments</Text>

          <Text style={styles.subtitle}>
            Upload and manage task-related documents.
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {attachments.length}
          </Text>
        </View>
      </View>

      {/* Upload Area */}
      <View style={styles.uploadContainer}>
        <Text style={styles.uploadTitle}>
          Add task documents
        </Text>

        <Text style={styles.uploadDescription}>
          PDF, Word, Excel, CSV, TXT, JPG, PNG and ZIP.
          Maximum file size: 10 MB.
        </Text>

        <Pressable
          style={[
            styles.uploadButton,
            uploading && styles.disabledButton,
          ]}
          onPress={handleUpload}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.uploadButtonText}>
              + Upload Attachment
            </Text>
          )}
        </Pressable>
      </View>

      {/* Attachment List */}
      <View style={styles.listContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563EB" />

            <Text style={styles.loadingText}>
              Loading attachments...
            </Text>
          </View>
        ) : attachments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              No attachments yet
            </Text>

            <Text style={styles.emptyDescription}>
              Uploaded documents will appear here.
            </Text>
          </View>
        ) : (
          <FlatList
            data={attachments}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderAttachment}
            scrollEnabled={false}
            ItemSeparatorComponent={() => (
              <View style={styles.separator} />
            )}
          />
        )}
      </View>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Delete Attachment?
            </Text>

            <Text style={styles.modalDescription}>
              Are you sure you want to delete
              {' '}
              {selectedAttachment?.original_filename}?
              This action cannot be undone.
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={styles.confirmDeleteButton}
                onPress={handleDelete}
              >
                <Text style={styles.confirmDeleteText}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E8EEF6',
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0px 4px 16px rgba(15, 23, 42, 0.04)',
        } as any
      : {
          elevation: 2,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
        }),
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },

  headerInformation: {
    flex: 1,
  },

  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#14213D',
  },

  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  countBadge: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  countText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },

  uploadContainer: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },

  uploadTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },

  uploadDescription: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },

  uploadButton: {
    minHeight: 42,
    paddingHorizontal: 20,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    minWidth: 175,
  },

  uploadButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.6,
  },

  listContainer: {
    marginTop: 18,
  },

  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },

  fileBadge: {
    width: 48,
    height: 48,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fileBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },

  fileInformation: {
    flex: 1,
    minWidth: 0,
  },

  fileName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },

  fileMetadata: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
  },

  uploadDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },

  fileActions: {
    alignItems: 'flex-end',
    gap: 8,
  },

  openButton: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
  },

  openButtonText: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '700',
  },

  deleteButton: {
    paddingVertical: 5,
    paddingHorizontal: 10,
  },

  deleteButtonText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '700',
  },

  separator: {
    height: 1,
    backgroundColor: '#EDF2F7',
  },

  loadingContainer: {
    paddingVertical: 28,
    alignItems: 'center',
  },

  loadingText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 10,
  },

  emptyContainer: {
    paddingVertical: 25,
    alignItems: 'center',
  },

  emptyTitle: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
  },

  emptyDescription: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 6,
  },

  modalBackdrop: {
    flex: 1,
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.50)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 22,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#14213D',
  },

  modalDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: '#64748B',
    marginTop: 10,
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 24,
    gap: 10,
  },

  cancelButton: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },

  cancelButtonText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },

  confirmDeleteButton: {
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#DC2626',
  },

  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});