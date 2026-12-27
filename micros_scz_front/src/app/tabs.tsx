import { Bus, MapPin, Route as RouteIcon, Radar, Store } from 'lucide-react';

export const SimuNavidenoIcon = ({ className }: { className?: string }) => (
  <img src="/assets/simu_navideño.svg" alt="" className={className} />
);

export const tabsConfig = [
  { id: 'copilot', label: 'SIMU', icon: SimuNavidenoIcon },
  { id: 'lines', label: 'Líneas', icon: Bus },
  { id: 'near', label: 'Cerca', icon: Radar },
  { id: 'route', label: 'Navegación', icon: RouteIcon },
  { id: 'places', label: 'Lugares', icon: MapPin },
  { id: 'business', label: 'Mi negocio', icon: Store },
] as const;
