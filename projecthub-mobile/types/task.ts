export type TaskStatus =
  | 'TODO'
  | 'IN_PROGRESS'
  | 'IN_REVIEW'
  | 'BLOCKED'
  | 'COMPLETED'
  | 'CANCELLED';

export type TaskPriority =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL';

export type TaskActivityAction =
  | 'CREATED'
  | 'UPDATED'
  | 'ASSIGNED'
  | 'REASSIGNED'
  | 'STATUS_CHANGED'
  | 'PROGRESS_UPDATED'
  | 'PRIORITY_CHANGED'
  | 'COMMENT_ADDED';

export interface Task {
  id: number;
  task_code: string;
  title: string;
  description: string;

  project: number;
  project_name: string;

  team: number | null;
  team_name: string | null;

  assigned_to: number;
  employee_name: string;
  employee_code: string;

  assigned_by: number | null;
  assigned_by_name: string | null;

  start_date: string | null;
  due_date: string;

  priority: TaskPriority;
  status: TaskStatus;
  progress: number;

  estimated_hours: string;
  actual_hours: string;

  created_by: number | null;
  created_by_name: string | null;

  created_at: string;
  updated_at: string;
}

export interface TaskPayload {
  task_code: string;
  title: string;
  description: string;
  project: number;
  team: number | null;
  assigned_to: number;
  start_date: string | null;
  due_date: string;
  priority: TaskPriority;
  status: TaskStatus;
  progress: number;
  estimated_hours: number;
  actual_hours: number;
}

export interface TaskActivity {
  id: number;
  task: number;
  performed_by: number | null;
  performed_by_name: string | null;
  action: TaskActivityAction;
  description: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

export interface TaskListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Task[];
}

export interface TaskActivityListResponse {
  count: number;
  results: TaskActivity[];
}
// ======================================================
// TASK COMMENT TYPES
// ======================================================

export interface TaskComment {
  id: number;
  task: number;
  user: number | null;
  user_name: string;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface TaskCommentPayload {
  comment: string;
}

export interface TaskCommentListResponse {
  count: number;
  results: TaskComment[];
}


// ======================================================
// TASK ATTACHMENT TYPES
// ======================================================

export interface TaskAttachment {
  id: number;
  task: number;
  uploaded_by: number | null;
  uploaded_by_name: string;
  file: string;
  file_url: string | null;
  original_filename: string;
  file_size: number;
  content_type: string;
  created_at: string;
}

export interface TaskAttachmentListResponse {
  count: number;
  results: TaskAttachment[];
}