import type {
  CreateTransportComplaintPayload,
  TransportComplaintCategory,
} from '../../domain/reports.ts';

export const COMPLAINT_CATEGORY_LABELS: Record<
  TransportComplaintCategory,
  string
> = {
  trato_irrespetuoso: 'Trato irrespetuoso',
  posible_ebriedad: 'Posible conducción bajo efectos del alcohol',
  cobro_excesivo: 'Cobro de pasaje excesivo',
  conduccion_peligrosa: 'Exceso de velocidad o conducción peligrosa',
  accidente: 'Accidente o casi accidente',
  riesgo_peatonal: 'Riesgo para peatones o cruce peatonal',
  mal_estado: 'Micro en mal estado',
  sobrecupo: 'Sobrecupo o hacinamiento',
  negativa_servicio: 'No se detuvo o no quiso recoger',
  ruta_incumplida: 'No completó la ruta o se desvió',
  problema_pasaje: 'Problema con el pasaje',
  maltrato: 'Maltrato verbal o físico',
  discriminacion: 'Discriminación',
  robo: 'Robo o arrebato',
  acoso: 'Acoso',
  buen_servicio: 'Buen servicio',
  otro: 'Otro',
};

export function formatComplaintIncidentDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';

  const datePart = new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return `${datePart} a las ${timePart}`;
}

export function buildComplaintShareText(
  payload: CreateTransportComplaintPayload
): string {
  const lines = [
    'Denuncio un incidente de mal servicio de un micro en Santa Cruz.',
  ];

  if (payload.internalNumber) {
    lines.push(
      `El interno "${payload.internalNumber}" de la Línea ${payload.lineLabel}`
    );
  } else {
    lines.push(`La Línea ${payload.lineLabel}`);
  }

  lines.push(
    `Qué ocurrió: ${COMPLAINT_CATEGORY_LABELS[payload.category]}`,
    `Fecha y hora: ${formatComplaintIncidentDate(payload.occurredAt)}`
  );

  if (payload.stopReference) {
    lines.push(`Lugar aproximado: ${payload.stopReference}`);
  }

  if (payload.fareAmount != null) {
    lines.push(`Tarifa cobrada: Bs ${payload.fareAmount.toFixed(2)}`);
  }

  lines.push(
    `Descripción: ${payload.description}`,
    'Espero que las autoridades y la empresa responsable tomen medidas. ¡Basta de poner en riesgo a los pasajeros!'
  );

  return lines.join('\n');
}
