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
  geminiEnabled: boolean;
}

export async function fetchApiHealth(signal?: AbortSignal): Promise<ApiHealthStatus> {
  return apiRequest<ApiHealthStatus>('/api/health', { signal });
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

export async function emailUpdates(accountId: string, signal: AbortSignal, enabled?: boolean) {
  const change = enabled === undefined ? {} : {
    method: 'PATCH',
    body: JSON.stringify(enabled
      ? { accountId, enabled, noticeVersion: '2026-12-27' }
      : { accountId, enabled }),
  };
  const result = await apiRequest<{ accountId: string; enabled: boolean }>(
    '/api/auth/email-updates', { signal, cache: 'no-store', ...change }
  );
  if (result.accountId !== accountId || typeof result.enabled !== 'boolean') {
    throw new Error('No se pudo confirmar la preferencia de esta cuenta.');
  }
  return result.enabled;
}
