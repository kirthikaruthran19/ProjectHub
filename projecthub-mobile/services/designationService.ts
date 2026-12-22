import { apiRequest } from './api';

import {
  Designation,
  DesignationCreateData,
  DesignationUpdateData,
  DesignationPaginatedResponse,
} from '../types/designation';

// ==========================================================
// DESIGNATION API CONFIGURATION
// ==========================================================

const BASE = '/designations/';

// ==========================================================
// API RESPONSE TYPES
// ==========================================================

export type DesignationApiResponse =
  | Designation[]
  | DesignationPaginatedResponse;

export interface DesignationFilters {
  search?: string;
  departmentId?: number;
  status?: 'ACTIVE' | 'INACTIVE' | '';
  page?: number;
}

// ==========================================================
// NORMALIZE DESIGNATION RESPONSE
// ==========================================================

export const normalizeDesignations = (
  response: DesignationApiResponse | any
): Designation[] => {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.designations)) {
    return response.designations;
  }

  return [];
};

// ==========================================================
// DESIGNATION SERVICE
// ==========================================================

export const designationService = {

  // ------------------------------------------------------
  // GET DESIGNATIONS
  // Supports search, department, status and pagination
  // ------------------------------------------------------

  async getDesignations(
    search = '',
    departmentId?: number,
    status: 'ACTIVE' | 'INACTIVE' | '' = '',
    page?: number
  ): Promise<DesignationApiResponse> {

    const params = new URLSearchParams();

    if (search.trim()) {
      params.append('search', search.trim());
    }

    if (
      departmentId !== undefined &&
      departmentId !== null
    ) {
      params.append('department_id', String(departmentId));
    }

    if (status) {
      params.append('status', status);
    }

    if (page !== undefined && page > 0) {
      params.append('page', String(page));
    }

    const query = params.toString();

    const endpoint = `${BASE}${query ? `?${query}` : ''}`;

    return apiRequest<DesignationApiResponse>(
      endpoint,
      'GET'
    );
  },

  // ------------------------------------------------------
  // GET ALL ACTIVE DESIGNATIONS
  // ------------------------------------------------------

  async getActiveDesignations(
    departmentId?: number
  ): Promise<Designation[]> {
    const allRecords: Designation[] = [];
    let page = 1;

    while (true) {
      const response = await this.getDesignations(
        '',
        departmentId,
        'ACTIVE',
        page
      );

      allRecords.push(...normalizeDesignations(response));

      if (
        !('results' in (response as any)) ||
        !(response as any).next
      ) {
        break;
      }

      page += 1;
    }

    return allRecords;
  },

  // ------------------------------------------------------
  // GET ALL DESIGNATIONS WITHOUT STATUS FILTER
  // ------------------------------------------------------

  async getAllDesignations(): Promise<Designation[]> {

    const response = await this.getDesignations();

    return normalizeDesignations(response);
  },

  // ------------------------------------------------------
  // GET DESIGNATIONS BY DEPARTMENT
  // ------------------------------------------------------

  async getDesignationsByDepartment(
    departmentId: number,
    status: 'ACTIVE' | 'INACTIVE' | '' = 'ACTIVE'
  ): Promise<Designation[]> {

    const response = await this.getDesignations(
      '',
      departmentId,
      status
    );

    return normalizeDesignations(response);
  },

  // ------------------------------------------------------
  // SEARCH DESIGNATIONS
  // ------------------------------------------------------

  async searchDesignations(
    search: string,
    status: 'ACTIVE' | 'INACTIVE' | '' = 'ACTIVE'
  ): Promise<Designation[]> {

    const response = await this.getDesignations(
      search,
      undefined,
      status
    );

    return normalizeDesignations(response);
  },

  // ------------------------------------------------------
  // GET SINGLE DESIGNATION
  // ------------------------------------------------------

  async getDesignation(
    id: number
  ): Promise<Designation> {

    return apiRequest<Designation>(
      `${BASE}${id}/`,
      'GET'
    );
  },

  // ------------------------------------------------------
  // CREATE DESIGNATION
  // ------------------------------------------------------

  async createDesignation(
    data: DesignationCreateData
  ): Promise<Designation> {

    return apiRequest<Designation>(
      BASE,
      'POST',
      data
    );
  },

  // ------------------------------------------------------
  // UPDATE DESIGNATION
  // ------------------------------------------------------

  async updateDesignation(
    id: number,
    data: DesignationUpdateData
  ): Promise<Designation> {

    return apiRequest<Designation>(
      `${BASE}${id}/`,
      'PATCH',
      data
    );
  },

  // ------------------------------------------------------
  // ACTIVATE DESIGNATION
  // ------------------------------------------------------

  async activateDesignation(
    id: number
  ): Promise<Designation> {

    return apiRequest<Designation>(
      `${BASE}${id}/`,
      'PATCH',
      {
        status: 'ACTIVE',
      }
    );
  },

  // ------------------------------------------------------
  // DEACTIVATE DESIGNATION
  // ------------------------------------------------------

  async deactivateDesignation(
    id: number
  ): Promise<Designation> {

    return apiRequest<Designation>(
      `${BASE}${id}/`,
      'PATCH',
      {
        status: 'INACTIVE',
      }
    );
  },

  // ------------------------------------------------------
  // DELETE DESIGNATION
  // ------------------------------------------------------

  async deleteDesignation(
    id: number
  ): Promise<void> {

    return apiRequest<void>(
      `${BASE}${id}/`,
      'DELETE'
    );
  },

};

export default designationService;