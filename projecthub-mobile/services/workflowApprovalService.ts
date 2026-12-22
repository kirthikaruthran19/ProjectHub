import { apiRequest } from './api';

import type {
  WorkflowApproval,
  WorkflowApprovalPayload,
  WorkflowApprovalReviewPayload,
  WorkflowApprover,
  WorkflowApproverListResponse,
} from '../types/workflowApproval';

// ======================================================
// RESPONSE HELPERS
// ======================================================

const normalizeList = <T,>(response: unknown): T[] => {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (
    response &&
    typeof response === 'object' &&
    'results' in response
  ) {
    const results = (response as { results?: unknown }).results;

    return Array.isArray(results) ? (results as T[]) : [];
  }

  return [];
};

// ======================================================
// AVAILABLE APPROVERS
// ======================================================

export const getAvailableWorkflowApprovers = async (
  search = ''
): Promise<WorkflowApprover[]> => {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';

  const response = await apiRequest<
    WorkflowApproverListResponse | WorkflowApprover[]
  >(
    `/workflows/approvals/available-approvers/${query}`,
    'GET'
  );

  return normalizeList<WorkflowApprover>(response);
};

// ======================================================
// CREATE APPROVAL REQUEST
// ======================================================

export const createWorkflowApprovalRequest = async (
  payload: WorkflowApprovalPayload
): Promise<WorkflowApproval> => {
  return apiRequest<WorkflowApproval>(
    '/workflows/approvals/',
    'POST',
    payload
  );
};

// ======================================================
// PENDING APPROVALS
// ======================================================

export const getPendingWorkflowApprovals = async (): Promise<
  WorkflowApproval[]
> => {
  const response = await apiRequest<
    WorkflowApproval[] | { results?: WorkflowApproval[] }
  >(
    '/workflows/approvals/pending/',
    'GET'
  );

  return normalizeList<WorkflowApproval>(response);
};

// ======================================================
// APPROVAL HISTORY
// ======================================================

export const getWorkflowApprovalHistory = async (): Promise<
  WorkflowApproval[]
> => {
  const response = await apiRequest<
    WorkflowApproval[] | { results?: WorkflowApproval[] }
  >(
    '/workflows/approvals/history/',
    'GET'
  );

  return normalizeList<WorkflowApproval>(response);
};

// ======================================================
// APPROVE REQUEST
// ======================================================

export const approveWorkflowRequest = async (
  approvalId: number,
  payload: WorkflowApprovalReviewPayload = {}
): Promise<unknown> => {
  return apiRequest(
    `/workflows/approvals/${approvalId}/approve/`,
    'POST',
    payload
  );
};

// ======================================================
// REJECT REQUEST
// ======================================================

export const rejectWorkflowRequest = async (
  approvalId: number,
  reviewComments: string
): Promise<unknown> => {
  return apiRequest(
    `/workflows/approvals/${approvalId}/reject/`,
    'POST',
    {
      review_comments: reviewComments,
    }
  );
};

// ======================================================
// GET APPROVAL DETAILS
// ======================================================

export const getWorkflowApprovalDetails = async (
  approvalId: number
): Promise<WorkflowApproval> => {
  return apiRequest<WorkflowApproval>(
    `/workflows/approvals/${approvalId}/`,
    'GET'
  );
};