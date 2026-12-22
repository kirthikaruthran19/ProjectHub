import { apiRequest } from './api';

import {
  Team,
  TeamPayload,
  TeamMember,
  TeamMemberPayload,
  TeamActivity,
} from '../types/team';

const BASE_URL = '/teams/';

/* --------------------------------
   RESPONSE NORMALIZATION
-------------------------------- */

const getResults = <T>(response: any): T[] => {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  return [];
};

/* --------------------------------
   TEAM LIST
-------------------------------- */

export const getTeams = async (
  search = '',
  department = '',
  status = '',
  page = 1
): Promise<Team[]> => {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.append('search', search.trim());
  }

  if (department) {
    params.append('department', department);
  }

  if (status) {
    params.append('status', status);
  }

  if (page > 1) {
    params.append('page', String(page));
  }

  const query = params.toString();

  const response = await apiRequest<any>(
    `${BASE_URL}${query ? `?${query}` : ''}`,
    'GET'
  );

  return getResults<Team>(response);
};

/* --------------------------------
   TEAM DETAILS
-------------------------------- */

export const getTeamById = async (
  id: number
): Promise<Team> => {
  return apiRequest<Team>(
    `${BASE_URL}${id}/`,
    'GET'
  );
};

/* --------------------------------
   CREATE TEAM
-------------------------------- */

export const createTeam = async (
  payload: TeamPayload
): Promise<Team> => {
  return apiRequest<Team>(
    BASE_URL,
    'POST',
    payload
  );
};

/* --------------------------------
   UPDATE TEAM
-------------------------------- */

export const updateTeam = async (
  id: number,
  payload: Partial<TeamPayload>
): Promise<Team> => {
  return apiRequest<Team>(
    `${BASE_URL}${id}/`,
    'PATCH',
    payload
  );
};

/* --------------------------------
   DELETE TEAM
-------------------------------- */

export const deleteTeam = async (
  id: number
): Promise<void> => {
  await apiRequest(
    `${BASE_URL}${id}/`,
    'DELETE'
  );
};

/* --------------------------------
   ACTIVATE TEAM
-------------------------------- */

export const activateTeam = async (
  id: number
): Promise<any> => {
  return apiRequest(
    `${BASE_URL}${id}/activate/`,
    'POST'
  );
};

/* --------------------------------
   DEACTIVATE TEAM
-------------------------------- */

export const deactivateTeam = async (
  id: number
): Promise<any> => {
  return apiRequest(
    `${BASE_URL}${id}/deactivate/`,
    'POST'
  );
};

/* --------------------------------
   ASSIGN TEAM LEADER
-------------------------------- */

export const assignTeamLeader = async (
  teamId: number,
  teamLeaderId: number
): Promise<any> => {
  return apiRequest(
    `${BASE_URL}${teamId}/assign-leader/`,
    'POST',
    {
      team_leader: teamLeaderId,
    }
  );
};

/* --------------------------------
   REMOVE TEAM LEADER
-------------------------------- */

export const removeTeamLeader = async (
  teamId: number
): Promise<any> => {
  return apiRequest(
    `${BASE_URL}${teamId}/remove-leader/`,
    'POST'
  );
};

/* --------------------------------
   GET TEAM MEMBERS
-------------------------------- */

export const getTeamMembers = async (
  teamId: number
): Promise<TeamMember[]> => {
  const response = await apiRequest<any>(
    `${BASE_URL}${teamId}/members/`,
    'GET'
  );

  return getResults<TeamMember>(response);
};

/* --------------------------------
   ADD TEAM MEMBER
-------------------------------- */

export const addTeamMember = async (
  teamId: number,
  payload: TeamMemberPayload
): Promise<any> => {
  return apiRequest(
    `${BASE_URL}${teamId}/add-member/`,
    'POST',
    payload
  );
};

/* --------------------------------
   REMOVE TEAM MEMBER
-------------------------------- */

export const removeTeamMember = async (
  teamId: number,
  employeeId: number
): Promise<any> => {
  return apiRequest(
    `${BASE_URL}${teamId}/remove-member/`,
    'POST',
    {
      employee: employeeId,
    }
  );
};

/* --------------------------------
   TEAM ACTIVITY HISTORY
-------------------------------- */

export const getTeamActivity = async (
  teamId: number
): Promise<TeamActivity[]> => {
  const response = await apiRequest<any>(
    `${BASE_URL}${teamId}/activity-history/`,
    'GET'
  );

  return getResults<TeamActivity>(response);
};