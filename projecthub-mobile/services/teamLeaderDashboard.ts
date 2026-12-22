export interface TeamLeaderSummary {
  total_teams: number;
  total_members: number;
  active_projects: number;
  total_projects: number;
  total_tasks: number;
  in_progress_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  due_soon_tasks: number;
  pending_approvals: number;
}

export interface TeamLeaderProfile {
  id: number;
  name: string;
  email: string;
}

export interface TeamLeaderTeam {
  id: number;
  team_code: string;
  team_name: string;
  department_name: string;
  member_count: number;
}

export interface TeamLeaderMember {
  id: number;
  employee_code: string;
  name: string;
  email: string;
  designation: string;
  team_name: string;
}

export interface TeamLeaderProject {
  id: number;
  project_code: string;
  project_name: string;
  status: string;
  priority: string;
  progress: number;
  start_date: string | null;
  end_date: string | null;
}

export interface TeamLeaderTask {
  id: number;
  task_code: string;
  title: string;
  project_name: string;
  team_name: string;
  assigned_to_name: string;
  status: string;
  priority: string;
  due_date: string | null;
  progress: number;
}

export interface TeamLeaderSubmission {
  id: number;
  submission_title: string;
  task_title: string;
  project_name: string;
  submitted_by_name: string;
  status: string;
  submitted_at: string | null;
}

export interface TeamLeaderDashboardData {
  team_lead: TeamLeaderProfile;
  summary: TeamLeaderSummary;
  teams: TeamLeaderTeam[];
  members: TeamLeaderMember[];
  projects: TeamLeaderProject[];
  tasks: TeamLeaderTask[];
  pending_submissions: TeamLeaderSubmission[];
}
