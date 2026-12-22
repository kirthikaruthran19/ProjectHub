export type ProjectStatus =
  | 'PLANNING'
  | 'ACTIVE'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'CANCELLED';

export type ProjectPriority =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL';

export interface Project {
  id: number;

  project_code: string;
  project_name: string;

  client: number;
  client_name: string;

  description: string;

  project_manager: number | null;
  project_manager_name: string | null;

  start_date: string;
  end_date: string;

  budget: string;

  priority: ProjectPriority;
  status: ProjectStatus;

  progress: number;

  created_by: number | null;
  created_by_name: string | null;

  created_at: string;
  updated_at: string;
}

export interface ProjectPayload {
  project_code: string;
  project_name: string;

  client: number;

  description?: string;

  project_manager?: number | null;

  start_date: string;
  end_date: string;

  budget: string;

  priority: ProjectPriority;
  status: ProjectStatus;

  progress?: number;
}

export interface ProjectActivity {
  id: number;

  project: number;

  performed_by: number | null;
  performed_by_name: string | null;

  action:
    | 'CREATED'
    | 'UPDATED'
    | 'STATUS_CHANGED'
    | 'MANAGER_ASSIGNED'
    | 'MANAGER_CHANGED'
    | 'MANAGER_REMOVED'
    | 'PROGRESS_UPDATED';

  description: string;

  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;

  created_at: string;
}

export interface ProjectListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Project[];
}