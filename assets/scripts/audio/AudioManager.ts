import { _decorator, AudioClip, AudioSource, Component, resources } from 'cc';

const { ccclass } = _decorator;

export type SoundEffect = 'flap' | 'score' | 'hit' | 'ui' | 'lightningWarning' | 'lightningStrike' | 'fireball';

const AUDIO_PATHS: Record<SoundEffect, string> = {
    flap: 'audio/sfx/sfx_ear_flap_v01',
    score: 'audio/sfx/sfx_score_chime_v01',
    hit: 'audio/sfx/sfx_player_hit_v01',
    ui: 'audio/sfx/sfx_ui_tap_v01',
    lightningWarning: 'audio/sfx/sfx_lightning_warning_v01',
    lightningStrike: 'audio/sfx/sfx_lightning_strike_v01',
    fireball: 'audio/sfx/sfx_fireball_whoosh_v01',
};

@ccclass('AudioManager')
export class AudioManager extends Component {
    private readonly clips = new Map<SoundEffect, AudioClip>();
    private readonly lastPlayedAt = new Map<SoundEffect, number>();
    private musicSource: AudioSource | null = null;
    private effectSource: AudioSource | null = null;
    private audioEnabled = true;
    private unlocked = false;
    private readonly verifiedEffects = new Set<SoundEffect>();

    public initialize(enabled: boolean): void {
        this.audioEnabled = enabled;
        this.musicSource = this.node.addComponent(AudioSource);
        this.musicSource.loop = true;
        this.musicSource.volume = 0.24;
        this.effectSource = this.node.addComponent(AudioSource);
        this.effectSource.volume = 0.72;
        this.preload();
    }

    public unlockAndStartMusic(): void {
        this.unlocked = true;
        this.startMusic();
    }

    public setEnabled(enabled: boolean): void {
        this.audioEnabled = enabled;
        console.info(`[AudioManager] Audio ${enabled ? 'enabled' : 'disabled'}`);
        if (!enabled) {
            this.musicSource?.stop();
            this.effectSource?.stop();
        } else if (this.unlocked) {
            this.startMusic();
            this.play('ui');
        }
    }

    public play(effect: SoundEffect, minimumIntervalMs = 0): void {
        if (!this.audioEnabled || !this.effectSource) return;
        const now = Date.now();
        const last = this.lastPlayedAt.get(effect) ?? 0;
        if (now - last < minimumIntervalMs) return;
        const clip = this.clips.get(effect);
        if (!clip) return;
        this.lastPlayedAt.set(effect, now);
        this.effectSource.playOneShot(clip, 1);
        if (!this.verifiedEffects.has(effect)) {
            this.verifiedEffects.add(effect);
            console.info(`[AudioManager] Playback verified: ${effect}`);
        }
    }

    public pauseAll(): void {
        this.musicSource?.pause();
        this.effectSource?.pause();
    }

    public resumeAll(): void {
        if (this.audioEnabled && this.unlocked) this.startMusic();
    }

    private preload(): void {
        const keys: SoundEffect[] = ['flap', 'score', 'hit', 'ui', 'lightningWarning', 'lightningStrike', 'fireball'];
        for (const key of keys) {
            const path = AUDIO_PATHS[key];
            resources.load(path, AudioClip, (error, clip) => {
                if (error) console.warn(`[AudioManager] Failed to load ${path}`, error);
                else this.clips.set(key, clip);
            });
        }
        resources.load('audio/music/bgm_sky_palace_day_v01', AudioClip, (error, clip) => {
            if (error) {
                console.warn('[AudioManager] Failed to load background music', error);
                return;
            }
            if (this.musicSource) this.musicSource.clip = clip;
            if (this.unlocked) this.startMusic();
        });
    }

    private startMusic(): void {
        if (!this.audioEnabled || !this.musicSource?.clip || this.musicSource.playing) return;
        this.musicSource.play();
        console.info('[AudioManager] Background music started');
    }
}
