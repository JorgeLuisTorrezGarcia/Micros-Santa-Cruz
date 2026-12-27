import type { Coordinates } from '../domain/geo.ts';
import type { NearResult, TripOption } from '../domain/transit.ts';
import type { InitDataPayload } from '../domain/routing/route-data.ts';
import { streetIndex } from '../domain/routing/street-index.ts';
import { createRouteEngine } from './route-engine.ts';
import type { PlanRequest, RouteCommand, RouteInput, RouteOutput } from './route-protocol.ts';

interface PendingRequest {
  retry: () => void;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

class RouteWorkerService {
  private worker: Worker | null = null;
  private reqIdCounter = 0;
  private pendingRequests = new Map<number, PendingRequest>();
  private isFallbackMode = false;
  private lastDataset?: InitDataPayload;
  private local = createRouteEngine(streetIndex);
  private streetsInitPromise: Promise<{ count: number }> | null = null;
  private streetsReady = false;

  constructor() {
    this.initWorker();
  }

  private initWorker() {
    try {
      if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
        this.worker = new Worker(
          new URL('./route-worker.ts', import.meta.url),
          { type: 'module' }
        );

        this.worker.onmessage = (e: MessageEvent) => {
          const { id, success, error, ...data } = e.data;
          const req = this.pendingRequests.get(id);
          if (req) {
            this.pendingRequests.delete(id);
            if (success) {
              req.resolve(data);
            } else {
              req.reject(new Error(error || 'Worker request failed'));
            }
          }
        };

        this.worker.onerror = this.worker.onmessageerror = () => this.switchToFallback();
      } else {
        this.isFallbackMode = true;
      }
    } catch (e) {
      console.warn('Could not launch worker, using in-memory engine:', e);
      this.isFallbackMode = true;
    }
  }

  private switchToFallback() {
    if (this.isFallbackMode) return;
    this.isFallbackMode = true;
    this.worker?.terminate();
    this.worker = null;
    const pending = [...this.pendingRequests.values()];
    this.pendingRequests.clear();
    // Rebuild the local route index before replaying requests in submission order.
    // initStreets already keeps a local street index.
    const ready = this.lastDataset
      ? this.executeFallback('INIT_DATA', this.lastDataset)
      : Promise.resolve();
    void ready.then(
      () => pending.forEach(request => request.retry()),
      error => pending.forEach(request => request.reject(error))
    );
  }

  private sendRequest<K extends RouteCommand>(type: K, payload: RouteInput<K>): Promise<RouteOutput<K>> {
    if (this.isFallbackMode || !this.worker) {
      return this.executeFallback(type, payload);
    }

    const id = ++this.reqIdCounter;
    return new Promise<RouteOutput<K>>((resolve, reject) => {
      this.pendingRequests.set(id, {
        resolve: data => resolve(data as RouteOutput<K>),
        reject,
        retry: () => { void this.executeFallback(type, payload).then(resolve, reject); },
      });
      try {
        this.worker!.postMessage({ id, type, payload });
      } catch {
        this.switchToFallback();
      }
    });
  }

  private async executeFallback<K extends RouteCommand>(
    type: K, payload: RouteInput<K>
  ): Promise<RouteOutput<K>> {
    // initStreets keeps the local graph ready even when requests run on a worker.
    if (type === 'INIT_STREETS') return { count: streetIndex.count } as RouteOutput<K>;
    return this.local[type](payload);
  }

  public async initData(payload: InitDataPayload) {
    const res = await this.sendRequest('INIT_DATA', payload);
    this.lastDataset = payload;
    return res;
  }

  public async initStreets(geoJsonObject: GeoJSON.FeatureCollection): Promise<{ count: number }> {
    this.streetsReady = false;
    const promise = (async () => {
      this.local.INIT_STREETS({ geoJsonObject });
      const res = await this.sendRequest('INIT_STREETS', { geoJsonObject });
      this.streetsReady = true;
      return res;
    })();
    this.streetsInitPromise = promise;
    return promise;
  }

  public async queryNear(point: Coordinates, radiusMeters: number): Promise<NearResult[]> {
    const res = await this.sendRequest('QUERY_NEAR', {
      point,
      radiusMeters,
    });
    return res.results || [];
  }

  public async queryPlan(options: PlanRequest): Promise<TripOption[]> {
    if (this.streetsInitPromise && !this.streetsReady) {
      await this.streetsInitPromise.catch(() => undefined);
    }
    const res = await this.sendRequest('QUERY_PLAN', options);
    return res.trips || [];
  }

  public async getTile(z: number, x: number, y: number): Promise<ArrayBuffer | null> {
    const res = await this.sendRequest('GET_TILE', {
      z,
      x,
      y,
    });
    return res.buffer || null;
  }
}

export const routeWorkerService = new RouteWorkerService();
