import { formatDistance } from '../../domain/geo.ts';
import type { TripOption } from '../../domain/transit.ts';
import React from 'react';
import { Footprints, Clock, ArrowRight, CheckCircle2, Sparkles, Film } from 'lucide-react';

interface RouteTripCardProps {
  trip: TripOption;
  activeTrip: TripOption | null;
  expandedTripId: string | null;
  minWalkMeters: number;
  setExpandedTripId: React.Dispatch<React.SetStateAction<string | null>>;
  onSelectTrip: (trip: TripOption) => void;
  onOpenNavigationAnimation?: (trip: TripOption) => void;
}

export function RouteTripCard({
  trip,
  activeTrip,
  expandedTripId,
  minWalkMeters,
  setExpandedTripId,
  onSelectTrip,
  onOpenNavigationAnimation,
}: RouteTripCardProps) {
  const isSelected = activeTrip?.id === trip.id;
  const isExpanded = expandedTripId === trip.id;
  const isBestWalk = trip.totalWalkMeters === minWalkMeters && trip.totalWalkMeters <= 350;
  return (
              <div
                key={trip.id}
                onClick={() => {
                  onSelectTrip(trip);
                  setExpandedTripId(isExpanded ? null : trip.id);
                }}
                className={`p-3 rounded-xl border transition cursor-pointer select-none ${
                  isSelected
                    ? 'bg-slate-800/90 border-emerald-500 ring-1 ring-emerald-500/40'
                    : 'bg-slate-800/40 hover:bg-slate-800/70 border-slate-700/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-[11px] font-semibold text-emerald-300">
                      {trip.type === 'walk-only'
                        ? 'Solo a pie'
                        : trip.type === 'direct'
                        ? 'Directo'
                        : '1 Transbordo'}
                    </span>
                    {isBestWalk && (
                      <span className="text-[11px] text-emerald-400 flex items-center gap-0.5">
                        · <Sparkles className="w-3 h-3" /> Mínima caminata
                      </span>
                    )}

                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-200">
                      {trip.legs.map((leg, idx) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && (
                            <ArrowRight className="w-3 h-3 text-slate-500" />
                          )}
                          <span className="flex items-center gap-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block"
                              style={{ backgroundColor: leg.color }}
                            />
                            <span>{leg.routeLabel}</span>
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-emerald-400 font-bold text-sm shrink-0 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    <span>~{trip.totalTimeMinutes} min</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Footprints className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      A pie:{' '}
                      <strong
                        className={
                          trip.totalWalkMeters <= 250
                            ? 'text-emerald-300'
                            : 'text-slate-200'
                        }
                      >
                        {formatDistance(trip.totalWalkMeters)}
                      </strong>
                    </span>
                  </span>
                  {trip.totalRideMeters > 0 && (
                    <span>
                      En micro:{' '}
                      <strong className="text-slate-200">
                        {formatDistance(trip.totalRideMeters)}
                      </strong>
                    </span>
                  )}
                  {isSelected && (
                    <span className="ml-auto text-emerald-400 text-[10px] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Activa
                    </span>
                  )}
                </div>

                {onOpenNavigationAnimation && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTrip(trip);
                      onOpenNavigationAnimation(trip);
                    }}
                    className="mt-2.5 w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-slate-950" />
                    <span>Animación 3D de Navegación</span>
                  </button>
                )}

                {isExpanded && (
                  <div className="mt-3 pt-2.5 border-t border-slate-700/60 space-y-2 text-xs">
                    <p className="font-semibold text-slate-300 text-[11px]">
                      Itinerario paso a paso (siguiendo calles):
                    </p>
                    {trip.steps.map((step, sIdx) => (
                      <div
                        key={sIdx}
                        className="flex items-start gap-2 text-slate-300 text-[11px]"
                      >
                        <span className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-300 flex-none mt-0.5 tabular-nums">
                          {sIdx + 1}
                        </span>
                        <span className="leading-tight">{step}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
}
