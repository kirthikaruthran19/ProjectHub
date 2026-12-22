import { apiRequest } from './api';

// ==========================================================
// REPORTING MANAGER TYPES
// ==========================================================

export interface ReportingManager {
  id: number;
  username: string;
  first_name?: string;
  last_name?: string;
  full_name: string;
  email: string;
  role: string;
}

// ==========================================================
// DESIGNATION TYPES
// ==========================================================

export interface Designation {
  id: number;
  name: string;
  code: string;
  department?: number | null;
  is_active?: boolean;
}

// ==========================================================
// EMPLOYEE TYPES
// ==========================================================

export interface Employee {
  id: number;
  user_id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  user_role: string;
  is_account_active: boolean;
  employee_code: string;
  designation: number;
  designation_name?: string;
  employment_type: string;
  employment_status: string;
  joining_date?: string | null;
  date_of_birth?: string | null;
  alternate_phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  reporting_manager?: number | null;
  reporting_manager_details?: ReportingManager | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// ==========================================================
// EMPLOYEE ACTIVITY TYPES
// ==========================================================

export interface EmployeeActivity {
  id: number;
  employee: number;
  action: string;
  action_label: string;
  description: string;
  performed_by?: number | null;
  performed_by_name?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

// ==========================================================
// EMPLOYEE CREATE / UPDATE DATA
// ==========================================================

export interface EmployeeCreateData {
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  employee_code: string;
  designation: number;
  employment_type: string;
  employment_status: string;
  joining_date?: string | null;
  date_of_birth?: string | null;
  alternate_phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  reporting_manager?: number | null;
  notes?: string;
}

// ==========================================================
// PAGINATION RESPONSE
// ==========================================================

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ==========================================================
// EMPLOYEE API SERVICE
// ==========================================================

const BASE = '/employees/';

export const employeeService = {
  async getEmployees(
    search = '',
    status = '',
    type = '',
    managerId?: number
  ): Promise<PaginatedResponse<Employee> | Employee[]> {
    const params = new URLSearchParams();

    if (search.trim()) params.append('search', search.trim());
    if (status) params.append('employment_status', status);
    if (type) params.append('employment_type', type);

    if (managerId !== undefined && managerId !== null) {
      params.append('manager_id', String(managerId));
    }

    const query = params.toString();
    const endpoint = `${BASE}${query ? `?${query}` : ''}`;

    return apiRequest<PaginatedResponse<Employee> | Employee[]>(
      endpoint,
      'GET'
    );
  },

  async getEmployee(id: number): Promise<Employee> {
    return apiRequest<Employee>(`${BASE}${id}/`, 'GET');
  },

  async getNextEmployeeCode(): Promise<string> {
    const response = await apiRequest<{ employee_code: string }>(
      `${BASE}next-code/`,
      'GET'
    );
    return response.employee_code;
  },

  async getAvailableManagers(): Promise<ReportingManager[]> {
    return apiRequest<ReportingManager[]>(
      `${BASE}available-managers/`,
      'GET'
    );
  },

  async getDesignations(): Promise<
    PaginatedResponse<Designation> | Designation[]
  > {
    return apiRequest<
      PaginatedResponse<Designation> | Designation[]
    >('/designations/', 'GET');
  },

  async assignReportingManager(
    employeeId: number,
    managerId: number
  ): Promise<unknown> {
    return apiRequest(
      `${BASE}${employeeId}/assign-manager/`,
      'PATCH',
      { manager_id: managerId }
    );
  },

  async removeReportingManager(employeeId: number): Promise<unknown> {
    return apiRequest(
      `${BASE}${employeeId}/remove-manager/`,
      'PATCH',
      {}
    );
  },

  async getEmployeeActivity(
    employeeId: number,
    page = 1,
    action = ''
  ): Promise<PaginatedResponse<EmployeeActivity> | EmployeeActivity[]> {
    const params = new URLSearchParams();
    params.append('page', String(page));

    if (action) params.append('action', action);

    return apiRequest<
      PaginatedResponse<EmployeeActivity> | EmployeeActivity[]
    >(
      `${BASE}${employeeId}/activity-history/?${params.toString()}`,
      'GET'
    );
  },

  async createEmployee(employee: EmployeeCreateData): Promise<Employee> {
    return apiRequest<Employee>(BASE, 'POST', employee);
  },

  async updateEmployee(
    id: number,
    employee: Partial<EmployeeCreateData>
  ): Promise<Employee> {
    return apiRequest<Employee>(`${BASE}${id}/`, 'PATCH', employee);
  },

  async deactivateEmployee(id: number): Promise<unknown> {
    return apiRequest(`${BASE}${id}/deactivate/`, 'PATCH', {});
  },

  async activateEmployee(id: number): Promise<unknown> {
    return apiRequest(`${BASE}${id}/activate/`, 'PATCH', {});
  },

  async deleteEmployee(id: number): Promise<unknown> {
    return apiRequest(`${BASE}${id}/`, 'DELETE');
  },
};

export default employeeService;