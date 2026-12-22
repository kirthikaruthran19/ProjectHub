import { apiRequest } from './api';
import { getProjects, getProjectById, updateProjectStatus, updateProjectProgress } from './projectService';
import { getTasks, getTaskById, createTask, updateTask, updateTaskStatus, updateTaskProgress } from './taskService';
import { getTeams, getTeamById, getTeamMembers } from './teamService';
import { getSubmissions, getSubmissionById, startSubmissionReview, approveSubmission, rejectSubmission, requestSubmissionRevision } from './submissionService';

export type ProjectLeadUser = {
  id: number | string;
  username?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  email?: string;
  role?: string;
  profile_image?: string;
};

export async function getProjectLeadUser(): Promise<ProjectLeadUser | null> {
  try {
    const { Platform } = await import('react-native');
    if (Platform.OS === 'web') {
      const raw = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('projecthub_user');
      return raw ? JSON.parse(raw) : null;
    }
    const SecureStore = await import('expo-secure-store');
    const raw = await SecureStore.getItemAsync('projecthub_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const projectLeadApi = {
  // Project Lead assignments use the dedicated project_lead filter.
  // Keep Project Lead IDs separate from Project Manager IDs.
  getProjects: (projectLeadId: number | string, status = '') =>
    getProjects('', status, '', '', '', 1, String(projectLeadId)),
  getProject: (id: number) => getProjectById(id),
  updateProjectStatus: (id: number, status: any) => updateProjectStatus(id, status),
  updateProjectProgress: (id: number, progress: number) => updateProjectProgress(id, progress),
  getTasks: (projectId?: number, status = '') => getTasks('', status, '', projectId ? String(projectId) : ''),
  getTask: (id: number) => getTaskById(id),
  createTask: (payload: any) => createTask(payload),
  updateTask: (id: number, payload: any) => updateTask(id, payload),
  updateTaskStatus: (id: number, status: any) => updateTaskStatus(id, status),
  updateTaskProgress: (id: number, progress: number) => updateTaskProgress(id, progress),
  getTeams: () => getTeams('', '', 'ACTIVE'),
  getTeam: (id: number) => getTeamById(id),
  getTeamMembers: (id: number) => getTeamMembers(id),
  getSubmissions: (status = '') => getSubmissions('', status),
  getSubmission: (id: number) => getSubmissionById(id),
  startReview: (id: number) => startSubmissionReview(id),
  approve: (id: number, comments: string) => approveSubmission(id, { review_comments: comments }),
  reject: (id: number, comments: string) => rejectSubmission(id, { review_comments: comments }),
  requestRevision: (id: number, comments: string) => requestSubmissionRevision(id, { review_comments: comments }),
  getProfile: () => apiRequest<any>('/auth/profile/', 'GET'),
};

export function normalizeList<T>(response: any): T[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}
