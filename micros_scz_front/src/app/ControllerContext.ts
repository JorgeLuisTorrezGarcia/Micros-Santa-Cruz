import { createContext, useContext } from 'react';
import type { MapStyleKey } from '../shared/map/map-styles.ts';
import type { AppController } from './useAppController.ts';

export const ControllerContext = createContext<AppController | null>(null);

export function useController() {
  const controller = useContext(ControllerContext);
  if (!controller) throw new Error('Falta el controlador de la aplicación.');
  return controller;
}

export type MapStyleProps = {
  mapStyle: MapStyleKey;
  onMapStyleChange: (style: MapStyleKey) => void;
};
