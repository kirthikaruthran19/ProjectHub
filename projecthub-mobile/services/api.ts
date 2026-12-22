import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// ==========================================================
// API CONFIGURATION
// ==========================================================

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || ''
).replace(/\/+$/, '');

const API_ROOT = BASE_URL ? `${BASE_URL}/api` : '';


// ==========================================================
// PROJECTHUB AUTHENTICATION STORAGE KEYS
// These must match verify-otp.tsx
// ==========================================================

const STORAGE_KEYS = {
  access: 'projecthub_access_token',
  refresh: 'projecthub_refresh_token',
  rememberMe: 'projecthub_remember_me',
  user: 'projecthub_user',
};


// ==========================================================
// API ERROR CLASS
// ==========================================================

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data: any = {}) {
    super(message);

    this.name = 'ApiError';
    this.status = status;
    this.data = data;

    Object.setPrototypeOf(this, ApiError.prototype);
  }
}


// ==========================================================
// GET ACCESS TOKEN
// ==========================================================

export async function getAccessToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        return null;
      }

      return (
        sessionStorage.getItem(STORAGE_KEYS.access) ||
        localStorage.getItem(STORAGE_KEYS.access)
      );
    }

    return await SecureStore.getItemAsync(STORAGE_KEYS.access);

  } catch (error) {
    console.error('ProjectHub: Unable to retrieve access token:', error);
    return null;
  }
}


// ==========================================================
// GET REFRESH TOKEN
// ==========================================================

export async function getRefreshToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        return null;
      }

      return (
        sessionStorage.getItem(STORAGE_KEYS.refresh) ||
        localStorage.getItem(STORAGE_KEYS.refresh)
      );
    }

    return await SecureStore.getItemAsync(STORAGE_KEYS.refresh);

  } catch (error) {
    console.error('Unable to retrieve refresh token:', error);
    return null;
  }
}


// ==========================================================
// CLEAR AUTHENTICATION STORAGE
// ==========================================================

export async function clearAuthStorage(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(STORAGE_KEYS.access);
        sessionStorage.removeItem(STORAGE_KEYS.refresh);
        sessionStorage.removeItem(STORAGE_KEYS.user);

        localStorage.removeItem(STORAGE_KEYS.access);
        localStorage.removeItem(STORAGE_KEYS.refresh);
        localStorage.removeItem(STORAGE_KEYS.rememberMe);
        localStorage.removeItem(STORAGE_KEYS.user);
      }

      return;
    }

    await SecureStore.deleteItemAsync(STORAGE_KEYS.access);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.refresh);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.rememberMe);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.user);

  } catch (error) {
    console.error('Unable to clear authentication storage:', error);
  }
}


// ==========================================================
// API ERROR MESSAGE HANDLER
// ==========================================================

function getErrorMessage(data: any, status: number): string {

  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  if (typeof data?.message === 'string') {
    return data.message;
  }

  if (typeof data?.detail === 'string') {
    return data.detail;
  }

  if (typeof data?.error === 'string') {
    return data.error;
  }

  if (data?.errors) {
    const firstError = Object.values(data.errors)
      .flat()
      .find((value) => typeof value === 'string');

    if (firstError) {
      return firstError as string;
    }
  }

  if (data && typeof data === 'object') {
    for (const [field, value] of Object.entries(data)) {

      if (Array.isArray(value) && value.length > 0) {
        return `${field}: ${value[0]}`;
      }

      if (typeof value === 'string') {
        return value;
      }
    }
  }

  switch (status) {
    case 400:
      return 'Invalid request. Please check the entered details.';

    case 401:
      return 'Your session has expired. Please log in again.';

    case 403:
      return 'You do not have permission to perform this action.';

    case 404:
      return 'The requested resource was not found.';

    case 500:
      return 'Internal server error. Please try again later.';

    default:
      return 'Something went wrong. Please try again.';
  }
}


// ==========================================================
// RESPONSE PARSER
// ==========================================================

async function parseResponse(response: Response): Promise<any> {

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');

  if (contentType?.includes('application/json')) {
    return await response.json().catch(() => ({}));
  }

  const text = await response.text().catch(() => '');

  return text || {};
}


// ==========================================================
// MAIN API REQUEST FUNCTION
// ==========================================================

export async function apiRequest<T = any>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'POST',
  body?: any,
  requiresAuth: boolean = true
): Promise<T> {

  if (!API_ROOT) {
    throw new Error(
      'API configuration is missing. Please configure EXPO_PUBLIC_API_URL.'
    );
  }

  try {

    // ----------------------------------------------
    // GET AUTHENTICATION TOKEN
    // ----------------------------------------------

    const token = requiresAuth
      ? await getAccessToken()
      : null;

    // ----------------------------------------------
    // REQUEST HEADERS
    // ----------------------------------------------

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // ----------------------------------------------
    // REQUEST BODY
    // ----------------------------------------------

    let requestBody: BodyInit | undefined;

    if (body !== undefined && body !== null) {

      if (typeof FormData !== 'undefined' && body instanceof FormData) {

        requestBody = body;

      } else {

        headers['Content-Type'] = 'application/json';

        requestBody = JSON.stringify(body);
      }
    }

    // ----------------------------------------------
    // NORMALIZE ENDPOINT
    // ----------------------------------------------

    const normalizedEndpoint = endpoint.startsWith('/')
      ? endpoint
      : `/${endpoint}`;

    // ----------------------------------------------
    // SEND REQUEST
    // ----------------------------------------------

    const response = await fetch(
      `${API_ROOT}${normalizedEndpoint}`,
      {
        method,
        headers,
        ...(requestBody !== undefined
          ? { body: requestBody }
          : {}),
      }
    );

    // ----------------------------------------------
    // PARSE RESPONSE
    // ----------------------------------------------

    const data = await parseResponse(response);

    // ----------------------------------------------
    // HANDLE API ERRORS
    // ----------------------------------------------

    if (!response.ok) {

      const message = getErrorMessage(
        data,
        response.status
      );

      throw new ApiError(
        message,
        response.status,
        data
      );
    }

    return data as T;

  } catch (error: any) {

    if (error instanceof ApiError) {
      throw error;
    }

    console.error('ProjectHub API Error:', error);

    if (
      error instanceof TypeError ||
      error?.message?.includes('Network request failed')
    ) {
      throw new Error(
        'Unable to connect to ProjectHub. Please check your backend server and API URL.'
      );
    }

    throw new Error(
      error?.message || 'Something went wrong. Please try again.'
    );
  }
}


// ==========================================================
// DEFAULT EXPORT
// ==========================================================

export default apiRequest;