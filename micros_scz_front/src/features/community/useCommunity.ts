import { useCallback, useEffect, useMemo, useState } from 'react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { bootstrapCommunity, deleteCommunityPlace } from '../../api/community.ts';
import { closeSession, fetchCurrentUser } from '../../api/session.ts';
import type { FavoriteRouteItem, UserProfile } from '../../domain/account.ts';
import {
  mergeStaticAndCommunityCategories,
  mergeStaticAndCommunityPlaces,
} from '../../domain/communityMerge.ts';
import type { CommunityPOIItem, PlaceCategoryItem } from '../../domain/places.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';

export function useCommunity(showToast: ShowToast, onSessionChange: () => void) {
  const [staticPois, setStaticPois] = useState<CommunityPOIItem[]>([]);
  const [communityPois, setCommunityPois] = useState<CommunityPOIItem[]>([]);
  const [staticCategoryNames, setStaticCategoryNames] = useState<string[]>([]);
  const [communityCategories, setCommunityCategories] = useState<PlaceCategoryItem[]>([]);
  const [selectedPOI, setSelectedPOI] = useState<CommunityPOIItem | null>(null);

  // Auth, PostgreSQL sync, Favorites, Feedback & Moderation state
  const [user, setSessionUser] = useState<UserProfile | null>(null);
  const [dbConfigured, setDbConfigured] = useState<boolean>(false);
  const [favorites, setFavorites] = useState<FavoriteRouteItem[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const [isModerationOpen, setIsModerationOpen] = useState<boolean>(false);

  const [startSession, cancelSession] = useLatestRequest();
  const [startCommunity, cancelCommunity] = useLatestRequest();

  const pois = useMemo(
    () => mergeStaticAndCommunityPlaces(staticPois, communityPois),
    [staticPois, communityPois]
  );

  const allCategories = useMemo(
    () => mergeStaticAndCommunityCategories(staticCategoryNames, communityCategories),
    [staticCategoryNames, communityCategories]
  );

  const favoriteLines = useMemo(
    () => favorites.filter((f) => f.kind === 'line'),
    [favorites]
  );

  const favoriteTrips = useMemo(
    () => favorites.filter((f) => f.kind === 'trip_ab'),
    [favorites]
  );

  // Load Santa Cruz static offline POIs & categories (immutable base)
  useEffect(() => {
    const request = new AbortController();
    fetch('/data/lugares_scz.json', { signal: request.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((items) => {
        if (!request.signal.aborted && Array.isArray(items)) {
          setStaticPois(items);
        }
      })
      .catch((e) => { if (!request.signal.aborted) console.warn('Could not load POIs', e); });

    fetch('/data/categoria_lugares.json', { signal: request.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!request.signal.aborted && json && Array.isArray(json.data)) {
          const names = json.data
            .map((d: { type_name?: string }) => d.type_name)
            .filter((n: unknown): n is string => typeof n === 'string');
          setStaticCategoryNames(names);
        }
      })
      .catch((e) => { if (!request.signal.aborted) console.warn('Could not load categories', e); });
    return () => request.abort();
  }, []);

  const setUser = (next: UserProfile | null) => {
    cancelSession();
    cancelCommunity();
    setSessionUser(next);
    onSessionChange();
    setFavorites([]);
    setCommunityPois([]);
    setCommunityCategories([]);
    setSelectedPOI(null);
    setIsModerationOpen(false);
  };

  const refreshCommunityData = useCallback(async () => {
    const signal = startCommunity();
    try {
      const data = await bootstrapCommunity(signal);
      if (signal.aborted) return;
      setDbConfigured(Boolean(data.dbConfigured));
      setCommunityCategories(Array.isArray(data.categories) ? data.categories : []);
      setCommunityPois(Array.isArray(data.places) ? data.places : []);
      setFavorites(Array.isArray(data.favorites) ? data.favorites : []);
    } catch {
      if (!signal.aborted) setDbConfigured(false);
    }
  }, [startCommunity]);

  useEffect(() => {
    const signal = startSession();
    fetchCurrentUser(signal)
      .catch(() => null)
      .then(currentUser => {
        if (signal.aborted) return;
        setSessionUser(currentUser);
        void refreshCommunityData();
      });
  }, [refreshCommunityData, startSession]);

  const handleSignOut = async () => {
    try {
      await closeSession();
      setUser(null);
      refreshCommunityData();
      showToast('Sesión cerrada');
    } catch (error) {
      console.error('No se pudo cerrar la sesión en el servidor:', error);
      showToast(getUserFriendlyError(error, 'No pudimos cerrar tu sesión. Inténtalo nuevamente.'));
    }
  };

  const handleDeletePlace = async (id: string) => {
    try {
      await deleteCommunityPlace(id);
      await refreshCommunityData();
      showToast('Lugar eliminado');
    } catch (err: unknown) {
      console.error('Error al eliminar el lugar:', err);
      showToast(getUserFriendlyError(err, 'No pudimos eliminar el lugar. Inténtalo nuevamente.'));
    }
  };

  return {
    pois, allCategories, favoriteLines, favoriteTrips, selectedPOI, setSelectedPOI, dbConfigured,
    user, setUser, isAuthModalOpen, setIsAuthModalOpen, isModerationOpen, setIsModerationOpen,
    handleSignOut, refreshCommunityData, handleDeletePlace,
  };
}
