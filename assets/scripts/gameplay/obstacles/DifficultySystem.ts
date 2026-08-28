import { OBSTACLE_CONFIG } from './ObstacleConfig';

export interface DifficultySnapshot {
    readonly stage: 'familiar' | 'challenge' | 'tense' | 'peak';
    readonly scrollSpeed: number;
    readonly gapHeight: number;
    readonly groupSpacing: number;
    readonly maxCenterStep: number;
    readonly dynamicWeight: number;
}

export class DifficultySystem {
    public getSnapshot(score: number): DifficultySnapshot {
        if (score >= OBSTACLE_CONFIG.stages.peak.minScore) {
            return Object.freeze({ stage: 'peak', ...OBSTACLE_CONFIG.stages.peak });
        }
        if (score >= OBSTACLE_CONFIG.stages.tense.minScore) {
            return Object.freeze({ stage: 'tense', ...OBSTACLE_CONFIG.stages.tense });
        }
        if (score >= OBSTACLE_CONFIG.stages.challenge.minScore) {
            return Object.freeze({ stage: 'challenge', ...OBSTACLE_CONFIG.stages.challenge });
        }
        return Object.freeze({ stage: 'familiar', ...OBSTACLE_CONFIG.stages.familiar });
    }
}
