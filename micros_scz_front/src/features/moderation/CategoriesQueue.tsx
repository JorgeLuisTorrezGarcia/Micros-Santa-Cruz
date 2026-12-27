import { Check, X } from 'lucide-react';
import type { QueueProps } from './moderationActions.ts';

export function CategoriesQueue({ queue, onAction: handleAction }: QueueProps) {
  return (
    <div className="border border-slate-800 rounded-xl overflow-hidden">
      {!queue || queue.pendingCategories.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8">
          No hay categorías pendientes de revisión.
        </p>
      ) : (
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/70 text-slate-400 text-[11px]">
            <tr>
              <th className="px-3 py-2 font-medium">Categoría</th>
              <th className="px-3 py-2 font-medium">Slug</th>
              <th className="px-3 py-2 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {queue.pendingCategories.map((c) => (
              <tr key={c.id} className="hover:bg-slate-800/40 h-11">
                <td className="px-3 py-2 font-medium text-slate-100">
                  {c.name}
                </td>
                <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                  {c.slug}
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleAction('approveCategory', c.id, `Categoría "${c.name}" aprobada`
                        )
                      }
                      className="px-2 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-600/40 transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAction('rejectCategory', c.id, `Categoría "${c.name}" rechazada`
                        )
                      }
                      className="px-2 py-1 rounded bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-600/40 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
