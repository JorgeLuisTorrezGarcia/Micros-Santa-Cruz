import { useMemo } from 'react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { createFavoriteRoute, deleteFavoriteRoute } from '../../api/community.ts';
import type { FavoriteRouteItem, UserProfile } from '../../domain/account.ts';
import type { Coordinates } from '../../domain/geo.ts';
import type { RouteSummary, TripOption } from '../../domain/transit.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';

interface FavoritesOptions {
  user: UserProfile | null;
  favoriteLines: FavoriteRouteItem[];
  favoriteTrips: FavoriteRouteItem[];
  setIsAuthModalOpen: (open: boolean) => void;
  refreshCommunityData: () => Promise<void>;
  pointA: Coordinates | null;
  pointB: Coordinates | null;
  pointAAddress: string;
  pointBAddress: string;
  activeTrip: TripOption | null;
  showToast: ShowToast;
}

export function useFavorites({
  user, favoriteLines, favoriteTrips, setIsAuthModalOpen, refreshCommunityData,
  pointA, pointB, pointAAddress, pointBAddress, activeTrip, showToast,
}: FavoritesOptions) {
  const handleToggleFavoriteLine = async (route: RouteSummary) => {
    if (!user) {
      setIsAuthModalOpen(true);
      showToast('Inicia sesión con Google para guardar líneas favoritas');
      return;
    }

    const existing = favoriteLines.find((f) => f.routeId === route.id);
    try {
      if (existing) {
        await deleteFavoriteRoute(existing.id);
        showToast(`${route.label} quitada de favoritas`);
      } else {
        await createFavoriteRoute({
          kind: 'line',
          title: `${route.label} (${route.direction === 1 ? 'Ida' : 'Vuelta'})`,
          routeId: route.id,
        });
        showToast(`${route.label} guardada en favoritas`);
      }
      await refreshCommunityData();
    } catch (err: unknown) {
      console.error('Error al actualizar tus líneas favoritas:', err);
      showToast(getUserFriendlyError(err, 'No pudimos actualizar tus favoritos. Inténtalo nuevamente.'));
    }
  };

  const matchingTripFavorite = useMemo(() => {
    if (!pointA || !pointB) return null;
    return (
      favoriteTrips.find(
        (f) =>
          f.originLat != null &&
          f.originLon != null &&
          f.destLat != null &&
          f.destLon != null &&
          Math.abs(f.originLat - pointA[1]) < 0.0005 &&
          Math.abs(f.originLon - pointA[0]) < 0.0005 &&
          Math.abs(f.destLat - pointB[1]) < 0.0005 &&
          Math.abs(f.destLon - pointB[0]) < 0.0005
      ) || null
    );
  }, [favoriteTrips, pointA, pointB]);

  const handleToggleFavoriteTrip = async () => {
    if (!pointA || !pointB) return;
    if (!user) {
      setIsAuthModalOpen(true);
      showToast('Inicia sesión con Google para guardar viajes favoritos');
      return;
    }

    try {
      if (matchingTripFavorite) {
        await deleteFavoriteRoute(matchingTripFavorite.id);
        showToast('Ruta quitado de favoritos');
      } else {
        const originLabel =
          pointAAddress || `${pointA[1].toFixed(4)}, ${pointA[0].toFixed(4)}`;
        const destLabel =
          pointBAddress || `${pointB[1].toFixed(4)}, ${pointB[0].toFixed(4)}`;
        await createFavoriteRoute({
          kind: 'trip_ab',
          title: `${originLabel} → ${destLabel}`,
          originName: originLabel,
          originLat: pointA[1],
          originLon: pointA[0],
          destName: destLabel,
          destLat: pointB[1],
          destLon: pointB[0],
          tripSummary: activeTrip?.summary || null,
        });
        showToast('Ruta guardado en favoritos');
      }
      await refreshCommunityData();
    } catch (err: unknown) {
      console.error('Error al actualizar tus viajes favoritos:', err);
      showToast(getUserFriendlyError(err, 'No pudimos actualizar tus favoritos. Inténtalo nuevamente.'));
    }
  };

  const handleDeleteFavorite = async (id: string) => {
    try {
      await deleteFavoriteRoute(id);
      await refreshCommunityData();
      showToast('Favorito eliminado');
    } catch (err: unknown) {
      console.error('Error al eliminar el favorito:', err);
      showToast(getUserFriendlyError(err, 'No pudimos eliminar el favorito. Inténtalo nuevamente.'));
    }
  };

  return {
    matchingTripFavorite, handleToggleFavoriteLine, handleToggleFavoriteTrip,
    handleDeleteFavorite,
  };
}
