import type { TripOption } from '../../domain/transit.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBearing,
  interpolateAngle,
  RouteAnimationTrajectory,
} from './animation-trajectory.ts';

const createTrip = (overrides: Partial<TripOption> = {}): TripOption => ({
  id: 'trajectory-test',
  type: 'direct',
  summary: 'Test',
  totalTimeMinutes: 5,
  totalWalkMeters: 0,
  totalRideMeters: 0,
  legs: [],
  walkSegments: [],
  steps: [],
  ...overrides,
});

test('calculateBearing calculates directional compass angles', () => {
  // North: lat increases
  const north = calculateBearing([-63.18, -17.78], [-63.18, -17.77]);
  assert.ok(Math.abs(north - 0) < 1 || Math.abs(north - 360) < 1, `North should be 0°, got ${north}`);

  // East: lon increases
  const east = calculateBearing([-63.18, -17.78], [-63.17, -17.78]);
  assert.ok(Math.abs(east - 90) < 2, `East should be 90°, got ${east}`);

  // South: lat decreases
  const south = calculateBearing([-63.18, -17.77], [-63.18, -17.78]);
  assert.ok(Math.abs(south - 180) < 2, `South should be 180°, got ${south}`);

  // West: lon decreases
  const west = calculateBearing([-63.17, -17.78], [-63.18, -17.78]);
  assert.ok(Math.abs(west - 270) < 2, `West should be 270°, got ${west}`);
});

test('interpolateAngle handles modular 360 wrap around smoothly', () => {
  // 350° to 10° should interpolate across 0° (shortest path = 20° delta)
  const mid = interpolateAngle(350, 10, 0.5);
  assert.ok(Math.abs(mid - 0) < 1 || Math.abs(mid - 360) < 1, `Expected ~0°, got ${mid}`);

  const mid2 = interpolateAngle(10, 350, 0.5);
  assert.ok(Math.abs(mid2 - 0) < 1 || Math.abs(mid2 - 360) < 1, `Expected ~0°, got ${mid2}`);
});

