import { apiRequest } from './api';

import {
  Client,
  ClientPayload,
  ClientActivity,
} from '../types/client';

const BASE = '/clients/';

// GET ALL CLIENTS
export const getClients = async (
  search = '',
  status = '',
  industry = ''
): Promise<Client[]> => {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.append('search', search.trim());
  }

  if (status) {
    params.append('status', status);
  }

  if (industry.trim()) {
    params.append('industry', industry.trim());
  }

  const query = params.toString();

  const response = await apiRequest<any>(
    `${BASE}${query ? `?${query}` : ''}`,
    'GET'
  );

  // Supports both paginated and non-paginated DRF responses.
  return Array.isArray(response)
    ? response
    : response.results ?? [];
};

// GET SINGLE CLIENT
export const getClientById = async (
  id: number
): Promise<Client> => {
  return apiRequest<Client>(
    `${BASE}${id}/`,
    'GET'
  );
};

// CREATE CLIENT
export const createClient = async (
  payload: ClientPayload
): Promise<Client> => {
  return apiRequest<Client>(
    BASE,
    'POST',
    payload
  );
};

// UPDATE CLIENT
export const updateClient = async (
  id: number,
  payload: Partial<ClientPayload>
): Promise<Client> => {
  return apiRequest<Client>(
    `${BASE}${id}/`,
    'PATCH',
    payload
  );
};

// DELETE CLIENT
export const deleteClient = async (
  id: number
): Promise<void> => {
  await apiRequest(
    `${BASE}${id}/`,
    'DELETE'
  );
};

// ACTIVATE CLIENT
export const activateClient = async (
  id: number
) => {
  return apiRequest(
    `${BASE}${id}/activate/`,
    'POST'
  );
};

// DEACTIVATE CLIENT
export const deactivateClient = async (
  id: number
) => {
  return apiRequest(
    `${BASE}${id}/deactivate/`,
    'POST'
  );
};

// GET CLIENT ACTIVITY HISTORY
export const getClientActivity = async (
  id: number
): Promise<ClientActivity[]> => {
  const response = await apiRequest<any>(
    `${BASE}${id}/activity-history/`,
    'GET'
  );

  return response.data ?? [];
};