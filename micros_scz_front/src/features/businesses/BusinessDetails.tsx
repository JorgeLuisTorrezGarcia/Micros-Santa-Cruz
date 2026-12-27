import type { BusinessOfferType } from '../../domain/businesses.ts';
import React from 'react';
import { MapPin, Plus, X } from 'lucide-react';
import {
  type LocationDraft,
  type OfferDraft,
  type BusinessDraft,
  emptyLocation,
} from './businessDraft.ts';
import { inputClass } from './formStyles.ts';

interface BusinessDetailsProps {
  draft: BusinessDraft;
  setDraft: React.Dispatch<React.SetStateAction<BusinessDraft>>;
  nextRow: React.RefObject<number>;
  handlePickCoordinates: (key: string) => void;
}

export function BusinessDetails({
  draft, setDraft, nextRow, handlePickCoordinates,
}: BusinessDetailsProps) {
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

  return (
    <>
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
            onClick={() => {
              const offer: OfferDraft = { key: 'offer-' + nextRow.current++, name: '', type: 'product', tags: '' };
              setDraft(current => ({ ...current, offers: [...current.offers, offer] }));
            }}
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
                key={offer.key}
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
            onClick={() => {
              const location = emptyLocation('location-' + nextRow.current++);
              setDraft(current => ({ ...current, locations: [...current.locations, location] }));
            }}
            disabled={draft.locations.length >= 20}
            className="flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200 disabled:opacity-40"
          >
            <Plus className="h-3 w-3" /> Agregar sucursal
          </button>
        </div>
        {draft.locations.map((location, index) => (
          <fieldset
            key={location.key}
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
              onClick={() => handlePickCoordinates(location.key)}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-800/70 bg-emerald-950/40 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-900/50"
            >
              <MapPin className="h-3.5 w-3.5" />
              Marcar en el mapa
            </button>
          </fieldset>
        ))}
      </section>
    </>
  );
}
