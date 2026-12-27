import { User, ShieldCheck, MessageSquarePlus, Siren } from 'lucide-react';
import { useController } from '../ControllerContext.ts';
import { tabsConfig, SimuNavidenoIcon } from '../tabs.tsx';
import { MobileHeaderMenu } from './MobileHeaderMenu.tsx';

export function AppHeader() {
  const {
    ui: {
      activeTab, setActiveTab, isSidebarCollapsed, setIsSidebarCollapsed, setIsHelpOpen,
      handleOpenFeedback,
    },
    network: { stats },
    picking: { handleOpenTransportComplaint },
    community: { user, setIsAuthModalOpen, setIsModerationOpen },
    isLoading,
  } = useController();

  return (
    <>
      {/* Top Navbar */}
      <header className="relative z-30 flex flex-none flex-row items-center justify-between bg-slate-900/95 px-3 pt-[env(safe-area-inset-top)] shadow-md backdrop-blur-md border-b border-slate-800 select-none md:h-14 md:px-4 md:pt-0">
        <div className="flex h-14 min-w-0 flex-1 items-center gap-2 md:flex-none md:gap-3">
          <div
            role="img"
            aria-label="SIMU"
            title="SIMU"
            className="w-8 h-8 flex items-center justify-center"
          >
            <SimuNavidenoIcon className="w-6 h-6" />
          </div>
          <span className="flex min-w-0 items-center gap-2 pr-2 md:hidden">
            <span aria-hidden="true" className="font-bold tracking-tight text-white">SIMU</span>
            <span className="truncate text-xs font-medium text-slate-300">Santa Cruz</span>
          </span>
          <div className="hidden min-w-0 md:block">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-bold text-xs sm:text-base text-white tracking-tight">
                SIMU
              </h1>
              <span className="hidden sm:inline-flex text-[10px] px-1.5 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                SCZ 🇧🇴
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              {stats
                ? `${stats.routeCount} rutas listas para consultar`
                : 'Cargando rutas...'}
            </p>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/80">
          {tabsConfig.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-testid={`desktop-tab-${tab.id}`}
                aria-label={`Pestaña ${tab.label}`}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (isSidebarCollapsed) setIsSidebarCollapsed(false);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Header Status & Account */}
        <div className="hidden md:flex items-center gap-1.5 sm:gap-2">
          {isLoading && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 text-xs animate-pulse">
              <SimuNavidenoIcon className="w-3.5 h-3.5" />
              <span>Procesando...</span>
            </div>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setIsModerationOpen(true)}
              data-testid="moderation-button"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/70 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              title="Moderación comunitaria"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Moderar</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenTransportComplaint}
            data-testid="transport-complaint-button"
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900 text-amber-100 border border-amber-800/70 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title="Registrar una denuncia de transporte"
            aria-label="Denunciar un incidente"
          >
            <Siren className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Denunciar</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenFeedback('app', '')}
            data-testid="feedback-button"
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title="Enviar feedback o reportar ruta"
            aria-label="Enviar feedback"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Feedback</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            data-testid="auth-button"
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title={user ? `Cuenta: ${user.displayName}` : 'Iniciar sesión con Google'}
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-4 h-4 rounded-full object-cover"
              />
            ) : (
              <User className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span className="hidden sm:inline max-w-[100px] truncate">
              {user ? user.displayName.split(' ')[0] : 'Ingresar'}
            </span>
          </button>

          <button
            onClick={() => setIsHelpOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title="Guía y Ayuda"
          >
            <span className="hidden sm:inline">Guía</span>
            <span className="text-[10px] bg-slate-700 px-1.5 py-0.2 rounded-md">?</span>
          </button>
        </div>

        <MobileHeaderMenu />
      </header>
    </>
  );
}
