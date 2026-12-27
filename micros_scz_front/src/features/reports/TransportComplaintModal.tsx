import { submitTransportComplaint } from '../../api/reports.ts';
import type { Coordinates } from '../../domain/geo.ts';
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Share2, TriangleAlert, X } from 'lucide-react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { SocialSupportLinks } from '../../shared/ui/SocialSupportLinks.tsx';
import { buildComplaintPayload } from './complaint-payload.ts';
import { buildComplaintShareText } from './complaint-sharing.ts';
import { IncidentLocation } from './IncidentLocation.tsx';
import { ComplaintShareDialog } from './ComplaintShareDialog.tsx';
import { type IncidentDetails, IncidentFields } from './IncidentFields.tsx';

interface TransportComplaintModalProps {
  isOpen: boolean;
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

function getLocalDateTimeValue(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function TransportComplaintModal({
  isOpen,
  lineOptions,
  location,
  locationAccuracyMeters,
  onLocationChange,
  onStartPickLocation,
  onClose,
}: TransportComplaintModalProps) {
  const [details, setDetails] = useState<IncidentDetails>(() => ({
    lineLabel: '',
    internalNumber: '',
    category: 'conduccion_peligrosa',
    direction: 'no_sabe',
    occurredAtLocal: getLocalDateTimeValue(),
    stopReference: '',
    fareAmount: '',
  }));
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [shareText, setShareText] = useState('');
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const locationRequestId = useRef(0);

  useEffect(() => () => { locationRequestId.current += 1; }, [isOpen]);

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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const result = buildComplaintPayload({
      ...details, lineOptions, location, locationAccuracyMeters, description,
    });
    if ('error' in result) {
      setErrorMessage(result.error);
      return;
    }
    const { payload } = result;
    setIsSubmitting(true);
    try {
      await submitTransportComplaint(payload);
      setShareText(buildComplaintShareText(payload));
      setSubmitted(true);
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
              Reporte de transporte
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
          <div className="overflow-y-auto p-6 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-100">
              Recibimos tu reporte
            </p>
            <p className="text-xs text-slate-400">
              Se guardó de forma privada para revisión. Compartirlo fuera de SIMU es opcional.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsShareDialogOpen(true)}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition min-h-[44px] inline-flex items-center gap-2"
              >
                <Share2 className="h-4 w-4" />
                Preparar texto para compartir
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

            <IncidentFields
              lineOptions={lineOptions}
              details={details}
              onChange={patch => setDetails(current => ({ ...current, ...patch }))}
            />

            <IncidentLocation
              location={location}
              locationAccuracyMeters={locationAccuracyMeters}
              isLocating={isLocating}
              onUseGps={handleUseCurrentLocation}
              onPick={handleStartPickLocation}
              onClear={() => {
                locationRequestId.current += 1;
                setIsLocating(false);
                onLocationChange(null, null);
              }}
            />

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

            <p className="text-xs leading-relaxed text-slate-300">
              La administración recibirá tu reporte en privado. Enviarlo a SIMU no verifica los
              hechos ni equivale a una denuncia formal ante las autoridades.{' '}
              <a href="/politica-de-privacidad.html#reportes" className="text-emerald-300 underline"
                target="_blank" rel="noopener noreferrer">Cómo tratamos el reporte</a>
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
                {isSubmitting ? 'Enviando…' : details.category === 'buen_servicio' ? 'Enviar reconocimiento' : 'Enviar denuncia'}
              </button>
            </div>
          </form>
        )}
        <ComplaintShareDialog
          isOpen={isShareDialogOpen}
          shareText={shareText}
          onChange={setShareText}
          onClose={() => setIsShareDialogOpen(false)}
        />
      </section>
    </div>
  );
}
