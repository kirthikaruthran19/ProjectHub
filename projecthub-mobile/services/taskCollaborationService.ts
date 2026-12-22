import { apiRequest } from './api';

import type {
  TaskComment,
  TaskCommentPayload,
  TaskAttachment,
} from '../types/task';

// ======================================================
// API BASE URL
// ======================================================

const getTaskUrl = (taskId: number) => `/tasks/${taskId}`;


// ======================================================
// RESPONSE NORMALIZER
// ======================================================

function getResults<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (
    response &&
    typeof response === 'object' &&
    'results' in response &&
    Array.isArray((response as { results: unknown }).results)
  ) {
    return (response as { results: T[] }).results;
  }

  return [];
}


// ======================================================
// TASK COMMENTS
// ======================================================

// GET: Fetch task comments

export async function getTaskComments(
  taskId: number
): Promise<TaskComment[]> {
  const response = await apiRequest<unknown>(
    `${getTaskUrl(taskId)}/comments/`,
    'GET'
  );

  return getResults<TaskComment>(response);
}


// POST: Add a new comment

export async function addTaskComment(
  taskId: number,
  payload: TaskCommentPayload
): Promise<TaskComment> {
  return apiRequest<TaskComment>(
    `${getTaskUrl(taskId)}/comments/`,
    'POST',
    payload
  );
}


// PATCH: Update an existing comment

export async function updateTaskComment(
  taskId: number,
  commentId: number,
  payload: TaskCommentPayload
): Promise<TaskComment> {
  return apiRequest<TaskComment>(
    `${getTaskUrl(taskId)}/comments/${commentId}/`,
    'PATCH',
    payload
  );
}


// DELETE: Delete a comment

export async function deleteTaskComment(
  taskId: number,
  commentId: number
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `${getTaskUrl(taskId)}/comments/${commentId}/`,
    'DELETE'
  );
}


// ======================================================
// TASK ATTACHMENTS
// ======================================================

// GET: Fetch task attachments

export async function getTaskAttachments(
  taskId: number
): Promise<TaskAttachment[]> {
  const response = await apiRequest<unknown>(
    `${getTaskUrl(taskId)}/attachments/`,
    'GET'
  );

  return getResults<TaskAttachment>(response);
}


// POST: Upload attachment

export async function uploadTaskAttachment(
  taskId: number,
  file: File | {
    uri: string;
    name: string;
    type: string;
  }
): Promise<TaskAttachment> {
  const formData = new FormData();

  if (typeof File !== 'undefined' && file instanceof File) {
    formData.append('file', file);
  } else {
    const nativeFile = file as {
      uri: string;
      name: string;
      type: string;
    };

    formData.append(
      'file',
      {
        uri: nativeFile.uri,
        name: nativeFile.name,
        type: nativeFile.type,
      } as unknown as Blob
    );
  }

  return apiRequest<TaskAttachment>(
    `${getTaskUrl(taskId)}/attachments/`,
    'POST',
    formData
  );
}


// DELETE: Delete attachment

export async function deleteTaskAttachment(
  taskId: number,
  attachmentId: number
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `${getTaskUrl(taskId)}/attachments/${attachmentId}/`,
    'DELETE'
  );
}