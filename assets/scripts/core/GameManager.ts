import { _decorator, Component, game, Game, Label, Vec3 } from 'cc';
import { InputController } from '../input/InputController';
import { PlayerController } from '../gameplay/player/PlayerController';
import { PrototypeObstacleController } from '../gameplay/obstacles/PrototypeObstacleController';
import { ScoreSystem } from '../gameplay/score/ScoreSystem';
import { SaveService } from '../services/SaveService';
import { GameUIController } from '../ui/GameUIController';
import { canTransition, GameState } from './GameState';
import { AudioManager } from '../audio/AudioManager';
import { FeedbackVfxController } from '../presentation/FeedbackVfxController';

const { ccclass } = _decorator;

@ccclass('GameManager')
export class GameManager extends Component {
    private state = GameState.Boot;
    private inputController: InputController | null = null;
    private playerController: PlayerController | null = null;
    private obstacleController: PrototypeObstacleController | null = null;
    private debugLabel: Label | null = null;
    private resumeState = GameState.Ready;
    private uiController: GameUIController | null = null;
    private saveService: SaveService | null = null;
    private readonly scoreSystem = new ScoreSystem();
    private resultActionLocked = false;
    private audioManager: AudioManager | null = null;
    private feedbackVfx: FeedbackVfxController | null = null;

    public initialize(
        inputController: InputController,
        playerController: PlayerController,
        obstacleController: PrototypeObstacleController,
        debugLabel: Label,
        uiController: GameUIController,
        saveService: SaveService,
        audioManager: AudioManager,
        feedbackVfx: FeedbackVfxController,
    ): void {
        this.inputController = inputController;
        this.playerController = playerController;
        this.obstacleController = obstacleController;
        this.debugLabel = debugLabel;
        this.uiController = uiController;
        this.saveService = saveService;
        this.audioManager = audioManager;
        this.feedbackVfx = feedbackVfx;
        const saveData = saveService.load();
        this.scoreSystem.initialize(saveData.highScore);
        uiController.initialize({
            onRestart: this.onRestartPressed.bind(this),
            onHome: this.onHomePressed.bind(this),
            onToggleAudio: this.onToggleAudio.bind(this),
            onToggleVibration: this.onToggleVibration.bind(this),
        }, saveData);
        inputController.setMinTapIntervalMs(playerController.getMinTapIntervalMs());
        inputController.setTapHandler(this.onTap.bind(this));
        playerController.setBoundaryHitHandler(this.onBoundaryHit.bind(this));
        obstacleController.initialize(
            () => playerController.getPositionY(),
            this.onBoundaryHit.bind(this),
            this.onScore.bind(this),
            (event) => this.onObstacleAudio(event),
        );
        game.on(Game.EVENT_HIDE, this.onAppHide, this);
        game.on(Game.EVENT_SHOW, this.onAppShow, this);
        this.transitionTo(GameState.Ready);
    }

    protected onDestroy(): void {
        game.off(Game.EVENT_HIDE, this.onAppHide, this);
        game.off(Game.EVENT_SHOW, this.onAppShow, this);
        this.inputController?.clearAll();
    }

    protected update(): void {
        if (!this.debugLabel || !this.playerController) {
            return;
        }
        this.debugLabel.string = `STATE ${this.state}\nVELOCITY ${this.playerController.getVelocityY().toFixed(1)} px/s\nTAP SPEED ${this.playerController.getTapRiseSpeed().toFixed(0)} px/s\nDIFFICULTY ${this.obstacleController?.getDifficultyStage() ?? 'n/a'}`;
    }

    private onTap(): void {
        if (this.state === GameState.Ready) {
            this.audioManager?.unlockAndStartMusic();
            this.saveService?.completeFirstLaunch();
            this.transitionTo(GameState.Playing);
        }
        if (this.state === GameState.Playing) {
            this.playerController?.flap();
            this.audioManager?.play('flap', 75);
            this.feedbackVfx?.playFlap(new Vec3(-225, this.playerController?.getPositionY() ?? 0));
        }
    }

    private onBoundaryHit(): void {
        if (this.state !== GameState.Playing) {
            return;
        }
        this.transitionTo(GameState.Dying);
        this.audioManager?.play('hit', 180);
        this.feedbackVfx?.playHit(new Vec3(-225, this.playerController?.getPositionY() ?? 0));
        this.scheduleOnce(() => this.transitionTo(GameState.Result), 0.45);
    }

    private onScore(): void {
        if (this.state !== GameState.Playing) {
            return;
        }
        this.uiController?.setScore(this.scoreSystem.addPoint());
        this.audioManager?.play('score', 120);
        this.feedbackVfx?.playScore(new Vec3(0, 430));
    }

    private onAppHide(): void {
        this.inputController?.clearAll();
        this.audioManager?.pauseAll();
        if (this.state === GameState.Playing || this.state === GameState.Ready || this.state === GameState.Result) {
            this.resumeState = this.state === GameState.Playing ? GameState.Playing : GameState.Ready;
            this.transitionTo(GameState.Paused);
        }
    }

    private onAppShow(): void {
        if (this.state === GameState.Paused) {
            this.transitionTo(this.resumeState);
            this.audioManager?.resumeAll();
        }
    }

    private transitionTo(nextState: GameState): void {
        if (!canTransition(this.state, nextState)) {
            console.warn(`[GameManager] Illegal transition: ${this.state} -> ${nextState}`);
            return;
        }
        const previousState = this.state;
        this.state = nextState;
        if (nextState !== GameState.Playing) {
            this.inputController?.clearAll();
        }
        this.playerController?.setGameState(nextState);
        this.obstacleController?.setGameState(nextState);

        if (nextState === GameState.Ready) {
            this.resultActionLocked = false;
            this.scoreSystem.resetRun();
            this.playerController?.resetPlayer();
            this.obstacleController?.resetObstacle();
        } else if (nextState === GameState.Result) {
            if (this.saveService) {
                this.scoreSystem.finalize(this.saveService);
            }
        }
        this.uiController?.setState(nextState, this.scoreSystem.getSnapshot());
        console.info(`[GameManager] ${previousState} -> ${nextState}`);
    }

    private onRestartPressed(): void {
        if (this.state !== GameState.Result || this.resultActionLocked) return;
        this.resultActionLocked = true;
        this.audioManager?.play('ui');
        this.transitionTo(GameState.Ready);
    }

    private onHomePressed(): void {
        if (this.state !== GameState.Result || this.resultActionLocked) return;
        this.resultActionLocked = true;
        this.audioManager?.play('ui');
        this.transitionTo(GameState.Ready);
    }

    private onToggleAudio(): void {
        if (!this.saveService) return;
        const current = this.saveService.getData();
        this.saveService.setAudioEnabled(!current.audioEnabled);
        this.audioManager?.setEnabled(!current.audioEnabled);
        this.uiController?.updateSettings(this.saveService.getData());
    }

    private onToggleVibration(): void {
        if (!this.saveService) return;
        const current = this.saveService.getData();
        this.saveService.setVibrationEnabled(!current.vibrationEnabled);
        this.audioManager?.play('ui');
        this.uiController?.updateSettings(this.saveService.getData());
    }

    private onObstacleAudio(event: 'lightningWarning' | 'lightningStrike' | 'fireball'): void {
        this.audioManager?.play(event, event === 'fireball' ? 900 : 250);
    }
}
