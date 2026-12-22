import { apiRequest } from './api';

import {
  Task,
  TaskPayload,
  TaskActivity,
  TaskStatus,
  TaskListResponse,
} from '../types/task';

const BASE_URL = '/tasks/';

// ==========================================================
// RESPONSE NORMALIZER
// ==========================================================

function normalizeResults<T>(response: any): T[] {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  return [];
}

// ==========================================================
// GET ALL TASKS
// ==========================================================

export async function getTasks(
  search = '',
  status = '',
  priority = '',
  project = '',
  team = '',
  assignedTo = '',
  page = 1
): Promise<TaskListResponse | Task[]> {
  const params = new URLSearchParams();

  if (search) params.append('search', search);
  if (status) params.append('status', status);
  if (priority) params.append('priority', priority);
  if (project) params.append('project', project);
  if (team) params.append('team', team);
  if (assignedTo) params.append('assigned_to', assignedTo);

  params.append('page', String(page));

  return apiRequest<TaskListResponse | Task[]>(
    `${BASE_URL}?${params.toString()}`,
    'GET'
  );
}

// ==========================================================
// GET TASK BY ID
// ==========================================================

export async function getTaskById(
  id: number
): Promise<Task> {
  return apiRequest<Task>(
    `${BASE_URL}${id}/`,
    'GET'
  );
}

// ==========================================================
// CREATE TASK
// ==========================================================

export async function createTask(
  payload: TaskPayload
): Promise<Task> {
  return apiRequest<Task>(
    BASE_URL,
    'POST',
    payload
  );
}

// ==========================================================
// UPDATE TASK
// ==========================================================

export async function updateTask(
  id: number,
  payload: Partial<TaskPayload>
): Promise<Task> {
  return apiRequest<Task>(
    `${BASE_URL}${id}/`,
    'PATCH',
    payload
  );
}

// ==========================================================
// UPDATE TASK STATUS
// ==========================================================

export async function updateTaskStatus(
  id: number,
  status: TaskStatus
): Promise<Task> {
  return apiRequest<Task>(
    `${BASE_URL}${id}/update-status/`,
    'POST',
    { status }
  );
}

// ==========================================================
// UPDATE TASK PROGRESS
// ==========================================================

export async function updateTaskProgress(
  id: number,
  progress: number
): Promise<Task> {
  return apiRequest<Task>(
    `${BASE_URL}${id}/update-progress/`,
    'POST',
    { progress }
  );
}

// ==========================================================
// GET TASK ACTIVITY HISTORY
// ==========================================================

export async function getTaskActivity(
  id: number
): Promise<TaskActivity[]> {
  const response = await apiRequest<any>(
    `${BASE_URL}${id}/activity-history/`,
    'GET'
  );

  return normalizeResults<TaskActivity>(response);
}