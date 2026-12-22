export interface DashboardSummary {
  total_employees: number;
  active_employees: number;

  total_departments: number;
  total_designations: number;

  total_clients: number;
  active_clients: number;

  total_projects: number;
  active_projects: number;
  completed_projects: number;
  delayed_projects: number;

  total_tasks: number;
  todo_tasks: number;
  in_progress_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;

  total_submissions: number;
  approved_submissions: number;
  rejected_submissions: number;
  pending_submissions: number;

  total_teams: number;
  active_teams: number;

  total_workflows: number;
  completed_workflows: number;
}

export interface ProjectPerformance {
  project_id: number;
  project_name: string;
  project_code: string;
  status: string;
  progress: number;
  total_tasks: number;
  completed_tasks: number;
}

export interface TeamPerformance {
  team_id: number;
  team_name: string;
  department_name: string;
  total_members: number;
  total_tasks: number;
  completed_tasks: number;
}

export interface EmployeePerformance {
  employee_id: number;
  employee_name: string;
  employee_code: string;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
}

export interface SubmissionAnalytics {
  status: string;
  count: number;
}