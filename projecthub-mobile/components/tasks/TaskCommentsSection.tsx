import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  addTaskComment,
  deleteTaskComment,
  getTaskComments,
  updateTaskComment,
} from '../../services/taskCollaborationService';

import type { TaskComment } from '../../types/task';

import { useToast } from '../ToastProvider';

interface TaskCommentsSectionProps {
  taskId: number;
}

interface ConfirmDialogState {
  visible: boolean;
  commentId: number | null;
}

export default function TaskCommentsSection({
  taskId,
}: TaskCommentsSectionProps) {
  const { showToast } = useToast();

  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentText, setCommentText] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState<number | null>(
    null
  );

  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState>({
      visible: false,
      commentId: null,
    });

  const loadComments = useCallback(async () => {
  try {
    setLoading(true);

    const response: unknown = await getTaskComments(taskId);

    let commentList: TaskComment[] = [];

    if (Array.isArray(response)) {
      commentList = response as TaskComment[];
    } else if (
      response !== null &&
      typeof response === 'object' &&
      'results' in response
    ) {
      const results = (response as { results?: unknown }).results;

      if (Array.isArray(results)) {
        commentList = results as TaskComment[];
      }
    }

    setComments(commentList);
  } catch (error) {
    console.error('Load task comments error:', error);
    showToast('Unable to load task comments.', 'error');
  } finally {
    setLoading(false);
  }
}, [taskId, showToast]);
  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleSubmit = async () => {
    const trimmedComment = commentText.trim();

    if (!trimmedComment) {
      showToast('Please enter a comment.', 'error');
      return;
    }

    if (submitting) return;

    try {
      setSubmitting(true);

      if (editingCommentId !== null) {
        await updateTaskComment(
          taskId,
          editingCommentId,
          { comment: trimmedComment }
        );

        showToast('Comment updated successfully.', 'success');
      } else {
        await addTaskComment(taskId, {
          comment: trimmedComment,
        });

        showToast('Comment added successfully.', 'success');
      }

      setCommentText('');
      setEditingCommentId(null);

      await loadComments();
    } catch (error) {
      console.error('Save task comment error:', error);
      showToast('Unable to save comment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item: TaskComment) => {
    setEditingCommentId(item.id);
    setCommentText(item.comment);
  };

  const cancelEdit = () => {
    setEditingCommentId(null);
    setCommentText('');
  };

  const openDeleteDialog = (commentId: number) => {
    setConfirmDialog({
      visible: true,
      commentId,
    });
  };

  const closeDeleteDialog = () => {
    setConfirmDialog({
      visible: false,
      commentId: null,
    });
  };

  const handleDelete = async () => {
    const commentId = confirmDialog.commentId;

    if (commentId === null) return;

    try {
      await deleteTaskComment(taskId, commentId);

      setComments((previous) =>
        previous.filter((item) => item.id !== commentId)
      );

      if (editingCommentId === commentId) {
        cancelEdit();
      }

      showToast('Comment deleted successfully.', 'success');
    } catch (error) {
      console.error('Delete task comment error:', error);
      showToast('Unable to delete comment.', 'error');
    } finally {
      closeDeleteDialog();
    }
  };

  const formatDate = (dateValue: string) => {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleString();
  };

  const renderComment = ({ item }: { item: TaskComment }) => {
    return (
      <View style={styles.commentCard}>
        <View style={styles.commentHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(item.user_name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.authorContainer}>
            <Text style={styles.authorName}>
              {item.user_name || 'Unknown User'}
            </Text>

            <Text style={styles.commentDate}>
              {formatDate(item.created_at)}
            </Text>
          </View>
        </View>

        <Text style={styles.commentContent}>
          {item.comment}
        </Text>

        <View style={styles.commentActions}>
          <Pressable
            style={styles.editButton}
            onPress={() => handleEdit(item)}
          >
            <Text style={styles.editButtonText}>Edit</Text>
          </Pressable>

          <Pressable
            style={styles.deleteButton}
            onPress={() => openDeleteDialog(item.id)}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Comments</Text>

          <Text style={styles.sectionSubtitle}>
            Discuss updates and share task-related information.
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{comments.length}</Text>
        </View>
      </View>

      {/* Comment Input */}
      <View style={styles.inputCard}>
        <Text style={styles.inputLabel}>
          {editingCommentId !== null
            ? 'Edit comment'
            : 'Write a comment'}
        </Text>

        <TextInput
          value={commentText}
          onChangeText={setCommentText}
          placeholder="Share your thoughts about this task..."
          placeholderTextColor="#94A3B8"
          multiline
          textAlignVertical="top"
          editable={!submitting}
          style={styles.textInput}
        />

        <View style={styles.inputActions}>
          {editingCommentId !== null && (
            <Pressable
              style={styles.cancelButton}
              onPress={cancelEdit}
              disabled={submitting}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          )}

          <Pressable
            style={[
              styles.submitButton,
              submitting && styles.disabledButton,
            ]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>
                {editingCommentId !== null
                  ? 'Update Comment'
                  : 'Post Comment'}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Comments List */}
      <View style={styles.listContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>
              Loading comments...
            </Text>
          </View>
        ) : comments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              No comments yet
            </Text>

            <Text style={styles.emptySubtitle}>
              Start the discussion by adding the first comment.
            </Text>
          </View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderComment}
            scrollEnabled={false}
            ItemSeparatorComponent={() => (
              <View style={styles.separator} />
            )}
          />
        )}
      </View>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={confirmDialog.visible}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteDialog}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Delete Comment?
            </Text>

            <Text style={styles.modalDescription}>
              Are you sure you want to delete this comment? This action
              cannot be undone.
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={closeDeleteDialog}
              >
                <Text style={styles.modalCancelText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={styles.modalDeleteButton}
                onPress={handleDelete}
              >
                <Text style={styles.modalDeleteText}>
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
      ? { boxShadow: '0px 4px 16px rgba(15, 23, 42, 0.04)' } as any
      : {
          elevation: 2,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
        }),
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#14213D',
  },

  sectionSubtitle: {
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
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '700',
  },

  inputCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
  },

  inputLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },

  textInput: {
    minHeight: 100,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#14213D',
    outlineStyle: 'none' as any,
  },

  inputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
    gap: 10,
  },

  submitButton: {
    backgroundColor: '#2563EB',
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.6,
  },

  cancelButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },

  listContainer: {
    marginTop: 18,
  },

  commentCard: {
    paddingVertical: 15,
  },

  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D4ED8',
  },

  authorContainer: {
    marginLeft: 11,
    flex: 1,
  },

  authorName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },

  commentDate: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  commentContent: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    marginTop: 13,
  },

  commentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
    gap: 16,
  },

  editButton: {
    paddingVertical: 5,
    paddingHorizontal: 8,
  },

  editButtonText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
  },

  deleteButton: {
    paddingVertical: 5,
    paddingHorizontal: 8,
  },

  deleteButtonText: {
    color: '#DC2626',
    fontSize: 12,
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
    alignItems: 'center',
    paddingVertical: 25,
  },

  emptyTitle: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
  },

  emptySubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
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
    color: '#14213D',
    fontSize: 18,
    fontWeight: '700',
  },

  modalDescription: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 24,
    gap: 10,
  },

  modalCancelButton: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },

  modalCancelText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },

  modalDeleteButton: {
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#DC2626',
  },

  modalDeleteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});