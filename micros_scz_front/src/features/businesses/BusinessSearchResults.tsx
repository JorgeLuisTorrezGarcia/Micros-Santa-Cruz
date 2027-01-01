import {
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Store,
  X,
} from 'lucide-react';
import type {
  BusinessLocationItem,
  BusinessSearchResult,
} from '../../domain/businesses.ts';

interface BusinessSearchResultsProps {
  results: BusinessSearchResult[];
  query: string;
  variant: 'desktop' | 'mobile';
  onClear: () => void;
  onDirections: (
    business: BusinessSearchResult,
    location: BusinessLocationItem
  ) => void;
}

function locationLabel(location: BusinessLocationItem): string {
  return location.name?.trim()
    || location.addressDir?.trim()
    || `${location.lat.toFixed(5)}, ${location.lon.toFixed(5)}`;
}

export function BusinessSearchResults({
  results,
  query,
  variant,
  onClear,
  onDirections,
}: BusinessSearchResultsProps) {
  const compact = variant === 'mobile';

  const renderCard = (business: BusinessSearchResult) => (
    <article
      key={business.id}
      className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3 shadow-lg shadow-black/10"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
          <Store className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-slate-100">{business.name}</h4>
          <p className="mt-0.5 text-[11px] font-semibold text-emerald-300">
            {business.category}
          </p>
        </div>
      </div>

      {!compact && business.description && (
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-300">
          {business.description}
        </p>
      )}

      {business.offers.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Productos y servicios">
          {business.offers.slice(0, 8).map((offer) => (
            <li
              key={offer.id}
              className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] text-slate-200"
            >
              {offer.name}
            </li>
          ))}
        </ul>
      )}

      {business.locations.length > 0 && (
        <div className="mt-3 space-y-2">
          {business.locations.map((location) => (
            <div
              key={location.id}
              className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-2"
            >
              <MapPin className="h-4 w-4 shrink-0 text-sky-300" />
              <span className="min-w-0 flex-1 truncate text-[11px] text-slate-300">
                {locationLabel(location)}
              </span>
              <button
                type="button"
                onClick={() => onDirections(business, location)}
                className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-600 px-2.5 text-[11px] font-bold text-white shadow-md shadow-emerald-950/40 transition active:scale-[0.98] hover:bg-emerald-500"
              >
                <Navigation className="h-3.5 w-3.5" />
                Cómo llegar
              </button>
            </div>
          ))}
        </div>
      )}

      {(business.websiteUrl || business.phone) && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {business.websiteUrl ? (
            <a
              href={business.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-sky-600/15 px-3 text-xs font-bold text-sky-200 shadow-md shadow-sky-950/20 transition active:scale-[0.98] hover:bg-sky-600/25"
            >
              <ExternalLink className="h-4 w-4" />
              Sitio web
            </a>
          ) : <span />}
          {business.phone && (
            <a
              href={`tel:${business.phone}`}
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-100 shadow-md shadow-black/20 transition active:scale-[0.98] hover:bg-slate-700"
            >
              <Phone className="h-4 w-4" />
              {business.phone}
            </a>
          )}
        </div>
      )}
    </article>
  );

  return (
    <section aria-label="Negocios encontrados" className="flex h-full min-h-0 flex-col">
      {variant === 'desktop' && (
        <header className="flex flex-none items-center justify-between border-b border-slate-800 px-3 py-2.5">
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-100">Negocios encontrados</h3>
            <p className="truncate text-[10px] text-slate-400">
              {query ? `Resultados para “${query}” · ` : ''}{results.length} ficha(s)
            </p>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar resultados de negocios"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
      )}
      <div className={`min-h-0 flex-1 space-y-2 overflow-y-auto ${compact ? 'px-1 pb-3' : 'p-2'}`}>
        {results.length === 0 ? (
          <div className="py-10 text-center">
            <Store className="mx-auto h-9 w-9 text-slate-600" />
            <p className="mt-2 text-sm font-semibold text-slate-300">No encontramos coincidencias</p>
            <p className="mt-1 text-xs text-slate-500">Prueba otra categoría o nombre registrado.</p>
          </div>
        ) : results.map(renderCard)}
      </div>
    </section>
  );
}
