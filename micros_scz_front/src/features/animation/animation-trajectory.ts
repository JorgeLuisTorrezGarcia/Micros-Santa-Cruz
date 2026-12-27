import type { Coordinates } from '../../domain/geo.ts';
import type { TripOption } from '../../domain/transit.ts';

export type TrajectoryPhaseType =
  | 'walk_start'
  | 'bus_leg'
  | 'transfer'
  | 'walk_end'
  | 'arrival';

export type AnimationPhase = TrajectoryPhaseType | 'walk_only';

export type CameraChoreography =
  | 'cinematic'
  | 'close-follow'
  | 'side-orbit'
  | 'high-overview';

export const CAMERA_CHOREOGRAPHIES = [
  { id: 'cinematic', label: 'Cinemática actual' },
  { id: 'close-follow', label: 'Seguimiento cercano' },
  { id: 'side-orbit', label: 'Órbita lateral' },
  { id: 'high-overview', label: 'Panorámica elevada' },
] as const;

export type CameraChoreographyId = (typeof CAMERA_CHOREOGRAPHIES)[number]['id'];

export interface TrajectoryWaypoint {
  coords: Coordinates;
  distanceFromStart: number;
  bearing: number;
  phase: Exclude<AnimationPhase, 'arrival'>;
  legIndex: number;
  lineLabel: string;
  lineColor: string;
  isBus: boolean;
  instruction: string;
}

export interface TrajectoryStage {
  phase: Exclude<AnimationPhase, 'arrival'>;
  legIndex: number;
  waypoints: TrajectoryWaypoint[];
  startDistanceMeters: number;
  endDistanceMeters: number;
  distanceMeters: number;
  startTimeSeconds: number;
  endTimeSeconds: number;
  durationSeconds: number;
  lineLabel: string;
  lineColor: string;
  isBus: boolean;
  instruction: string;
}

export interface AnimationSample {
  coords: Coordinates;
  bearing: number;
  cameraBearing: number;
  cameraPitch: number;
  cameraZoom: number;
  phase: AnimationPhase;
  lineLabel: string;
  lineColor: string;
  isBus: boolean;
  instruction: string;
  progressFraction: number;
  elapsedSeconds: number;
  totalDurationSeconds: number;
}

interface StageDraft {
  coords: Coordinates[];
  phase: TrajectoryStage['phase'];
  legIndex: number;
  lineLabel: string;
  lineColor: string;
  isBus: boolean;
  instruction: string;
}

const EARTH_RADIUS_METERS = 6_371_000;
const DEFAULT_DURATION_SECONDS = 14;
const MIN_STAGE_DURATION_SECONDS = 0.65;
const MAX_STAGE_GAP_METERS = 2;
const DEFAULT_LINE_COLOR = '#10b981';
const DEFAULT_LINE_LABEL = 'Recorrido';

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const smoothStep = (value: number): number => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

const isValidCoordinate = (coords: Coordinates): boolean =>
  Array.isArray(coords) &&
  coords.length >= 2 &&
  Number.isFinite(coords[0]) &&
  Number.isFinite(coords[1]) &&
  coords[0] >= -180 &&
  coords[0] <= 180 &&
  coords[1] >= -90 &&
  coords[1] <= 90;

const distanceBetween = (a: Coordinates, b: Coordinates): number => {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const lat1 = toRadians(a[1]);
  const lat2 = toRadians(b[1]);
  const deltaLat = toRadians(b[1] - a[1]);
  const deltaLon = toRadians(b[0] - a[0]);
  const haversine = clamp(
    Math.sin(deltaLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2,
    0,
    1
  );
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const calculateBearing = (from: Coordinates, to: Coordinates): number => {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const toDegrees = (radians: number) => (radians * 180) / Math.PI;
  const lat1 = toRadians(from[1]);
  const lat2 = toRadians(to[1]);
  const deltaLon = toRadians(to[0] - from[0]);
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
};

export const interpolateAngle = (from: number, to: number, amount: number): number => {
  const delta = ((to - from + 540) % 360) - 180;
  return (from + delta * clamp(amount, 0, 1) + 360) % 360;
};

const interpolateNumber = (from: number, to: number, amount: number): number =>
  from + (to - from) * amount;

const interpolateCoordinates = (
  from: Coordinates,
  to: Coordinates,
  amount: number
): Coordinates => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
];

const compactCoordinates = (coords: Coordinates[]): Coordinates[] => {
  const compact: Coordinates[] = [];
  for (const coordinate of coords) {
    if (!isValidCoordinate(coordinate)) return [];
    if (
      compact.length === 0 ||
      distanceBetween(compact[compact.length - 1], coordinate) > 0.05
    ) {
      compact.push([coordinate[0], coordinate[1]]);
    }
  }
  return compact;
};

const getStageCoordinatesAtDistance = (
  stage: TrajectoryStage,
  distance: number
): Coordinates => {
  const points = stage.waypoints;
  if (points.length === 1 || stage.distanceMeters <= 0) return points[0].coords;

  const target = clamp(distance, stage.startDistanceMeters, stage.endDistanceMeters);
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (points[middle].distanceFromStart <= target) low = middle;
    else high = middle - 1;
  }

  const left = points[low];
  const right = points[Math.min(low + 1, points.length - 1)];
  const span = right.distanceFromStart - left.distanceFromStart;
  if (span <= 0) return right.coords;
  return interpolateCoordinates(
    left.coords,
    right.coords,
    clamp((target - left.distanceFromStart) / span, 0, 1)
  );
};

