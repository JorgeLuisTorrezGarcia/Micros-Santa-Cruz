import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Plus, Save, Store, X } from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  type BusinessOwnerItem,
  type BusinessProfileInput,
  type Coordinates,
  type UserProfile,
} from '../types.ts';
import {
  createBusiness,
  fetchMyBusinesses,
  updateBusiness,
} from '../services/communityService.ts';
import { getUserFriendlyError } from '../services/apiClient.ts';

interface BusinessTabProps {
  user: UserProfile | null;
  pickedCoordinates: Coordinates | null;
  pickedLocationIndex: number;
  onOpenAuth: () => void;
  onPickCoordinates: (index: number) => void;
  onToast: (message: string) => void;
}

interface LocationDraft {
  name: string;
  lat: string;
  lon: string;
  addressDir: string;
}

interface BusinessDraft {
  name: string;
  category: BusinessProfileInput['category'];
  description: string;
  websiteUrl: string;
  catalogUrl: string;
  phone: string;
  whatsappUrl: string;
  locations: LocationDraft[];
}

const emptyLocation = (): LocationDraft => ({
  name: '',
  lat: '',
  lon: '',
  addressDir: '',
});

const emptyDraft = (): BusinessDraft => ({
  name: '',
  category: BUSINESS_CATEGORIES[0],
  description: '',
  websiteUrl: '',
  catalogUrl: '',
  phone: '',
  whatsappUrl: '',
  locations: [emptyLocation()],
});

function businessToDraft(business: BusinessOwnerItem): BusinessDraft {
  return {
    name: business.name,
    category: business.category,
    description: business.description || '',
    websiteUrl: business.websiteUrl || '',
    catalogUrl: business.catalogUrl || '',
    phone: business.phone || '',
    whatsappUrl: business.whatsappUrl || '',
    locations: business.locations.map((location) => ({
      name: location.name || '',
      lat: String(location.lat),
      lon: String(location.lon),
      addressDir: location.addressDir || '',
    })),
  };
}

