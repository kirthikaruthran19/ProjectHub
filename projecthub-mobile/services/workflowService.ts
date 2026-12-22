import { apiRequest } from './api';

import type {
  WorkflowTemplate,
  WorkflowTemplatePayload,
  WorkflowStage,
  WorkflowStagePayload,
  ProjectWorkflow,
  ProjectWorkflowPayload,
  WorkflowStageExecution,
  WorkflowStageUpdatePayload,
  WorkflowActivity,
  WorkflowDetailsResponse,
  WorkflowListResponse,
} from '../types/workflow';

// ======================================================
// WORKFLOW TEMPLATE APIs
// ======================================================

export const getWorkflowTemplates = (
  search = '',
  isActive?: boolean
) => {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.append('search', search.trim());
  }

  if (isActive !== undefined) {
    params.append('is_active', String(isActive));
  }

  const query = params.toString();

  return apiRequest<
    WorkflowListResponse<WorkflowTemplate> | WorkflowTemplate[]
  >(
    `/workflows/templates/${query ? `?${query}` : ''}`,
    'GET'
  );
};

export const getWorkflowTemplateById = (id: number) => {
  return apiRequest<WorkflowTemplate>(
    `/workflows/templates/${id}/`,
    'GET'
  );
};

export const createWorkflowTemplate = (
  payload: WorkflowTemplatePayload
) => {
  return apiRequest<WorkflowTemplate>(
    '/workflows/templates/',
    'POST',
    payload
  );
};

export const updateWorkflowTemplate = (
  id: number,
  payload: Partial<WorkflowTemplatePayload>
) => {
  return apiRequest<WorkflowTemplate>(
    `/workflows/templates/${id}/`,
    'PATCH',
    payload
  );
};

export const deleteWorkflowTemplate = (id: number) => {
  return apiRequest<void>(
    `/workflows/templates/${id}/`,
    'DELETE'
  );
};


// ======================================================
// WORKFLOW STAGE TEMPLATE APIs
// ======================================================

export const getWorkflowStages = (
  templateId?: number,
  search = ''
) => {
  const params = new URLSearchParams();

  if (templateId !== undefined) {
    params.append('template', String(templateId));
  }

  if (search.trim()) {
    params.append('search', search.trim());
  }

  const query = params.toString();

  return apiRequest<
    WorkflowListResponse<WorkflowStage> | WorkflowStage[]
  >(
    `/workflows/stages/${query ? `?${query}` : ''}`,
    'GET'
  );
};

export const getWorkflowStageById = (id: number) => {
  return apiRequest<WorkflowStage>(
    `/workflows/stages/${id}/`,
    'GET'
  );
};

export const createWorkflowStage = (
  payload: WorkflowStagePayload
) => {
  return apiRequest<WorkflowStage>(
    '/workflows/stages/',
    'POST',
    payload
  );
};

export const updateWorkflowStage = (
  id: number,
  payload: Partial<WorkflowStagePayload>
) => {
  return apiRequest<WorkflowStage>(
    `/workflows/stages/${id}/`,
    'PATCH',
    payload
  );
};

export const deleteWorkflowStage = (id: number) => {
  return apiRequest<void>(
    `/workflows/stages/${id}/`,
    'DELETE'
  );
};


// ======================================================
// PROJECT WORKFLOW APIs
// ======================================================

export const getProjectWorkflows = (
  search = '',
  projectId?: number,
  templateId?: number,
  workflowStatus?: string
) => {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.append('search', search.trim());
  }

  if (projectId !== undefined) {
    params.append('project', String(projectId));
  }

  if (templateId !== undefined) {
    params.append('template', String(templateId));
  }

  if (workflowStatus) {
    params.append('status', workflowStatus);
  }

  const query = params.toString();

  return apiRequest<
    WorkflowListResponse<ProjectWorkflow> | ProjectWorkflow[]
  >(
    `/workflows/${query ? `?${query}` : ''}`,
    'GET'
  );
};

export const getProjectWorkflowById = (id: number) => {
  return apiRequest<ProjectWorkflow>(
    `/workflows/${id}/`,
    'GET'
  );
};

export const createProjectWorkflow = (
  payload: ProjectWorkflowPayload
) => {
  return apiRequest<ProjectWorkflow>(
    '/workflows/',
    'POST',
    payload
  );
};

export const updateProjectWorkflow = (
  id: number,
  payload: Partial<ProjectWorkflowPayload>
) => {
  return apiRequest<ProjectWorkflow>(
    `/workflows/${id}/`,
    'PATCH',
    payload
  );
};

export const cancelProjectWorkflow = (
  id: number,
  reason: string
) => {
  return apiRequest<{ message: string }>(
    `/workflows/${id}/cancel/`,
    'POST',
    { reason }
  );
};


// ======================================================
// WORKFLOW START API
// ======================================================

export const startProjectWorkflow = (id: number) => {
  return apiRequest<{
    message: string;
    workflow: ProjectWorkflow;
  }>(
    `/workflows/${id}/start/`,
    'POST',
    {}
  );
};


// ======================================================
// WORKFLOW DETAILS API
// ======================================================

export const getWorkflowDetails = (id: number) => {
  return apiRequest<WorkflowDetailsResponse>(
    `/workflows/${id}/details/`,
    'GET'
  );
};

export const getWorkflowStageExecutions = (id: number) => {
  return apiRequest<WorkflowStageExecution[]>(
    `/workflows/${id}/stages/`,
    'GET'
  );
};


// ======================================================
// UPDATE WORKFLOW STAGE
// ======================================================

export const updateWorkflowStageExecution = (
  workflowId: number,
  stageExecutionId: number,
  payload: WorkflowStageUpdatePayload
) => {
  return apiRequest<WorkflowStageExecution>(
    `/workflows/${workflowId}/stages/${stageExecutionId}/`,
    'PATCH',
    payload
  );
};


// ======================================================
// COMPLETE NON-APPROVAL STAGE
// ======================================================

export const completeWorkflowStage = (
  workflowId: number,
  stageExecutionId: number
) => {
  return apiRequest<{
    message: string;
    stage: WorkflowStageExecution;
  }>(
    `/workflows/${workflowId}/stages/${stageExecutionId}/complete/`,
    'POST',
    {}
  );
};


// ======================================================
// APPROVE WORKFLOW STAGE
// ======================================================

export const approveWorkflowStage = (
  workflowId: number,
  stageExecutionId: number
) => {
  return apiRequest<{
    message: string;
    stage: WorkflowStageExecution;
  }>(
    `/workflows/${workflowId}/stages/${stageExecutionId}/approve/`,
    'POST',
    {}
  );
};


// ======================================================
// REJECT WORKFLOW STAGE
// ======================================================

export const rejectWorkflowStage = (
  workflowId: number,
  stageExecutionId: number,
  reason: string
) => {
  return apiRequest<{
    message: string;
    stage: WorkflowStageExecution;
  }>(
    `/workflows/${workflowId}/stages/${stageExecutionId}/reject/`,
    'POST',
    { reason }
  );
};


// ======================================================
// WORKFLOW ACTIVITY HISTORY
// ======================================================

export const getWorkflowActivityHistory = (
  workflowId: number
) => {
  return apiRequest<WorkflowActivity[]>(
    `/workflows/${workflowId}/activity-history/`,
    'GET'
  );
};