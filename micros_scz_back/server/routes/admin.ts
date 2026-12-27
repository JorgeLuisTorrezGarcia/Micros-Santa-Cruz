import { paginate, PAGE_SIZE, hasMore } from '../middleware/pagination.ts';
import { withBusinessDetails } from '../db/business-details.ts';
import { validateId } from '../middleware/params.ts';
import { Router } from 'express';
import { and, desc, eq, ne } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import {
  feedback,
  businesses,
  businessLocations,
  businessOffers,
  businessRevisions,
  placeCategories,
  places,
  transportComplaints,
  users,
} from '../db/schema.ts';
import {
  businessSnapshotSchema,
  moderationDecisionSchema,
} from '../db/validation.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';

export const adminRouter = Router();
adminRouter.param('id', validateId);

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/moderation', paginate, async (_req, res) => {
  const db = getDb();
  if (!db) {
    res.status(503).json({ offlineFallback: true, error: 'El servicio no está disponible temporalmente.' });
    return;
  }

  try {
    const pendingPlaces = await db
      .select({
        id: places.id,
        name: places.name,
        categoryId: places.categoryId,
        categoryName: placeCategories.name,
        lat: places.lat,
        lon: places.lon,
        addressDir: places.addressDir,
        description: places.description,
        visibility: places.visibility,
        ownerEmail: users.email,
        ownerName: users.displayName,
        createdAt: places.createdAt,
      })
      .from(places)
      .innerJoin(placeCategories, eq(places.categoryId, placeCategories.id))
      .innerJoin(users, eq(places.ownerUserId, users.id))
      .where(eq(places.visibility, 'public_pending'))
      .orderBy(desc(places.createdAt), places.id).limit(PAGE_SIZE).offset(res.locals.offset);

    const pendingCategories = await db
      .select()
      .from(placeCategories)
      .where(eq(placeCategories.status, 'pending'))
      .orderBy(desc(placeCategories.createdAt), placeCategories.id).limit(PAGE_SIZE).offset(res.locals.offset);

    const pendingBusinessRows = await db
      .select({
        id: businesses.id,
        name: businesses.name,
        category: businesses.category,
        description: businesses.description,
        websiteUrl: businesses.websiteUrl,
        phone: businesses.phone,
        status: businesses.status,
        ownerName: users.displayName,
        ownerEmail: users.email,
        createdAt: businesses.createdAt,
      })
      .from(businesses)
      .innerJoin(users, eq(businesses.ownerUserId, users.id))
      .where(eq(businesses.status, 'pending'))
      .orderBy(desc(businesses.createdAt), businesses.id).limit(PAGE_SIZE).offset(res.locals.offset);
    const pendingBusinesses = await withBusinessDetails(db, pendingBusinessRows);
    const publicBusinesses = await db
      .select({
        id: businesses.id,
        name: businesses.name,
        category: businesses.category,
        updatedAt: businesses.updatedAt,
      })
      .from(businesses)
      .where(eq(businesses.status, 'public_approved'))
      .orderBy(desc(businesses.updatedAt), businesses.id).limit(PAGE_SIZE).offset(res.locals.offset);

    const pendingBusinessRevisions = await db
      .select({
        id: businessRevisions.id,
        businessId: businessRevisions.businessId,
        businessName: businesses.name,
        payload: businessRevisions.payload,
        ownerName: users.displayName,
        ownerEmail: users.email,
        createdAt: businessRevisions.createdAt,
      })
      .from(businessRevisions)
      .innerJoin(businesses, eq(businessRevisions.businessId, businesses.id))
      .innerJoin(users, eq(businesses.ownerUserId, users.id))
      .where(eq(businessRevisions.status, 'pending'))
      .orderBy(desc(businessRevisions.createdAt), businessRevisions.id).limit(PAGE_SIZE).offset(res.locals.offset);

    const openFeedback = await db
      .select({
        id: feedback.id,
        targetType: feedback.targetType,
        targetRef: feedback.targetRef,
        rating: feedback.rating,
        category: feedback.category,
        comment: feedback.comment,
        status: feedback.status,
        createdAt: feedback.createdAt,
      })
      .from(feedback)
      .where(ne(feedback.status, 'resolved'))
      .orderBy(desc(feedback.createdAt), feedback.id).limit(PAGE_SIZE).offset(res.locals.offset);

    const openComplaints = await db
      .select()
      .from(transportComplaints)
      .where(ne(transportComplaints.status, 'resolved'))
      .orderBy(desc(transportComplaints.createdAt), transportComplaints.id).limit(PAGE_SIZE).offset(res.locals.offset);

    res.json({ hasMore: hasMore(pendingPlaces, pendingCategories, pendingBusinesses, publicBusinesses, pendingBusinessRevisions, openFeedback, openComplaints),
      pendingPlaces,
      pendingCategories,
      pendingBusinesses,
      publicBusinesses,
      pendingBusinessRevisions,
      openFeedback,
      openComplaints,
    });
  } catch (err: unknown) {
    console.error('[Admin] GET /moderation error:', err);
    res.status(500).json({ error: 'Error cargando cola de moderación.' });
  }
});

