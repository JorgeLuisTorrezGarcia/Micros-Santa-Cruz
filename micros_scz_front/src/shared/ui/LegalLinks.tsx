export function LegalLinks() {
  return (
    <nav aria-label="Documentos legales" className="flex flex-wrap items-center justify-center gap-x-4 text-xs text-emerald-300 underline underline-offset-2">
      <a className="py-2" href="/politica-de-privacidad.html" target="_blank" rel="noopener noreferrer">
        Política de privacidad
      </a>
      <a className="py-2" href="/condiciones-del-servicio.html" target="_blank" rel="noopener noreferrer">
        Condiciones del servicio
      </a>
    </nav>
  );
}