function toPayload(draft: BusinessDraft): BusinessProfileInput {
  return {
    name: draft.name.trim(),
    category: draft.category,
    description: draft.description.trim() || null,
    websiteUrl: draft.websiteUrl.trim() || null,
    catalogUrl: draft.catalogUrl.trim() || null,
    phone: draft.phone.trim() || null,
    whatsappUrl: draft.whatsappUrl.trim() || null,
    locations: draft.locations.map((location) => ({
      name: location.name.trim() || null,
      lat: Number(location.lat),
      lon: Number(location.lon),
      addressDir: location.addressDir.trim() || null,
    })),
  };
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

const inputClass =
  'min-h-10 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500';
const labelClass = 'mb-1 block text-[11px] font-medium text-slate-400';

export const BusinessTab: React.FC<BusinessTabProps> = ({
  user,
  pickedCoordinates,
  pickedLocationIndex,
  onOpenAuth,
  onPickCoordinates,
  onToast,
}) => {
  const [businesses, setBusinesses] = useState<BusinessOwnerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBusinessId, setEditingBusinessId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BusinessDraft>(emptyDraft);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBusinesses = async () => {
    if (!user) {
      setBusinesses([]);
      return;
    }
    setIsLoading(true);
    try {
      setBusinesses(await fetchMyBusinesses());
    } catch (error: unknown) {
      console.error('Error al cargar los negocios del usuario:', error);
      setErrorMessage(
        getUserFriendlyError(error, 'No pudimos cargar tus negocios. Inténtalo nuevamente.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setErrorMessage(null);
    void loadBusinesses();
  }, [user?.id]);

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
  }, [pickedCoordinates, pickedLocationIndex]);

  const openCreateForm = () => {
    setEditingBusinessId(null);
    setDraft(emptyDraft());
    setIsFormOpen(true);
    setErrorMessage(null);
  };

  const openEditForm = (business: BusinessOwnerItem) => {
    setEditingBusinessId(business.id);
    setDraft(businessToDraft(business));
    setIsFormOpen(true);
    setErrorMessage(null);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const invalidLocation = draft.locations.some(
      (location) =>
        !Number.isFinite(Number(location.lat)) ||
        !Number.isFinite(Number(location.lon)) ||
        !location.lat.trim() ||
        !location.lon.trim()
    );
    if (invalidLocation) {
      setErrorMessage('Marca una ubicación en el mapa o ingresa coordenadas válidas para cada sucursal.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      const payload = toPayload(draft);
      if (editingBusinessId) {
        const response = await updateBusiness(editingBusinessId, payload);
        onToast(
          response.revision
            ? 'Los cambios fueron enviados a revisión; la ficha publicada seguirá igual mientras se revisan.'
            : 'Los cambios fueron enviados a revisión administrativa.'
        );
      } else {
        await createBusiness(payload);
        onToast('Negocio registrado y enviado a revisión administrativa.');
      }
      setEditingBusinessId(null);
      setIsFormOpen(false);
      setDraft(emptyDraft());
      await loadBusinesses();
    } catch (error: unknown) {
      console.error('Error al guardar el negocio:', error);
      setErrorMessage(
        getUserFriendlyError(error, 'No pudimos guardar el negocio. Revisa los datos e inténtalo nuevamente.')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const updateLocation = (
    index: number,
    patch: Partial<LocationDraft>
  ) => {
    setDraft((current) => ({
      ...current,
      locations: current.locations.map((location, currentIndex) =>
        currentIndex === index ? { ...location, ...patch } : location
      ),
    }));
  };

  if (!user) {
    return (
      <section className="space-y-3 p-3 text-slate-100">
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
    <section className="space-y-3 p-3 text-slate-100">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Mi negocio</h2>
          <p className="text-[11px] text-slate-400">
            Tú administras la ficha; administración decide su publicación.
          </p>
        </div>
        {!editingBusinessId && (
          <button
            type="button"
            onClick={openCreateForm}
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

      {isFormOpen || businesses.length === 0 ? (
        <form onSubmit={handleSave} className="space-y-3 rounded-2xl border border-slate-700 bg-slate-900/80 p-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold">
              {editingBusinessId ? 'Editar ficha' : 'Registrar negocio'}
            </h3>
            {businesses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditingBusinessId(null);
                  setIsFormOpen(false);
                  setDraft(emptyDraft());
                  setErrorMessage(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Cerrar formulario"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="rounded-lg border border-sky-900/70 bg-sky-950/40 px-3 py-2 text-[10px] leading-relaxed text-sky-200">
            Los datos que ingreses se mostrarán públicamente solo si administración aprueba la ficha. No publiques información privada.
          </p>

          <div>
            <label className={labelClass} htmlFor="business-name">Nombre comercial *</label>
            <input
              id="business-name"
              required
              maxLength={120}
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className={inputClass}
              placeholder="Ej. Boutique Central"
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="business-category">Categoría *</label>
            <select
              id="business-category"
              value={draft.category}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  category: event.target.value as BusinessProfileInput['category'],
                })
              }
              className={inputClass}
            >
              {BUSINESS_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass} htmlFor="business-description">Descripción (opcional)</label>
            <textarea
              id="business-description"
              maxLength={1000}
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              className={`${inputClass} min-h-20 resize-y`}
              placeholder="Cuéntales brevemente qué ofrece tu negocio."
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="business-website">Sitio web (opcional)</label>
              <input
                id="business-website"
                type="url"
                value={draft.websiteUrl}
                onChange={(event) => setDraft({ ...draft, websiteUrl: event.target.value })}
                className={inputClass}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="business-catalog">Catálogo externo (opcional)</label>
              <input
                id="business-catalog"
                type="url"
                value={draft.catalogUrl}
                onChange={(event) => setDraft({ ...draft, catalogUrl: event.target.value })}
                className={inputClass}
                placeholder="Enlace público a PDF o Drive"
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="business-phone">Teléfono comercial (opcional)</label>
              <input
                id="business-phone"
                type="tel"
                maxLength={40}
                value={draft.phone}
                onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="business-whatsapp">Enlace de WhatsApp (opcional)</label>
              <input
                id="business-whatsapp"
                type="url"
                value={draft.whatsappUrl}
                onChange={(event) => setDraft({ ...draft, whatsappUrl: event.target.value })}
                className={inputClass}
                placeholder="https://wa.me/..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold text-slate-300">Ubicaciones *</h4>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, locations: [...draft.locations, emptyLocation()] })}
                disabled={draft.locations.length >= 20}
                className="flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" /> Agregar sucursal
              </button>
            </div>
            {draft.locations.map((location, index) => (
              <fieldset key={index} className="space-y-2 rounded-xl border border-slate-700/80 bg-slate-950/40 p-2">
                <div className="flex items-center justify-between gap-2">
                  <legend className="text-[11px] font-medium text-slate-300">
                    {index === 0 ? 'Ubicación principal' : `Sucursal ${index + 1}`}
                  </legend>
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          locations: draft.locations.filter((_, locationIndex) => locationIndex !== index),
                        })
                      }
                      className="text-[10px] text-rose-300 hover:text-rose-200"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  value={location.name}
                  onChange={(event) => updateLocation(index, { name: event.target.value })}
                  className={inputClass}
                  placeholder="Nombre de sucursal (opcional)"
                  aria-label={`Nombre sucursal ${index + 1}`}
                />
                <input
                  value={location.addressDir}
                  onChange={(event) => updateLocation(index, { addressDir: event.target.value })}
                  className={inputClass}
                  placeholder="Dirección o referencia (opcional)"
                  aria-label={`Dirección sucursal ${index + 1}`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="any"
                    required
                    value={location.lat}
                    onChange={(event) => updateLocation(index, { lat: event.target.value })}
                    className={inputClass}
                    placeholder="Latitud *"
                    aria-label={`Latitud sucursal ${index + 1}`}
                  />
                  <input
                    type="number"
                    step="any"
                    required
                    value={location.lon}
                    onChange={(event) => updateLocation(index, { lon: event.target.value })}
                    className={inputClass}
                    placeholder="Longitud *"
                    aria-label={`Longitud sucursal ${index + 1}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onPickCoordinates(index)}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-800/70 bg-emerald-950/40 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-900/50"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Marcar en el mapa
                </button>
              </fieldset>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {isSaving ? 'Guardando…' : 'Enviar a revisión'}
            </button>
          </div>
        </form>
      ) : null}

      {isLoading && <p className="text-center text-xs text-slate-400">Cargando tus negocios…</p>}

      {!isLoading && businesses.length === 0 && !draft.name && (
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
                  onClick={() => openEditForm(business)}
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
