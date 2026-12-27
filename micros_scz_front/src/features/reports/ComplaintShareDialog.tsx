import { useState } from 'react';
import { Copy, ExternalLink, Share2, X } from 'lucide-react';

interface ComplaintShareDialogProps {
  isOpen: boolean;
  shareText: string;
  onChange: (text: string) => void;
  onClose: () => void;
}

export function ComplaintShareDialog({ isOpen, shareText, onChange, onClose }: ComplaintShareDialogProps) {
  const [copyStatus, setCopyStatus] = useState('');
  if (!isOpen) return null;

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

  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-share-title"
      onClick={onClose}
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
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar publicación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <textarea
          value={shareText}
          onChange={(event) => onChange(event.target.value)}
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
  );
}