test('RouteAnimationTrajectory samples continuous trajectory along trip', () => {
  const mockTrip: TripOption = {
    id: 'trip-test',
    type: 'direct',
    summary: 'Línea 72',
    totalTimeMinutes: 12,
    totalWalkMeters: 180,
    totalRideMeters: 2400,
    legs: [
      {
        routeId: 'L-72',
        routeLabel: 'Línea 72',
        direction: 1,
        color: '#10b981',
        boardPoint: [-63.185, -17.780],
        alightPoint: [-63.165, -17.770],
        boardDistAlongMeters: 0,
        alightDistAlongMeters: 2400,
        rideDistanceMeters: 2400,
        estimatedRideMinutes: 9,
        pathCoordinates: [
          [-63.185, -17.780],
          [-63.175, -17.775],
          [-63.165, -17.770],
        ],
      },
    ],
    walkSegments: [
      {
        from: [-63.187, -17.781],
        to: [-63.185, -17.780],
        distanceMeters: 90,
        estimatedMinutes: 2,
        instruction: 'Camina hacia parada',
        pathCoordinates: [
          [-63.187, -17.781],
          [-63.185, -17.780],
        ],
      },
      {
        from: [-63.165, -17.770],
        to: [-63.163, -17.769],
        distanceMeters: 90,
        estimatedMinutes: 2,
        instruction: 'Camina a tu destino',
        pathCoordinates: [
          [-63.165, -17.770],
          [-63.163, -17.769],
        ],
      },
    ],
    steps: ['Paso 1', 'Paso 2'],
  };

  const trajectory = new RouteAnimationTrajectory(mockTrip, 14);
  assert.ok(trajectory.waypoints.length >= 4, 'Should build multiple waypoints');
  assert.ok(trajectory.totalDistanceMeters > 2000, 'Distance must match polyline');

  // Sample at start (t = 0)
  const start = trajectory.sampleAtProgress(0);
  assert.equal(start.progressFraction, 0);
  assert.equal(start.phase, 'walk_start');
  assert.equal(start.isBus, false);

  // Sample in middle (t = 0.5)
  const mid = trajectory.sampleAtProgress(0.5);
  assert.equal(mid.progressFraction, 0.5);
  assert.equal(mid.isBus, true);
  assert.equal(mid.lineLabel, 'Línea 72');
  assert.ok(mid.cameraPitch >= 50 && mid.cameraPitch <= 60, 'Camera pitch should be 3D tilt');

  // Sample at end (t = 1)
  const end = trajectory.sampleAtProgress(1);
  assert.equal(end.progressFraction, 1);
  assert.equal(end.phase, 'arrival');

  const styles = ['close-follow', 'side-orbit', 'high-overview'] as const;

  for (const progress of [0, 0.15, 0.5, 0.9, 1]) {
    const original = trajectory.sampleAtProgress(progress);
    for (const style of styles) {
      const sample = trajectory.sampleAtProgress(progress, style);
      assert.deepEqual(trajectory.sampleAtProgress(progress, style), sample);
      assert.deepEqual(sample.coords, original.coords);
      assert.equal(sample.bearing, original.bearing);
      assert.equal(sample.phase, original.phase);
      assert.equal(sample.elapsedSeconds, original.elapsedSeconds);
      assert.ok(sample.cameraPitch >= 0 && sample.cameraPitch <= 75);
      assert.ok(sample.cameraZoom >= 14 && sample.cameraZoom <= 18);
    }
    assert.deepEqual(
      trajectory.sampleAtProgress(progress, 'cinematic'),
      original,
      'the default choreography must remain unchanged'
    );
  }

  assert.notEqual(
    trajectory.sampleAtProgress(0.25, 'side-orbit').cameraBearing,
    trajectory.sampleAtProgress(0.25, 'close-follow').cameraBearing
  );
  assert.notEqual(
    trajectory.sampleAtProgress(0.5, 'high-overview').cameraPitch,
    trajectory.sampleAtProgress(0.5, 'cinematic').cameraPitch
  );
});

test('walk-only routes preserve their location and arrive at the requested duration', () => {
  const trip = createTrip({
    type: 'walk-only',
    walkSegments: [
      {
        from: [-63.18, -17.78],
        to: [-63.17, -17.78],
        distanceMeters: 100,
        estimatedMinutes: 2,
        instruction: 'Camina hasta tu destino',
      },
    ],
  });
  const trajectory = new RouteAnimationTrajectory(trip, 2);

  assert.equal(trajectory.isValid, true);
  assert.equal(trajectory.sampleAtProgress(0).phase, 'walk_only');
  assert.deepEqual(trajectory.sampleAtProgress(1).coords, trip.walkSegments[0].to);
  assert.equal(trajectory.sampleAtProgress(1).phase, 'arrival');
  assert.equal(trajectory.sampleAtProgress(1).elapsedSeconds, 2);
});

