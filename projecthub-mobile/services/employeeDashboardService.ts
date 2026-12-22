import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { apiRequest } from './api';
import { getProjects } from './projectService';
import { getTasks } from './taskService';
import { getSubmissions } from './submissionService';
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from './notificationService';

export type EmployeeUser = {
  id:number|string; username:string; email?:string; first_name?:string; last_name?:string;
  full_name?:string; role?:string; phone_number?:string;
};

export type TimeEntry = {
  id:number; work_date:string; project:number|null; project_name?:string|null;
  task:number|null; task_title?:string|null; hours:string|number; description:string;
  status:'DRAFT'|'SUBMITTED'|'APPROVED'|'REJECTED'; created_at:string;
};

export type TimeEntryPayload = {
  work_date:string; project?:number|null; task?:number|null; hours:number; description:string;
};

export async function getEmployeeUser():Promise<EmployeeUser|null>{
  try{
    const raw=Platform.OS==='web'
      ? (typeof sessionStorage!=='undefined'?sessionStorage.getItem('projecthub_user'):null)
      : await SecureStore.getItemAsync('projecthub_user');
    return raw?JSON.parse(raw):null;
  }catch{return null;}
}
export function normalizeList<T=any>(value:any):T[]{
  if(Array.isArray(value))return value;
  if(Array.isArray(value?.results))return value.results;
  if(Array.isArray(value?.data))return value.data;
  return [];
}
export const employeeApi={
  getProfile:()=>apiRequest<any>('/employees/me/','GET'),
  getProjects:()=>getProjects(),
  getTasks:()=>getTasks(),
  getSubmissions:()=>getSubmissions(),
  getNotifications:()=>getNotifications(),
  markRead:(id:number)=>markNotificationAsRead(id),
  markAllRead:()=>markAllNotificationsAsRead(),
  getTimesheets:()=>apiRequest<any>('/timesheets/','GET'),
  createTimesheet:(payload:TimeEntryPayload)=>apiRequest<TimeEntry>('/timesheets/','POST',payload),
  updateTimesheet:(id:number,payload:Partial<TimeEntryPayload>)=>apiRequest<TimeEntry>(`/timesheets/${id}/`,'PATCH',payload),
  deleteTimesheet:(id:number)=>apiRequest<any>(`/timesheets/${id}/`,'DELETE'),
  submitTimesheet:(id:number)=>apiRequest<any>(`/timesheets/${id}/submit/`,'POST',{}),
  updateTaskProgress:(id:number,progress:number)=>apiRequest<any>(`/tasks/${id}/update-progress/`,'POST',{progress}),
  updateTaskStatus:(id:number,status:string)=>apiRequest<any>(`/tasks/${id}/update-status/`,'POST',{status}),
};
