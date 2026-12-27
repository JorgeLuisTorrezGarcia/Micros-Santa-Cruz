import { createBusiness, fetchMyBusinesses, updateBusiness } from '../../api/businesses.ts';
import type { UserProfile } from '../../domain/account.ts';
import type { BusinessOwnerItem, BusinessProfileInput } from '../../domain/businesses.ts';
import type { Coordinates } from '../../domain/geo.ts';
import React, { useEffect, useState, useRef } from 'react';
import { Building2, Plus, Store } from 'lucide-react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { BusinessFormModal } from './BusinessFormModal.tsx';

interface BusinessTabProps {
  isPickingCoordinates: boolean;
  user: UserProfile | null;
  pickedCoordinates: Coordinates | null;
  pickedLocationKey: string;
  onOpenAuth: () => void;
  onPickCoordinates: (key: string) => void;
  onToast: (message: string) => void;
}

function getBusinessStatusLabel(business: BusinessOwnerItem): string {
  if (business.pendingRevision) return 'Cambios pendientes de revisión';
  switch (business.status) {
    case 'pending':
      return 'Pendiente de aprobación';
    case 'public_approved':
      return 'Publicado';
    case 'rejected':
      return 'Requiere cambios';
    case 'archived':
      return 'Archivado';
  }
}

export const BusinessTab: React.FC<BusinessTabProps> = ({
  user,
  pickedCoordinates,
  isPickingCoordinates,
  pickedLocationKey,
  onOpenAuth,
  onPickCoordinates,
  onToast,
}) => {
  const [businesses, setBusinesses] = useState<BusinessOwnerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // undefined closes the editor and null opens a new profile.
  const [editor, setEditor] = useState<BusinessOwnerItem | null | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);

  useEffect(() => {
    if (!user) return;
    const request = new AbortController();
    const { signal } = request;
    setIsLoading(true);
    setErrorMessage(null);
    fetchMyBusinesses(signal)
      .then(items => { if (!signal.aborted) setBusinesses(items); })
      .catch(error => {
        if (!signal.aborted) setErrorMessage(getUserFriendlyError(error, 'No pudimos cargar tus negocios.'));
      })
      .finally(() => { if (!signal.aborted) setIsLoading(false); });
    return () => request.abort();
  }, [user?.id, revision]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const handleSave = async (payload: BusinessProfileInput) => {
    const response = editor ? await updateBusiness(editor.id, payload) : await createBusiness(payload);
    if (!mounted.current) return;
    onToast('revision' in response && response.revision
      ? 'Cambios en revisión. La ficha publicada sigue disponible.'
      : 'Ficha enviada a revisión.');
    setEditor(undefined);
    setRevision(value => value + 1);
  };

  if (!user) {
    return (
      <section className="h-full overflow-y-auto space-y-3 p-3 text-slate-100">
        <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 text-center">
          <Store className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
          <h2 className="text-sm font-bold">Administra tu negocio</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Inicia sesión para registrar una ficha y solicitar su publicación.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            Iniciar sesión
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="h-full overflow-y-auto space-y-3 p-3 text-slate-100">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Mi negocio</h2>
          <p className="text-[11px] text-slate-400">
            Tú administras la ficha; administración decide su publicación.
          </p>
        </div>
        {editor === undefined && (
          <button
            type="button"
            onClick={() => setEditor(null)}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo
          </button>
        )}
      </header>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-rose-800/60 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
          {errorMessage}
        </p>
      )}

      {editor !== undefined && (
        <BusinessFormModal
          business={editor}
          pickedCoordinates={pickedCoordinates}
          pickedLocationKey={pickedLocationKey}
          isPickingCoordinates={isPickingCoordinates}
          onClose={() => setEditor(undefined)}
          onPickCoordinates={onPickCoordinates}
          onSave={handleSave}
        />
      )}

      {isLoading && <p className="text-center text-xs text-slate-400">Cargando tus negocios…</p>}

      {!isLoading && businesses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 p-5 text-center">
          <Building2 className="mx-auto mb-2 h-6 w-6 text-slate-500" />
          <p className="text-xs text-slate-400">Todavía no registraste negocios.</p>
        </div>
      )}

      <div className="space-y-2">
        {businesses.map((business) => (
          <article key={business.id} className="rounded-xl border border-slate-700 bg-slate-900/70 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-slate-100">{business.name}</h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {business.category} · {business.locations.length} ubicación{business.locations.length === 1 ? '' : 'es'}
                </p>
                <p className={`mt-1 text-[10px] ${
                  business.status === 'public_approved' && !business.pendingRevision
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }`}>
                  {getBusinessStatusLabel(business)}
                </p>
                {business.moderationNote && (
                  <p className="mt-1 text-[11px] text-rose-300">{business.moderationNote}</p>
                )}
              </div>
              {!business.pendingRevision && (
                <button
                  type="button"
                  onClick={() => setEditor(business)}
                  className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-slate-800"
                >
                  Editar
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
