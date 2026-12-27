-- Aplicar una vez en la base de SIMU que ya contiene users y complaint_category.
-- Una cuenta sin fila en email_subscriptions no ha aceptado recibir novedades.
BEGIN;

CREATE TABLE IF NOT EXISTS public.email_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  notice_version text NOT NULL,
  subscribed_at timestamptz DEFAULT now() NOT NULL
);

ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'accidente';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'mal_estado';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'sobrecupo';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'ruta_incumplida';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'problema_pasaje';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'maltrato';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'discriminacion';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'robo';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'acoso';
ALTER TYPE public.complaint_category ADD VALUE IF NOT EXISTS 'buen_servicio';

COMMIT;
