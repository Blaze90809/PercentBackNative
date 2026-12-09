import { CreateRacePayload, Race, UpdateRacePayload } from './race-utils';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'https://nordicracetrack.com'
).replace(/\/+$/, '');

export const PRIVACY_POLICY_URL = `${API_BASE_URL}/privacy`;

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  notifyOnUnauthorized?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, notifyOnUnauthorized = true } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Network error. Please check your connection and try again.');
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && notifyOnUnauthorized && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const serverMessage =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(response.status, serverMessage);
  }

  return data as T;
}

export async function loginApi(email: string, password: string): Promise<{ token: string }> {
  return request<{ token: string }>('/api/login', {
    method: 'POST',
    body: { username: email.trim(), password },
    notifyOnUnauthorized: false,
  });
}

export async function registerApi(email: string, password: string): Promise<void> {
  await request('/api/register', {
    method: 'POST',
    body: { username: email.trim(), password },
    notifyOnUnauthorized: false,
  });
}

export async function forgotPasswordApi(email: string): Promise<{ message?: string }> {
  return request<{ message?: string }>('/api/forgot-password', {
    method: 'POST',
    body: { email: email.trim() },
    notifyOnUnauthorized: false,
  });
}

export async function getRacesApi(token: string): Promise<Race[]> {
  const data = await request<Race[] | null>('/api/races/', {
    method: 'GET',
    token,
  });
  return Array.isArray(data) ? data : [];
}

export async function createRaceApi(token: string, payload: CreateRacePayload): Promise<void> {
  await request('/api/races/create', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function deleteRaceApi(token: string, id: string): Promise<void> {
  await request(`/api/races/delete/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function updateRaceApi(
  token: string,
  id: string,
  payload: UpdateRacePayload
): Promise<Race> {
  return request<Race>(`/api/races/update/${encodeURIComponent(id)}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export async function deleteAccountApi(token: string, password: string): Promise<void> {
  await request('/api/account/delete', {
    method: 'POST',
    token,
    body: { password },
    notifyOnUnauthorized: false,
  });
}
