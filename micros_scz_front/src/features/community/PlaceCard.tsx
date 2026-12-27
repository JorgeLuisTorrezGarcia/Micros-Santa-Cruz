import type { Coordinates } from '../../domain/geo.ts';
import type { CommunityPOIItem } from '../../domain/places.ts';
import React from 'react';
import { MapPin, BellRing, Trash2, MessageSquarePlus } from 'lucide-react';

export interface PlaceActions {
  onSelectPOI: (poi: CommunityPOIItem) => void;
  onSetPointAs: (type: 'A' | 'B', coords: Coordinates, name: string) => void;
  onFlyToPOI: (poi: CommunityPOIItem) => void;
  onSetGeofenceAlarm?: (coords: Coordinates, name: string) => void;
  onDeletePlace?: (id: string) => void;
  onOpenFeedbackForPlace?: (name: string) => void;
}

const getVisibilityLabel = (poi: CommunityPOIItem): string => {
  if (poi.source !== 'community') return 'Lugar de referencia';
  if (poi.visibility === 'private') return 'Privado';
  if (poi.visibility === 'public_pending') return 'En revisión';
  if (poi.visibility === 'rejected') return 'Rechazado';
  return 'Comunitario';
};

interface PlaceCardProps {
  poi: CommunityPOIItem;
  selected: boolean;
  owner: boolean;
  getCategoryIcon: (category: string) => React.ReactNode;
  onSelect: PlaceActions['onSelectPOI'];
  onFlyTo: PlaceActions['onFlyToPOI'];
  onSetPointAs: PlaceActions['onSetPointAs'];
  onSetGeofenceAlarm?: PlaceActions['onSetGeofenceAlarm'];
  onDeletePlace?: PlaceActions['onDeletePlace'];
  onOpenFeedbackForPlace?: PlaceActions['onOpenFeedbackForPlace'];
}

export function PlaceCard({
  poi,
  selected,
  owner,
  getCategoryIcon,
  onSelect,
  onFlyTo,
  onSetPointAs,
  onSetGeofenceAlarm,
  onDeletePlace,
  onOpenFeedbackForPlace,
}: PlaceCardProps) {
  return (
    <div
      onClick={() => {
        onSelect(poi);
        onFlyTo(poi);
      }}
      className={`p-2.5 rounded-xl border transition cursor-pointer select-none space-y-2 ${
        selected
          ? 'bg-slate-800 border-emerald-500/80'
          : 'bg-slate-800/40 hover:bg-slate-800/70 border-slate-700/70'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {getCategoryIcon(poi.category)}
            <span className="font-semibold text-sm text-slate-100 truncate">
              {poi.name}
            </span>
          </div>
          {owner && onDeletePlace && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onDeletePlace(String(poi.id));
              }}
              className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-900/60 transition shrink-0"
              title="Eliminar mi lugar"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
          {poi.category} · {getVisibilityLabel(poi)}
        </p>
        {poi.dir && <p className="text-[11px] text-slate-400 truncate mt-0.5">{poi.dir}</p>}
        {poi.desc && (
          <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{poi.desc}</p>
        )}
      </div>
      <div className="flex items-center justify-between pt-1.5 border-t border-slate-700/50 text-xs flex-wrap gap-1.5">
        <div className="flex items-center gap-2">
          <button
            onClick={(event) => {
              event.stopPropagation();
              onFlyTo(poi);
            }}
            className="flex items-center gap-1 text-[11px] text-indigo-300 hover:text-white"
          >
            <MapPin className="w-3 h-3" />
            <span>Ver</span>
          </button>
          {onOpenFeedbackForPlace && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onOpenFeedbackForPlace(poi.name);
              }}
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
              title="Reportar error en este lugar"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          {onSetGeofenceAlarm && (
            <button
              onClick={(event) => {
                event.stopPropagation();
                onSetGeofenceAlarm([poi.lon, poi.lat], poi.name);
              }}
              className="px-2 py-0.5 rounded bg-amber-950 hover:bg-amber-900 border border-amber-800 text-amber-300 text-[11px] font-medium transition flex items-center gap-1"
              title="Activar alarma de bajada para este lugar"
            >
              <BellRing className="w-3 h-3 text-amber-400" />
              <span>Avisar</span>
            </button>
          )}
          <button
            onClick={(event) => {
              event.stopPropagation();
              onSetPointAs('A', [poi.lon, poi.lat], poi.name);
            }}
            className="px-2 py-0.5 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 text-[11px] font-medium transition"
          >
            Como A
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              onSetPointAs('B', [poi.lon, poi.lat], poi.name);
            }}
            className="px-2 py-0.5 rounded bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 text-[11px] font-medium transition"
          >
            Como B
          </button>
        </div>
      </div>
    </div>
  );
}
