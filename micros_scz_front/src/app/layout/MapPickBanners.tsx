import { useController } from '../ControllerContext.ts';

export function MapPickBanners() {
  const {
    picking: {
      isPickingComplaintCoords, handleCancelPickComplaintCoords, setIsAddPlaceModalOpen,
      isPickingPlaceCoords, setIsPickingPlaceCoords, isPickingBusinessCoords,
      setIsPickingBusinessCoords,
    },
  } = useController();

  return (
    <>
      {/* Map coordinate picking banner when adding a new place */}
      {isPickingPlaceCoords && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-emerald-950/95 text-emerald-100 text-xs font-semibold rounded-xl shadow-2xl border border-emerald-500/70 flex items-center gap-3">
          <span>Toca el mapa para fijar las coordenadas del nuevo lugar</span>
          <button
            type="button"
            onClick={() => {
              setIsPickingPlaceCoords(false);
              setIsAddPlaceModalOpen(true);
            }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
          >
            Volver
          </button>
        </div>
      )}

      {isPickingBusinessCoords && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-xl border border-emerald-500/70 bg-emerald-950/95 px-4 py-2 text-xs font-semibold text-emerald-100 shadow-2xl">
          <span>Toca el mapa para marcar la sucursal</span>
          <button
            type="button"
            onClick={() => setIsPickingBusinessCoords(false)}
            className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            Cancelar
          </button>
        </div>
      )}

      {isPickingComplaintCoords && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-amber-950/95 text-amber-100 text-xs font-semibold rounded-xl shadow-2xl border border-amber-500/70 flex items-center gap-3">
          <span>Toca el mapa para señalar dónde ocurrió el incidente</span>
          <button
            type="button"
            onClick={handleCancelPickComplaintCoords}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
          >
            Volver
          </button>
        </div>
      )}
    </>
  );
}