const getCameraProfile = (phase: AnimationPhase): { pitch: number; zoom: number } => {
  switch (phase) {
    case 'bus_leg':
      return { pitch: 55, zoom: 16.6 };
    case 'transfer':
      return { pitch: 65, zoom: 17.2 };
    default:
      return { pitch: 62, zoom: 16.8 };
  }
};

export class RouteAnimationTrajectory {
  readonly waypoints: TrajectoryWaypoint[] = [];
  readonly stages: TrajectoryStage[] = [];
  readonly totalDistanceMeters: number = 0;
  readonly totalDurationSeconds: number;
  readonly isValid: boolean;
  readonly validationError: string | null;

  constructor(trip: TripOption, requestedDurationSeconds = DEFAULT_DURATION_SECONDS) {
    const requestedDuration =
      Number.isFinite(requestedDurationSeconds) && requestedDurationSeconds > 0
        ? requestedDurationSeconds
        : DEFAULT_DURATION_SECONDS;
    this.totalDurationSeconds = requestedDuration;

    const drafts: StageDraft[] = [];
    const addStage = (
      coords: Coordinates[],
      phase: StageDraft['phase'],
      values: Pick<
        StageDraft,
        'legIndex' | 'lineLabel' | 'lineColor' | 'isBus' | 'instruction'
      >
    ) => {
      const compact = compactCoordinates(coords);
      if (compact.length === 0) {
        drafts.length = 0;
        return false;
      }
      drafts.push({ coords: compact, phase, ...values });
      return true;
    };

    const walkDraft = (
      index: number,
      phase: StageDraft['phase']
    ): StageDraft | null => {
      const segment = trip.walkSegments[index];
      if (!segment) return null;
      const source =
        segment.pathCoordinates && segment.pathCoordinates.length >= 2
          ? segment.pathCoordinates
          : [segment.from, segment.to];
      const coords = compactCoordinates(source);
      if (coords.length === 0) return null;
      return {
        coords,
        phase,
        legIndex:
          trip.legs.length === 0
            ? -1
            : phase === 'walk_end'
              ? trip.legs.length - 1
              : phase === 'transfer'
                ? index - 1
                : 0,
        lineLabel:
          phase === 'transfer'
            ? `Transbordo a ${trip.legs[index]?.routeLabel || DEFAULT_LINE_LABEL}`
            : phase === 'walk_end'
              ? 'Destino B'
              : trip.legs[0]?.routeLabel || 'Caminata',
        lineColor: phase === 'transfer' ? '#f59e0b' : DEFAULT_LINE_COLOR,
        isBus: false,
        instruction:
          segment.instruction ||
          (phase === 'transfer'
            ? 'Transbordo de línea'
            : phase === 'walk_end'
              ? 'Caminando al destino B'
              : phase === 'walk_only'
                ? 'Caminando a tu destino'
                  : 'Caminando hacia la parada'),
      };
    };

    let error: string | null = null;
    if (trip.legs.length === 0) {
      for (let index = 0; index < trip.walkSegments.length; index += 1) {
        const draft = walkDraft(index, 'walk_only');
        if (!draft || !addStage(draft.coords, draft.phase, draft)) {
          error = 'La ruta contiene coordenadas no válidas.';
          break;
        }
      }
    } else {
      for (let index = 0; index <= trip.legs.length; index += 1) {
        const walkPhase =
          index === 0 ? 'walk_start' : index === trip.legs.length ? 'walk_end' : 'transfer';
        const walk = walkDraft(index, walkPhase);
        if (trip.walkSegments[index] && (!walk || !addStage(walk.coords, walk.phase, walk))) {
          error = 'La ruta contiene coordenadas no válidas.';
          break;
        }

        const leg = trip.legs[index];
        if (!leg) continue;
        const source =
          leg.pathCoordinates && leg.pathCoordinates.length >= 2
            ? leg.pathCoordinates
            : [leg.boardPoint, leg.alightPoint];
        const coords = compactCoordinates(source);
        if (
          coords.length === 0 ||
          !addStage(coords, 'bus_leg', {
            lineLabel: leg.routeLabel || DEFAULT_LINE_LABEL,
            lineColor: leg.color || DEFAULT_LINE_COLOR,
            isBus: true,
            instruction: `En viaje sobre ${leg.routeLabel || DEFAULT_LINE_LABEL}`,
            legIndex: index,
          })
        ) {
          error = 'La ruta contiene coordenadas no válidas.';
          break;
        }
      }
    }

    if (!error && drafts.length === 0) {
      error = 'No hay tramos disponibles para animar esta ruta.';
    }

    if (!error) {
      for (let index = 1; index < drafts.length; index += 1) {
        const previous = drafts[index - 1];
        const current = drafts[index];
        const gap = distanceBetween(
          previous.coords[previous.coords.length - 1],
          current.coords[0]
        );
        if (gap > MAX_STAGE_GAP_METERS) {
          error = 'Algunos tramos de la ruta no se conectan correctamente.';
          break;
        }
        if (gap > 0.05) {
          previous.coords.push(current.coords[0]);
        }
      }
    }

    let totalDistance = 0;
    if (!error) {
      for (const draft of drafts) {
        const startDistanceMeters = totalDistance;
        for (let index = 1; index < draft.coords.length; index += 1) {
          totalDistance += distanceBetween(draft.coords[index - 1], draft.coords[index]);
        }

        const stageDistanceMeters = totalDistance - startDistanceMeters;
        let pointDistance = startDistanceMeters;
        const waypoints = draft.coords.map((coords, index): TrajectoryWaypoint => {
          if (index > 0) {
            pointDistance += distanceBetween(draft.coords[index - 1], coords);
          }
          const neighbor =
            index < draft.coords.length - 1
              ? draft.coords[index + 1]
              : draft.coords[Math.max(0, index - 1)];
          return {
            coords,
            distanceFromStart: pointDistance,
            bearing:
              distanceBetween(coords, neighbor) > 0.05
                ? calculateBearing(coords, neighbor)
                : 0,
            phase: draft.phase,
            legIndex: draft.legIndex,
            lineLabel: draft.lineLabel,
            lineColor: draft.lineColor,
            isBus: draft.isBus,
            instruction: draft.instruction,
          };
        });

        this.stages.push({
          phase: draft.phase,
          legIndex: draft.legIndex,
          waypoints,
          startDistanceMeters,
          endDistanceMeters: totalDistance,
          distanceMeters: stageDistanceMeters,
          startTimeSeconds: 0,
          endTimeSeconds: 0,
          durationSeconds: 0,
          lineLabel: draft.lineLabel,
          lineColor: draft.lineColor,
          isBus: draft.isBus,
          instruction: draft.instruction,
        });
        this.waypoints.push(...waypoints);
      }
    }

    if (error) {
      this.isValid = false;
      this.validationError = error;
      this.totalDistanceMeters = 0;
      return;
    }

    this.isValid = true;
    this.validationError = null;
    this.totalDistanceMeters = totalDistance;

    const durationSeconds = Math.max(
      requestedDuration,
      this.stages.length * MIN_STAGE_DURATION_SECONDS
    );
    this.totalDurationSeconds = durationSeconds;
    const minimumDuration = this.stages.length * MIN_STAGE_DURATION_SECONDS;
    const flexibleDuration = durationSeconds - minimumDuration;
    let elapsedSeconds = 0;

    for (const stage of this.stages) {
      const distanceWeight =
        totalDistance > 0
          ? stage.distanceMeters / totalDistance
          : 1 / this.stages.length;
      const stageDuration = MIN_STAGE_DURATION_SECONDS + flexibleDuration * distanceWeight;
      stage.startTimeSeconds = elapsedSeconds;
      stage.durationSeconds = stageDuration;
      elapsedSeconds += stageDuration;
      stage.endTimeSeconds = elapsedSeconds;
    }
  }

