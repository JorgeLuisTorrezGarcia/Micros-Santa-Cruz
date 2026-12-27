import type { Coordinates } from '../domain/geo.ts';
import type { DatasetStats, NearResult, RouteGeoJson, RouteSummary, TripOption } from '../domain/transit.ts';
import type { InitDataPayload } from '../domain/routing/route-data.ts';
import type { RoutePlanningOptions } from '../domain/routing/routing.ts';

export type PlanRequest = Required<Omit<RoutePlanningOptions, 'spatialIndex' | 'streetIndex'>>;

interface Operations {
  INIT_DATA: {
    input: InitDataPayload;
    output: { routes: RouteSummary[]; stats: DatasetStats; geoJson: RouteGeoJson };
  };
  INIT_STREETS: {
    input: { geoJsonObject: GeoJSON.FeatureCollection };
    output: { count: number };
  };
  QUERY_NEAR: {
    input: { point: Coordinates; radiusMeters: number };
    output: { results: NearResult[] };
  };
  QUERY_PLAN: { input: PlanRequest; output: { trips: TripOption[] } };
  GET_TILE: {
    input: { z: number; x: number; y: number };
    output: { buffer: ArrayBuffer | null };
  };
}

export type RouteCommand = keyof Operations;
export type RouteInput<K extends RouteCommand> = Operations[K]['input'];
export type RouteOutput<K extends RouteCommand> = Operations[K]['output'];

export type RouteHandlers = {
  [K in RouteCommand]: (payload: RouteInput<K>) => RouteOutput<K>;
};

export type RouteRequest<K extends RouteCommand = RouteCommand> = {
  [P in K]: { id: number; type: P; payload: RouteInput<P> };
}[K];
