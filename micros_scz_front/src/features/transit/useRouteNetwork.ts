import { useCallback, useEffect, useState } from 'react';
import type { CustomDatasetConfig, DatasetStats, RouteGeoJson, RouteSummary } from '../../domain/transit.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';
import { routeWorkerService } from '../../workers/worker-client.ts';
import { linkedRoutes } from '../../domain/routing/line-link.ts';

export function useRouteNetwork(showToast: ShowToast, setActiveTab: (tab: 'lines') => void) {
  // Routes & Data state
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [geoJsonData, setGeoJsonData] = useState<RouteGeoJson | null>(null);
  const [visibleRouteIds, setVisibleRouteIds] = useState<Set<string>>(new Set());
  const [highlightedRouteId, setHighlightedRouteId] = useState<string | null>(null);
  const [stats, setStats] = useState<DatasetStats | null>(null);

  // Isolated Custom Dataset state (for technical user overlay without altering micro routes)
  const [customDataset, setCustomDataset] = useState<CustomDatasetConfig>({
    geoJson: null,
    fileName: '',
    featureCount: 0,
    isVisible: false,
    color: '#8b5cf6',
  });

  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);

  const [startDataset] = useLatestRequest();

  // Load Initial Base Routes Dataset
  const loadDefaultDataset = useCallback(async () => {
    const signal = startDataset();
    setLoadingRoutes(true);
    try {
      const response = await fetch('/data/rutas_micro_scz.geojson', { signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const text = await response.text();
      if (signal.aborted) return;
      const res = await routeWorkerService.initData({
        geoJsonText: text,
        fileName: 'rutas_micro_scz.geojson',
        fileSizeBytes: text.length,
      });

      if (signal.aborted) return;
      setRoutes(res.routes);
      setGeoJsonData(res.geoJson);
      setStats(res.stats);

      const line = linkedRoutes(res.routes, window.location.hash);
      if (line.length) {
        setVisibleRouteIds(new Set(line.map(route => route.id)));
        setHighlightedRouteId((line.find(route => route.direction === 1) ?? line[0]).id);
        setActiveTab('lines');
        showToast(`${line[0].label} en el mapa`);
        return;
      }

      setVisibleRouteIds(new Set(res.routes.map(route => route.id)));
      showToast(`¡${res.routes.length} rutas cargadas en ${res.stats.loadTimeMs} ms!`);
    } catch (err: unknown) {
      if (signal.aborted) return;
      console.error('Error cargando rutas predeterminadas:', err);
      showToast('No pudimos cargar las rutas. Intenta actualizar la página.');
    } finally {
      if (!signal.aborted) setLoadingRoutes(false);
    }
  }, [showToast, startDataset, setActiveTab]);

  // Load Santa Cruz Streets dataset for enriched A->B step-by-step guidance
  useEffect(() => {
    const request = new AbortController();
    fetch('/data/calles_scz.geojson', { signal: request.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((geoJsonObject) => {
        if (!request.signal.aborted && geoJsonObject) {
          routeWorkerService
            .initStreets(geoJsonObject)
            .then((res) => console.log(`Red de calles cargada offline: ${res.count} segmentos`))
            .catch((e) => console.warn('Error inicializando calles:', e));
        }
      })
      .catch((e) => { if (!request.signal.aborted) console.warn('Could not load streets dataset:', e); });
    return () => request.abort();
  }, []);

  useEffect(() => {
    loadDefaultDataset();
  }, [loadDefaultDataset]);

  // Handle custom file upload in Dataset Tab as an isolated technical layer
  // (Preserves rutas_micro_scz.geojson as the immutable truth for bus routes)
  const handleLoadCustomFile = async (file: File) => {
    setLoadingFile(true);
    showToast(`Cargando ${file.name}...`);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const count = parsed?.features?.length || 0;

      setCustomDataset({
        geoJson: parsed,
        fileName: file.name,
        featureCount: count,
        isVisible: true,
        color: '#8b5cf6',
      });

      showToast(`Agregamos ${count} elementos de ${file.name} al mapa.`);
    } catch (err: unknown) {
      console.error('Error cargando archivo GeoJSON personalizado:', err);
      showToast('No pudimos abrir el archivo. Verifica que sea un GeoJSON válido e inténtalo de nuevo.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleToggleCustomDatasetVisibility = () => {
    setCustomDataset((prev) => ({
      ...prev,
      isVisible: !prev.isVisible,
    }));
  };

  const handleChangeCustomDatasetColor = (color: string) => {
    setCustomDataset((prev) => ({
      ...prev,
      color,
    }));
  };

  const handleClearCustomDataset = () => {
    setCustomDataset({
      geoJson: null,
      fileName: '',
      featureCount: 0,
      isVisible: false,
      color: '#8b5cf6',
    });
    showToast('Capa personalizada removida');
  };

  const handleToggleRouteVisibility = (routeId: string) => {
    setVisibleRouteIds((prev) => {
      const next = new Set(prev);
      if (next.has(routeId)) {
        next.delete(routeId);
      } else {
        next.add(routeId);
      }
      return next;
    });
    // Immediately clear highlight if the unselected route was highlighted
    setHighlightedRouteId((prev) => (prev === routeId ? null : prev));
  };

  const handleShowAllRoutes = () => {
    setVisibleRouteIds(new Set(routes.map((r) => r.id)));
    showToast('Todas las líneas visibles');
  };

  const handleHideAllRoutes = () => {
    setVisibleRouteIds(new Set());
    setHighlightedRouteId(null);
    showToast('Líneas ocultadas');
  };

  const handleHighlightRoute = (routeId: string) => {
    if (!routeId) {
      setHighlightedRouteId(null);
      return;
    }
    setHighlightedRouteId(routeId);
    setVisibleRouteIds((prev) => new Set([...prev, routeId]));
  };

  const handleZoomToRoute = (route: RouteSummary) => {
    handleHighlightRoute(route.id);
  };

  return {
    routes, geoJsonData, visibleRouteIds, setVisibleRouteIds, highlightedRouteId,
    setHighlightedRouteId, stats, customDataset, loadingRoutes, loadingFile,
    handleToggleRouteVisibility, handleShowAllRoutes, handleHideAllRoutes, handleHighlightRoute,
    handleZoomToRoute, handleLoadCustomFile, loadDefaultDataset,
    handleToggleCustomDatasetVisibility, handleChangeCustomDatasetColor, handleClearCustomDataset,
  };
}