  sampleAtProgress(
    progress: number,
    choreography: CameraChoreography = 'cinematic'
  ): AnimationSample {
    if (!this.isValid || this.stages.length === 0) {
      throw new Error(this.validationError || 'Cannot sample an invalid route animation.');
    }

    const progressFraction = Number.isFinite(progress) ? clamp(progress, 0, 1) : 0;
    const elapsedSeconds = progressFraction * this.totalDurationSeconds;
    let stageIndex = this.stages.findIndex(
      (stage) => elapsedSeconds < stage.endTimeSeconds
    );
    if (stageIndex < 0) stageIndex = this.stages.length - 1;
    const stage = this.stages[stageIndex];
    const stageProgress =
      stage.durationSeconds > 0
        ? clamp((elapsedSeconds - stage.startTimeSeconds) / stage.durationSeconds, 0, 1)
        : 1;
    const distance = stage.startDistanceMeters + stage.distanceMeters * stageProgress;
    const coords = getStageCoordinatesAtDistance(stage, distance);
    const forwardDistance = Math.min(stage.endDistanceMeters, distance + 20);
    const backwardDistance = Math.max(stage.startDistanceMeters, distance - 20);
    const forwardCoords = getStageCoordinatesAtDistance(stage, forwardDistance);
    const backwardCoords = getStageCoordinatesAtDistance(stage, backwardDistance);
    const bearing =
      distanceBetween(coords, forwardCoords) > 0.05
        ? calculateBearing(coords, forwardCoords)
        : distanceBetween(backwardCoords, coords) > 0.05
          ? calculateBearing(backwardCoords, coords)
          : 0;
    const lookAheadDistance = Math.min(stage.endDistanceMeters, distance + 60);
    const lookAheadCoords = getStageCoordinatesAtDistance(stage, lookAheadDistance);
    const cameraBearing =
      distanceBetween(coords, lookAheadCoords) > 0.05
        ? interpolateAngle(bearing, calculateBearing(coords, lookAheadCoords), 0.4)
        : bearing;
    const atArrival = progressFraction >= 1;
    const phase: AnimationPhase = atArrival ? 'arrival' : stage.phase;
    let cameraBearingResult = cameraBearing;
    let cameraPitch: number;
    let cameraZoom: number;
    const introBlend = smoothStep(progressFraction / 0.12);
    const outroBlend = smoothStep((progressFraction - 0.82) / 0.18);
    const blend = introBlend * (1 - outroBlend);

    if (choreography === 'cinematic') {
      const currentProfile = getCameraProfile(stage.phase);
      const previousProfile =
        stageIndex > 0
          ? getCameraProfile(this.stages[stageIndex - 1].phase)
          : { pitch: 0, zoom: 14.5 };
      const transitionDuration = Math.min(0.7, stage.durationSeconds * 0.45);
      const transitionProgress =
        transitionDuration > 0
          ? smoothStep((elapsedSeconds - stage.startTimeSeconds) / transitionDuration)
          : 1;
      cameraPitch =
        previousProfile.pitch +
        (currentProfile.pitch - previousProfile.pitch) * transitionProgress;
      cameraZoom =
        previousProfile.zoom +
        (currentProfile.zoom - previousProfile.zoom) * transitionProgress;

      const outroDuration = Math.min(0.8, this.totalDurationSeconds * 0.3);
      const outroProgress = smoothStep(
        (elapsedSeconds - (this.totalDurationSeconds - outroDuration)) / outroDuration
      );
      cameraPitch += (40 - cameraPitch) * outroProgress;
      cameraZoom += (14.5 - cameraZoom) * outroProgress;
      const orbitOffset =
        phase === 'transfer'
          ? 35 * Math.sin(progressFraction * Math.PI)
          : 5 * Math.sin(progressFraction * Math.PI * 2);
      cameraBearingResult = (cameraBearing + orbitOffset + 360) % 360;
    } else if (choreography === 'close-follow') {
      cameraBearingResult =
        (bearing + 8 * Math.sin(progressFraction * Math.PI * 2) + 360) % 360;
      cameraPitch = interpolateNumber(
        interpolateNumber(4, stage.isBus ? 64 : 58, introBlend),
        38,
        outroBlend
      );
      cameraZoom = interpolateNumber(
        interpolateNumber(7.5, stage.isBus ? 8.6 : 8.8, introBlend),
        14.5,
        outroBlend
      );
    } else if (choreography === 'side-orbit') {
      cameraBearingResult =
        (bearing + 105 * Math.sin(progressFraction * Math.PI * 2) + 360) % 360;
      cameraPitch = interpolateNumber(
        interpolateNumber(0, 58, introBlend),
        38,
        outroBlend
      );
      cameraZoom = interpolateNumber(
        interpolateNumber(14.5, 16.7, introBlend),
        14.5,
        outroBlend
      );
    } else {
      cameraBearingResult =
        (bearing + 12 * Math.sin(progressFraction * Math.PI) + 360) % 360;
      cameraPitch = interpolateNumber(
        interpolateNumber(0, 38, introBlend),
        28,
        outroBlend
      );
      cameraZoom = interpolateNumber(14.5, 15.1, blend);
    }

    return {
      coords,
      bearing,
      cameraBearing: cameraBearingResult,
      cameraPitch: clamp(cameraPitch, 0, 75),
      cameraZoom: clamp(cameraZoom, 14, 18),
      phase,
      lineLabel: stage.lineLabel,
      lineColor: stage.lineColor,
      isBus: atArrival ? false : stage.isBus,
      instruction: atArrival ? 'Has llegado a tu destino.' : stage.instruction,
      progressFraction,
      elapsedSeconds,
      totalDurationSeconds: this.totalDurationSeconds,
    };
  }
}
