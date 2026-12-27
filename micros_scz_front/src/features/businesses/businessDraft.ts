import {
  BUSINESS_CATEGORIES,
  type BusinessOfferType,
  type BusinessOwnerItem,
  type BusinessProfileInput,
} from '../../domain/businesses.ts';
import type { Coordinates } from '../../domain/geo.ts';

export interface LocationDraft {
  key: string;
  name: string;
  lat: string;
  lon: string;
  addressDir: string;
}

export interface OfferDraft {
  key: string;
  name: string;
  type: BusinessOfferType;
  tags: string;
}

export interface BusinessDraft {
  name: string;
  category: BusinessProfileInput['category'];
  description: string;
  websiteUrl: string;
  phone: string;
  locations: LocationDraft[];
  offers: OfferDraft[];
}

export const emptyLocation = (key: string): LocationDraft => ({
  key,
  name: '',
  lat: '',
  lon: '',
  addressDir: '',
});

export function createDraft(business: BusinessOwnerItem | null): BusinessDraft {
  if (!business) {
    return {
      name: '',
      category: BUSINESS_CATEGORIES[0],
      description: '',
      websiteUrl: '',
      phone: '',
      locations: [emptyLocation('primary')],
      offers: [],
    };
  }

  return {
    name: business.name,
    category: business.category,
    description: business.description || '',
    websiteUrl: business.websiteUrl || '',
    phone: business.phone || '',
    locations: business.locations.map((location) => ({
      key: location.id,
      name: location.name || '',
      lat: String(location.lat),
      lon: String(location.lon),
      addressDir: location.addressDir || '',
    })),
    offers: business.offers.map((offer) => ({
      key: offer.id,
      name: offer.name,
      type: offer.type,
      tags: offer.tags.join(', '),
    })),
  };
}

export function withPickedLocation(draft: BusinessDraft, key: string, [lon, lat]: Coordinates): BusinessDraft {
  return {
    ...draft,
    locations: draft.locations.map((location) =>
      location.key === key
        ? { ...location, lon: lon.toFixed(6), lat: lat.toFixed(6) }
        : location
    ),
  };
}

export function toPayload(draft: BusinessDraft): BusinessProfileInput {
  return {
    name: draft.name.trim(),
    category: draft.category,
    description: draft.description.trim() || null,
    websiteUrl: draft.websiteUrl.trim() || null,
    phone: draft.phone.trim() || null,
    locations: draft.locations.map((location) => ({
      name: location.name.trim() || null,
      lat: Number(location.lat),
      lon: Number(location.lon),
      addressDir: location.addressDir.trim() || null,
    })),
    offers: draft.offers.map((offer) => ({
      name: offer.name.trim(),
      type: offer.type,
      tags: offer.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
    })),
  };
}
