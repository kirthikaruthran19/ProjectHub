import { apiRequest } from './api';

import {
  Department,
  DepartmentCreateData,
  DepartmentPaginatedResponse,
} from '../types/department';

// ==========================================================
// DEPARTMENT API SERVICE
// ==========================================================

const BASE = '/departments/';

export const departmentService = {

  // ------------------------------------------------------
  // GET ALL DEPARTMENTS
  // ------------------------------------------------------

  async getDepartments(
    search = '',
    status = ''
  ): Promise<DepartmentPaginatedResponse | Department[]> {

    const params = new URLSearchParams();

    if (search.trim()) {
      params.append('search', search.trim());
    }

    if (status) {
      params.append('status', status);
    }

    const query = params.toString();

    const endpoint = `${BASE}${query ? `?${query}` : ''}`;

    return apiRequest<DepartmentPaginatedResponse | Department[]>(
      endpoint,
      'GET'
    );
  },

  // ------------------------------------------------------
  // GET SINGLE DEPARTMENT
  // ------------------------------------------------------

  async getDepartment(id: number): Promise<Department> {

    return apiRequest<Department>(
      `${BASE}${id}/`,
      'GET'
    );
  },

  // ------------------------------------------------------
  // CREATE DEPARTMENT
  // ------------------------------------------------------

  async createDepartment(
    department: DepartmentCreateData
  ): Promise<Department> {

    return apiRequest<Department>(
      BASE,
      'POST',
      department
    );
  },

  // ------------------------------------------------------
  // UPDATE DEPARTMENT
  // ------------------------------------------------------

  async updateDepartment(
    id: number,
    department: Partial<DepartmentCreateData>
  ): Promise<Department> {

    return apiRequest<Department>(
      `${BASE}${id}/`,
      'PATCH',
      department
    );
  },

  // ------------------------------------------------------
  // ACTIVATE DEPARTMENT
  // ------------------------------------------------------

  async activateDepartment(id: number): Promise<unknown> {

    return apiRequest(
      `${BASE}${id}/activate/`,
      'PATCH',
      {}
    );
  },

  // ------------------------------------------------------
  // DEACTIVATE DEPARTMENT
  // ------------------------------------------------------

  async deactivateDepartment(id: number): Promise<unknown> {

    return apiRequest(
      `${BASE}${id}/deactivate/`,
      'PATCH',
      {}
    );
  },

  // ------------------------------------------------------
  // DELETE DEPARTMENT
  // ------------------------------------------------------

  async deleteDepartment(id: number): Promise<unknown> {

    return apiRequest(
      `${BASE}${id}/`,
      'DELETE'
    );
  },
};

export default departmentService;