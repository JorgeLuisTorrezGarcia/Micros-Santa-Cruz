import type { TripOption } from '../../domain/transit.ts';
import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { ThreeBusLayer } from './three-bus-layer.ts';
import type { AnimationSample } from './animation-trajectory.ts';
import { waitForIdle } from './map-wait.ts';
import { synchronizeMapToSample, initializeNavigationMap } from './navigation-layers.ts';
import { NavigationOverlay } from './NavigationOverlay.tsx';

export interface NavigationMapCanvasHandle {
  getCanvas: () => HTMLCanvasElement | null;
  triggerRepaint: () => void;
  prepareExport: (
    width: number,
    height: number,
    sampleAtProgress: (fraction: number) => AnimationSample,
    signal: AbortSignal
  ) => Promise<HTMLCanvasElement>;
  seek: (fraction: number, signal: AbortSignal) => Promise<void>;
  finishExport: () => void;
}

interface NavigationMapCanvasProps {
  trip: TripOption;
  sample: AnimationSample;
  mapStyleUrl?: string;
  watermarkText?: string;
}

export const NavigationMapCanvas = forwardRef<
  NavigationMapCanvasHandle,
  NavigationMapCanvasProps
>(
  (
    {
      trip,
      sample,
      mapStyleUrl = 'https://tiles.openfreemap.org/styles/liberty',
      watermarkText = 'SIMU · Santa Cruz de la Sierra',
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const threeLayerRef = useRef<ThreeBusLayer | null>(null);
    const exportMapRef = useRef<maplibregl.Map | null>(null);
    const exportLayerRef = useRef<ThreeBusLayer | null>(null);
    const exportContainerRef = useRef<HTMLDivElement | null>(null);
    const exportSamplerRef = useRef<((fraction: number) => AnimationSample) | null>(null);
    const isMountedRef = useRef(false);
    const [mapReady, setMapReady] = useState(false);
    const [previewGeneration, setPreviewGeneration] = useState(0);

    const finishExport = () => {
      const hadExportMap = Boolean(exportMapRef.current || exportContainerRef.current);
      exportMapRef.current?.remove();
      exportMapRef.current = null;
      exportLayerRef.current = null;
      exportContainerRef.current?.remove();
      exportContainerRef.current = null;
      exportSamplerRef.current = null;
      if (hadExportMap && !mapRef.current && isMountedRef.current) {
        setMapReady(false);
        setPreviewGeneration((generation) => generation + 1);
      }
    };

    const prepareExport = async (
      width: number,
      height: number,
      sampleAtProgress: (fraction: number) => AnimationSample,
      signal: AbortSignal
    ) => {
      signal.throwIfAborted();
      finishExport();
      const previewMap = mapRef.current;
      mapRef.current = null;
      threeLayerRef.current = null;
      setMapReady(false);
      previewMap?.remove();

      const container = document.createElement('div');
      Object.assign(container.style, {
        position: 'fixed',
        left: '-20000px',
        top: '0',
        width: `${width}px`,
        height: `${height}px`,
        overflow: 'hidden',
        pointerEvents: 'none',
      });
      document.body.appendChild(container);
      exportContainerRef.current = container;
      exportSamplerRef.current = sampleAtProgress;

      const initialSample = sampleAtProgress(0);
      const mapOptions: maplibregl.MapOptions = {
        container,
        style: mapStyleUrl,
        center: initialSample.coords,
        zoom: initialSample.cameraZoom,
        pitch: initialSample.cameraPitch,
        bearing: initialSample.cameraBearing,
        maxPitch: 75,
        attributionControl: false,
        canvasContextAttributes: { preserveDrawingBuffer: true, antialias: false },
        pixelRatio: 1,
        maxCanvasSize: [width, height],
        interactive: false,
        fadeDuration: 0,
      };

      const map = new maplibregl.Map(mapOptions);
      const layerRef: React.MutableRefObject<ThreeBusLayer | null> = { current: null };
      exportMapRef.current = map;

      try {
        await new Promise<void>((resolve, reject) => {
          let loadTimeout: ReturnType<typeof setTimeout>;
          const abort = () => {
            clearTimeout(loadTimeout);
            map.off('load', handleMapLoad);
            reject(signal.reason);
          };
          signal.addEventListener('abort', abort, { once: true });
          const handleMapLoad = () => {
            signal.removeEventListener('abort', abort);
            clearTimeout(loadTimeout);
            map.off('load', handleMapLoad);
            try {
              initializeNavigationMap(
                map,
                trip,
                initialSample,
                initialSample.coords,
                mapStyleUrl,
                layerRef,
                resolve
              );
            } catch (error) {
              reject(error);
            }
          };
          loadTimeout = setTimeout(() => {
            signal.removeEventListener('abort', abort);
            map.off('load', handleMapLoad);
            reject(new Error('El mapa de exportación tardó demasiado en iniciar.'));
          }, 15000);
          map.on('load', handleMapLoad);
        });

        const layer = layerRef.current;
        if (!layer) throw new Error('No se pudo preparar la capa 3D para exportar.');
        exportLayerRef.current = layer;
        signal.throwIfAborted();
        await new Promise<void>((resolve, reject) => {
          const abort = () => reject(signal.reason);
          signal.addEventListener('abort', abort, { once: true });
          layer.whenModelReady().then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
        });
        signal.throwIfAborted();

        map.setPixelRatio(0.5);
        for (const fraction of [0, 0.5, 1]) {
          synchronizeMapToSample(map, layer, sampleAtProgress(fraction));
          await waitForIdle(map, 750, signal);
          signal.throwIfAborted();
        }
        map.setPixelRatio(1);
        synchronizeMapToSample(map, layer, initialSample);

        if (!(await waitForIdle(map, 15000, signal))) {
          throw new Error('El mapa no terminó de cargar antes de exportar.');
        }

        const canvas = map.getCanvas();
        if (canvas.width !== width || canvas.height !== height) {
          throw new Error('El mapa no alcanzó la resolución solicitada.');
        }
        return canvas;
      } catch (error) {
        finishExport();
        throw error;
      }
    };

    const seekExport = async (fraction: number, signal: AbortSignal) => {
      signal.throwIfAborted();
      const map = exportMapRef.current;
      const layer = exportLayerRef.current;
      const sampler = exportSamplerRef.current;
      if (!map || !layer || !sampler) {
        throw new Error('La exportación del mapa no está preparada.');
      }

      synchronizeMapToSample(map, layer, sampler(fraction));
      if (!(await waitForIdle(map, 2500, signal))) {
        throw new Error('El mapa no pudo actualizar una imagen a tiempo.');
      }
    };

    useImperativeHandle(
      ref,
      () => ({
        getCanvas: () => mapRef.current?.getCanvas() || null,
        triggerRepaint: () => mapRef.current?.triggerRepaint(),
        prepareExport,
        seek: seekExport,
        finishExport,
      }),
      [trip, mapStyleUrl]
    );

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        finishExport();
      };
    }, []);

    // Initialize MapLibre in 3D pitch/bearing mode
    useEffect(() => {
      if (!containerRef.current) return;

      const startCoords = sample.coords;

      const mapOptions: maplibregl.MapOptions = {
        container: containerRef.current,
        style: mapStyleUrl,
        center: startCoords,
        zoom: 16.5,
        pitch: 56,
        bearing: sample.cameraBearing || 0,
        maxPitch: 75,
        attributionControl: false,
        canvasContextAttributes: { preserveDrawingBuffer: false, antialias: false },
      };

      const map = new maplibregl.Map(mapOptions);
      mapRef.current = map;

      const handleMapLoad = () => {
        initializeNavigationMap(map, trip, sample, startCoords, mapStyleUrl, threeLayerRef, () => setMapReady(true));
      };
      map.on('load', handleMapLoad);

      return () => {
        map.off('load', handleMapLoad);
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }
        threeLayerRef.current = null;
      };
    }, [mapStyleUrl, previewGeneration]);

    // Synchronize 3D Vehicle, Live Ground Beacon & Camera with Animation Sample
    useEffect(() => {
      if (!mapReady || !mapRef.current) return;

      const map = mapRef.current;

      const layer = threeLayerRef.current;
      if (layer) synchronizeMapToSample(map, layer, sample);
    }, [sample, mapReady]);

    return (
      <div className="relative w-full h-full overflow-hidden select-none bg-slate-950 flex items-center justify-center">
        {/* MapLibre WebGL Canvas Container */}
        <div
          ref={containerRef}
          className="w-full h-full"
          style={{ width: '100%', height: '100%' }}
        />

        <NavigationOverlay sample={sample} watermarkText={watermarkText} />
      </div>
    );
  }
);
