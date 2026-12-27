import type { Coordinates } from '../../domain/geo.ts';
import type { CreateTransportComplaintPayload } from '../../domain/reports.ts';

export interface ComplaintDraft {
  occurredAtLocal: string;
  lineOptions: Array<{ id: string; label: string }>;
  lineLabel: string;
  internalNumber: string;
  category: CreateTransportComplaintPayload['category'];
  direction: CreateTransportComplaintPayload['direction'];
  location: Coordinates | null;
  locationAccuracyMeters: number | null;
  stopReference: string;
  fareAmount: string;
  description: string;
}

export function buildComplaintPayload({
  occurredAtLocal, lineOptions, lineLabel, internalNumber, category, direction,
  location, locationAccuracyMeters, stopReference, fareAmount, description,
}: ComplaintDraft): { error: string } | { payload: CreateTransportComplaintPayload } {
  const parsedIncidentDate = new Date(occurredAtLocal);
  if (Number.isNaN(parsedIncidentDate.getTime())) {
    return { error: 'Revisa la fecha y hora del incidente.' };
  }

  const selectedLine = lineOptions.find(
    (line) => line.label.toLocaleLowerCase() === lineLabel.trim().toLocaleLowerCase()
  );
  const numericFare = fareAmount.trim() ? Number(fareAmount) : null;
  if (
    numericFare !== null &&
    (!Number.isFinite(numericFare) || numericFare <= 0 || numericFare > 1000 || Math.round(numericFare * 100) / 100 !== numericFare)
  ) {
    return { error: 'Ingresa un monto válido o deja el campo vacío.' };
  }

  const payload: CreateTransportComplaintPayload = {
    lineLabel: lineLabel.trim(),
    lineId: selectedLine?.id ?? null,
    internalNumber: internalNumber.trim() || null,
    category,
    direction,
    occurredAt: parsedIncidentDate.toISOString(),
    occurredTimezone:
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/La_Paz',
    latitude: location?.[1] ?? null,
    longitude: location?.[0] ?? null,
    locationAccuracyMeters:
      location &&
      locationAccuracyMeters !== null &&
      locationAccuracyMeters <= 10000
        ? Math.max(1, Math.round(locationAccuracyMeters))
        : null,
    stopReference: stopReference.trim() || null,
    fareAmount: category === 'cobro_excesivo' ? numericFare : null,
    description: description.trim(),
  };

  return { payload };
}
