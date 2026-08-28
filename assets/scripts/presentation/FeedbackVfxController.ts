import { _decorator, Component, Node, Sprite, tween, UIOpacity, UITransform, Vec3 } from 'cc';
import { ART_UUID, loadGrid } from './RuntimeArt';

const { ccclass } = _decorator;

@ccclass('FeedbackVfxController')
export class FeedbackVfxController extends Component {
    private frames: import('cc').SpriteFrame[] = [];

    protected onLoad(): void {
        loadGrid(ART_UUID.vfx, 3, 2).then((frames) => this.frames = frames).catch((error) => {
            console.warn('[FeedbackVfxController] Formal VFX unavailable', error);
        });
    }

    public playFlap(position: Vec3): void {
        this.spawn(2, position.clone().add3f(-72, -10, 0), 150, 0.24);
    }

    public playScore(position: Vec3): void {
        this.spawn(0, position, 180, 0.42);
    }

    public playHit(position: Vec3): void {
        this.spawn(3, position, 230, 0.48);
    }

    private spawn(frameIndex: number, position: Vec3, size: number, duration: number): void {
        const frame = this.frames[frameIndex];
        if (!frame) return;
        const node = new Node('VfxFeedback');
        node.parent = this.node;
        node.layer = this.node.layer;
        node.setPosition(position);
        node.setScale(0.55, 0.55, 1);
        node.addComponent(UITransform).setContentSize(size, size);
        node.addComponent(Sprite).spriteFrame = frame;
        const opacity = node.addComponent(UIOpacity);
        tween(node).to(duration, { scale: new Vec3(1.12, 1.12, 1) }).start();
        tween(opacity).delay(duration * 0.42).to(duration * 0.58, { opacity: 0 }).call(() => node.destroy()).start();
    }
}
