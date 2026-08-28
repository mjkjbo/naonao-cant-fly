import { _decorator, Color, Component, Graphics, Node, resources, Sprite, SpriteFrame, UITransform, Vec3 } from 'cc';
import { GameState } from '../../core/GameState';

const { ccclass } = _decorator;

@ccclass('PlayerView')
export class PlayerView extends Component {
    private leftEar: Node | null = null;
    private rightEar: Node | null = null;
    private placeholder: Node | null = null;
    private artSprite: Sprite | null = null;
    private readonly animations = new Map<string, SpriteFrame[]>();
    private animationName = 'idle';
    private animationTime = 0;
    private elapsed = 0;

    public buildPlaceholder(): void {
        this.placeholder = new Node('LoadingPlaceholder');
        this.placeholder.parent = this.node;
        this.placeholder.layer = this.node.layer;
        this.leftEar = this.createEar('LeftEar', -54, 16, -18, this.placeholder);
        this.rightEar = this.createEar('RightEar', 54, 16, 18, this.placeholder);

        const bodyNode = new Node('Body');
        bodyNode.parent = this.placeholder;
        const graphics = bodyNode.addComponent(Graphics);
        graphics.fillColor = new Color(245, 184, 45, 255);
        graphics.ellipse(0, 0, 110, 74);
        graphics.fill();
        graphics.fillColor = new Color(255, 213, 86, 255);
        graphics.circle(38, 22, 42);
        graphics.fill();
        graphics.fillColor = new Color(45, 34, 27, 255);
        graphics.circle(65, 24, 8);
        graphics.circle(43, 37, 5);
        graphics.fill();
        graphics.strokeColor = new Color(168, 55, 40, 255);
        graphics.lineWidth = 12;
        graphics.moveTo(-18, -20);
        graphics.lineTo(30, -29);
        graphics.stroke();

        const artNode = new Node('FormalPlayerSprite');
        artNode.parent = this.node;
        artNode.layer = this.node.layer;
        artNode.addComponent(UITransform).setContentSize(228, 152);
        this.artSprite = artNode.addComponent(Sprite);
        this.loadFormalAnimations();
    }

    public setGameState(state: GameState): void {
        if (state === GameState.Ready) this.setAnimation('idle');
        else if (state === GameState.Dying) this.setAnimation('hit', true);
        else if (state === GameState.Result) this.setAnimation('dead', true);
    }

    public updatePose(velocityY: number, isPressed: boolean, isReady: boolean, deltaTime: number): void {
        this.elapsed += deltaTime;
        const requestedAnimation = isReady ? 'idle' : isPressed || velocityY > 80 ? 'fly' : 'fall';
        this.setAnimation(requestedAnimation);
        this.updateAnimation(deltaTime);
        const targetAngle = isReady ? 0 : Math.max(-28, Math.min(22, velocityY / 16));
        const currentAngle = this.node.eulerAngles.z;
        const damping = 1 - Math.exp(-10 * deltaTime);
        this.node.setRotationFromEuler(0, 0, currentAngle + (targetAngle - currentAngle) * damping);

        const flapSpeed = isPressed ? 18 : 7;
        const flapAmount = isPressed ? 28 : 12;
        const flap = Math.sin(this.elapsed * flapSpeed) * flapAmount;
        this.leftEar?.setRotationFromEuler(0, 0, -18 - flap);
        this.rightEar?.setRotationFromEuler(0, 0, 18 + flap);
    }

    public resetPose(): void {
        this.elapsed = 0;
        this.animationTime = 0;
        this.setAnimation('idle', true);
        this.node.setRotationFromEuler(Vec3.ZERO);
    }

    private createEar(name: string, x: number, y: number, angle: number, parent: Node): Node {
        const earNode = new Node(name);
        earNode.parent = parent;
        earNode.setPosition(x, y);
        earNode.setRotationFromEuler(0, 0, angle);
        const graphics = earNode.addComponent(Graphics);
        graphics.fillColor = new Color(242, 178, 43, 255);
        graphics.ellipse(0, 0, 92, 38);
        graphics.fill();
        return earNode;
    }

    private loadFormalAnimations(): void {
        const requests: [string, string][] = [
            ['idle', 'idle'], ['fly', 'fly_up'], ['fall', 'fall'], ['hit', 'hit'], ['dead', 'dead_fall'],
        ];
        Promise.all(requests.map(async ([name, directory]) => {
            this.animations.set(name, await this.loadAnimationFrames(directory));
        })).then(() => {
            if (!this.isValid || !this.artSprite) return;
            this.placeholder && (this.placeholder.active = false);
            this.updateAnimation(0);
        }).catch((error) => console.warn('[PlayerView] Formal animation unavailable', error));
    }

    private loadAnimationFrames(directory: string): Promise<SpriteFrame[]> {
        return new Promise((resolve, reject) => {
            resources.loadDir(`art/player/${directory}`, SpriteFrame, (error, frames) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve(frames.slice().sort((left, right) => left.name.localeCompare(right.name)));
            });
        });
    }

    private setAnimation(name: string, restart = false): void {
        if (!restart && this.animationName === name) return;
        this.animationName = name;
        this.animationTime = 0;
    }

    private updateAnimation(deltaTime: number): void {
        const frames = this.animations.get(this.animationName);
        if (!frames?.length || !this.artSprite) return;
        this.animationTime += deltaTime;
        const fps = this.animationName === 'fly' ? 16 : this.animationName === 'hit' ? 18 : 12;
        const rawIndex = Math.floor(this.animationTime * fps);
        const once = this.animationName === 'hit' || this.animationName === 'dead';
        const index = once ? Math.min(frames.length - 1, rawIndex) : rawIndex % frames.length;
        this.artSprite.spriteFrame = frames[index];
    }
}
