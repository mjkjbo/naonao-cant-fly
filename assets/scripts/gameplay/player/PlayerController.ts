import { _decorator, Component } from 'cc';
import { GameState } from '../../core/GameState';
import { DEFAULT_FLIGHT_CONFIG, FlightConfig } from './FlightConfig';
import { FlightModel } from './FlightModel';
import { PlayerView } from './PlayerView';

const { ccclass } = _decorator;

export type BoundaryHitHandler = () => void;

@ccclass('PlayerController')
export class PlayerController extends Component {
    private readonly config: FlightConfig = DEFAULT_FLIGHT_CONFIG;
    private readonly model = new FlightModel(this.config);
    private playerView: PlayerView | null = null;
    private gameState = GameState.Boot;
    private flapVisualTime = 0;
    private boundaryHitHandler: BoundaryHitHandler | null = null;
    private readyElapsed = 0;

    public initialize(playerView: PlayerView, onBoundaryHit: BoundaryHitHandler): void {
        this.playerView = playerView;
        this.boundaryHitHandler = onBoundaryHit;
        this.resetPlayer();
    }

    public setBoundaryHitHandler(handler: BoundaryHitHandler): void {
        this.boundaryHitHandler = handler;
    }

    public setGameState(state: GameState): void {
        this.gameState = state;
        this.playerView?.setGameState(state);
        if (state !== GameState.Playing) {
            this.flapVisualTime = 0;
        }
    }

    public flap(): void {
        if (this.gameState !== GameState.Playing) {
            return;
        }
        this.model.flap();
        this.flapVisualTime = 0.14;
    }

    public getTapRiseSpeed(): number {
        return this.config.tapRiseSpeed;
    }

    public getMinTapIntervalMs(): number {
        return this.config.minTapIntervalMs;
    }

    public resetPlayer(): void {
        this.readyElapsed = 0;
        this.model.reset();
        this.node.setPosition(this.config.playerStartX, this.config.playerStartY);
        this.playerView?.resetPose();
    }

    public getVelocityY(): number {
        return this.model.getVelocityY();
    }

    public getPositionY(): number {
        return this.model.getPositionY();
    }

    protected update(deltaTime: number): void {
        if (this.gameState === GameState.Ready) {
            this.readyElapsed += deltaTime;
            const phase = this.readyElapsed * Math.PI * 2 / this.config.idleFloatPeriod;
            const y = this.config.playerStartY + Math.sin(phase) * this.config.idleFloatAmplitude;
            this.node.setPosition(this.config.playerStartX, y);
            this.playerView?.updatePose(0, false, true, deltaTime);
            return;
        }

        if (this.gameState !== GameState.Playing) {
            return;
        }

        this.flapVisualTime = Math.max(0, this.flapVisualTime - deltaTime);
        const snapshot = this.model.step(deltaTime);
        this.node.setPosition(this.config.playerStartX, snapshot.positionY);
        this.playerView?.updatePose(snapshot.velocityY, this.flapVisualTime > 0, false, deltaTime);
        if (snapshot.hitBottom || (snapshot.hitTop && this.config.topBoundaryMode === 'fail')) {
            this.boundaryHitHandler?.();
        }
    }
}
