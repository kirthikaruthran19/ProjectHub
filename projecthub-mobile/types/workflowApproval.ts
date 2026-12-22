// ======================================================
// WORKFLOW APPROVAL TYPES
// ======================================================

export type WorkflowApprovalStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED';

export interface WorkflowApproval {
  id: number;

  workflow: number;
  workflow_title: string;

  project: number;
  project_name: string;

  stage_execution: number;
  stage_name: string;

  requested_by: number | null;
  requested_by_name: string | null;

  approver: number | null;
  approver_name: string | null;

  status: WorkflowApprovalStatus;

  request_comments: string;
  review_comments: string;

  requested_at: string;
  reviewed_at: string | null;

  created_at?: string;
  updated_at?: string;
}

export interface WorkflowApprovalPayload {
  workflow: number;
  stage_execution: number;
  approver: number;
  request_comments?: string;
}

export interface WorkflowApprovalReviewPayload {
  review_comments?: string;
}

export interface WorkflowApprover {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

export interface WorkflowApproverListResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: WorkflowApprover[];
}

export interface WorkflowApprovalListResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: WorkflowApproval[];
}
