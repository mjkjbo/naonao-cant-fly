import {
    _decorator,
    Color,
    Component,
    Graphics,
    Label,
    Mask,
    Node,
    ResolutionPolicy,
    Sprite,
    UITransform,
    Vec3,
    view,
} from 'cc';
import { GameManager } from '../core/GameManager';
import { PlayerController } from '../gameplay/player/PlayerController';
import { PlayerView } from '../gameplay/player/PlayerView';
import { PrototypeObstacleController } from '../gameplay/obstacles/PrototypeObstacleController';
import { InputController } from '../input/InputController';
import { SaveService } from '../services/SaveService';
import { GameUIController } from '../ui/GameUIController';
import { AudioManager } from '../audio/AudioManager';
import { ART_UUID, loadSpriteFrame } from '../presentation/RuntimeArt';
import { FeedbackVfxController } from '../presentation/FeedbackVfxController';

const { ccclass } = _decorator;
const DESIGN_WIDTH = 750;
const DESIGN_HEIGHT = 1334;

@ccclass('PrototypeBootstrap')
export class PrototypeBootstrap extends Component {
    protected onLoad(): void {
        view.setDesignResolutionSize(DESIGN_WIDTH, DESIGN_HEIGHT, ResolutionPolicy.SHOW_ALL);
        const canvasTransform = this.node.getComponent(UITransform) ?? this.node.addComponent(UITransform);
        canvasTransform.setContentSize(DESIGN_WIDTH, DESIGN_HEIGHT);

        const worldLayer = this.createLayer('WorldLayer', 0);
        const worldTransform = worldLayer.addComponent(UITransform);
        worldTransform.setContentSize(DESIGN_WIDTH, DESIGN_HEIGHT);
        const worldMask = worldLayer.addComponent(Mask);
        worldMask.type = Mask.Type.GRAPHICS_RECT;
        const uiLayer = this.createLayer('UILayer', 100);

        this.buildBackground(worldLayer);
        this.buildBoundaryGuides(worldLayer);

        const playerNode = new Node('PlayerRoot');
        playerNode.parent = worldLayer;
        playerNode.layer = this.node.layer;
        const playerView = playerNode.addComponent(PlayerView);
        playerView.buildPlaceholder();
        const playerController = playerNode.addComponent(PlayerController);

        const obstacleNode = new Node('PrototypeObstacleGroup');
        obstacleNode.parent = worldLayer;
        obstacleNode.layer = this.node.layer;
        obstacleNode.setSiblingIndex(playerNode.getSiblingIndex());
        const obstacleController = obstacleNode.addComponent(PrototypeObstacleController);

        const vfxNode = new Node('GameplayVfxLayer');
        vfxNode.parent = worldLayer;
        vfxNode.layer = worldLayer.layer;
        vfxNode.setSiblingIndex(playerNode.getSiblingIndex() + 1);
        const feedbackVfx = vfxNode.addComponent(FeedbackVfxController);

        const debugLabel = this.createLabel(uiLayer, 'DebugLabel', '', 22, new Vec3(-250, 560));
        debugLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        debugLabel.node.active = false;
        const gameUI = uiLayer.addComponent(GameUIController);
        const saveService = new SaveService();
        const audioNode = new Node('AudioManager');
        audioNode.parent = this.node;
        const audioManager = audioNode.addComponent(AudioManager);
        audioManager.initialize(saveService.load().audioEnabled);

        const inputController = this.node.addComponent(InputController);
        const gameManager = this.node.addComponent(GameManager);
        playerController.initialize(playerView, () => undefined);
        gameManager.initialize(
            inputController,
            playerController,
            obstacleController,
            debugLabel,
            gameUI,
            saveService,
            audioManager,
            feedbackVfx,
        );
    }

    private createLayer(name: string, siblingIndex: number): Node {
        const layer = new Node(name);
        layer.parent = this.node;
        layer.layer = this.node.layer;
        layer.setSiblingIndex(siblingIndex);
        return layer;
    }

    private buildBackground(parent: Node): void {
        const background = new Node('PrototypeBackground');
        background.parent = parent;
        background.layer = parent.layer;
        background.setSiblingIndex(0);
        const graphics = background.addComponent(Graphics);
        graphics.fillColor = new Color(54, 169, 216, 255);
        graphics.rect(-DESIGN_WIDTH / 2, -DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT);
        graphics.fill();

        graphics.fillColor = new Color(236, 246, 225, 210);
        for (const cloud of [
            [-285, -520, 150], [-125, -555, 190], [65, -520, 180], [255, -550, 170],
        ]) {
            graphics.circle(cloud[0], cloud[1], cloud[2]);
            graphics.fill();
        }

        const formalBackground = new Node('FormalSkyPalaceBackground');
        formalBackground.parent = background;
        formalBackground.layer = parent.layer;
        formalBackground.addComponent(UITransform).setContentSize(DESIGN_WIDTH, DESIGN_HEIGHT);
        const sprite = formalBackground.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        loadSpriteFrame(ART_UUID.background).then((frame) => {
            if (!sprite.isValid) return;
            sprite.spriteFrame = frame;
        }).catch((error) => console.warn('[PrototypeBootstrap] Formal background unavailable', error));
    }

    private buildBoundaryGuides(parent: Node): void {
        const guides = new Node('WorldBoundary');
        guides.parent = parent;
        guides.layer = parent.layer;
        const graphics = guides.addComponent(Graphics);
        graphics.strokeColor = new Color(255, 255, 255, 72);
        graphics.lineWidth = 3;
        graphics.moveTo(-375, 587);
        graphics.lineTo(375, 587);
        graphics.moveTo(-375, -587);
        graphics.lineTo(375, -587);
        graphics.stroke();
    }

    private createLabel(parent: Node, name: string, text: string, fontSize: number, position: Vec3): Label {
        const labelNode = new Node(name);
        labelNode.parent = parent;
        labelNode.layer = parent.layer;
        labelNode.setPosition(position);
        const transform = labelNode.addComponent(UITransform);
        transform.setContentSize(700, 120);
        const label = labelNode.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = Math.round(fontSize * 1.35);
        label.color = new Color(255, 248, 211, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        label.enableWrapText = true;
        return label;
    }
}
