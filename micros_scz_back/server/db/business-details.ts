import { inArray } from 'drizzle-orm';
import type { getDb } from './index.ts';
import { businessLocations, businessOffers } from './schema.ts';

export function groupByBusiness<T extends { businessId: string }>(rows: T[]) {
  const groups = new Map<string, T[]>();
  for (const detail of rows) {
    const { businessId } = detail;
    const items = groups.get(businessId) ?? [];
    items.push(detail);
    groups.set(businessId, items);
  }
  return groups;
}

export async function withBusinessDetails<T extends { id: string }>(
  db: NonNullable<ReturnType<typeof getDb>>,
  rows: T[]
) {
  const ids = rows.map(row => row.id);
  if (!ids.length) return [];
  const [locations, offers] = await Promise.all([
    db.select({
      businessId: businessLocations.businessId,
      id: businessLocations.id,
      name: businessLocations.name,
      lat: businessLocations.lat,
      lon: businessLocations.lon,
      addressDir: businessLocations.addressDir,
    }).from(businessLocations).where(inArray(businessLocations.businessId, ids)),
    db.select({
      businessId: businessOffers.businessId,
      id: businessOffers.id,
      name: businessOffers.name,
      type: businessOffers.type,
      tags: businessOffers.tags,
    }).from(businessOffers).where(inArray(businessOffers.businessId, ids)),
  ]);
  const locationsById = groupByBusiness(locations);
  const offersById = groupByBusiness(offers);
  return rows.map(row => ({
    ...row,
    locations: locationsById.get(row.id) ?? [],
    offers: offersById.get(row.id) ?? [],
  }));
}