adminRouter.patch('/moderation/:entity/:id', async (req, res) => {
  const db = getDb();
  if (!db) {
    res.status(503).json({ offlineFallback: true, error: 'El servicio no está disponible temporalmente.' });
    return;
  }

  const entity = String(req.params.entity);
  const id = String(req.params.id);
  const parsed = moderationDecisionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Estado de moderación inválido',
    });
    return;
  }

  try {
    if (entity === 'place') {
      if (
        parsed.data.status !== 'public_approved' &&
        parsed.data.status !== 'rejected'
      ) {
        res.status(400).json({ error: 'Estado inválido para lugar.' });
        return;
      }

      const [updated] = await db
        .update(places)
        .set({
          visibility: parsed.data.status,
          moderatedByUserId: req.user!.id,
          moderationNote: parsed.data.moderationNote ?? null,
          updatedAt: new Date(),
        })
        .where(eq(places.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Lugar no encontrado.' });
        return;
      }
      res.json({ updated });
      return;
    }

    if (entity === 'business') {
      if (
        parsed.data.status !== 'public_approved' &&
        parsed.data.status !== 'rejected' &&
        parsed.data.status !== 'archived'
      ) {
        res.status(400).json({ error: 'Estado inválido para negocio.' });
        return;
      }

      const [updated] = await db
        .update(businesses)
        .set({
          status: parsed.data.status,
          moderatedByUserId: req.user!.id,
          moderationNote: parsed.data.moderationNote ?? null,
          updatedAt: new Date(),
        })
        .where(eq(businesses.id, id))
        .returning({ id: businesses.id });

      if (!updated) {
        res.status(404).json({ error: 'Negocio no encontrado.' });
        return;
      }
      res.json({ updated });
      return;
    }

    if (entity === 'business_revision') {
      if (parsed.data.status !== 'approved' && parsed.data.status !== 'rejected') {
        res.status(400).json({ error: 'Estado inválido para cambios de negocio.' });
        return;
      }

      const revisionRows = await db
        .select()
        .from(businessRevisions)
        .where(
          and(
            eq(businessRevisions.id, id),
            eq(businessRevisions.status, 'pending')
          )
        )
        .limit(1);
      const revision = revisionRows[0];
      if (!revision) {
        res.status(404).json({ error: 'No encontramos cambios pendientes para revisar.' });
        return;
      }

      if (parsed.data.status === 'rejected') {
        await db
          .update(businessRevisions)
          .set({
            status: 'rejected',
            moderationNote: parsed.data.moderationNote ?? null,
            moderatedByUserId: req.user!.id,
            reviewedAt: new Date(),
          })
          .where(eq(businessRevisions.id, revision.id));
        res.json({ updated: { id: revision.id } });
        return;
      }

      const validatedSnapshot = businessSnapshotSchema.safeParse(revision.payload);
      if (!validatedSnapshot.success) {
        res.status(422).json({ error: 'Los cambios guardados no son válidos y no se pueden aprobar.' });
        return;
      }

      await db.transaction(async (tx) => {
        await tx
          .update(businesses)
          .set({
            name: validatedSnapshot.data.name,
            category: validatedSnapshot.data.category,
            description: validatedSnapshot.data.description,
            websiteUrl: validatedSnapshot.data.websiteUrl,
            phone: validatedSnapshot.data.phone,
            moderatedByUserId: req.user!.id,
            moderationNote: parsed.data.moderationNote ?? null,
            updatedAt: new Date(),
          })
          .where(eq(businesses.id, revision.businessId));

        await tx
          .delete(businessLocations)
          .where(eq(businessLocations.businessId, revision.businessId));
        await tx.insert(businessLocations).values(
          validatedSnapshot.data.locations.map((location) => ({
            businessId: revision.businessId,
            name: location.name,
            lat: location.lat,
            lon: location.lon,
            addressDir: location.addressDir,
          }))
        );
        await tx
          .delete(businessOffers)
          .where(eq(businessOffers.businessId, revision.businessId));
        if (validatedSnapshot.data.offers.length > 0) {
          await tx.insert(businessOffers).values(
            validatedSnapshot.data.offers.map((offer) => ({
              businessId: revision.businessId,
              name: offer.name,
              type: offer.type,
              tags: offer.tags,
            }))
          );
        }
        await tx
          .update(businessRevisions)
          .set({
            status: 'approved',
            moderationNote: parsed.data.moderationNote ?? null,
            moderatedByUserId: req.user!.id,
            reviewedAt: new Date(),
          })
          .where(eq(businessRevisions.id, revision.id));
      });
      res.json({ updated: { id: revision.id } });
      return;
    }

    if (entity === 'category') {
      if (
        parsed.data.status !== 'approved' &&
        parsed.data.status !== 'rejected'
      ) {
        res.status(400).json({ error: 'Estado inválido para categoría.' });
        return;
      }

      const [updated] = await db
        .update(placeCategories)
        .set({ status: parsed.data.status })
        .where(eq(placeCategories.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Categoría no encontrada.' });
        return;
      }
      res.json({ updated });
      return;
    }

    if (entity === 'feedback') {
      if (
        parsed.data.status !== 'open' &&
        parsed.data.status !== 'reviewed' &&
        parsed.data.status !== 'resolved'
      ) {
        res.status(400).json({ error: 'Estado inválido para feedback.' });
        return;
      }

      const [updated] = await db
        .update(feedback)
        .set({ status: parsed.data.status })
        .where(eq(feedback.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Reporte no encontrado.' });
        return;
      }
      res.json({ updated });
      return;
    }

    if (entity === 'complaint') {
      if (
        parsed.data.status !== 'open' &&
        parsed.data.status !== 'reviewed' &&
        parsed.data.status !== 'resolved'
      ) {
        res.status(400).json({ error: 'Estado inválido para denuncia.' });
        return;
      }

      const [updated] = await db
        .update(transportComplaints)
        .set({ status: parsed.data.status })
        .where(eq(transportComplaints.id, id))
        .returning({ id: transportComplaints.id });

      if (!updated) {
        res.status(404).json({ error: 'Denuncia no encontrada.' });
        return;
      }
      res.json({ updated });
      return;
    }

    res.status(400).json({ error: 'Entidad de moderación desconocida.' });
  } catch (err: unknown) {
    console.error('[Admin] PATCH /moderation error:', err);
    res.status(500).json({ error: 'Error aplicando moderación.' });
  }
});
