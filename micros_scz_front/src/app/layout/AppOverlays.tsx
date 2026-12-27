import { useState } from 'react';
import { X } from 'lucide-react';
import { FloatingActions } from '../../features/map/FloatingActions.tsx';
import { InfoModal } from '../../features/help/InfoModal.tsx';
import { NavigationAnimationModal } from '../../features/animation/NavigationAnimationModal.tsx';
import { useController, type MapStyleProps } from '../ControllerContext.ts';
import { AppCopilot } from './AppCopilot.tsx';
import { CommunityModals } from './CommunityModals.tsx';
import { MapPickBanners } from './MapPickBanners.tsx';
import { AlarmOverlays } from './AlarmOverlays.tsx';

export function AppOverlays({
  mapStyle,
  onMapStyleChange,
}: MapStyleProps) {
  const {
    ui: {
      setActiveTab, mobileDrawerHeight, setMobileDrawerHeight, isHelpOpen, setIsHelpOpen,
      selectedAnimationTrip, setSelectedAnimationTrip,
    },
    tracking: { isLiveLocationActive, handleToggleLiveLocation },
    alarm: { alarmConfig, setIsGeofenceModalOpen },
    toastMessage,
    handleClearMap,
  } = useController();

  const [isCopilotModalOpen, setIsCopilotModalOpen] = useState(false);

  return (
    <>
      {/* Floating Action Buttons */}
      <FloatingActions
        onToggleLiveLocation={handleToggleLiveLocation}
        isLiveLocationActive={isLiveLocationActive}
        onClearMap={handleClearMap}
        mapStyle={mapStyle}
        onMapStyleChange={onMapStyleChange}
        mobileDrawerHeight={mobileDrawerHeight}
        onOpenGeofenceModal={() => setIsGeofenceModalOpen(true)}
        isGeofenceActive={alarmConfig.isActive}
        onOpenCopilot={() => {
          setMobileDrawerHeight('collapsed');
          setIsCopilotModalOpen(true);
        }}
      />

      {isCopilotModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] backdrop-blur-md md:hidden sm:items-center sm:p-4"
          onClick={() => setIsCopilotModalOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-copilot-title"
            className="flex h-[min(82dvh,720px)] max-h-[calc(100dvh-1rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/20 bg-slate-900/65 text-slate-100 shadow-2xl shadow-black/50 backdrop-blur-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex flex-none items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/simu_navideño.svg"
                  alt=""
                  className="h-10 w-10 rounded-xl border border-white/15 bg-white/10 p-1"
                />
                <div>
                  <h2 id="mobile-copilot-title" className="text-sm font-bold">
                    Habla con SIMU
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    Escribe o dicta tu consulta
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCopilotModalOpen(false)}
                className="rounded-xl border border-white/10 bg-white/10 p-2 text-slate-200 transition hover:bg-white/15"
                aria-label="Cerrar asistente"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 p-3">
              <AppCopilot
                onNavigateToTab={(tab) => {
                  setActiveTab(tab);
                  setMobileDrawerHeight('half');
                  setIsCopilotModalOpen(false);
                }}
                compact
              />
            </div>
          </section>
        </div>
      )}

      <AlarmOverlays />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div role="status" className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-[80] px-4 py-2 bg-slate-900/95 text-slate-100 text-xs font-medium rounded-2xl shadow-2xl border border-slate-700/80 animate-fade-in flex items-center gap-2 w-max max-w-[90vw]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 flex-none animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Info & Help Guide Modal */}
      <InfoModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      {/* 3D Navigation Map Animation Studio Modal */}
      {selectedAnimationTrip && (
        <NavigationAnimationModal
          key={selectedAnimationTrip.id}
          onClose={() => setSelectedAnimationTrip(null)}
          trip={selectedAnimationTrip}
        />
      )}

      <MapPickBanners />
      <CommunityModals />
    </>
  );
}
