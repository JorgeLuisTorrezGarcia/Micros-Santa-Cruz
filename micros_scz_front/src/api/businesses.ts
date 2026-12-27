import { apiRequest, readPages } from './apiClient.ts';
import type {
  BusinessOwnerItem,
  BusinessProfileInput,
  BusinessSearchResult,
} from '../domain/businesses.ts';

export async function fetchMyBusinesses(signal?: AbortSignal): Promise<BusinessOwnerItem[]> {
  const response = await readPages<{ businesses: BusinessOwnerItem[] }>(
    '/api/businesses/mine', signal
  );
  return response.businesses;
}

export async function createBusiness(
  payload: BusinessProfileInput
): Promise<BusinessOwnerItem> {
  const response = await apiRequest<{ business: BusinessOwnerItem }>(
    '/api/businesses',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.business;
}

export async function updateBusiness(
  id: string,
  payload: BusinessProfileInput
): Promise<{ business?: BusinessOwnerItem; revision?: { status: 'pending' } }> {
  return apiRequest(`/api/businesses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function searchBusinesses(
  query: string, signal?: AbortSignal
): Promise<BusinessSearchResult[]> {
  const response = await apiRequest<{ businesses: BusinessSearchResult[] }>(
    `/api/businesses/search?q=${encodeURIComponent(query)}`, { signal }
  );
  return response.businesses;
}
