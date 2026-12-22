import { apiRequest } from './api';
import { TeamLeaderDashboardData } from './teamLeaderDashboard';

export async function getTeamLeaderDashboard(): Promise<TeamLeaderDashboardData> {
  return apiRequest<TeamLeaderDashboardData>(
    '/team-lead/dashboard/',
    'GET'
  );
}

