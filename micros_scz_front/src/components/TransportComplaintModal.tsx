import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  ExternalLink,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Share2,
  TriangleAlert,
  X,
} from 'lucide-react';
import type {
  Coordinates,
  CreateTransportComplaintPayload,
  TransportComplaintCategory,
  TransportComplaintDirection,
} from '../types.ts';
import { getUserFriendlyError } from '../services/apiClient.ts';
import { submitTransportComplaint } from '../services/communityService.ts';
import { SocialSupportLinks } from './SocialSupportLinks.tsx';
import { buildComplaintShareText } from '../utils/complaint-sharing.ts';

interface TransportComplaintModalProps {
  isOpen: boolean;
  resetToken: number;
  lineOptions: Array<{ id: string; label: string }>;
  location: Coordinates | null;
  locationAccuracyMeters: number | null;
  onLocationChange: (
    coordinates: Coordinates | null,
    accuracyMeters?: number | null
  ) => void;
  onStartPickLocation: () => void;
  onClose: () => void;
}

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

function getLocalDateTimeValue(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function TransportComplaintModal({
  isOpen,
  resetToken,
  lineOptions,
  location,
  locationAccuracyMeters,
  onLocationChange,
  onStartPickLocation,
  onClose,
}: TransportComplaintModalProps) {
  const [lineLabel, setLineLabel] = useState('');
  const [internalNumber, setInternalNumber] = useState('');
  const [category, setCategory] =
    useState<TransportComplaintCategory>('conduccion_peligrosa');
  const [direction, setDirection] =
    useState<TransportComplaintDirection>('no_sabe');
  const [occurredAtLocal, setOccurredAtLocal] = useState(getLocalDateTimeValue);
  const [stopReference, setStopReference] = useState('');
  const [fareAmount, setFareAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [shareText, setShareText] = useState('');
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const locationRequestId = useRef(0);

  useEffect(() => {
    locationRequestId.current += 1;
    setLineLabel('');
    setInternalNumber('');
    setCategory('conduccion_peligrosa');
    setDirection('no_sabe');
    setOccurredAtLocal(getLocalDateTimeValue());
    setStopReference('');
    setFareAmount('');
    setDescription('');
    setIsLocating(false);
    setErrorMessage(null);
    setSubmitted(false);
    setShareText('');
    setIsShareDialogOpen(false);
    setCopyStatus('');
    onLocationChange(null, null);
  }, [resetToken, onLocationChange]);

  if (!isOpen) return null;

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMessage(
        'Tu navegador no ofrece ubicación. Puedes marcar el punto en el mapa o continuar sin coordenadas.'
      );
      return;
    }

    const requestId = locationRequestId.current + 1;
    locationRequestId.current = requestId;
    setIsLocating(true);
    setErrorMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (requestId !== locationRequestId.current) return;
        onLocationChange([coords.longitude, coords.latitude], coords.accuracy);
        setIsLocating(false);
      },
      (error: GeolocationPositionError) => {
        if (requestId !== locationRequestId.current) return;
        setErrorMessage(
          error.code === error.PERMISSION_DENIED
            ? 'No se concedió el permiso de ubicación. Puedes marcar el punto en el mapa o continuar sin coordenadas.'
            : 'No pudimos obtener tu ubicación. Puedes marcar el punto en el mapa o continuar sin coordenadas.'
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 }
    );
  };

  const handleStartPickLocation = () => {
    locationRequestId.current += 1;
    setIsLocating(false);
    onStartPickLocation();
  };

  const handleClose = () => {
    locationRequestId.current += 1;
    setIsLocating(false);
    setIsShareDialogOpen(false);
    onClose();
  };

  const handleCopyShareText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopyStatus('Texto copiado');
    } catch (error: unknown) {
      console.error('No se pudo copiar el texto de la denuncia:', error);
      setCopyStatus('No pudimos copiar el texto');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      await handleCopyShareText();
      return;
    }

    try {
      await navigator.share({
        title: 'Denuncia de incidente de transporte',
        text: shareText,
      });
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      console.error('No se pudo abrir el menú de compartir:', error);
      await handleCopyShareText();
    }
  };

  const handleFacebookShare = () => {
    const currentUrl = window.location.href;
    const facebookUrl =
      'https://www.facebook.com/sharer/sharer.php?' +
      new URLSearchParams({
        u: currentUrl,
        quote: shareText,
      }).toString();
    window.open(facebookUrl, '_blank', 'noopener,noreferrer');
  };

  const handleTikTokShare = async () => {
    await handleCopyShareText();
    window.open('https://www.tiktok.com/upload', '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const parsedIncidentDate = new Date(occurredAtLocal);
    if (Number.isNaN(parsedIncidentDate.getTime())) {
      setErrorMessage('Revisa la fecha y hora del incidente.');
      return;
    }

    const selectedLine = lineOptions.find(
      (line) => line.label.toLocaleLowerCase() === lineLabel.trim().toLocaleLowerCase()
    );
    const numericFare = fareAmount.trim() ? Number(fareAmount) : null;
    if (
      numericFare !== null &&
      (!Number.isFinite(numericFare) || numericFare <= 0 || numericFare > 1000)
    ) {
      setErrorMessage('Ingresa un monto válido o deja el campo vacío.');
      return;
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

    setIsSubmitting(true);
    try {
      await submitTransportComplaint(payload);
      setShareText(buildComplaintShareText(payload));
      setSubmitted(true);
      setIsShareDialogOpen(true);
    } catch (error: unknown) {
      console.error('No se pudo enviar la denuncia de transporte:', error);
      setErrorMessage(
        getUserFriendlyError(
          error,
          'No pudimos enviar tu reporte. Inténtalo nuevamente.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4"
      onClick={handleClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="transport-complaint-title"
        className="w-full max-w-xl max-h-[80vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <TriangleAlert className="w-4 h-4 text-amber-400" />
            <h2
              id="transport-complaint-title"
              className="text-sm font-bold text-slate-100"
            >
              Denunciar un incidente
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Cerrar formulario de denuncia"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-100">
              Recibimos tu reporte
            </p>
            <p className="text-xs text-slate-400">
              Se guardó de forma privada para revisión. El envío no significa
              que el incidente ya haya sido verificado.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsShareDialogOpen(true)}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition min-h-[44px] inline-flex items-center gap-2"
              >
                <Share2 className="h-4 w-4" />
                Publicar mi denuncia
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition min-h-[44px]"
              >
                Ahora no
              </button>
            </div>
            <div className="border-t border-slate-800 pt-3">
              <SocialSupportLinks compact className="justify-center" />
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="overflow-y-auto p-4 space-y-3.5"
          >
            <p className="text-xs text-slate-400">
              No necesitas iniciar sesión. No incluyas nombres, teléfonos ni
              otros datos personales.
            </p>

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
                  onChange={(event) => setLineLabel(event.target.value)}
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
                    setCategory(event.target.value as TransportComplaintCategory)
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
                  onChange={(event) => setInternalNumber(event.target.value)}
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
                    setDirection(event.target.value as TransportComplaintDirection)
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
                  onChange={(event) => setOccurredAtLocal(event.target.value)}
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
                  onChange={(event) => setStopReference(event.target.value)}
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
                  onChange={(event) => setFareAmount(event.target.value)}
                  placeholder="Ej. 3.00"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
                />
              </div>
            )}

            <div>
              <span className="block text-[11px] font-medium text-slate-300 mb-1">
                Ubicación del incidente (opcional)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={isLocating}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  {isLocating ? 'Buscando…' : 'Usar mi ubicación'}
                </button>
                <button
                  type="button"
                  onClick={handleStartPickLocation}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Marcar en el mapa
                </button>
                {location && (
                  <button
                    type="button"
                    onClick={() => onLocationChange(null, null)}
                    className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white"
                  >
                    Quitar ubicación
                  </button>
                )}
              </div>
              {location && (
                <p className="mt-1.5 text-[11px] text-emerald-300">
                  Ubicación añadida
                  {locationAccuracyMeters !== null
                    ? ` · precisión aproximada ${Math.round(locationAccuracyMeters)} m`
                    : ''}
                </p>
              )}
              <p className="mt-1 text-[10px] text-slate-500">
                Solo se comparte si la agregas. No se registra tu ubicación en
                segundo plano.
              </p>
            </div>

            <div>
              <label
                htmlFor="complaint-description"
                className="block text-[11px] font-medium text-slate-300 mb-1"
              >
                Describe brevemente lo ocurrido
              </label>
              <textarea
                id="complaint-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Cuéntanos qué pasó. Evita incluir nombres u otros datos personales."
                required
                minLength={5}
                maxLength={2000}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="mt-1 text-right text-[10px] text-slate-500">
                {description.length}/2000
              </p>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 rounded-lg px-3 py-2"
              >
                {errorMessage}
              </p>
            )}

            <p className="text-[10px] leading-relaxed text-slate-500">
              Tu reporte será privado y solo podrá revisarlo personal autorizado.
              Enviarlo no confirma que la situación haya sido verificada.
            </p>

            <div className="border-t border-slate-800 pt-3">
              <SocialSupportLinks compact />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 transition min-h-[40px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-semibold text-white transition min-h-[40px]"
              >
                {isSubmitting ? 'Enviando…' : 'Enviar denuncia'}
              </button>
            </div>
          </form>
        )}
        {isShareDialogOpen && (
          <div
            className="absolute inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="complaint-share-title"
            onClick={() => setIsShareDialogOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-400">
                    Si quieres dar visibilidad
                  </p>
                  <h3
                    id="complaint-share-title"
                    className="mt-1 text-sm font-bold text-slate-100"
                  >
                    Publica tu denuncia
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsShareDialogOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                  aria-label="Cerrar publicación"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <textarea
                value={shareText}
                onChange={(event) => setShareText(event.target.value)}
                rows={10}
                maxLength={4000}
                aria-label="Texto de la denuncia para compartir"
                className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />

              {copyStatus && (
                <p role="status" className="mt-2 text-[11px] text-sky-300">
                  {copyStatus}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareText}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <Copy className="h-4 w-4" />
                  Copiar
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
                >
                  <Share2 className="h-4 w-4" />
                  Compartir
                </button>
                <button
                  type="button"
                  onClick={handleFacebookShare}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <ExternalLink className="h-4 w-4 text-sky-400" />
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={handleTikTokShare}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <ExternalLink className="h-4 w-4 text-slate-100" />
                  TikTok
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
