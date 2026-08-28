import { _decorator, Color, Component, Graphics, Node, resources, Sprite, SpriteFrame, UIOpacity, UITransform } from 'cc';
import { ART_UUID, loadGrid } from '../../presentation/RuntimeArt';
import { GameState } from '../../core/GameState';
import { DifficultySnapshot, DifficultySystem } from './DifficultySystem';
import { OBSTACLE_CONFIG } from './ObstacleConfig';
import { GroundObstacleType, ObstacleCombination, SkyObstacleType } from './ObstacleTypes';

const { ccclass } = _decorator;
const WORLD_BOTTOM = OBSTACLE_CONFIG.worldBottom;
const WORLD_TOP = OBSTACLE_CONFIG.worldTop;
const PLAYER_X = OBSTACLE_CONFIG.playerX;
const PLAYER_RADIUS = OBSTACLE_CONFIG.playerRadius;
const GROUP_HALF_WIDTH = OBSTACLE_CONFIG.groupHalfWidth;
const POOL_SIZE = OBSTACLE_CONFIG.poolSize;

interface RuntimeGroup {
    readonly root: Node;
    readonly lower: Node;
    readonly upper: Node;
    readonly lowerGraphics: Graphics;
    readonly upperGraphics: Graphics;
    readonly upperOpacity: UIOpacity;
    readonly lowerSprite: Sprite;
    readonly upperSprite: Sprite;
    combination: ObstacleCombination;
    gapCenterY: number;
    gapHeight: number;
    elapsed: number;
    phaseOffset: number;
    hasScored: boolean;
    lightningPhase: number;
}

@ccclass('PrototypeObstacleController')
export class PrototypeObstacleController extends Component {
    private readonly difficulty = new DifficultySystem();
    private readonly groups: RuntimeGroup[] = [];
    private state = GameState.Boot;
    private getPlayerY: (() => number) | null = null;
    private onCollision: (() => void) | null = null;
    private onScore: (() => void) | null = null;
    private score = 0;
    private spawnIndex = 0;
    private lastGapCenterY = 0;
    private randomState: number = OBSTACLE_CONFIG.randomSeed;
    private obstacleAudio: ((event: 'lightningWarning' | 'lightningStrike' | 'fireball') => void) | null = null;
    private staticFrames: SpriteFrame[] = [];
    private pillarFrames: SpriteFrame[] = [];
    private fireballFrames: SpriteFrame[] = [];
    private lightningFrames: SpriteFrame[] = [];
    private windWheelFrames: SpriteFrame[] = [];

    public initialize(
        getPlayerY: () => number,
        onCollision: () => void,
        onScore: () => void,
        obstacleAudio?: (event: 'lightningWarning' | 'lightningStrike' | 'fireball') => void,
    ): void {
        this.getPlayerY = getPlayerY;
        this.onCollision = onCollision;
        this.onScore = onScore;
        this.obstacleAudio = obstacleAudio ?? null;
        this.loadFormalArt();
        this.ensurePool();
        this.resetObstacle();
    }

    public setGameState(state: GameState): void {
        this.state = state;
    }

    public resetObstacle(): void {
        this.score = 0;
        this.spawnIndex = 0;
        this.lastGapCenterY = 0;
        this.randomState = OBSTACLE_CONFIG.randomSeed;
        const snapshot = this.difficulty.getSnapshot(0);
        this.ensurePool();
        for (let index = 0; index < this.groups.length; index += 1) {
            const group = this.groups[index];
            this.configureGroup(group, OBSTACLE_CONFIG.initialSpawnX + index * snapshot.groupSpacing, snapshot);
        }
    }

    public getDifficultyStage(): string {
        return this.difficulty.getSnapshot(this.score).stage;
    }

