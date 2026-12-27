import type { QueueProps } from './moderationActions.ts';

export function FeedbackQueue({ queue, onAction: handleAction }: QueueProps) {
  return (
    <div className="border border-slate-800 rounded-xl overflow-hidden">
      {!queue || queue.openFeedback.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8">
          No hay reportes abiertos.
        </p>
      ) : (
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/70 text-slate-400 text-[11px]">
            <tr>
              <th className="px-3 py-2 font-medium">Tipo</th>
              <th className="px-3 py-2 font-medium">Rating</th>
              <th className="px-3 py-2 font-medium">Comentario</th>
              <th className="px-3 py-2 text-right font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {queue.openFeedback.map((f) => (
              <tr key={f.id} className="hover:bg-slate-800/40 h-11">
                <td className="px-3 py-2 text-slate-300">
                  {f.targetType}
                  {f.targetRef ? ` · ${f.targetRef}` : ''}
                </td>
                <td className="px-3 py-2 tabular-nums text-amber-300">
                  {f.rating}/5
                </td>
                <td className="px-3 py-2 text-slate-200 max-w-xs whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {f.comment}
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      handleAction('resolveFeedback', f.id, 'Reporte marcado como resuelto'
                      )
                    }
                    className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-600/40 transition text-[11px]"
                  >
                    Resolver
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
