import { useState } from 'react';
import { getUserFriendlyError } from '../../api/apiClient.ts';
import { searchBusinesses } from '../../api/businesses.ts';
import type { BusinessSearchResult } from '../../domain/businesses.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';

export function useBusinessSearch(showToast: ShowToast) {
  const [businessSearchQuery, setBusinessSearchQuery] = useState('');
  const [businessSearchResults, setBusinessSearchResults] =
    useState<BusinessSearchResult[] | null>(null);

  const [startSearch, cancelSearch] = useLatestRequest();

  const handleSearchBusinesses = async (query: string) => {
    const signal = startSearch();
    setBusinessSearchQuery(query);
    setBusinessSearchResults(null);
    try {
      const results = await searchBusinesses(query, signal);
      if (signal.aborted) return;
      setBusinessSearchResults(results);
      showToast(
        results.length > 0
          ? `Encontré ${results.length} negocios que coinciden con tu búsqueda`
          : 'No encontré negocios coincidentes en la información registrada'
      );
    } catch (error: unknown) {
      if (signal.aborted) return;
      console.error('Error al buscar negocios:', error);
      showToast(
        getUserFriendlyError(
          error,
          'No pudimos buscar negocios en este momento. Inténtalo nuevamente.'
        )
      );
    }
  };

  const clearBusinessSearch = () => {
    cancelSearch();
    setBusinessSearchResults(null);
  };

  return {
    businessSearchQuery, businessSearchResults, handleSearchBusinesses, clearBusinessSearch,
  };
}