    protected update(deltaTime: number): void {
        if (this.state !== GameState.Playing || !this.getPlayerY) return;
        const dt = Math.min(deltaTime, 0.05);
        const snapshot = this.difficulty.getSnapshot(this.score);
        const playerY = this.getPlayerY();

        for (const group of this.groups) {
            group.elapsed += dt;
            const previousX = group.root.position.x;
            const nextX = previousX - snapshot.scrollSpeed * dt;
            group.root.setPosition(nextX, 0);
            this.updateDynamicVisuals(group);

            if (this.collides(group, nextX, playerY)) {
                this.onCollision?.();
                return;
            }

            if (!group.hasScored && previousX >= PLAYER_X && nextX < PLAYER_X) {
                group.hasScored = true;
                this.score += 1;
                this.onScore?.();
            }

            if (nextX <= OBSTACLE_CONFIG.recycleX) {
                const furthestX = Math.max(...this.groups.map((item) => item.root.position.x));
                this.configureGroup(group, furthestX + snapshot.groupSpacing, snapshot);
            }
        }
    }

    private ensurePool(): void {
        while (this.groups.length < POOL_SIZE) {
            const root = new Node('ObstacleGroup_' + this.groups.length);
            root.parent = this.node;
            root.layer = this.node.layer;
            const lower = new Node('GroundObstacle');
            lower.parent = root;
            lower.layer = root.layer;
            const upper = new Node('SkyObstacle');
            upper.parent = root;
            upper.layer = root.layer;
            const lowerGraphics = lower.addComponent(Graphics);
            const upperGraphics = upper.addComponent(Graphics);
            const upperOpacity = upper.addComponent(UIOpacity);
            const lowerArt = new Node('GroundObstacleArt');
            lowerArt.parent = lower;
            lowerArt.layer = lower.layer;
            lowerArt.addComponent(UITransform);
            const lowerSprite = lowerArt.addComponent(Sprite);
            lowerSprite.sizeMode = Sprite.SizeMode.CUSTOM;
            const upperArt = new Node('SkyObstacleArt');
            upperArt.parent = upper;
            upperArt.layer = upper.layer;
            upperArt.addComponent(UITransform);
            const upperSprite = upperArt.addComponent(Sprite);
            upperSprite.sizeMode = Sprite.SizeMode.CUSTOM;
            this.groups.push({
                root, lower, upper, lowerGraphics, upperGraphics, upperOpacity, lowerSprite, upperSprite,
                combination: { ground: GroundObstacleType.Mountain, sky: SkyObstacleType.Cloud },
                gapCenterY: 0, gapHeight: 430, elapsed: 0, phaseOffset: 0, hasScored: false, lightningPhase: -1,
            });
        }
    }

    private configureGroup(group: RuntimeGroup, x: number, snapshot: DifficultySnapshot): void {
        const centerStep = (this.random() * 2 - 1) * snapshot.maxCenterStep;
        group.gapCenterY = Math.max(OBSTACLE_CONFIG.minimumGapCenterY, Math.min(OBSTACLE_CONFIG.maximumGapCenterY, this.lastGapCenterY + centerStep));
        group.gapHeight = snapshot.gapHeight + (this.random() * 2 - 1) * 24;
        group.combination = this.chooseCombination(snapshot);
        group.elapsed = 0;
        group.phaseOffset = this.random() * Math.PI * 2;
        group.hasScored = false;
        group.lightningPhase = -1;
        group.root.setPosition(x, 0);
        group.lower.setPosition(0, 0);
        group.upper.setPosition(0, 0);
        group.upper.setRotationFromEuler(0, 0, 0);
        group.upperOpacity.opacity = 255;
        this.lastGapCenterY = group.gapCenterY;
        this.drawGroup(group);
        if (group.combination.ground === GroundObstacleType.Fireball && x < 520) this.obstacleAudio?.('fireball');
        this.spawnIndex += 1;
    }

