import { type ModerationQueue, fetchModerationQueue, moderateEntity } from '../../api/moderation.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';
import React, { useCallback, useEffect, useState } from 'react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { ShieldCheck, X, RefreshCw } from 'lucide-react';
import {
  moderationActions,
  type ModerationAction,
  type ModerationSection,
} from './moderationActions.ts';
import { PlacesQueue } from './PlacesQueue.tsx';
import { CategoriesQueue } from './CategoriesQueue.tsx';
import { BusinessesQueue } from './BusinessesQueue.tsx';
import { FeedbackQueue } from './FeedbackQueue.tsx';
import { ComplaintsQueue } from './ComplaintsQueue.tsx';

interface ModerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChanged: () => void;
  onToast: (msg: string) => void;
}

const queueSections = {
  places: PlacesQueue,
  categories: CategoriesQueue,
  businesses: BusinessesQueue,
  feedback: FeedbackQueue,
  complaints: ComplaintsQueue,
};

export const ModerationModal: React.FC<ModerationModalProps> = ({
  isOpen,
  onClose,
  onChanged,
  onToast,
}) => {
  const [queue, setQueue] = useState<ModerationQueue | null>(null);
  const [section, setSection] = useState<ModerationSection>('places');
  const Queue = queueSections[section];
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [begin, cancel] = useLatestRequest();
  const [beginAction, cancelAction] = useLatestRequest();
  const loadQueue = useCallback(async () => {
    const signal = begin();
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchModerationQueue(signal);
      if (signal.aborted) return;
      setQueue(data);
    } catch (err: unknown) {
      if (signal.aborted) return;
      console.error('Error al cargar las solicitudes de moderación:', err);
      setErrorMsg(
        getUserFriendlyError(
          err,
          'No pudimos cargar las solicitudes. Inténtalo nuevamente.'
        )
      );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [begin]);

  useEffect(() => {
    if (isOpen) {
      loadQueue();
    }
    return () => { cancel(); cancelAction(); };
  }, [isOpen, loadQueue, cancel, cancelAction]);

  if (!isOpen) return null;

  const handleAction = async (action: ModerationAction, id: string, label: string) => {
    const [entity, status] = moderationActions[action];
    const signal = beginAction();
    try {
      await moderateEntity(entity, id, status);
      if (signal.aborted) return;
      onToast(label);
      await loadQueue();
      if (!signal.aborted) onChanged();
    } catch (err: unknown) {
      if (signal.aborted) return;
      console.error('Error al actualizar una solicitud de moderación:', err);
      onToast(
        getUserFriendlyError(
          err,
          'No pudimos guardar los cambios. Inténtalo nuevamente.'
        )
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-slate-100">
              Moderación Comunitaria (Admin)
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadQueue}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Actualizar cola"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Cerrar moderación"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="overflow-x-auto px-4 pt-3 border-b border-slate-800 pb-2.5 text-xs">
          <div className="flex min-w-max items-center gap-2">
          <button
            type="button"
            onClick={() => setSection('businesses')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition tabular-nums ${
              section === 'businesses'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Negocios ({(queue?.pendingBusinesses.length ?? 0) + (queue?.pendingBusinessRevisions.length ?? 0)})
          </button>
          <button
            type="button"
            onClick={() => setSection('places')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition tabular-nums ${
              section === 'places'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Lugares ({queue?.pendingPlaces.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSection('categories')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition tabular-nums ${
              section === 'categories'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Categorías ({queue?.pendingCategories.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSection('feedback')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition tabular-nums ${
              section === 'feedback'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Feedback ({queue?.openFeedback.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSection('complaints')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition tabular-nums ${
              section === 'complaints'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Denuncias ({queue?.openComplaints.length ?? 0})
          </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {errorMsg && (
            <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 rounded-lg px-3 py-2 mb-3">
              {errorMsg}
            </p>
          )}
          <Queue queue={queue} onAction={handleAction} />
        </div>
      </div>
    </div>
  );
};
