import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, MapPin, Plus, Save, X } from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  type BusinessOfferType,
  type BusinessOwnerItem,
  type BusinessProfileInput,
  type Coordinates,
} from '../types.ts';
import { getUserFriendlyError } from '../services/apiClient.ts';

interface BusinessFormModalProps {
  business: BusinessOwnerItem | null;
  pickedCoordinates: Coordinates | null;
  pickedLocationIndex: number;
  isPickingCoordinates: boolean;
  onClose: () => void;
  onPickCoordinates: (index: number) => void;
  onSave: (payload: BusinessProfileInput) => Promise<void>;
}

interface LocationDraft {
  name: string;
  lat: string;
  lon: string;
  addressDir: string;
}

interface OfferDraft {
  name: string;
  type: BusinessOfferType;
  tags: string;
}

interface BusinessDraft {
  name: string;
  category: BusinessProfileInput['category'];
  description: string;
  websiteUrl: string;
  phone: string;
  locations: LocationDraft[];
  offers: OfferDraft[];
}

const emptyLocation = (): LocationDraft => ({
  name: '',
  lat: '',
  lon: '',
  addressDir: '',
});

function createDraft(business: BusinessOwnerItem | null): BusinessDraft {
  if (!business) {
    return {
      name: '',
      category: BUSINESS_CATEGORIES[0],
      description: '',
      websiteUrl: '',
      phone: '',
      locations: [emptyLocation()],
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
      name: location.name || '',
      lat: String(location.lat),
      lon: String(location.lon),
      addressDir: location.addressDir || '',
    })),
    offers: business.offers.map((offer) => ({
      name: offer.name,
      type: offer.type,
      tags: offer.tags.join(', '),
    })),
  };
}