    private chooseCombination(snapshot: DifficultySnapshot): ObstacleCombination {
        if (this.spawnIndex < 3) {
            return {
                ground: this.spawnIndex === 1 ? GroundObstacleType.Pillar : GroundObstacleType.Mountain,
                sky: SkyObstacleType.Cloud,
            };
        }
        const matrix: ObstacleCombination[] = [
            { sky: SkyObstacleType.Cloud, ground: GroundObstacleType.Mountain },
            { sky: SkyObstacleType.Cloud, ground: GroundObstacleType.Pillar },
            { sky: SkyObstacleType.Cloud, ground: GroundObstacleType.Fireball },
            { sky: SkyObstacleType.Lightning, ground: GroundObstacleType.Mountain },
            { sky: SkyObstacleType.Lightning, ground: GroundObstacleType.Pillar },
            { sky: SkyObstacleType.Lightning, ground: GroundObstacleType.Fireball },
            { sky: SkyObstacleType.WindWheel, ground: GroundObstacleType.Mountain },
            { sky: SkyObstacleType.WindWheel, ground: GroundObstacleType.Pillar },
            { sky: SkyObstacleType.WindWheel, ground: GroundObstacleType.Fireball },
        ];
        let selected = matrix[this.spawnIndex % matrix.length];
        const isDynamic = selected.ground === GroundObstacleType.Fireball || selected.sky !== SkyObstacleType.Cloud;
        if (isDynamic && this.random() > snapshot.dynamicWeight) {
            selected = {
                ground: this.random() < 0.5 ? GroundObstacleType.Mountain : GroundObstacleType.Pillar,
                sky: SkyObstacleType.Cloud,
            };
        }
        return selected;
    }

    private drawGroup(group: RuntimeGroup): void {
        const lowerTop = group.gapCenterY - group.gapHeight / 2;
        const upperBottom = group.gapCenterY + group.gapHeight / 2;
        group.lowerGraphics.clear();
        group.upperGraphics.clear();
        if (this.staticFrames.length > 0) {
            this.drawFormalGround(group, lowerTop);
            this.drawFormalSky(group, upperBottom);
        } else {
            this.drawGround(group.lowerGraphics, group.combination.ground, lowerTop);
            this.drawSky(group.upperGraphics, group.combination.sky, upperBottom);
        }
    }

    private drawGround(graphics: Graphics, type: GroundObstacleType, lowerTop: number): void {
        if (type === GroundObstacleType.Mountain) {
            graphics.fillColor = new Color(76, 112, 92, 255);
            graphics.moveTo(-95, WORLD_BOTTOM); graphics.lineTo(-82, lowerTop - 65);
            graphics.lineTo(-22, lowerTop - 8); graphics.lineTo(12, lowerTop - 48);
            graphics.lineTo(82, lowerTop); graphics.lineTo(95, WORLD_BOTTOM); graphics.close(); graphics.fill();
        } else if (type === GroundObstacleType.Pillar) {
            graphics.fillColor = new Color(104, 111, 104, 255);
            graphics.roundRect(-GROUP_HALF_WIDTH, WORLD_BOTTOM, GROUP_HALF_WIDTH * 2, lowerTop - WORLD_BOTTOM, 18); graphics.fill();
        } else {
            graphics.fillColor = new Color(235, 84, 42, 255);
            graphics.circle(0, lowerTop - 62, 52); graphics.fill();
            graphics.strokeColor = new Color(255, 205, 72, 255); graphics.lineWidth = 8;
            graphics.circle(0, lowerTop - 62, 38); graphics.stroke();
        }
        graphics.strokeColor = new Color(245, 224, 154, 230); graphics.lineWidth = 7;
        graphics.moveTo(-GROUP_HALF_WIDTH, lowerTop); graphics.lineTo(GROUP_HALF_WIDTH, lowerTop); graphics.stroke();
    }

