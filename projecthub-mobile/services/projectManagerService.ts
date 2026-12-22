import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { apiRequest } from './api';
import { getProjects } from './projectService';
import { getClients } from './clientService';
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from './notificationService';

export async function getProjectManagerUser(): Promise<any> {
  try {
    const raw = Platform.OS === 'web'
      ? (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('projecthub_user') : null)
      : await SecureStore.getItemAsync('projecthub_user');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export const pmApi = {
  getProjects: () => getProjects(),
  getProject: (id:number) => apiRequest<any>(`/projects/${id}/`,'GET'),
  assignLead: (id:number, leadId:number) => apiRequest<any>(`/projects/${id}/assign-project-lead/`,'POST',{project_lead:leadId}),
  removeLead: (id:number) => apiRequest<any>(`/projects/${id}/remove-project-lead/`,'POST'),
  getLeads: (search='') => apiRequest<any>(`/projects/available-project-leads/${search ? `?search=${encodeURIComponent(search)}` : ''}`,'GET'),
  updateProject: (id:number,payload:any) => apiRequest<any>(`/projects/${id}/update-budget-timeline/`,'PATCH',payload),
  updateBudgetTimeline: (id:number,payload:any) => apiRequest<any>(`/projects/${id}/update-budget-timeline/`,'PATCH',payload),
  getClients: () => getClients(),
  getTasks: () => apiRequest<any>('/tasks/','GET'),
  getNotifications: (filters?:any) => getNotifications(filters),
  markRead: (id:number) => markNotificationAsRead(id),
  markAllRead: () => markAllNotificationsAsRead(),
  getProfile: () => apiRequest<any>('/auth/profile/','GET'),
};
export function listOf<T=any>(value:any):T[] {
  if(Array.isArray(value))return value;
  if(Array.isArray(value?.results))return value.results;
  if(Array.isArray(value?.data))return value.data;
  if(Array.isArray(value?.recipients))return value.recipients;
  return [];
}

