export type FeedbackTargetType = 'line' | 'trip' | 'place' | 'app';

export type FeedbackCategory =
  | 'ruta_desactualizada'
  | 'parada'
  | 'lugar_erroneo'
  | 'sugerencia'
  | 'bug';

export type FeedbackStatus = 'open' | 'reviewed' | 'resolved';

export interface FeedbackItem {
  id: string;
  targetType: FeedbackTargetType;
  targetRef?: string | null;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  status: FeedbackStatus;
  createdAt: string;
}

export type TransportComplaintCategory =
  | 'trato_irrespetuoso'
  | 'posible_ebriedad'
  | 'cobro_excesivo'
  | 'conduccion_peligrosa'
  | 'accidente'
  | 'riesgo_peatonal'
  | 'mal_estado'
  | 'sobrecupo'
  | 'negativa_servicio'
  | 'ruta_incumplida'
  | 'problema_pasaje'
  | 'maltrato'
  | 'discriminacion'
  | 'robo'
  | 'acoso'
  | 'buen_servicio'
  | 'otro';

export type TransportComplaintDirection = 'ida' | 'vuelta' | 'no_sabe';

export type TransportComplaintStatus = 'open' | 'reviewed' | 'resolved';

export interface TransportComplaintItem {
  id: string;
  lineLabel: string;
  lineId: string | null;
  internalNumber: string | null;
  category: TransportComplaintCategory;
  direction: TransportComplaintDirection;
  occurredAt: string;
  occurredTimezone: string;
  latitude: number | null;
  longitude: number | null;
  locationAccuracyMeters: number | null;
  stopReference: string | null;
  fareAmount: number | null;
  description: string;
  status: TransportComplaintStatus;
  createdAt: string;
}

export interface CreateTransportComplaintPayload {
  lineLabel: string;
  lineId?: string | null;
  internalNumber?: string | null;
  category: TransportComplaintCategory;
  direction?: TransportComplaintDirection;
  occurredAt: string;
  occurredTimezone: string;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracyMeters?: number | null;
  stopReference?: string | null;
  fareAmount?: number | null;
  description: string;
}