    private drawSky(graphics: Graphics, type: SkyObstacleType, upperBottom: number): void {
        if (type === SkyObstacleType.Cloud) {
            graphics.fillColor = new Color(74, 91, 111, 255);
            graphics.circle(-42, upperBottom + 58, 52); graphics.circle(20, upperBottom + 72, 66);
            graphics.circle(64, upperBottom + 50, 48); graphics.fill();
        } else if (type === SkyObstacleType.Lightning) {
            graphics.fillColor = new Color(250, 232, 92, 255);
            graphics.moveTo(-28, WORLD_TOP); graphics.lineTo(22, WORLD_TOP);
            graphics.lineTo(-4, upperBottom + 112); graphics.lineTo(34, upperBottom + 112);
            graphics.lineTo(-30, upperBottom); graphics.lineTo(-8, upperBottom + 86);
            graphics.lineTo(-38, upperBottom + 86); graphics.close(); graphics.fill();
        } else {
            graphics.fillColor = new Color(221, 74, 45, 255); graphics.circle(0, upperBottom + 66, 58); graphics.fill();
            graphics.strokeColor = new Color(255, 205, 72, 255); graphics.lineWidth = 14;
            graphics.moveTo(-52, upperBottom + 66); graphics.lineTo(52, upperBottom + 66);
            graphics.moveTo(0, upperBottom + 14); graphics.lineTo(0, upperBottom + 118); graphics.stroke();
        }
        graphics.strokeColor = new Color(245, 224, 154, 230); graphics.lineWidth = 7;
        graphics.moveTo(-GROUP_HALF_WIDTH, upperBottom); graphics.lineTo(GROUP_HALF_WIDTH, upperBottom); graphics.stroke();
    }

    private updateDynamicVisuals(group: RuntimeGroup): void {
        const phase = group.elapsed * 2.4 + group.phaseOffset;
        if (group.combination.ground === GroundObstacleType.Fireball) {
            group.lower.setPosition(0, Math.sin(phase) * 32);
            if (this.fireballFrames.length > 0) group.lowerSprite.spriteFrame = this.fireballFrames[Math.floor(group.elapsed * 10) % this.fireballFrames.length];
        } else {
            group.lower.setPosition(0, 0);
        }
        if (group.combination.sky === SkyObstacleType.WindWheel) {
            group.upper.setPosition(0, Math.sin(phase * 0.8) * 24);
            group.upper.setRotationFromEuler(0, 0, group.elapsed * -150);
        } else if (group.combination.sky === SkyObstacleType.Lightning) {
            const cycle = (group.elapsed + group.phaseOffset) % 1.8;
            group.upperOpacity.opacity = cycle < 0.55 ? 95 : cycle < 1.15 ? 255 : 65;
            const phaseIndex = cycle < 0.55 ? 2 : cycle < 1.15 ? 3 : 4;
            if (this.lightningFrames.length > 0) group.upperSprite.spriteFrame = this.lightningFrames[phaseIndex];
            if (group.root.position.x < 500 && group.root.position.x > -350 && group.lightningPhase !== phaseIndex) {
                if (phaseIndex === 2) this.obstacleAudio?.('lightningWarning');
                else if (phaseIndex === 3) this.obstacleAudio?.('lightningStrike');
            }
            group.lightningPhase = phaseIndex;
        } else {
            group.upper.setPosition(0, 0);
        }
    }

    private collides(group: RuntimeGroup, groupX: number, playerY: number): boolean {
        const lowerTop = group.gapCenterY - group.gapHeight / 2;
        const upperBottom = group.gapCenterY + group.gapHeight / 2;
        const xOverlap = Math.abs(groupX - PLAYER_X) <= GROUP_HALF_WIDTH + PLAYER_RADIUS;

        let lowerHit = false;
        if (group.combination.ground === GroundObstacleType.Fireball) {
            const fireballY = lowerTop - 62 + group.lower.position.y;
            lowerHit = this.circleHit(groupX, fireballY, 48, playerY);
        } else {
            lowerHit = xOverlap && playerY - PLAYER_RADIUS <= lowerTop;
        }

        let upperHit = false;
        if (group.combination.sky === SkyObstacleType.WindWheel) {
            const wheelY = upperBottom + 66 + group.upper.position.y;
            upperHit = this.circleHit(groupX, wheelY, 54, playerY);
        } else if (group.combination.sky === SkyObstacleType.Lightning) {
            const cycle = (group.elapsed + group.phaseOffset) % 1.8;
            const active = cycle >= 0.55 && cycle < 1.15;
            upperHit = active && xOverlap && playerY + PLAYER_RADIUS >= upperBottom;
        } else {
            const cloudY = upperBottom + 58;
            upperHit = this.circleHit(groupX, cloudY, 68, playerY);
        }
        return lowerHit || upperHit;
    }