test('stage boundaries switch phase without moving the transition into another stage', () => {
  const trip = createTrip({
    legs: [
      {
        routeId: 'L-1',
        routeLabel: 'Línea 1',
        direction: 1,
        color: '#10b981',
        boardPoint: [-63.18, -17.78],
        alightPoint: [-63.17, -17.78],
        boardDistAlongMeters: 0,
        alightDistAlongMeters: 1000,
        rideDistanceMeters: 1000,
        estimatedRideMinutes: 4,
        pathCoordinates: [
          [-63.18, -17.78],
          [-63.17, -17.78],
        ],
      },
    ],
    walkSegments: [
      {
        from: [-63.181, -17.78],
        to: [-63.18, -17.78],
        distanceMeters: 100,
        estimatedMinutes: 2,
        instruction: 'Camina a la parada',
      },
      {
        from: [-63.17, -17.78],
        to: [-63.169, -17.78],
        distanceMeters: 100,
        estimatedMinutes: 2,
        instruction: 'Camina al destino',
      },
    ],
  });
  const trajectory = new RouteAnimationTrajectory(trip, 8);

  assert.deepEqual(
    trajectory.stages.map((stage) => stage.phase),
    ['walk_start', 'bus_leg', 'walk_end']
  );
  for (let index = 1; index < trajectory.stages.length; index += 1) {
    const stage = trajectory.stages[index];
    const before = trajectory.sampleAtProgress(
      (stage.startTimeSeconds - 0.001) / trajectory.totalDurationSeconds
    );
    const after = trajectory.sampleAtProgress(
      (stage.startTimeSeconds + 0.001) / trajectory.totalDurationSeconds
    );
    assert.equal(before.phase, trajectory.stages[index - 1].phase);
    assert.equal(after.phase, stage.phase);
  }
});

test('single-location walk routes remain finite and empty or disconnected routes are rejected', () => {
  const point: [number, number] = [-63.18, -17.78];
  const stationaryTrip = createTrip({
    type: 'walk-only',
    walkSegments: [
      {
        from: point,
        to: point,
        distanceMeters: 0,
        estimatedMinutes: 0,
        instruction: 'Has llegado',
        pathCoordinates: [point, point],
      },
    ],
  });
  const stationaryTrajectory = new RouteAnimationTrajectory(stationaryTrip, 1);
  const stationarySample = stationaryTrajectory.sampleAtProgress(1);
  assert.equal(stationaryTrajectory.isValid, true);
  assert.deepEqual(stationarySample.coords, point);
  assert.ok(Number.isFinite(stationarySample.bearing));
  assert.equal(stationarySample.progressFraction, 1);

  const emptyTrajectory = new RouteAnimationTrajectory(createTrip());
  assert.equal(emptyTrajectory.isValid, false);
  assert.throws(() => emptyTrajectory.sampleAtProgress(0));

  const disconnectedTrip = createTrip({
    legs: [
      {
        routeId: 'L-1',
        routeLabel: 'Línea 1',
        direction: 1,
        color: '#10b981',
        boardPoint: [-63.18, -17.78],
        alightPoint: [-63.17, -17.78],
        boardDistAlongMeters: 0,
        alightDistAlongMeters: 1000,
        rideDistanceMeters: 1000,
        estimatedRideMinutes: 4,
        pathCoordinates: [
          [-63.18, -17.78],
          [-63.17, -17.78],
        ],
      },
    ],
    walkSegments: [
      {
        from: [-63.2, -17.78],
        to: [-63.19, -17.78],
        distanceMeters: 100,
        estimatedMinutes: 2,
        instruction: 'Camina a la parada',
      },
    ],
  });
  const disconnectedTrajectory = new RouteAnimationTrajectory(disconnectedTrip);
  assert.equal(disconnectedTrajectory.isValid, false);
  assert.match(disconnectedTrajectory.validationError || '', /no se conectan/);
});

test('sampling produces the same result regardless of query order', () => {
  const trip = createTrip({
    type: 'walk-only',
    walkSegments: [
      {
        from: [-63.18, -17.78],
        to: [-63.17, -17.78],
        distanceMeters: 100,
        estimatedMinutes: 2,
        instruction: 'Camina hasta tu destino',
      },
    ],
  });
  const trajectory = new RouteAnimationTrajectory(trip);
  const progressValues = [0.8, 0.1, 0.55, 1, 0];
  const firstPass = progressValues.map((progress) =>
    trajectory.sampleAtProgress(progress, 'cinematic')
  );

  for (const index of [3, 0, 4, 2, 1]) {
    assert.deepEqual(
      trajectory.sampleAtProgress(progressValues[index], 'cinematic'),
      firstPass[index]
    );
  }
});
