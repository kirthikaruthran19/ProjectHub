import { apiRequest } from './api';

import {
  AllSystemSettings,
  GeneralSettings,
  SecuritySettings,
  ChatSettings,
  SettingsActivityResponse,
} from '../types/systemSettings';

export const getAllSystemSettings = async (): Promise<AllSystemSettings> => {
  return apiRequest<AllSystemSettings>(
    '/settings/',
    'GET',
    undefined,
    true
  );
};

export const getGeneralSettings = async (): Promise<{
  message: string;
  data: GeneralSettings;
}> => {
  return apiRequest(
    '/settings/general/',
    'GET',
    undefined,
    true
  );
};

export const updateGeneralSettings = async (
  data: Partial<GeneralSettings> | FormData
): Promise<{ message: string; data: GeneralSettings }> => {
  return apiRequest(
    '/settings/general/',
    'PATCH',
    data,
    true
  );
};

export const getSecuritySettings = async (): Promise<{
  message: string;
  data: SecuritySettings;
}> => {
  return apiRequest(
    '/settings/security/',
    'GET',
    undefined,
    true
  );
};

export const updateSecuritySettings = async (
  data: Partial<SecuritySettings>
): Promise<{ message: string; data: SecuritySettings }> => {
  return apiRequest(
    '/settings/security/',
    'PATCH',
    data,
    true
  );
};

export const getChatSettings = async (): Promise<{
  message: string;
  data: ChatSettings;
}> => {
  return apiRequest(
    '/settings/chat/',
    'GET',
    undefined,
    true
  );
};

export const updateChatSettings = async (
  data: Partial<ChatSettings>
): Promise<{ message: string; data: ChatSettings }> => {
  return apiRequest(
    '/settings/chat/',
    'PATCH',
    data,
    true
  );
};

export const getSettingsActivity = async (
  section?: 'GENERAL' | 'SECURITY' | 'CHAT'
): Promise<SettingsActivityResponse> => {
  const endpoint = section
    ? `/settings/activity-history/?section=${section}`
    : '/settings/activity-history/';

  return apiRequest<SettingsActivityResponse>(
    endpoint,
    'GET',
    undefined,
    true
  );
};