import { apiRequest } from './apiClient.ts';
import type { UserProfile } from '../domain/account.ts';

export interface ApiHealthStatus {
  ok: boolean;
  service: string;
  database: {
    configured: boolean;
    connected: boolean;
    latencyMs?: number;
    error?: string;
  };
  googleAuthConfigured: boolean;
  geminiConfigured: boolean;
}

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  return apiRequest<ApiHealthStatus>('/api/health');
}

export async function authenticateWithGoogleToken(
  idToken: string, signal?: AbortSignal
): Promise<{ user: UserProfile }> {
  return apiRequest<{ user: UserProfile }>(
    '/api/auth/session',
    {
      method: 'POST',
      signal,
      body: JSON.stringify({ idToken }),
    }
  );
}

export async function closeSession(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<UserProfile | null> {
  const res = await apiRequest<{ user: UserProfile | null }>('/api/auth/me', { signal });
  return res.user;
}
