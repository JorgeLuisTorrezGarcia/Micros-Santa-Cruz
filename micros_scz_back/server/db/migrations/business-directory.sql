-- Additive PostgreSQL migration for the SIMU business directory.
-- Requires the existing public.users table. Safe to rerun after successful application.
BEGIN;

DO $$
BEGIN
  CREATE TYPE public.business_status AS ENUM (
    'pending',
    'public_approved',
    'rejected',
    'archived'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE TYPE public.business_revision_status AS ENUM (
    'pending',
    'approved',
    'rejected'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

CREATE TABLE IF NOT EXISTS public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  name text NOT NULL,
  category text NOT NULL,
  description text,
  website_url text,
  catalog_url text,
  phone text,
  whatsapp_url text,
  status public.business_status NOT NULL DEFAULT 'pending',
  moderated_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  moderation_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text,
  lat double precision NOT NULL,
  lon double precision NOT NULL,
  address_dir text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  status public.business_revision_status NOT NULL DEFAULT 'pending',
  moderation_note text,
  created_by_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  moderated_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS businesses_owner_status_idx
  ON public.businesses (owner_user_id, status);
CREATE INDEX IF NOT EXISTS businesses_public_category_idx
  ON public.businesses (status, category);
CREATE INDEX IF NOT EXISTS business_locations_business_idx
  ON public.business_locations (business_id);
CREATE INDEX IF NOT EXISTS business_revisions_business_status_idx
  ON public.business_revisions (business_id, status);
CREATE INDEX IF NOT EXISTS business_revisions_status_created_idx
  ON public.business_revisions (status, created_at);

COMMIT;
