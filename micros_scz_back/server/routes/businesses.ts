import { Router } from 'express';
import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import {
  businesses,
  businessLocations,
  businessRevisions,
} from '../db/schema.ts';
import { createBusinessSchema } from '../db/validation.ts';
import { requireAuth } from '../middleware/auth.ts';
import {
  getBusinessSearchTerms,
  getBusinessSearchVariants,
  matchesBusinessSearch,
  normalizeBusinessSearchText,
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
        })
      )
    );
    const candidates = await db
      .select()
      .from(businesses)
      .where(
        and(eq(businesses.status, 'public_approved'), ...conditions)
      )
      .orderBy(desc(businesses.updatedAt))
      .limit(100);

    const ranked = candidates
      .map((business) => {
        const searchableFields = [
          business.name,
          business.category,
          business.description,
        ];
        const searchableText = normalizeBusinessSearchText(
          searchableFields.filter(Boolean).join(' ')
        );
        const score = terms.filter((term) =>
          getBusinessSearchVariants(term).some((variant) =>
            searchableText.includes(normalizeBusinessSearchText(variant))
          )
        ).length;
        return {
          business,
          score,
          matches: matchesBusinessSearch(query, searchableFields),
        };
      })
      .filter(({ matches }) => matches)
      .sort((first, second) => second.score - first.score)
      .slice(0, 30);

    const results = await Promise.all(
      ranked.map(async ({ business }) => {
        const locations = await db
          .select({
            id: businessLocations.id,
            name: businessLocations.name,
            lat: businessLocations.lat,
            lon: businessLocations.lon,
            addressDir: businessLocations.addressDir,
          })
          .from(businessLocations)
          .where(eq(businessLocations.businessId, business.id));
        return {
          id: business.id,
          name: business.name,
          category: business.category,
          description: business.description,
          websiteUrl: business.websiteUrl,
          catalogUrl: business.catalogUrl,
          phone: business.phone,
          whatsappUrl: business.whatsappUrl,
          locations,
        };
      })
    );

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
        const [locations, pendingRevision] = await Promise.all([
          db
            .select()
            .from(businessLocations)
            .where(eq(businessLocations.businessId, business.id)),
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
        return { ...business, locations, pendingRevision: pendingRevision[0] || null };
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
          catalogUrl: parsed.data.catalogUrl,
          phone: parsed.data.phone,
          whatsappUrl: parsed.data.whatsappUrl,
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

      return { ...business, locations, pendingRevision: null };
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
          catalogUrl: parsed.data.catalogUrl,
          phone: parsed.data.phone,
          whatsappUrl: parsed.data.whatsappUrl,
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
      return { ...result, locations, pendingRevision: null };
    });

    res.json({ business: updated });
  } catch (error: unknown) {
    console.error('[Businesses] PATCH /businesses/:id error:', error);
    res.status(500).json({ error: 'No pudimos guardar los cambios del negocio.' });
  }
});
