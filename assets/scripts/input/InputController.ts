import { _decorator, Component, EventTouch, Node } from 'cc';

const { ccclass } = _decorator;

export type TapHandler = () => void;

@ccclass('InputController')
export class InputController extends Component {
    private activeTouchId: number | null = null;
    private lastTapAtMs = Number.NEGATIVE_INFINITY;
    private minTapIntervalMs = 60;
    private tapHandler: TapHandler | null = null;

    public setTapHandler(handler: TapHandler): void {
        this.tapHandler = handler;
    }

    public setMinTapIntervalMs(value: number): void {
        this.minTapIntervalMs = Math.max(0, value);
    }

    public clearAll(): void {
        this.activeTouchId = null;
    }

    protected onEnable(): void {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    protected onDisable(): void {
        this.node.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.off(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        this.clearAll();
    }

    private onTouchStart(event: EventTouch): void {
        if (this.activeTouchId !== null) {
            return;
        }

        this.activeTouchId = event.getID();
        const now = performance.now();
        if (now - this.lastTapAtMs < this.minTapIntervalMs) {
            return;
        }

        this.lastTapAtMs = now;
        this.tapHandler?.();
    }

    private onTouchEnd(event: EventTouch): void {
        if (event.getID() !== this.activeTouchId) {
            return;
        }
        this.activeTouchId = null;
    }
}
