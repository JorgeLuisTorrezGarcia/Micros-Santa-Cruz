import {
  BUSINESS_CATEGORIES,
  type BusinessOwnerItem,
  type BusinessProfileInput,
} from '../../domain/businesses.ts';
import type { Coordinates } from '../../domain/geo.ts';
import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Save, X } from 'lucide-react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { createDraft, toPayload, withPickedLocation } from './businessDraft.ts';
import { BusinessDetails } from './BusinessDetails.tsx';
import { inputClass } from './formStyles.ts';
import { PublicationConsent } from '../../shared/ui/PublicationConsent.tsx';

interface BusinessFormModalProps {
  business: BusinessOwnerItem | null;
  pickedCoordinates: Coordinates | null;
  pickedLocationKey: string;
  isPickingCoordinates: boolean;
  onClose: () => void;
  onPickCoordinates: (key: string) => void;
  onSave: (payload: BusinessProfileInput) => Promise<void>;
}

const labelClass = 'mb-1 block text-[11px] font-medium text-slate-400';

export const BusinessFormModal: React.FC<BusinessFormModalProps> = ({
  business,
  pickedCoordinates,
  pickedLocationKey,
  isPickingCoordinates,
  onClose,
  onPickCoordinates,
  onSave,
}) => {
  const [draft, setDraft] = useState(() => createDraft(business));
  const isVisible = !isPickingCoordinates;
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const resumeAfterPickRef = useRef(false);
  const nextRow = useRef(0);
  const closeEditor = useEffectEvent(onClose);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickedCoordinates || !resumeAfterPickRef.current) return;
    resumeAfterPickRef.current = false;
    setDraft(current => withPickedLocation(current, pickedLocationKey, pickedCoordinates));
  }, [pickedCoordinates, pickedLocationKey]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) closeEditor();
    };
    window.addEventListener('keydown', handleKeyDown);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isSaving]);

  const handlePickCoordinates = (key: string) => {
    resumeAfterPickRef.current = true;
    onPickCoordinates(key);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalidLocation = draft.locations.some(
      (location) =>
        !location.lat.trim() ||
        !location.lon.trim() ||
        !Number.isFinite(Number(location.lat)) ||
        !Number.isFinite(Number(location.lon))
    );
    if (invalidLocation) {
      setErrorMessage(
        'Marca una ubicación en el mapa o ingresa coordenadas válidas para cada sucursal.'
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      await onSave(toPayload(draft));
    } catch (error: unknown) {
      console.error('Error al guardar la ficha del negocio:', error);
      setErrorMessage(
        getUserFriendlyError(
          error,
          'No pudimos guardar el negocio. Revisa los datos e inténtalo nuevamente.'
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!isVisible) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="business-form-title"
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl outline-none"
      >
        <header className="flex flex-none items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-emerald-400" />
            <h2 id="business-form-title" className="text-sm font-bold text-slate-100">
              {business ? 'Editar ficha del negocio' : 'Registrar negocio'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            aria-label="Cerrar formulario"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-4 overflow-y-auto p-4">
            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-rose-800/60 bg-rose-950/50 px-3 py-2 text-xs text-rose-200"
              >
                {errorMessage}
              </p>
            )}
            <p className="rounded-lg border border-sky-900/70 bg-sky-950/40 px-3 py-2 text-[10px] leading-relaxed text-sky-200">
              La ficha se publica tras su aprobación. Si ya está publicada, la versión anterior
              puede seguir visible durante la revisión. Evita incluir datos personales que quieras mantener privados.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="business-name">
                  Nombre comercial *
                </label>
                <input
                  id="business-name"
                  required
                  maxLength={120}
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                  className={inputClass}
                  placeholder="Ej. Boutique Central"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="business-category">
                  Categoría *
                </label>
                <select
                  id="business-category"
                  value={draft.category}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      category: event.target.value as BusinessProfileInput['category'],
                    }))
                  }
                  className={inputClass}
                >
                  {BUSINESS_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="business-description">
                  Descripción (opcional)
                </label>
                <textarea
                  id="business-description"
                  maxLength={1000}
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className={`${inputClass} min-h-20 resize-y`}
                  placeholder="Cuéntales brevemente qué ofrece tu negocio."
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="business-website">
                  Sitio web (opcional)
                </label>
                <input
                  id="business-website"
                  type="url"
                  value={draft.websiteUrl}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      websiteUrl: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="business-phone">
                  Teléfono comercial (opcional)
                </label>
                <input
                  id="business-phone"
                  type="tel"
                  maxLength={40}
                  value={draft.phone}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, phone: event.target.value }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <BusinessDetails
              draft={draft}
              setDraft={setDraft}
              nextRow={nextRow}
              handlePickCoordinates={handlePickCoordinates}
            />
            <PublicationConsent business />
          </div>

          <footer className="flex flex-none justify-end gap-2 border-t border-slate-800 px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {isSaving ? 'Guardando…' : 'Enviar a revisión'}
            </button>
          </footer>
        </form>
      </div>
    </div>,
    document.body
  );
};
