import { SaveService } from '../../services/SaveService';

export interface ScoreSnapshot {
    readonly score: number;
    readonly highScore: number;
    readonly isNewRecord: boolean;
}

export class ScoreSystem {
    private score = 0;
    private highScore = 0;
    private isNewRecord = false;

    public initialize(highScore: number): void {
        this.highScore = Math.max(0, Math.floor(highScore));
        this.resetRun();
    }

    public resetRun(): ScoreSnapshot {
        this.score = 0;
        this.isNewRecord = false;
        return this.getSnapshot();
    }

    public addPoint(): ScoreSnapshot {
        this.score += 1;
        return this.getSnapshot();
    }

    public finalize(saveService: SaveService): ScoreSnapshot {
        this.isNewRecord = saveService.updateHighScore(this.score);
        this.highScore = Math.max(this.highScore, this.score);
        return this.getSnapshot();
    }

    public getSnapshot(): ScoreSnapshot {
        return Object.freeze({
            score: this.score,
            highScore: this.highScore,
            isNewRecord: this.isNewRecord,
        });
    }
}
