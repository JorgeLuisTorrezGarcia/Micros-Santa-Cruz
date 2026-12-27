export interface POIItem {
  id: string | number;
  name: string;
  category: string;
  lat: number;
  lon: number;
  dir?: string;
  desc?: string;
}

export type PlaceVisibility =
  | 'private'
  | 'public_pending'
  | 'public_approved'
  | 'rejected';

export interface PlaceCategoryItem {
  id: string;
  slug: string;
  name: string;
  iconKey?: string;
  colorHex?: string;
  status: 'approved' | 'pending' | 'rejected';
  source: 'static' | 'community';
  createdByUserId?: string | null;
}

export interface CommunityPOIItem extends POIItem {
  categoryId?: string;
  categorySlug?: string;
  visibility?: PlaceVisibility;
  ownerUserId?: string;
  moderationNote?: string;
  source?: 'static' | 'community';
  createdAt?: string;
}
