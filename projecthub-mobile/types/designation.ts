// ==========================================================
// DESIGNATION TYPES
// ==========================================================

export type DesignationStatus = 'ACTIVE' | 'INACTIVE';

export interface Designation {
  id: number;
  name: string;
  code: string;

  department: number | null;
  department_name: string | null;

  description: string | null;
  status: DesignationStatus;

  employee_count: number;

  created_at: string;
  updated_at: string;
}

// ==========================================================
// CREATE DESIGNATION
// ==========================================================

export interface DesignationCreateData {
  name: string;
  code: string;
  department: number | null;
  description?: string;
  status: DesignationStatus;
}

// ==========================================================
// UPDATE DESIGNATION
// ==========================================================

export type DesignationUpdateData =
  Partial<DesignationCreateData>;

// ==========================================================
// PAGINATION
// ==========================================================

export interface DesignationPaginatedResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Designation[];
}

// ==========================================================
// DEPARTMENT OPTION
// ==========================================================

export interface DesignationDepartment {
  id: number;
  name: string;
  code: string;
  status: DesignationStatus;
}