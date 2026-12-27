import { apiRequest, readPages } from './apiClient.ts';
import type { BusinessCategory, BusinessOfferItem, BusinessProfileInput } from '../domain/businesses.ts';
import type { PlaceVisibility } from '../domain/places.ts';
import type { FeedbackItem, TransportComplaintItem } from '../domain/reports.ts';

export interface ModerationQueue {
  pendingPlaces: Array<{
    id: string;
    name: string;
    categoryId: string;
    categoryName: string;
    lat: number;
    lon: number;
    addressDir: string | null;
    description: string | null;
    visibility: PlaceVisibility;
    ownerEmail: string;
    ownerName: string;
    createdAt: string;
  }>;
  pendingCategories: Array<{
    id: string;
    slug: string;
    name: string;
    status: 'approved' | 'pending' | 'rejected';
    createdAt: string;
  }>;
  pendingBusinesses: Array<{
    id: string;
    name: string;
    category: BusinessCategory;
    description: string | null;
    websiteUrl: string | null;
    phone: string | null;
    ownerName: string;
    ownerEmail: string;
    createdAt: string;
    locations: Array<{
      name: string | null;
      lat: number;
      lon: number;
      addressDir: string | null;
    }>;
    offers: BusinessOfferItem[];
  }>;
  publicBusinesses: Array<{
    id: string;
    name: string;
    category: BusinessCategory;
    updatedAt: string;
  }>;
  pendingBusinessRevisions: Array<{
    id: string;
    businessId: string;
    businessName: string;
    payload: BusinessProfileInput;
    ownerName: string;
    ownerEmail: string;
    createdAt: string;
  }>;
  openFeedback: FeedbackItem[];
  openComplaints: TransportComplaintItem[];
}

export async function fetchModerationQueue(signal?: AbortSignal): Promise<ModerationQueue> {
  return readPages<ModerationQueue>('/api/admin/moderation', signal);
}

export async function moderateEntity(
  entity:
    | 'place'
    | 'category'
    | 'feedback'
    | 'complaint'
    | 'business'
    | 'business_revision',
  id: string,
  status: string,
  moderationNote?: string
): Promise<void> {
  await apiRequest(`/api/admin/moderation/${entity}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, moderationNote }),
  });
}
