import { authenticateWithGoogleToken } from '../../api/session.ts';
import type { UserProfile } from '../../domain/account.ts';
import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ApiClientError, getUserFriendlyError } from '../../api/apiClient.ts';
import { X } from 'lucide-react';
import { SocialSupportLinks } from '../../shared/ui/SocialSupportLinks.tsx';
import { AuthAccountSection, AuthLoginSection } from './AuthSections.tsx';
import { LegalLinks } from '../../shared/ui/LegalLinks.tsx';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>
          ) => void;
        };
      };
    };
  }
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  dbConfigured: boolean;
  onAuthSuccess: (user: UserProfile) => void;
  onSignOut: () => void;
  onOpenModeration?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  dbConfigured,
  onAuthSuccess,
  onSignOut,
  onOpenModeration,
}) => {
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const googleClientId =
    typeof import.meta.env.VITE_GOOGLE_CLIENT_ID === 'string'
      ? import.meta.env.VITE_GOOGLE_CLIENT_ID.trim()
      : '';

  const finishLogin = useEffectEvent((profile: NonNullable<typeof user>) => {
    onAuthSuccess(profile);
    onClose();
  });

  useEffect(() => {
    if (!isOpen || user || !googleClientId || !dbConfigured) return;

    const request = new AbortController();
    let cancelled = false;
    let pending = false;
    setIsSubmitting(false);
    setErrorMsg(null);

    const initGsi = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (resp) => {
          if (cancelled || pending) return;
          if (!resp.credential) {
            setErrorMsg('No pudimos confirmar tu acceso con Google. Inténtalo nuevamente.');
            return;
          }
          pending = true;
          setIsSubmitting(true);
          setErrorMsg(null);
          try {
            const { user: signedInUser } = await authenticateWithGoogleToken(
              resp.credential, request.signal
            );
            if (!cancelled) finishLogin(signedInUser);
          } catch (err: unknown) {
            if (cancelled) return;
            console.error('Error al iniciar sesión con Google:', err);
            setErrorMsg(
              err instanceof ApiClientError && err.status === 401
                ? 'No pudimos validar tu acceso con Google. Inténtalo nuevamente.'
                : getUserFriendlyError(
                    err,
                    'No pudimos iniciar sesión. Inténtalo nuevamente.'
                  )
            );
          } finally {
            pending = false;
            if (!cancelled) setIsSubmitting(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'rectangular',
        text: 'signin_with',
        locale: 'es',
        width: 300,
      });
    };

    let existingScript: HTMLScriptElement | null = null;
    let createdScript: HTMLScriptElement | null = null;
    const handleScriptLoad = () => initGsi();
    const handleScriptError = () => {
      if (!cancelled) {
        console.warn('No se pudo cargar el servicio de inicio de sesión con Google.');
        setErrorMsg('No pudimos cargar el inicio de sesión. Revisa tu conexión e inténtalo nuevamente.');
      }
    };

    if (window.google?.accounts?.id) {
      initGsi();
    } else {
      existingScript = document.querySelector(
        'script[src="https://accounts.google.com/gsi/client"]'
      ) as HTMLScriptElement | null;

      if (existingScript) {
        existingScript.addEventListener('load', handleScriptLoad);
        existingScript.addEventListener('error', handleScriptError);
      } else {
        createdScript = document.createElement('script');
        createdScript.src = 'https://accounts.google.com/gsi/client';
        createdScript.async = true;
        createdScript.defer = true;
        createdScript.addEventListener('load', handleScriptLoad);
        createdScript.addEventListener('error', handleScriptError);
        document.head.appendChild(createdScript);
      }
    }

    return () => {
      cancelled = true;
      request.abort();
      existingScript?.removeEventListener('load', handleScriptLoad);
      existingScript?.removeEventListener('error', handleScriptError);
      createdScript?.removeEventListener('load', handleScriptLoad);
      createdScript?.removeEventListener('error', handleScriptError);
    };
  }, [isOpen, user, googleClientId, dbConfigured]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/simu_navideño2.png"
              alt=""
              className="h-11 w-11 shrink-0 rounded-xl object-cover border border-slate-700"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-100">SIMU</p>
              <p className="text-[10px] leading-tight text-slate-400">
                Sistema Interactivo de Microbuses Urbanos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Cerrar ventana de cuenta"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <h2 className="text-sm font-bold text-slate-100">
            {user ? 'Tu cuenta' : 'Iniciar sesión con Google'}
          </h2>
          <LegalLinks />
          {user ? (
            <AuthAccountSection
              user={user}
              onClose={onClose}
              onSignOut={onSignOut}
              onOpenModeration={onOpenModeration}
            />
          ) : (
            <AuthLoginSection
              dbConfigured={dbConfigured}
              googleClientId={googleClientId}
              googleBtnRef={googleBtnRef}
              isSubmitting={isSubmitting}
              errorMsg={errorMsg}
            />
          )}
          <div className="border-t border-slate-800 pt-3">
            <SocialSupportLinks compact />
          </div>
        </div>
      </div>
    </div>
  );
};
