import type { UserProfile } from '../../domain/account.ts';
import React from 'react';
import { LogOut, ShieldCheck, Cloud, CloudOff } from 'lucide-react';

interface AuthAccountSectionProps {
  user: UserProfile;
  onClose: () => void;
  onSignOut: () => void;
  onOpenModeration?: () => void;
}

export function AuthAccountSection({
  user,
  onClose,
  onSignOut,
  onOpenModeration,
}: AuthAccountSectionProps) {
  return (
    <>
      <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/60 border border-slate-700/70">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            className="w-11 h-11 rounded-full object-cover border border-slate-600"
          />
        ) : (
          <div className="w-11 h-11 rounded-full bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 font-bold">
            {user.displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-100 truncate">
            {user.displayName}
          </p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
          <p className="text-[11px] text-emerald-400 mt-0.5">
            {user.role === 'admin'
              ? 'Administrador · Moderación habilitada'
              : 'Pasajero · Lugares privados y favoritos activos'}
          </p>
        </div>
      </div>

      {user.role === 'admin' && onOpenModeration && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenModeration();
          }}
          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition min-h-[44px]"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Abrir Panel de Moderación</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          onSignOut();
          onClose();
        }}
        className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition min-h-[44px]"
      >
        <LogOut className="w-4 h-4 text-rose-400" />
        <span>Cerrar sesión</span>
      </button>
    </>
  );
}

interface AuthLoginSectionProps {
  dbConfigured: boolean;
  googleClientId: string;
  googleBtnRef: React.RefObject<HTMLDivElement | null>;
  isSubmitting: boolean;
  errorMsg: string | null;
}

export function AuthLoginSection({
  dbConfigured,
  googleClientId,
  googleBtnRef,
  isSubmitting,
  errorMsg,
}: AuthLoginSectionProps) {
  return (
    <>
      <p className="text-xs text-slate-300 leading-relaxed">
        Guarda tus lugares personales privados, propón nuevos puntos y
        categorías para Santa Cruz y guarda tus líneas y viajes{' '}
        <strong className="text-slate-100">A → B</strong> favoritos en
        tu cuenta.
      </p>

      <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/70 flex items-center gap-2.5 text-xs">
        {dbConfigured ? (
          <>
            <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-200">
              Tu cuenta está lista para guardar y sincronizar tus favoritos.
            </span>
          </>
        ) : (
          <>
            <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-300">
              El acceso a cuentas no está disponible por ahora. Puedes seguir usando las funciones principales sin iniciar sesión.
            </span>
          </>
        )}
      </div>

      {dbConfigured && googleClientId ? (
        <div className="flex flex-col items-center py-2">
          <div ref={googleBtnRef} className="min-h-[44px]" />
          {isSubmitting && (
            <p className="text-xs text-emerald-400 mt-2">
              Conectando tu cuenta...
            </p>
          )}
        </div>
      ) : (
        dbConfigured && (
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-slate-100">
              El inicio de sesión no está disponible por ahora
            </p>
            <p className="text-[11px] text-slate-400">
              Puedes seguir usando las funciones principales de la aplicación sin iniciar sesión.
            </p>
          </div>
        )
      )}

      {errorMsg && (
        <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}

      <p className="text-[11px] leading-relaxed text-slate-400 text-center">
        Al iniciar sesión, Google comparte con SIMU tu nombre, correo, foto de
        perfil. La ubicación solo se usa si activas una función que la necesita.
        {' '}
        <a
          href="/politica-de-privacidad.html"
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200"
        >
          Política de Privacidad
        </a>
        {' · '}
        <a
          href="/condiciones-del-servicio.html"
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200"
        >
          Condiciones del Servicio
        </a>
      </p>
    </>
  );
}
