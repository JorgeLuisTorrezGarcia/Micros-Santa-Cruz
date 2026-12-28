import { LegalLinks } from '../../shared/ui/LegalLinks.tsx';
import { useEffect, useRef, useState } from 'react';
import {
  Store,
  Bus,
  ChevronRight,
  User,
  ShieldCheck,
  MessageSquarePlus,
  Siren,
  Menu,
  CircleHelp,
  X,
} from 'lucide-react';
import { useController } from '../ControllerContext.ts';

export function MobileHeaderMenu() {
  const {
    ui: { setActiveTab, setMobileDrawerHeight, setIsHelpOpen, handleOpenFeedback },
    picking: { handleOpenTransportComplaint },
    community: { user, setIsAuthModalOpen, setIsModerationOpen },
  } = useController();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const desktop = window.matchMedia('(min-width: 48rem)');
    const closeOnDesktop = () => {
      if (desktop.matches) dialogRef.current?.close();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [isOpen]);

  const actions = [
    {
      id: 'auth',
      label: user ? user.displayName : 'Iniciar sesión',
      icon: user?.avatarUrl
        ? <img src={user.avatarUrl} alt="" className="size-6 rounded-full object-cover" />
        : <User className="size-5" />,
      onSelect: () => setIsAuthModalOpen(true),
    },
    {
      id: 'business',
      label: 'Mi negocio',
      icon: <Store className="size-5" />,
      onSelect: () => {
        setActiveTab('business');
        setMobileDrawerHeight('half');
      },
    },
    ...(user?.role === 'admin' ? [{
      id: 'moderation',
      label: 'Moderación',
      icon: <ShieldCheck className="size-5" />,
      onSelect: () => setIsModerationOpen(true),
    }] : []),
    {
      id: 'transport-complaint',
      label: 'Denunciar un incidente',
      icon: <Siren className="size-5 text-amber-300" />,
      onSelect: handleOpenTransportComplaint,
    },
    {
      id: 'feedback',
      label: 'Enviar comentarios',
      icon: <MessageSquarePlus className="size-5" />,
      onSelect: () => handleOpenFeedback('app', ''),
    },
    {
      id: 'help',
      label: 'Guía y ayuda',
      icon: <CircleHelp className="size-5" />,
      onSelect: () => setIsHelpOpen(true),
    },
  ];

  return (
    <div className="flex-none md:hidden">
      <button
        type="button"
        data-testid="header-menu-mobile"
        aria-haspopup="dialog"
        aria-controls="mobile-header-menu"
        aria-expanded={isOpen}
        onClick={() => {
          dialogRef.current?.showModal();
          setIsOpen(true);
        }}
        className="flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 text-sm font-semibold text-slate-100 active:bg-slate-700 focus-visible:outline-emerald-400"
      >
        <Menu aria-hidden="true" className="size-5 text-emerald-400" />
        Menú
      </button>
      <dialog
        ref={dialogRef}
        id="mobile-header-menu"
        aria-labelledby="mobile-header-menu-title"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-auto top-[calc(env(safe-area-inset-top)+0.375rem)] right-3 m-0 max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.75rem)] w-[min(20rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-900 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/55"
      >
        <div>
          <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-slate-900 py-1 pr-1.5 pl-5">
            <h2 id="mobile-header-menu-title" className="font-bold">Menú</h2>
            <button
              type="button"
              aria-label="Cerrar menú"
              onClick={() => dialogRef.current?.close()}
              className="grid size-11 place-items-center rounded-xl text-slate-300 active:bg-slate-800 focus-visible:outline-emerald-400"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="p-2">
            {actions.map(({ id, label, icon, onSelect }) => (
              <button
                key={id}
                type="button"
                data-testid={`${id}-button-mobile`}
                onClick={() => {
                  dialogRef.current?.close();
                  onSelect();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-slate-800 active:bg-slate-700 focus-visible:outline-emerald-400"
              >
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center text-emerald-400">{icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{label}</span>
                  {id === 'auth' && (
                    <span className="block text-xs font-medium text-slate-400">{user ? 'Mi cuenta' : 'Con Google'}</span>
                  )}
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
              </button>
            ))}
            <a href="/lineas/" className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-800 focus-visible:outline-emerald-400">
              <Bus aria-hidden="true" className="size-6 text-emerald-400" />
              <span className="flex-1">Guía de líneas de micros</span>
              <ChevronRight aria-hidden="true" className="size-4 text-slate-500" />
            </a>
            <LegalLinks />
          </div>
        </div>
      </dialog>
    </div>
  );
}
