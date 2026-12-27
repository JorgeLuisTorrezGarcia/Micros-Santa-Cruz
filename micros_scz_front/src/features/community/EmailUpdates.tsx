import { useCallback, useEffect, useState } from 'react';
import { emailUpdates } from '../../api/session.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';

export function EmailUpdates({ accountId }: { accountId: string }) {
  const [start] = useLatestRequest();
  const [status, setStatus] = useState<'loading' | 'saving' | 'on' | 'off' | 'error'>('loading');
  const request = useCallback(async (enable?: boolean) => {
    const signal = start();
    setStatus(enable === undefined ? 'loading' : 'saving');
    try {
      const enabled = await emailUpdates(accountId, signal, enable);
      if (!signal.aborted) setStatus(enabled ? 'on' : 'off');
    } catch {
      // A lost response can mean the update succeeded. Read the actual state before retrying.
      if (!signal.aborted) setStatus('error');
    }
  }, [accountId, start]);

  useEffect(() => { void request(); }, [request]);

  const busy = status === 'loading' || status === 'saving';
  return (
    <section className="space-y-2 rounded-xl border border-slate-700 p-3 text-xs text-slate-300">
      <h3 className="font-semibold text-slate-100">Novedades por correo</h3>
      <p>
        Si aceptas, SIMU usará el correo de tu cuenta de Google para enviarte sugerencias de uso,
        actualizaciones y nuevas funciones. Es opcional y puedes darte de baja aquí.{' '}
        <a className="text-emerald-300 underline" href="/politica-de-privacidad.html#correos"
          target="_blank" rel="noopener noreferrer">Ver detalles</a>
      </p>
      <p role="status" className={status === 'error' ? 'text-amber-300' : 'text-slate-400'}>
        {status === 'error' ? 'No pudimos confirmar tu preferencia. Vuelve a consultarla.'
          : status === 'loading' ? 'Consultando preferencia…'
          : status === 'saving' ? 'Guardando preferencia…'
          : status === 'on' ? 'Suscripción activa.' : 'Suscripción desactivada.'}
      </p>
      <button type="button" disabled={busy}
        className="min-h-11 w-full rounded-lg bg-slate-800 px-3 font-semibold text-emerald-300 hover:bg-slate-700 disabled:opacity-60"
        onClick={() => void request(status === 'error' ? undefined : status === 'off')}>
        {busy ? 'Espera un momento…' : status === 'error' ? 'Consultar de nuevo'
          : status === 'on' ? 'Dejar de recibir novedades' : 'Quiero recibir novedades'}
      </button>
    </section>
  );
}
