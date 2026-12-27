import { useState } from 'react';
import type { Coordinates } from '../domain/geo.ts';
import type { ShowToast } from '../shared/hooks/useToast.ts';
import type { AppTab, DrawerHeight } from '../shared/navigation.ts';

interface MapPickingOptions {
  setActiveTab: (tab: AppTab) => void;
  setMobileDrawerHeight: (height: DrawerHeight) => void;
  cancelLocation: () => void;
  showToast: ShowToast;
}

export function useMapPicking({
  setActiveTab, setMobileDrawerHeight, cancelLocation, showToast,
}: MapPickingOptions) {
  const [isTransportComplaintModalOpen, setIsTransportComplaintModalOpen] =
    useState(false);
  const [isPickingComplaintCoords, setIsPickingComplaintCoords] = useState(false);
  const [transportComplaintCoords, setTransportComplaintCoords] =
    useState<Coordinates | null>(null);
  const [transportComplaintLocationAccuracy, setTransportComplaintLocationAccuracy] =
    useState<number | null>(null);
  const [transportComplaintResetToken, setTransportComplaintResetToken] =
    useState(0);

  const [isAddPlaceModalOpen, setIsAddPlaceModalOpen] = useState<boolean>(false);
  const [isPickingPlaceCoords, setIsPickingPlaceCoords] = useState<boolean>(false);
  const [pickedPlaceCoords, setPickedPlaceCoords] = useState<Coordinates | null>(null);
  const [isPickingBusinessCoords, setIsPickingBusinessCoords] = useState(false);
  const [businessLocationPickKey, setBusinessLocationPickKey] = useState('');
  const [pickedBusinessCoords, setPickedBusinessCoords] =
    useState<Coordinates | null>(null);

  const handleStartPickBusinessCoords = (locationKey: string) => {
    cancelLocation();
    setBusinessLocationPickKey(locationKey);
    setPickedBusinessCoords(null);
    setIsPickingBusinessCoords(true);
    setMobileDrawerHeight('collapsed');
    showToast('Toca el mapa para marcar la ubicación del negocio');
  };

  const handleOpenTransportComplaint = () => {
    setTransportComplaintCoords(null);
    setTransportComplaintLocationAccuracy(null);
    setIsPickingComplaintCoords(false);
    setTransportComplaintResetToken((token) => token + 1);
    setIsTransportComplaintModalOpen(true);
  };

  const handleStartPickComplaintCoords = () => {
    setIsTransportComplaintModalOpen(false);
    setIsPickingComplaintCoords(true);
  };

  const handleCancelPickComplaintCoords = () => {
    setIsPickingComplaintCoords(false);
    setIsTransportComplaintModalOpen(true);
  };

  const handleSetTransportComplaintLocation = (coordinates: Coordinates | null, accuracyMeters: number | null = null) => {
    setTransportComplaintCoords(coordinates);
    setTransportComplaintLocationAccuracy(accuracyMeters);
  };

  const resetBusinessPick = () => {
    setPickedBusinessCoords(null);
    setIsPickingBusinessCoords(false);
  };

  // Active forms consume a tap before the planner can change A, B or the nearby point.
  const capturePoint = (coords: Coordinates): boolean => {
    if (isPickingBusinessCoords) {
      setPickedBusinessCoords(coords);
      setIsPickingBusinessCoords(false);
      setActiveTab('business');
      setMobileDrawerHeight('half');
      showToast('Ubicación añadida a la sucursal');
      return true;
    }

    if (isPickingComplaintCoords) {
      setTransportComplaintCoords(coords);
      setTransportComplaintLocationAccuracy(null);
      setIsPickingComplaintCoords(false);
      setIsTransportComplaintModalOpen(true);
      showToast('Ubicación del incidente añadida');
      return true;
    }

    if (isPickingPlaceCoords) {
      setPickedPlaceCoords(coords);
      setIsPickingPlaceCoords(false);
      setIsAddPlaceModalOpen(true);
      showToast('Ubicación capturada del mapa');
      return true;
    }
    return false;
  };

  return {
    isTransportComplaintModalOpen, setIsTransportComplaintModalOpen, isPickingComplaintCoords,
    transportComplaintCoords, transportComplaintLocationAccuracy, transportComplaintResetToken,
    handleOpenTransportComplaint, handleStartPickComplaintCoords, handleCancelPickComplaintCoords,
    handleSetTransportComplaintLocation, isAddPlaceModalOpen, setIsAddPlaceModalOpen,
    isPickingPlaceCoords, setIsPickingPlaceCoords, pickedPlaceCoords, isPickingBusinessCoords,
    setIsPickingBusinessCoords, pickedBusinessCoords, businessLocationPickKey,
    handleStartPickBusinessCoords, resetBusinessPick, capturePoint,
  };
}
