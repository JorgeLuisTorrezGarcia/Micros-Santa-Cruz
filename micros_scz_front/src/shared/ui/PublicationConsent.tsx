export function PublicationConsent({ business = false }: { business?: boolean }) {
  return (
    <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs leading-relaxed">
      <p className="text-amber-100">
        {business
          ? 'Una vez aprobada, cualquier persona podrá ver la ficha, el teléfono, el sitio web, las direcciones y ubicaciones de las sucursales, los productos y servicios que incluyas.'
          : 'Una vez aprobado, cualquier persona podrá ver el nombre, la categoría, la descripción, la dirección y la ubicación exacta del lugar.'}
      </p>
      <p className="text-slate-300">
        Eres responsable de la veracidad de los datos. SIMU no garantiza su autenticidad.{' '}
        <a href="/condiciones-del-servicio.html#aportes" className="text-emerald-300 underline"
          target="_blank" rel="noopener noreferrer">Condiciones de publicación</a>
      </p>
      <label className="flex cursor-pointer items-start gap-2 font-medium text-slate-100">
        <input type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-emerald-500" />
        {business
          ? 'Confirmo que puedo representar al negocio y autorizo la publicación de estos datos.'
          : 'Confirmo que tengo permiso para compartir estos datos y autorizo su publicación.'}
      </label>
    </div>
  );
}
