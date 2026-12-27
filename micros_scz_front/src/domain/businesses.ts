export const BUSINESS_CATEGORIES = [
  'Ropa y moda',
  'Calzados',
  'Restaurantes y cafeterías',
  'Alimentos y bebidas',
  'Salud y bienestar',
  'Servicios profesionales',
  'Hogar y decoración',
  'Otros',
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];
export type BusinessStatus =
  | 'pending'
  | 'public_approved'
  | 'rejected'
  | 'archived';

export type BusinessOfferType = 'product' | 'service';

export interface BusinessOfferInput {
  name: string;
  type: BusinessOfferType;
  tags: string[];
}

export interface BusinessOfferItem extends BusinessOfferInput {
  id: string;
  businessId: string;
}

export interface BusinessLocationInput {
  name: string | null;
  lat: number;
  lon: number;
  addressDir: string | null;
}

export interface BusinessProfileInput {
  name: string;
  category: BusinessCategory;
  description: string | null;
  websiteUrl: string | null;
  phone: string | null;
  locations: BusinessLocationInput[];
  offers: BusinessOfferInput[];
}

export interface BusinessLocationItem extends BusinessLocationInput {
  id: string;
  businessId: string;
}

export interface BusinessRevisionItem {
  id: string;
  payload: BusinessProfileInput;
  createdAt: string;
}

export interface BusinessOwnerItem extends BusinessProfileInput {
  id: string;
  ownerUserId: string;
  status: BusinessStatus;
  moderationNote: string | null;
  createdAt: string;
  updatedAt: string;
  locations: BusinessLocationItem[];
  offers: BusinessOfferItem[];
  pendingRevision: BusinessRevisionItem | null;
}

export interface BusinessSearchResult {
  id: string;
  name: string;
  category: BusinessCategory;
  description: string | null;
  websiteUrl: string | null;
  phone: string | null;
  locations: BusinessLocationItem[];
  offers: BusinessOfferItem[];
}