function toPayload(draft: BusinessDraft): BusinessProfileInput {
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

const inputClass =
  'min-h-10 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500';
const labelClass = 'mb-1 block text-[11px] font-medium text-slate-400';

export const BusinessFormModal: React.FC<BusinessFormModalProps> = ({
  business,
  pickedCoordinates,
  pickedLocationIndex,
  isPickingCoordinates,
  onClose,
  onPickCoordinates,
  onSave,
}) => {
  const [draft, setDraft] = useState(() => createDraft(business));
  const [isVisible, setIsVisible] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const resumeAfterPickRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickedCoordinates) return;
    setDraft((current) => ({
      ...current,
      locations: current.locations.map((location, index) =>
        index === pickedLocationIndex
          ? {
              ...location,
              lon: pickedCoordinates[0].toFixed(6),
              lat: pickedCoordinates[1].toFixed(6),
            }
          : location
      ),
    }));

    if (resumeAfterPickRef.current) {
      resumeAfterPickRef.current = false;
      setIsVisible(true);
    }
  }, [pickedCoordinates, pickedLocationIndex]);

  useEffect(() => {
    if (isPickingCoordinates || isVisible) return;
    resumeAfterPickRef.current = false;
    setIsVisible(true);
  }, [isPickingCoordinates, isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isSaving, onClose]);

  const updateLocation = (index: number, patch: Partial<LocationDraft>) => {
    setDraft((current) => ({
      ...current,
      locations: current.locations.map((location, currentIndex) =>
        currentIndex === index ? { ...location, ...patch } : location
      ),
    }));
  };

  const updateOffer = (index: number, patch: Partial<OfferDraft>) => {
    setDraft((current) => ({
      ...current,
      offers: current.offers.map((offer, currentIndex) =>
        currentIndex === index ? { ...offer, ...patch } : offer
      ),
    }));
  };

  const handlePickCoordinates = (index: number) => {
    resumeAfterPickRef.current = true;
    setIsVisible(false);
    onPickCoordinates(index);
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
              La ficha y sus productos o servicios serán públicos solo si administración aprueba el negocio. La información describe lo que ofreces; no confirma disponibilidad actual.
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

            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">Productos y servicios</h3>
                  <p className="text-[10px] text-slate-500">
                    Registra lo que ofrece el negocio, sin indicar stock ni disponibilidad.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      offers: [
                        ...current.offers,
                        { name: '', type: 'product', tags: '' },
                      ],
                    }))
                  }
                  disabled={draft.offers.length >= 100}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-800/70 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-950/50 disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                  Agregar
                </button>
              </div>
              {draft.offers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-700 px-3 py-4 text-center text-[11px] text-slate-500">
                  Aún no agregaste productos o servicios.
                </p>
              ) : (
                <div className="space-y-2">
                  {draft.offers.map((offer, index) => (
                    <fieldset
                      key={index}
                      className="grid gap-2 rounded-xl border border-slate-700/80 bg-slate-950/40 p-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(120px,0.7fr)_minmax(0,1.2fr)_auto]"
                    >
                      <legend className="sr-only">Oferta {index + 1}</legend>
                      <input
                        required
                        maxLength={120}
                        value={offer.name}
                        onChange={(event) => updateOffer(index, { name: event.target.value })}
                        className={inputClass}
                        placeholder="Nombre del producto o servicio"
                        aria-label={`Nombre de la oferta ${index + 1}`}
                      />
                      <select
                        value={offer.type}
                        onChange={(event) =>
                          updateOffer(index, {
                            type: event.target.value as BusinessOfferType,
                          })
                        }
                        className={inputClass}
                        aria-label={`Tipo de oferta ${index + 1}`}
                      >
                        <option value="product">Producto</option>
                        <option value="service">Servicio</option>
                      </select>
                      <input
                        value={offer.tags}
                        onChange={(event) => updateOffer(index, { tags: event.target.value })}
                        className={inputClass}
                        placeholder="Etiquetas separadas por coma"
                        aria-label={`Etiquetas de la oferta ${index + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            offers: current.offers.filter(
                              (_, currentIndex) => currentIndex !== index
                            ),
                          }))
                        }
                        className="justify-self-end rounded-lg p-2 text-rose-300 hover:bg-rose-950/50"
                        aria-label={`Quitar oferta ${index + 1}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </fieldset>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">Ubicaciones *</h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      locations: [...current.locations, emptyLocation()],
                    }))
                  }
                  disabled={draft.locations.length >= 20}
                  className="flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200 disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" /> Agregar sucursal
                </button>
              </div>
              {draft.locations.map((location, index) => (
                <fieldset
                  key={index}
                  className="space-y-2 rounded-xl border border-slate-700/80 bg-slate-950/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <legend className="text-[11px] font-medium text-slate-300">
                      {index === 0 ? 'Ubicación principal' : `Sucursal ${index + 1}`}
                    </legend>
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            locations: current.locations.filter(
                              (_, locationIndex) => locationIndex !== index
                            ),
                          }))
                        }
                        className="text-[10px] text-rose-300 hover:text-rose-200"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      value={location.name}
                      onChange={(event) =>
                        updateLocation(index, { name: event.target.value })
                      }
                      className={inputClass}
                      placeholder="Nombre de sucursal (opcional)"
                      aria-label={`Nombre sucursal ${index + 1}`}
                    />
                    <input
                      value={location.addressDir}
                      onChange={(event) =>
                        updateLocation(index, { addressDir: event.target.value })
                      }
                      className={inputClass}
                      placeholder="Dirección o referencia (opcional)"
                      aria-label={`Dirección sucursal ${index + 1}`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      required
                      value={location.lat}
                      onChange={(event) =>
                        updateLocation(index, { lat: event.target.value })
                      }
                      className={inputClass}
                      placeholder="Latitud *"
                      aria-label={`Latitud sucursal ${index + 1}`}
                    />
                    <input
                      type="number"
                      step="any"
                      required
                      value={location.lon}
                      onChange={(event) =>
                        updateLocation(index, { lon: event.target.value })
                      }
                      className={inputClass}
                      placeholder="Longitud *"
                      aria-label={`Longitud sucursal ${index + 1}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickCoordinates(index)}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-800/70 bg-emerald-950/40 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-900/50"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Marcar en el mapa
                  </button>
                </fieldset>
              ))}
            </section>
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
