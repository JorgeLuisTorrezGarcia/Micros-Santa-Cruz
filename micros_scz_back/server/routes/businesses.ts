import { Router } from 'express';
import { and, desc, eq, exists, ilike, or, sql } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import {
  businesses,
  businessLocations,
  businessOffers,
  businessRevisions,
} from '../db/schema.ts';
import { createBusinessSchema } from '../db/validation.ts';
import { requireAuth } from '../middleware/auth.ts';
import {
  getBusinessSearchTerms,
  getBusinessSearchVariants,
  matchesBusinessSearch,
} from '../utils/business-search.ts';

export const businessesRouter = Router();

businessesRouter.get('/businesses/search', async (req, res) => {
  const db = getDb();
  if (!db) {
    res.status(503).json({ error: 'El directorio no está disponible temporalmente.' });
    return;
  }

  const query =
    typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
  const terms = getBusinessSearchTerms(query);
  if (terms.length === 0) {
    res.json({ businesses: [] });
    return;
  }

  try {
    const conditions = terms.map((term) =>
      or(
        ...getBusinessSearchVariants(term).flatMap((variant) => {
          const pattern = `%${variant}%`;
          return [
            ilike(businesses.name, pattern),
            ilike(businesses.category, pattern),
            ilike(businesses.description, pattern),
          ];
        }),
        exists(
          db
            .select({ id: businessOffers.id })
            .from(businessOffers)
            .where(
              and(
                eq(businessOffers.businessId, businesses.id),
                or(
                  ...getBusinessSearchVariants(term).flatMap((variant) => {
                    const pattern = `%${variant}%`;
                    return [
                      ilike(businessOffers.name, pattern),
                      ilike(sql`array_to_string(${businessOffers.tags}, ' ')`, pattern),
                    ];
                  })
                ),
              ),
            )
        )
      )
    )
    const candidates = await db
      .select()
      .from(businesses)
      .where(
        and(eq(businesses.status, 'public_approved'), ...conditions)
      )
      .orderBy(desc(businesses.updatedAt))
      .limit(100);

    const candidatesWithOffers = await Promise.all(
      candidates.map(async (business) => {
        const [locations, offers] = await Promise.all([
          db
            .select({
              id: businessLocations.id,
              name: businessLocations.name,
              lat: businessLocations.lat,
              lon: businessLocations.lon,
              addressDir: businessLocations.addressDir,
            })
            .from(businessLocations)
            .where(eq(businessLocations.businessId, business.id)),
          db
            .select({
              id: businessOffers.id,
              name: businessOffers.name,
              type: businessOffers.type,
              tags: businessOffers.tags,
            })
            .from(businessOffers)
            .where(eq(businessOffers.businessId, business.id)),
        ]);
        const searchableFields = [
          business.name,
          business.category,
          business.description,
          ...offers.flatMap((offer) => [offer.name, ...offer.tags]),
        ];
        return {
          business,
          locations,
          offers,
          score: terms.filter((term) =>
            matchesBusinessSearch(term, searchableFields)
          ).length,
          matches: matchesBusinessSearch(query, searchableFields),
        };
      })
    );

    const results = candidatesWithOffers
      .filter(({ matches }) => matches)
      .sort((first, second) => second.score - first.score)
      .map(({ business, locations, offers }) => {
        return {
          id: business.id,
          name: business.name,
          category: business.category,
          description: business.description,
          websiteUrl: business.websiteUrl,
          phone: business.phone,
          locations,
          offers,
        };
      })
      .slice(0, 30);

    res.json({ businesses: results });
  } catch (error: unknown) {
    console.error('[Businesses] GET /businesses/search error:', error);
    res.status(500).json({ error: 'No pudimos completar la búsqueda de negocios.' });
  }
});

businessesRouter.get('/businesses/mine', requireAuth, async (req, res) => {
  const db = getDb();
  if (!db) {
    res.status(503).json({ error: 'La administración de negocios no está disponible temporalmente.' });
    return;
  }

  try {
    const ownerBusinesses = await db
      .select()
      .from(businesses)
      .where(eq(businesses.ownerUserId, req.user!.id))
      .orderBy(desc(businesses.createdAt));

    const results = await Promise.all(
      ownerBusinesses.map(async (business) => {
        const [locations, offers, pendingRevision] = await Promise.all([
          db
            .select()
            .from(businessLocations)
            .where(eq(businessLocations.businessId, business.id)),
          db
            .select()
            .from(businessOffers)
            .where(eq(businessOffers.businessId, business.id)),
          db
            .select({
              id: businessRevisions.id,
              payload: businessRevisions.payload,
              createdAt: businessRevisions.createdAt,
            })
            .from(businessRevisions)
            .where(
              and(
                eq(businessRevisions.businessId, business.id),
                eq(businessRevisions.status, 'pending')
              )
            )
            .orderBy(desc(businessRevisions.createdAt))
            .limit(1),
        ]);
        return {
          id: business.id,
          ownerUserId: business.ownerUserId,
          name: business.name,
          category: business.category,
          description: business.description,
          websiteUrl: business.websiteUrl,
          phone: business.phone,
          status: business.status,
          moderatedByUserId: business.moderatedByUserId,
          moderationNote: business.moderationNote,
          createdAt: business.createdAt,
          updatedAt: business.updatedAt,
          locations,
          offers,
          pendingRevision: pendingRevision[0] || null,
        };
      })
    );

    res.json({ businesses: results });
  } catch (error: unknown) {
    console.error('[Businesses] GET /businesses/mine error:', error);
    res.status(500).json({ error: 'No pudimos cargar tus negocios.' });
  }
});

