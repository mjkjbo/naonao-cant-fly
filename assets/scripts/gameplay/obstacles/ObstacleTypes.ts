export enum GroundObstacleType {
    Mountain = 'mountain',
    Pillar = 'pillar',
    Fireball = 'fireball',
}

export enum SkyObstacleType {
    Cloud = 'cloud',
    Lightning = 'lightning',
    WindWheel = 'windWheel',
}

export interface ObstacleCombination {
    readonly ground: GroundObstacleType;
    readonly sky: SkyObstacleType;
}

export const GROUND_OBSTACLE_TYPES = Object.freeze([
    GroundObstacleType.Mountain,
    GroundObstacleType.Pillar,
    GroundObstacleType.Fireball,
]);

export const SKY_OBSTACLE_TYPES = Object.freeze([
    SkyObstacleType.Cloud,
    SkyObstacleType.Lightning,
    SkyObstacleType.WindWheel,
]);
