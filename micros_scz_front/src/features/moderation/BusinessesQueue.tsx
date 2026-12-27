import type { QueueProps } from './moderationActions.ts';

export function BusinessesQueue({ queue, onAction: handleAction }: QueueProps) {
  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-200">
          Nuevos negocios pendientes ({queue?.pendingBusinesses.length ?? 0})
        </h3>
        {!queue || queue.pendingBusinesses.length === 0 ? (
          <p className="rounded-xl border border-slate-800 py-5 text-center text-xs text-slate-400">
            No hay negocios nuevos pendientes.
          </p>
        ) : queue.pendingBusinesses.map((business) => (
          <article key={business.id} className="rounded-xl border border-slate-700 bg-slate-800/40 p-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <h4 className="text-xs font-bold text-slate-100">{business.name}</h4>
                <p className="text-[11px] text-emerald-300">{business.category}</p>
                {business.description && (
                  <p className="text-[11px] text-slate-300">{business.description}</p>
                )}
                <p className="text-[10px] text-slate-400">
                  {[business.phone, business.websiteUrl]
                    .filter(Boolean)
                    .join(' · ') || 'Sin contacto o enlaces informados'}
                </p>
                {business.offers.length > 0 && (
                  <ul className="space-y-0.5 text-[10px] text-slate-300">
                    {business.offers.map((offer) => (
                      <li key={offer.id}>
                        {offer.name} · {offer.type === 'product' ? 'Producto' : 'Servicio'}
                        {offer.tags.length > 0 ? ` · ${offer.tags.join(', ')}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-[10px] text-slate-400">
                  Propietario: {business.ownerName} · {business.ownerEmail}
                </p>
                <div className="space-y-0.5 text-[10px] text-slate-400">
                  {business.locations.map((location, index) => (
                    <p key={`${business.id}-location-${index}`}>
                      {location.name || `Ubicación ${index + 1}`}
                      {location.addressDir ? ` · ${location.addressDir}` : ''}
                      {' · '}
                      {location.lat.toFixed(5)}, {location.lon.toFixed(5)}
                    </p>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAction('publishBusiness', business.id, `Negocio "${business.name}" aprobado`)}
                  className="rounded-lg border border-emerald-600/40 bg-emerald-600/20 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-600 hover:text-white"
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('rejectBusiness', business.id, `Negocio "${business.name}" rechazado`)}
                  className="rounded-lg border border-rose-600/40 bg-rose-600/20 px-2.5 py-1.5 text-[11px] text-rose-200 hover:bg-rose-600 hover:text-white"
                >
                  Rechazar
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-200">
          Cambios pendientes ({queue?.pendingBusinessRevisions.length ?? 0})
        </h3>
        {!queue || queue.pendingBusinessRevisions.length === 0 ? (
          <p className="rounded-xl border border-slate-800 py-5 text-center text-xs text-slate-400">
            No hay cambios de negocio pendientes.
          </p>
        ) : queue.pendingBusinessRevisions.map((revision) => (
          <article key={revision.id} className="rounded-xl border border-slate-700 bg-slate-800/40 p-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <h4 className="text-xs font-bold text-slate-100">{revision.payload.name}</h4>
                <p className="text-[11px] text-emerald-300">{revision.payload.category}</p>
                {revision.payload.description && (
                  <p className="text-[11px] text-slate-300">{revision.payload.description}</p>
                )}
                <p className="text-[10px] text-slate-400">
                  {revision.businessName} · {revision.ownerName} · {revision.ownerEmail}
                </p>
                <p className="text-[10px] text-slate-400">
                  {revision.payload.locations.length} ubicación(es) incluidas en los cambios
                </p>
                <div className="space-y-0.5 text-[10px] text-slate-400">
                  {revision.payload.locations.map((location, index) => (
                    <p key={`${revision.id}-location-${index}`}>
                      {location.name || `Ubicación ${index + 1}`}
                      {location.addressDir ? ` · ${location.addressDir}` : ''}
                      {' · '}
                      {location.lat.toFixed(5)}, {location.lon.toFixed(5)}
                    </p>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400">
                  {[revision.payload.phone, revision.payload.websiteUrl]
                    .filter(Boolean)
                    .join(' · ') || 'Sin contacto o enlaces informados'}
                </p>
                {revision.payload.offers && revision.payload.offers.length > 0 && (
                  <ul className="space-y-0.5 text-[10px] text-slate-300">
                    {revision.payload.offers.map((offer, index) => (
                      <li key={`${revision.id}-offer-${index}`}>
                        {offer.name} · {offer.type === 'product' ? 'Producto' : 'Servicio'}
                        {offer.tags.length > 0 ? ` · ${offer.tags.join(', ')}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAction('approveRevision', revision.id, `Cambios de "${revision.businessName}" aprobados`)}
                  className="rounded-lg border border-emerald-600/40 bg-emerald-600/20 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-600 hover:text-white"
                >
                  Aprobar cambios
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('rejectRevision', revision.id, `Cambios de "${revision.businessName}" rechazados`)}
                  className="rounded-lg border border-rose-600/40 bg-rose-600/20 px-2.5 py-1.5 text-[11px] text-rose-200 hover:bg-rose-600 hover:text-white"
                >
                  Rechazar
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-200">
          Negocios publicados ({queue?.publicBusinesses.length ?? 0})
        </h3>
        {!queue || queue.publicBusinesses.length === 0 ? (
          <p className="rounded-xl border border-slate-800 py-5 text-center text-xs text-slate-400">
            No hay negocios publicados.
          </p>
        ) : queue.publicBusinesses.map((business) => (
          <article key={business.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-200">{business.name}</p>
              <p className="text-[10px] text-slate-400">{business.category}</p>
            </div>
            <button
              type="button"
              onClick={() => handleAction('archiveBusiness', business.id, `Negocio "${business.name}" archivado`)}
              className="shrink-0 rounded-lg border border-amber-700/50 bg-amber-950/50 px-2.5 py-1.5 text-[11px] text-amber-200 hover:bg-amber-900"
            >
              Archivar
            </button>
          </article>
        ))}
      </section>
    </div>
  );
}
