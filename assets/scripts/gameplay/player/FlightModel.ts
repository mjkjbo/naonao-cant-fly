import type { FlightConfig } from './FlightConfig';

export interface FlightSnapshot {
    readonly positionY: number;
    readonly velocityY: number;
    readonly accelerationY: number;
    readonly hitBottom: boolean;
    readonly hitTop: boolean;
}

function clamp(value: number, minimum: number, maximum: number): number {
    return Math.max(minimum, Math.min(maximum, value));
}

export class FlightModel {
    private positionY = 0;
    private velocityY = 0;

    public constructor(private readonly config: FlightConfig) {
        this.reset();
    }

    public reset(): FlightSnapshot {
        this.positionY = this.config.playerStartY;
        this.velocityY = 0;
        return this.snapshot(0, false, false);
    }

    public flap(): void {
        this.velocityY = Math.min(this.config.tapRiseSpeed, this.config.maxRiseSpeed);
    }

    public step(deltaTime: number): FlightSnapshot {
        const dt = clamp(deltaTime, 0, this.config.maxDeltaTime);
        let accelerationY = this.config.gravity;

        if (this.config.topBoundaryMode === 'softClamp') {
            const softZoneStart = this.config.topBoundary - this.config.topSoftZone;
            if (this.positionY > softZoneStart) {
                const ratio = clamp(
                    (this.positionY - softZoneStart) / this.config.topSoftZone,
                    0,
                    1,
                );
                accelerationY -= this.config.topSoftForce * ratio;
            }
        }

        this.velocityY = clamp(
            this.velocityY + accelerationY * dt,
            -this.config.maxFallSpeed,
            this.config.maxRiseSpeed,
        );
        this.positionY += this.velocityY * dt;

        const hitBottom = this.positionY <= this.config.bottomBoundary;
        const hitTop = this.positionY >= this.config.topBoundary;
        if (this.config.topBoundaryMode === 'softClamp' && hitTop) {
            this.positionY = this.config.topBoundary;
            this.velocityY = Math.min(0, this.velocityY);
        }

        return this.snapshot(accelerationY, hitBottom, hitTop);
    }

    public getPositionY(): number {
        return this.positionY;
    }

    public getVelocityY(): number {
        return this.velocityY;
    }

    private snapshot(accelerationY: number, hitBottom: boolean, hitTop: boolean): FlightSnapshot {
        return {
            positionY: this.positionY,
            velocityY: this.velocityY,
            accelerationY,
            hitBottom,
            hitTop,
        };
    }
}