businessesRouter.post('/businesses', requireAuth, async (req, res) => {
  const db = getDb();
  if (!db) {
    res.status(503).json({ error: 'La administración de negocios no está disponible temporalmente.' });
    return;
  }

  const parsed = createBusinessSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Revisa los datos del negocio.' });
    return;
  }

  try {
    const created = await db.transaction(async (tx) => {
      const [business] = await tx
        .insert(businesses)
        .values({
          ownerUserId: req.user!.id,
          name: parsed.data.name,
          category: parsed.data.category,
          description: parsed.data.description,
          websiteUrl: parsed.data.websiteUrl,
          phone: parsed.data.phone,
          status: 'pending',
        })
        .returning();

      const locations = await tx
        .insert(businessLocations)
        .values(
          parsed.data.locations.map((location) => ({
            businessId: business.id,
            name: location.name,
            lat: location.lat,
            lon: location.lon,
            addressDir: location.addressDir,
          }))
        )
        .returning();

      const offers = parsed.data.offers.length
        ? await tx
            .insert(businessOffers)
            .values(
              parsed.data.offers.map((offer) => ({
                businessId: business.id,
                name: offer.name,
                type: offer.type,
                tags: offer.tags,
              }))
            )
            .returning()
        : [];

      return { ...business, locations, offers, pendingRevision: null };
    });

    res.status(201).json({ business: created });
  } catch (error: unknown) {
    console.error('[Businesses] POST /businesses error:', error);
    res.status(500).json({ error: 'No pudimos registrar el negocio.' });
  }
});

businessesRouter.patch('/businesses/:id', requireAuth, async (req, res) => {
  const db = getDb();
  if (!db) {
    res.status(503).json({ error: 'La administración de negocios no está disponible temporalmente.' });
    return;
  }

  const parsed = createBusinessSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Revisa los datos del negocio.' });
    return;
  }

  try {
    const existing = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, String(req.params.id)))
      .limit(1);
    const business = existing[0];
    if (!business) {
      res.status(404).json({ error: 'No encontramos ese negocio.' });
      return;
    }
    if (business.ownerUserId !== req.user!.id) {
      res.status(403).json({ error: 'No tienes permiso para editar este negocio.' });
      return;
    }

    if (business.status === 'public_approved') {
      const pending = await db
        .select({ id: businessRevisions.id })
        .from(businessRevisions)
        .where(
          and(
            eq(businessRevisions.businessId, business.id),
            eq(businessRevisions.status, 'pending')
          )
        )
        .limit(1);
      if (pending.length > 0) {
        res.status(409).json({ error: 'Ya tienes cambios pendientes de revisión para este negocio.' });
        return;
      }

      const [revision] = await db
        .insert(businessRevisions)
        .values({
          businessId: business.id,
          payload: parsed.data,
          createdByUserId: req.user!.id,
        })
        .returning({ id: businessRevisions.id, status: businessRevisions.status });
      res.status(202).json({ revision });
      return;
    }

    const updated = await db.transaction(async (tx) => {
      const [result] = await tx
        .update(businesses)
        .set({
          name: parsed.data.name,
          category: parsed.data.category,
          description: parsed.data.description,
          websiteUrl: parsed.data.websiteUrl,
          phone: parsed.data.phone,
          status: 'pending',
          moderationNote: null,
          updatedAt: new Date(),
        })
        .where(eq(businesses.id, business.id))
        .returning();

      await tx
        .delete(businessLocations)
        .where(eq(businessLocations.businessId, business.id));
      const locations = await tx
        .insert(businessLocations)
        .values(
          parsed.data.locations.map((location) => ({
            businessId: business.id,
            name: location.name,
            lat: location.lat,
            lon: location.lon,
            addressDir: location.addressDir,
          }))
        )
        .returning();
      await tx
        .delete(businessOffers)
        .where(eq(businessOffers.businessId, business.id));
      const offers = parsed.data.offers.length
        ? await tx
            .insert(businessOffers)
            .values(
              parsed.data.offers.map((offer) => ({
                businessId: business.id,
                name: offer.name,
                type: offer.type,
                tags: offer.tags,
              }))
            )
            .returning()
        : [];
      return { ...result, locations, offers, pendingRevision: null };
    });

    res.json({ business: updated });
  } catch (error: unknown) {
    console.error('[Businesses] PATCH /businesses/:id error:', error);
    res.status(500).json({ error: 'No pudimos guardar los cambios del negocio.' });
  }
});
