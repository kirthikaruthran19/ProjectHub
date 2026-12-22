import { apiRequest } from './api';

import type {
  Submission,
  SubmissionPayload,
  SubmissionReviewPayload,
  SubmissionActivityResponse,
  SubmissionListResponse,
  SubmissionAttachment,
} from '../types/submission';

// ======================================================
// LIST SUBMISSIONS
// ======================================================

export const getSubmissions = (
  search = '',
  statusFilter = '',
  projectId?: number,
  page = 1
) => {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.append('search', search.trim());
  }

  if (statusFilter) {
    params.append('status', statusFilter);
  }

  if (projectId) {
    params.append('project', String(projectId));
  }

  params.append('page', String(page));

  return apiRequest<SubmissionListResponse>(
    `/submissions/?${params.toString()}`,
    'GET',
    undefined,
    true
  );
};

// ======================================================
// GET SUBMISSION DETAILS
// ======================================================

export const getSubmissionById = (id: number) => {
  return apiRequest<Submission>(
    `/submissions/${id}/`,
    'GET',
    undefined,
    true
  );
};

// ======================================================
// CREATE SUBMISSION
// ======================================================

export const createSubmission = (
  payload: SubmissionPayload
) => {
  return apiRequest<Submission>(
    '/submissions/',
    'POST',
    payload,
    true
  );
};

// ======================================================
// UPDATE SUBMISSION
// ======================================================

export const updateSubmission = (
  id: number,
  payload: Partial<SubmissionPayload>
) => {
  return apiRequest<Submission>(
    `/submissions/${id}/`,
    'PATCH',
    payload,
    true
  );
};

// ======================================================
// DELETE DRAFT
// ======================================================

export const deleteSubmission = (id: number) => {
  return apiRequest<{ message: string }>(
    `/submissions/${id}/`,
    'DELETE',
    undefined,
    true
  );
};

// ======================================================
// SUBMIT WORK
// ======================================================

export const submitSubmission = (id: number) => {
  return apiRequest<{
    message: string;
    submission: Submission;
  }>(
    `/submissions/${id}/submit/`,
    'POST',
    {},
    true
  );
};

// ======================================================
// START REVIEW
// ======================================================

export const startSubmissionReview = (id: number) => {
  return apiRequest<{
    message: string;
    submission: Submission;
  }>(
    `/submissions/${id}/start-review/`,
    'POST',
    {},
    true
  );
};

// ======================================================
// APPROVE SUBMISSION
// ======================================================

export const approveSubmission = (
  id: number,
  payload: SubmissionReviewPayload
) => {
  return apiRequest<{
    message: string;
    submission: Submission;
  }>(
    `/submissions/${id}/approve/`,
    'POST',
    payload,
    true
  );
};

// ======================================================
// REJECT SUBMISSION
// ======================================================

export const rejectSubmission = (
  id: number,
  payload: SubmissionReviewPayload
) => {
  return apiRequest<{
    message: string;
    submission: Submission;
  }>(
    `/submissions/${id}/reject/`,
    'POST',
    payload,
    true
  );
};

// ======================================================
// REQUEST REVISION
// ======================================================

export const requestSubmissionRevision = (
  id: number,
  payload: SubmissionReviewPayload
) => {
  return apiRequest<{
    message: string;
    submission: Submission;
  }>(
    `/submissions/${id}/request-revision/`,
    'POST',
    payload,
    true
  );
};

// ======================================================
// UPLOAD ATTACHMENT
// ======================================================

export const uploadSubmissionAttachment = (
  submissionId: number,
  file: File | {
    uri: string;
    name: string;
    type: string;
  }
) => {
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

  return apiRequest<SubmissionAttachment>(
    `/submissions/${submissionId}/attachments/`,
    'POST',
    formData,
    true
  );
};

// ======================================================
// DELETE ATTACHMENT
// ======================================================

export const deleteSubmissionAttachment = (
  submissionId: number,
  attachmentId: number
) => {
  return apiRequest<{ message: string }>(
    `/submissions/${submissionId}/attachments/${attachmentId}/`,
    'DELETE',
    undefined,
    true
  );
};

// ======================================================
// ACTIVITY HISTORY
// ======================================================

export const getSubmissionActivity = (id: number) => {
  return apiRequest<SubmissionActivityResponse>(
    `/submissions/${id}/activity-history/`,
    'GET',
    undefined,
    true
  );
};