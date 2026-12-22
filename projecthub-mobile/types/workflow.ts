// ======================================================
// WORKFLOW STATUS
// ======================================================

export type WorkflowStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'CANCELLED';

export type WorkflowStageStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'BLOCKED'
  | 'SKIPPED';

export type WorkflowActivityAction =
  | 'CREATED'
  | 'UPDATED'
  | 'STARTED'
  | 'STAGE_STARTED'
  | 'STAGE_UPDATED'
  | 'STAGE_COMPLETED'
  | 'APPROVED'
  | 'REJECTED'
  | 'ASSIGNED'
  | 'STATUS_CHANGED'
  | 'COMPLETED'
  | 'CANCELLED';


// ======================================================
// WORKFLOW TEMPLATE
// ======================================================

export interface WorkflowTemplate {
  id: number;

  code: string;
  name: string;
  description: string;

  is_active: boolean;

  stages: WorkflowStage[];
  stage_count: number;

  created_by: number | null;
  created_by_name: string | null;

  created_at: string;
  updated_at: string;
}

export interface WorkflowTemplatePayload {
  code: string;
  name: string;
  description?: string;
  is_active?: boolean;
}


// ======================================================
// WORKFLOW STAGE TEMPLATE
// ======================================================

export interface WorkflowStage {
  id: number;

  template: number;

  name: string;
  description: string;

  sequence: number;

  default_department: number | null;
  department_name: string | null;

  requires_approval: boolean;
  is_mandatory: boolean;

  estimated_days: number;

  created_at: string;
  updated_at: string;
}

export interface WorkflowStagePayload {
  template: number;

  name: string;
  description?: string;

  sequence: number;

  default_department?: number | null;

  requires_approval: boolean;
  is_mandatory: boolean;

  estimated_days: number;
}


// ======================================================
// PROJECT WORKFLOW
// ======================================================

export interface ProjectWorkflow {
  id: number;

  project: number;
  project_name: string;
  project_code: string;

  template: number;
  template_name: string;
  template_code: string;

  title: string;

  status: WorkflowStatus;

  start_date: string | null;
  target_end_date: string | null;
  actual_end_date: string | null;

  stage_count: number;
  completed_stage_count: number;
  overall_progress: number;

  created_by: number | null;
  created_by_name: string | null;

  created_at: string;
  updated_at: string;
}

export interface ProjectWorkflowPayload {
  project: number;
  template: number;

  title: string;

  start_date?: string | null;
  target_end_date?: string | null;
}


// ======================================================
// WORKFLOW STAGE EXECUTION
// ======================================================

export interface WorkflowStageExecution {
  id: number;

  workflow: number;
  stage: number;

  stage_name: string;
  stage_sequence: number;

  // Approval configuration
  requires_approval: boolean;

  // Department assignment
  assigned_department: number | null;
  department_name: string | null;

  // Team assignment
  assigned_team: number | null;
  team_name: string | null;

  // Employee assignment
  assigned_employee: number | null;
  employee_name: string | null;

  // Execution status
  status: WorkflowStageStatus;
  progress: number;

  // Dates
  start_date: string | null;
  due_date: string | null;
  completed_at: string | null;

  // Notes
  notes: string;

  // Updated by
  updated_by: number | null;
  updated_by_name: string | null;

  created_at: string;
  updated_at: string;
}


// ======================================================
// WORKFLOW STAGE UPDATE PAYLOAD
// ======================================================

export interface WorkflowStageUpdatePayload {
  assigned_department?: number | null;
  assigned_team?: number | null;
  assigned_employee?: number | null;

  status?: WorkflowStageStatus;
  progress?: number;

  start_date?: string | null;
  due_date?: string | null;

  notes?: string;
}


// ======================================================
// WORKFLOW ACTIVITY
// ======================================================

export interface WorkflowActivity {
  id: number;

  workflow: number;

  stage_execution: number | null;
  stage_name: string | null;

  performed_by: number | null;
  performed_by_name: string | null;

  action: WorkflowActivityAction;

  description: string;

  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;

  created_at: string;
}


// ======================================================
// WORKFLOW DETAILS RESPONSE
// ======================================================

export interface WorkflowDetailsResponse {
  workflow: ProjectWorkflow;
  stages: WorkflowStageExecution[];
}


// ======================================================
// PAGINATED API RESPONSE
// ======================================================

export interface WorkflowListResponse<T> {
  count: number;

  next: string | null;
  previous: string | null;

  results: T[];
}