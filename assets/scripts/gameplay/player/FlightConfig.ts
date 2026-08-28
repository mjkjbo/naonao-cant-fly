export type TopBoundaryMode = 'fail' | 'softClamp';

export interface FlightConfig {
    readonly schemaVersion: 2;
    readonly gravity: number;
    readonly tapRiseSpeed: number;
    readonly minTapIntervalMs: number;
    readonly maxRiseSpeed: number;
    readonly maxFallSpeed: number;
    readonly maxDeltaTime: number;
    readonly topBoundaryMode: TopBoundaryMode;
    readonly topSoftZone: number;
    readonly topSoftForce: number;
    readonly playerStartX: number;
    readonly playerStartY: number;
    readonly playerCollisionRadius: number;
    readonly bottomBoundary: number;
    readonly topBoundary: number;
    readonly idleFloatAmplitude: number;
    readonly idleFloatPeriod: number;
}

export const DEFAULT_FLIGHT_CONFIG: FlightConfig = Object.freeze({
    schemaVersion: 2,
    gravity: -1800,
    tapRiseSpeed: 420,
    minTapIntervalMs: 60,
    maxRiseSpeed: 500,
    maxFallSpeed: 700,
    maxDeltaTime: 0.05,
    topBoundaryMode: 'softClamp',
    topSoftZone: 120,
    topSoftForce: 2400,
    playerStartX: -112.5,
    playerStartY: 0,
    playerCollisionRadius: 54,
    bottomBoundary: -587,
    topBoundary: 587,
    idleFloatAmplitude: 12,
    idleFloatPeriod: 1.6,
});
