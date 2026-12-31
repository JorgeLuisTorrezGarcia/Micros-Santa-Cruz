import React from 'react';
import { Github, Music2, Share2 } from 'lucide-react';

export const SOCIAL_LINKS = {
  tiktok: 'https://www.tiktok.com/@jorgetorrez.me',
  facebook: '',
  github: 'https://github.com/JorgeLuisTorrezGarcia',
} as const;

interface SocialSupportLinksProps {
  compact?: boolean;
  className?: string;
}

export const SocialSupportLinks: React.FC<SocialSupportLinksProps> = ({
  compact = false,
  className = '',
}) => {
  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'pt-2'} ${className}`}
      aria-label="Redes sociales del proyecto"
    >
      <span className="mr-0.5 text-[11px] font-medium text-slate-400">
        Sigue lo nuevo en:
      </span>
      <button
        type="button"
        onClick={() => openExternal(SOCIAL_LINKS.tiktok)}
        disabled={!SOCIAL_LINKS.tiktok}
        className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        title={SOCIAL_LINKS.tiktok ? 'Abrir TikTok' : 'TikTok próximamente'}
      >
        <Music2 className="h-3.5 w-3.5 text-slate-100" />
        TikTok
      </button>
      <button
        type="button"
        onClick={() => openExternal(SOCIAL_LINKS.facebook)}
        disabled={!SOCIAL_LINKS.facebook}
        className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        title={SOCIAL_LINKS.facebook ? 'Abrir Facebook' : 'Facebook próximamente'}
      >
        <Share2 className="h-3.5 w-3.5 text-sky-400" />
        Facebook
      </button>
      <button
        type="button"
        onClick={() => openExternal(SOCIAL_LINKS.github)}
        className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700"
        title="Abrir el repositorio en GitHub"
      >
        <Github className="h-3.5 w-3.5 text-slate-100" />
        GitHub
      </button>
    </div>
  );
};
