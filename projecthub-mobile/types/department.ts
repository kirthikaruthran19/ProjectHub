// ==========================================================
// DEPARTMENT HEAD TYPE
// ==========================================================

export interface DepartmentHead {
  id: number;
  username: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  email: string;
  role?: string;
}

// ==========================================================
// DEPARTMENT TYPE
// ==========================================================

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string | null;

  department_head?: number | null;
  department_head_name?: string | null;

  employee_count: number;

  status: 'ACTIVE' | 'INACTIVE';

  created_at: string;
  updated_at: string;
}

// ==========================================================
// DEPARTMENT CREATE / UPDATE DATA
// ==========================================================

export interface DepartmentCreateData {
  name: string;
  code: string;
  description?: string;
  department_head?: number | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

// ==========================================================
// PAGINATION RESPONSE
// ==========================================================

export interface DepartmentPaginatedResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Department[];
}