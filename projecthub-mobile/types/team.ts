export type TeamStatus = 'ACTIVE' | 'INACTIVE';

export type TeamActivityAction =
  | 'CREATED'
  | 'UPDATED'
  | 'ACTIVATED'
  | 'DEACTIVATED'
  | 'LEADER_ASSIGNED'
  | 'LEADER_CHANGED'
  | 'LEADER_REMOVED'
  | 'MEMBER_ADDED'
  | 'MEMBER_REMOVED'
  | 'MEMBER_STATUS_CHANGED';

export interface Team {
  id: number;
  team_code: string;
  team_name: string;
  description: string;

  department: number;
  department_name: string;

  team_leader: number | null;
  team_leader_name: string | null;
  team_leader_email: string | null;

  member_count: number;
  status: TeamStatus;

  created_by: number | null;
  created_by_name: string | null;

  created_at: string;
  updated_at: string;
}

export interface TeamPayload {
  team_code: string;
  team_name: string;
  description?: string;
  department: number;
  team_leader?: number | null;
  status?: TeamStatus;
}

export interface TeamMember {
  id: number;
  team: number;

  employee: number;
  employee_code: string;
  employee_name: string;
  employee_email: string;
  department_name: string | null;

  assigned_date: string;
  assigned_by: number | null;
  assigned_by_name: string | null;

  status: TeamStatus;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberPayload {
  employee: number;
}

export interface TeamActivity {
  id: number;
  team: number;

  performed_by: number | null;
  performed_by_name: string | null;

  action: TeamActivityAction;
  description: string;

  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;

  created_at: string;
}

export interface TeamListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Team[];
}

export interface TeamMemberListResponse {
  count: number;
  results: TeamMember[];
}

export interface TeamActivityListResponse {
  count: number;
  results: TeamActivity[];
}