    private circleHit(centerX: number, centerY: number, radius: number, playerY: number): boolean {
        const dx = centerX - PLAYER_X;
        const dy = centerY - playerY;
        const combined = radius + PLAYER_RADIUS;
        return dx * dx + dy * dy <= combined * combined;
    }

    private random(): number {
        this.randomState = (1664525 * this.randomState + 1013904223) >>> 0;
        return this.randomState / 0x100000000;
    }

    private loadFormalArt(): void {
        Promise.all([
            loadGrid(ART_UUID.obstacleStatic, 3, 3),
            loadGrid(ART_UUID.fireball, 4, 1),
            loadGrid(ART_UUID.lightning, 5, 1),
            loadGrid(ART_UUID.windWheel, 4, 1),
            this.loadPillarFrames(),
        ]).then(([staticFrames, fireballFrames, lightningFrames, windWheelFrames, pillarFrames]) => {
            if (!this.isValid) return;
            this.staticFrames = staticFrames;
            this.fireballFrames = fireballFrames;
            this.lightningFrames = lightningFrames;
            this.windWheelFrames = windWheelFrames;
            this.pillarFrames = pillarFrames;
            for (const group of this.groups) this.drawGroup(group);
        }).catch((error) => console.warn('[ObstacleController] Formal obstacle art unavailable', error));
    }

    private drawFormalGround(group: RuntimeGroup, lowerTop: number): void {
        group.lowerGraphics.clear();
        const transform = group.lowerSprite.getComponent(UITransform)!;
        if (group.combination.ground === GroundObstacleType.Mountain) {
            group.lowerSprite.spriteFrame = this.staticFrames[this.spawnIndex % 3];
            transform.setContentSize(210, 250);
            group.lowerSprite.node.setPosition(0, lowerTop - 112);
        } else if (group.combination.ground === GroundObstacleType.Pillar) {
            group.lowerSprite.spriteFrame = this.pillarFrames[this.spawnIndex % this.pillarFrames.length];
            transform.setContentSize(190, Math.max(250, lowerTop - WORLD_BOTTOM + 80));
            group.lowerSprite.node.setPosition(0, WORLD_BOTTOM + transform.height / 2 - 25);
        } else {
            group.lowerSprite.spriteFrame = this.fireballFrames[0];
            transform.setContentSize(165, 120);
            group.lowerSprite.node.setPosition(0, lowerTop - 62);
        }
    }

    private drawFormalSky(group: RuntimeGroup, upperBottom: number): void {
        group.upperGraphics.clear();
        const transform = group.upperSprite.getComponent(UITransform)!;
        if (group.combination.sky === SkyObstacleType.Cloud) {
            group.upperSprite.spriteFrame = this.staticFrames[6 + this.spawnIndex % 3];
            transform.setContentSize(210, 170);
            group.upperSprite.node.setPosition(0, upperBottom + 72);
        } else if (group.combination.sky === SkyObstacleType.Lightning) {
            group.upperSprite.spriteFrame = this.lightningFrames[2];
            transform.setContentSize(205, Math.max(250, WORLD_TOP - upperBottom + 70));
            group.upperSprite.node.setPosition(0, upperBottom + transform.height / 2 - 38);
        } else {
            group.upperSprite.spriteFrame = this.windWheelFrames[0];
            transform.setContentSize(150, 150);
            group.upperSprite.node.setPosition(0, upperBottom + 66);
        }
    }

    private loadPillarFrames(): Promise<SpriteFrame[]> {
        return new Promise((resolve, reject) => {
            resources.loadDir('art/obstacles/pillar', SpriteFrame, (error, frames) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve(frames.slice().sort((left, right) => left.name.localeCompare(right.name)));
            });
        });
    }
}
