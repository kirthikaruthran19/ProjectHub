import { apiRequest } from './api';

import {
  Project,
  ProjectPayload,
  ProjectActivity,
  ProjectStatus,
} from '../types/project';

const BASE_URL = '/projects/';

// ==========================================
// GET PROJECTS
// ==========================================

export const getProjects = async (
  search = '',
  status = '',
  priority = '',
  client = '',
  projectManager = '',
  page = 1,
  projectLead = ''
): Promise<Project[]> => {

  const params = new URLSearchParams();

  if (search.trim()) params.append('search', search.trim());
  if (status) params.append('status', status);
  if (priority) params.append('priority', priority);
  if (client) params.append('client', client);
  if (projectManager) {
    params.append('project_manager', projectManager);
  }

  if (projectLead) {
    params.append('project_lead', projectLead);
  }

  params.append('page', String(page));

  const response = await apiRequest<any>(
    `${BASE_URL}?${params.toString()}`,
    'GET'
  );

  return Array.isArray(response)
    ? response
    : response.results ?? [];
};

// ==========================================
// GET PROJECT DETAILS
// ==========================================

export const getProjectById = async (
  id: number
): Promise<Project> => {

  return apiRequest<Project>(
    `${BASE_URL}${id}/`,
    'GET'
  );
};

// ==========================================
// CREATE PROJECT
// ==========================================

export const createProject = async (
  payload: ProjectPayload
): Promise<Project> => {

  return apiRequest<Project>(
    BASE_URL,
    'POST',
    payload
  );
};

// ==========================================
// UPDATE PROJECT
// ==========================================

export const updateProject = async (
  id: number,
  payload: Partial<ProjectPayload>
): Promise<Project> => {

  return apiRequest<Project>(
    `${BASE_URL}${id}/`,
    'PATCH',
    payload
  );
};

// ==========================================
// DELETE PROJECT
// ==========================================

export const deleteProject = async (
  id: number
): Promise<void> => {

  await apiRequest(
    `${BASE_URL}${id}/`,
    'DELETE'
  );
};

// ==========================================
// UPDATE PROJECT STATUS
// ==========================================

export const updateProjectStatus = async (
  id: number,
  status: ProjectStatus
) => {

  return apiRequest(
    `${BASE_URL}${id}/update-status/`,
    'POST',
    { status }
  );
};

// ==========================================
// UPDATE PROJECT PROGRESS
// ==========================================

export const updateProjectProgress = async (
  id: number,
  progress: number
) => {

  return apiRequest(
    `${BASE_URL}${id}/update-progress/`,
    'POST',
    { progress }
  );
};

// ==========================================
// ASSIGN PROJECT LEAD
// ==========================================

export const assignProjectManager = async (
  id: number,
  projectManagerId: number
) => {

  return apiRequest(
    `${BASE_URL}${id}/assign-manager/`,
    'POST',
    {
      project_manager: projectManagerId,
    }
  );
};

// ==========================================
// REMOVE PROJECT LEAD
// ==========================================

export const removeProjectManager = async (
  id: number
) => {

  return apiRequest(
    `${BASE_URL}${id}/remove-manager/`,
    'POST'
  );
};

// ==========================================
// PROJECT ACTIVITY HISTORY
// ==========================================

export const getProjectActivity = async (
  id: number
): Promise<ProjectActivity[]> => {

  const response = await apiRequest<any>(
    `${BASE_URL}${id}/activity-history/`,
    'GET'
  );

  return response.data ?? [];
};