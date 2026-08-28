import { sys } from 'cc';

export interface LocalSaveData {
    readonly schemaVersion: 1;
    readonly highScore: number;
    readonly audioEnabled: boolean;
    readonly vibrationEnabled: boolean;
    readonly firstLaunchCompleted: boolean;
}

const SAVE_KEY = 'naonao-cant-fly.save.v1';

const DEFAULT_SAVE: LocalSaveData = Object.freeze({
    schemaVersion: 1,
    highScore: 0,
    audioEnabled: true,
    vibrationEnabled: true,
    firstLaunchCompleted: false,
});

export class SaveService {
    private data: LocalSaveData = DEFAULT_SAVE;

    public load(): LocalSaveData {
        try {
            const raw = sys.localStorage.getItem(SAVE_KEY);
            if (!raw) {
                this.data = { ...DEFAULT_SAVE };
                return this.getData();
            }
            const parsed = JSON.parse(raw) as unknown;
            this.data = this.validate(parsed) ?? { ...DEFAULT_SAVE };
            if (!this.validate(parsed)) {
                console.warn('[SaveService] Invalid save data. Defaults restored.');
            }
        } catch (error) {
            this.data = { ...DEFAULT_SAVE };
            console.warn('[SaveService] Failed to load save data. Defaults restored.', error);
        }
        return this.getData();
    }

    public getData(): LocalSaveData {
        return { ...this.data };
    }

    public updateHighScore(score: number): boolean {
        const safeScore = Math.max(0, Math.floor(score));
        if (safeScore <= this.data.highScore) {
            return false;
        }
        this.data = { ...this.data, highScore: safeScore };
        this.persist();
        return true;
    }

    public setAudioEnabled(enabled: boolean): void {
        if (this.data.audioEnabled === enabled) return;
        this.data = { ...this.data, audioEnabled: enabled };
        this.persist();
    }

    public setVibrationEnabled(enabled: boolean): void {
        if (this.data.vibrationEnabled === enabled) return;
        this.data = { ...this.data, vibrationEnabled: enabled };
        this.persist();
    }

    public completeFirstLaunch(): void {
        if (this.data.firstLaunchCompleted) return;
        this.data = { ...this.data, firstLaunchCompleted: true };
        this.persist();
    }

    private validate(value: unknown): LocalSaveData | null {
        if (!value || typeof value !== 'object') return null;
        const candidate = value as Partial<LocalSaveData>;
        if (candidate.schemaVersion !== 1) return null;
        if (!Number.isInteger(candidate.highScore) || (candidate.highScore ?? -1) < 0) return null;
        if (typeof candidate.audioEnabled !== 'boolean') return null;
        if (typeof candidate.vibrationEnabled !== 'boolean') return null;
        if (typeof candidate.firstLaunchCompleted !== 'boolean') return null;
        return {
            schemaVersion: 1,
            highScore: candidate.highScore as number,
            audioEnabled: candidate.audioEnabled,
            vibrationEnabled: candidate.vibrationEnabled,
            firstLaunchCompleted: candidate.firstLaunchCompleted,
        };
    }

    private persist(): void {
        try {
            sys.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
        } catch (error) {
            console.warn('[SaveService] Failed to persist save data.', error);
        }
    }
}
