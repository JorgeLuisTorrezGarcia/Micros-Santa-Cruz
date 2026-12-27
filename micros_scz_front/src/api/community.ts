import { apiRequest, readPages } from './apiClient.ts';
import type { FavoriteRouteItem } from '../domain/account.ts';
import type { CommunityPOIItem, PlaceCategoryItem, PlaceVisibility } from '../domain/places.ts';

export interface BootstrapResponse {
  dbConfigured: boolean;
  dbError?: boolean;
  categories: PlaceCategoryItem[];
  places: CommunityPOIItem[];
  favorites: FavoriteRouteItem[];
}

export interface CreatePlacePayload {
  name: string;
  categoryId?: string;
  categoryName?: string;
  lat: number;
  lon: number;
  addressDir?: string | null;
  description?: string | null;
  visibility: 'private' | 'public_pending';
}

export interface CreateFavoritePayload {
  kind: 'line' | 'trip_ab';
  title: string;
  routeId?: string | null;
  originName?: string | null;
  originLat?: number | null;
  originLon?: number | null;
  destName?: string | null;
  destLat?: number | null;
  destLon?: number | null;
  tripSummary?: string | null;
}

export async function bootstrapCommunity(signal?: AbortSignal): Promise<BootstrapResponse> {
  return readPages<BootstrapResponse>('/api/community/bootstrap', signal);
}

export async function createCommunityPlace(
  payload: CreatePlacePayload
): Promise<CommunityPOIItem> {
  const res = await apiRequest<{ place: CommunityPOIItem }>('/api/places', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.place;
}

export async function deleteCommunityPlace(id: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(`/api/places/${id}`, {
    method: 'DELETE',
  });
}

export async function updateCommunityPlaceVisibility(
  id: string,
  visibility: Extract<PlaceVisibility, 'private' | 'public_pending'>
): Promise<void> {
  await apiRequest(`/api/places/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ visibility }),
  });
}

export async function createFavoriteRoute(
  payload: CreateFavoritePayload
): Promise<FavoriteRouteItem> {
  const res = await apiRequest<{ favorite: FavoriteRouteItem }>(
    '/api/favorites',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.favorite;
}

export async function deleteFavoriteRoute(id: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(`/api/favorites/${id}`, {
    method: 'DELETE',
  });
}
