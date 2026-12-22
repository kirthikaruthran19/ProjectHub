import { apiRequest } from './api';

import type {
  DashboardSummary,
  ProjectPerformance,
  TeamPerformance,
  EmployeePerformance,
  SubmissionAnalytics,
} from '../types/report';

// Dashboard summary
export const getDashboardSummary = () => {
  return apiRequest<DashboardSummary>(
    '/reports/dashboard/',
    'GET',
    undefined,
    true
  );
};

// Project performance
export const getProjectPerformance = () => {
  return apiRequest<ProjectPerformance[]>(
    '/reports/projects/',
    'GET',
    undefined,
    true
  );
};

// Team performance
export const getTeamPerformance = () => {
  return apiRequest<TeamPerformance[]>(
    '/reports/teams/',
    'GET',
    undefined,
    true
  );
};

// Employee performance
export const getEmployeePerformance = () => {
  return apiRequest<EmployeePerformance[]>(
    '/reports/employees/',
    'GET',
    undefined,
    true
  );
};

// Submission analytics
export const getSubmissionAnalytics = () => {
  return apiRequest<SubmissionAnalytics[]>(
    '/reports/submissions/',
    'GET',
    undefined,
    true
  );
};