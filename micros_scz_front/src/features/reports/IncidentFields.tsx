import type { TransportComplaintCategory, TransportComplaintDirection } from '../../domain/reports.ts';
import type { ComplaintDraft } from './complaint-payload.ts';

const CATEGORY_OPTIONS: Array<{
  value: TransportComplaintCategory;
  grupo: string;
  label: string;
}> = [
  // Conducción
  { value: 'conduccion_peligrosa', grupo: 'conduccion', label: 'Exceso de velocidad o conducción peligrosa' },
  { value: 'accidente', grupo: 'conduccion', label: 'Accidente o casi accidente' },
  { value: 'riesgo_peatonal', grupo: 'conduccion', label: 'Riesgo para peatones o cruce peatonal' },
  // Vehículo
  { value: 'mal_estado', grupo: 'vehiculo', label: 'Micro en mal estado' },
  { value: 'sobrecupo', grupo: 'vehiculo', label: 'Sobrecupo o hacinamiento' },
  // Servicio y trato
  { value: 'negativa_servicio', grupo: 'servicio', label: 'No se detuvo o no quiso recoger' },
  { value: 'ruta_incumplida', grupo: 'servicio', label: 'No completó la ruta o se desvió' },
  { value: 'problema_pasaje', grupo: 'servicio', label: 'Problema con el pasaje' },
  { value: 'maltrato', grupo: 'servicio', label: 'Maltrato verbal o físico' },
  { value: 'discriminacion', grupo: 'servicio', label: 'Discriminación' },
  // Seguridad personal (tratamiento aparte)
  { value: 'robo', grupo: 'seguridad', label: 'Robo o arrebato' },
  { value: 'acoso', grupo: 'seguridad', label: 'Acoso' },
  // Otros
  { value: 'cobro_excesivo', grupo: 'otro', label: 'Cobro de pasaje excesivo' },
  { value: 'buen_servicio', grupo: 'positivo', label: 'Buen servicio' },
  { value: 'otro', grupo: 'otro', label: 'Otro' },
];

export type IncidentDetails = Omit<ComplaintDraft,
  'lineOptions' | 'location' | 'locationAccuracyMeters' | 'description'
>;

interface IncidentFieldsProps {
  lineOptions: ComplaintDraft['lineOptions'];
  details: IncidentDetails;
  onChange: (patch: Partial<IncidentDetails>) => void;
}

export function IncidentFields({ lineOptions, details, onChange }: IncidentFieldsProps) {
  const { lineLabel, category, internalNumber, direction, occurredAtLocal, stopReference, fareAmount } = details;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="complaint-line"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            Línea del micro
          </label>
          <input
            id="complaint-line"
            list="complaint-line-options"
            value={lineLabel}
            onChange={(event) => onChange({ lineLabel: event.target.value })}
            placeholder="Ej. Línea 72 o No identificada"
            required
            maxLength={100}
            autoComplete="off"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          />
          <datalist id="complaint-line-options">
            {lineOptions.map((line) => (
              <option key={line.id} value={line.label} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="complaint-category"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            ¿Qué ocurrió?
          </label>
          <select
            id="complaint-category"
            value={category}
            onChange={(event) =>
              onChange({ category: event.target.value as TransportComplaintCategory })
            }
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="complaint-internal-number"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            Número de interno (opcional)
          </label>
          <input
            id="complaint-internal-number"
            value={internalNumber}
            onChange={(event) => onChange({ internalNumber: event.target.value })}
            placeholder="Si alcanzaste a verlo"
            maxLength={30}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          />
        </div>
        <div>
          <label
            htmlFor="complaint-direction"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            Sentido (opcional)
          </label>
          <select
            id="complaint-direction"
            value={direction}
            onChange={(event) =>
              onChange({ direction: event.target.value as TransportComplaintDirection })
            }
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          >
            <option value="no_sabe">No sé</option>
            <option value="ida">Ida</option>
            <option value="vuelta">Vuelta</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="complaint-occurred-at"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            Fecha y hora del incidente
          </label>
          <input
            id="complaint-occurred-at"
            type="datetime-local"
            value={occurredAtLocal}
            onChange={(event) => onChange({ occurredAtLocal: event.target.value })}
            required
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          />
        </div>
        <div>
          <label
            htmlFor="complaint-stop-reference"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            Parada o cruce cercano (opcional)
          </label>
          <input
            id="complaint-stop-reference"
            value={stopReference}
            onChange={(event) => onChange({ stopReference: event.target.value })}
            placeholder="Ej. 2.º anillo y Av. Brasil"
            maxLength={160}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          />
        </div>
      </div>

      {category === 'cobro_excesivo' && (
        <div>
          <label
            htmlFor="complaint-fare-amount"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            ¿Cuánto te cobraron? (Bs, opcional)
          </label>
          <input
            id="complaint-fare-amount"
            type="number"
            min="0.01"
            max="1000"
            step="0.01"
            inputMode="decimal"
            value={fareAmount}
            onChange={(event) => onChange({ fareAmount: event.target.value })}
            placeholder="Ej. 3.00"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
          />
        </div>
      )}
    </>
  );
}
