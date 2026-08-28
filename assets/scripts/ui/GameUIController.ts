import { _decorator, Color, Component, EventTouch, Graphics, Label, Node, Sprite, SpriteFrame, UITransform, Vec3 } from 'cc';
import { GameState } from '../core/GameState';
import { ScoreSnapshot } from '../gameplay/score/ScoreSystem';
import { LocalSaveData } from '../services/SaveService';
import { ART_UUID, loadGrid, loadSpriteFrame } from '../presentation/RuntimeArt';

const { ccclass } = _decorator;

interface UIActions {
    readonly onRestart: () => void;
    readonly onHome: () => void;
    readonly onToggleAudio: () => void;
    readonly onToggleVibration: () => void;
}

@ccclass('GameUIController')
export class GameUIController extends Component {
    private homePanel: Node | null = null;
    private hudPanel: Node | null = null;
    private resultPanel: Node | null = null;
    private pausePanel: Node | null = null;
    private scoreLabel: Label | null = null;
    private homeBestLabel: Label | null = null;
    private resultScoreLabel: Label | null = null;
    private resultBestLabel: Label | null = null;
    private recordLabel: Label | null = null;
    private hintLabel: Label | null = null;
    private audioButtonLabel: Label | null = null;
    private vibrationButtonLabel: Label | null = null;
    private actions: UIActions | null = null;
    private saveData: LocalSaveData | null = null;
    private uiFrames: SpriteFrame[] = [];
    private resultCardSprite: Sprite | null = null;

    public initialize(actions: UIActions, saveData: LocalSaveData): void {
        this.actions = actions;
        this.saveData = saveData;
        this.build();
        this.updateSettings(saveData);
    }

    public setState(state: GameState, score: ScoreSnapshot): void {
        if (!this.homePanel || !this.hudPanel || !this.resultPanel || !this.pausePanel) return;
        this.homePanel.active = state === GameState.Ready;
        this.hudPanel.active = state === GameState.Playing || state === GameState.Dying;
        this.resultPanel.active = state === GameState.Result;
        this.pausePanel.active = state === GameState.Paused;
        this.setScore(score);
        if (state === GameState.Playing && this.hintLabel) {
            this.hintLabel.string = '连续点击上升 · 停止点击下降';
            this.scheduleOnce(() => {
                if (this.hintLabel && this.hudPanel?.active) this.hintLabel.string = '';
            }, 1.8);
        } else if (state === GameState.Dying && this.hintLabel) {
            this.hintLabel.string = '闹闹掉进云海啦……';
        }
    }

    public setScore(score: ScoreSnapshot): void {
        if (this.scoreLabel) this.scoreLabel.string = String(score.score);
        if (this.homeBestLabel) this.homeBestLabel.string = `最高纪录  ${score.highScore}`;
        if (this.resultScoreLabel) this.resultScoreLabel.string = String(score.score);
        if (this.resultBestLabel) this.resultBestLabel.string = `最高纪录  ${score.highScore}`;
        if (this.recordLabel) {
            this.recordLabel.string = score.isNewRecord ? '新纪录！' : '';
            this.recordLabel.node.active = score.isNewRecord;
        }
    }

    public updateSettings(saveData: LocalSaveData): void {
        this.saveData = saveData;
        if (this.audioButtonLabel) this.audioButtonLabel.string = `音效  ${saveData.audioEnabled ? '开' : '关'}`;
        if (this.vibrationButtonLabel) this.vibrationButtonLabel.string = `震动  ${saveData.vibrationEnabled ? '开' : '关'}`;
    }

    private build(): void {
        this.homePanel = this.createPanel('HomePanel');
        const fallbackTitle = this.createLabel(this.homePanel, 'GameTitle', '闹闹不会飞', 64, new Vec3(0, 500), new Color(255, 238, 164));
        const titleNode = new Node('FormalTitleLogo');
        titleNode.parent = this.homePanel;
        titleNode.layer = this.node.layer;
        titleNode.setPosition(0, 500);
        titleNode.addComponent(UITransform).setContentSize(610, 235);
        const titleSprite = titleNode.addComponent(Sprite);
        titleSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        loadSpriteFrame(ART_UUID.title).then((frame) => {
            if (!titleSprite.isValid) return;
            titleSprite.spriteFrame = frame;
            fallbackTitle.node.active = false;
        }).catch((error) => console.warn('[GameUI] Formal title unavailable', error));
        this.createLabel(this.homePanel, 'Subtitle', '闹闹勇闯天宫', 30, new Vec3(0, 425), new Color(255, 250, 226));
        this.homeBestLabel = this.createLabel(this.homePanel, 'HomeBest', '最高纪录  0', 34, new Vec3(0, 305));
        this.createLabel(this.homePanel, 'StartHint', '点击空白处开始\n连续点击 · 扑耳起飞', 32, new Vec3(0, 185));
        this.audioButtonLabel = this.createButton(this.homePanel, 'AudioButton', new Vec3(-150, -500), () => this.actions?.onToggleAudio());
        this.vibrationButtonLabel = this.createButton(this.homePanel, 'VibrationButton', new Vec3(150, -500), () => this.actions?.onToggleVibration());

        this.hudPanel = this.createPanel('HudPanel');
        this.scoreLabel = this.createLabel(this.hudPanel, 'CurrentScore', '0', 78, new Vec3(0, 545), new Color(255, 245, 190));
        this.hintLabel = this.createLabel(this.hudPanel, 'PlayHint', '', 27, new Vec3(0, 455));

        this.resultPanel = this.createPanel('ResultPanel');
        this.createDimmer(this.resultPanel);
        this.createCard(this.resultPanel, new Vec3(0, 45), 570, 650);
        this.createLabel(this.resultPanel, 'ResultTitle', '本次飞行', 42, new Vec3(0, 220), new Color(90, 65, 42));
        this.resultScoreLabel = this.createLabel(this.resultPanel, 'ResultScore', '0', 96, new Vec3(0, 150), new Color(205, 113, 42));
        this.resultBestLabel = this.createLabel(this.resultPanel, 'ResultBest', '最高纪录  0', 32, new Vec3(0, 45), new Color(90, 65, 42));
        this.recordLabel = this.createLabel(this.resultPanel, 'NewRecord', '新纪录！', 34, new Vec3(0, -25), new Color(205, 113, 42));
        this.createButton(this.resultPanel, 'RestartButton', new Vec3(0, -145), () => this.actions?.onRestart(), '重新开始', 330);
        this.createButton(this.resultPanel, 'HomeButton', new Vec3(0, -250), () => this.actions?.onHome(), '返回主页', 330, false);

        this.pausePanel = this.createPanel('PausePanel');
        this.createDimmer(this.pausePanel);
        this.createLabel(this.pausePanel, 'PauseTitle', '暂时休息一下', 46, Vec3.ZERO);
        this.loadFormalUi();
    }

    private createPanel(name: string): Node {
        const node = new Node(name);
        node.parent = this.node;
        node.layer = this.node.layer;
        node.addComponent(UITransform).setContentSize(750, 1334);
        return node;
    }

    private createDimmer(parent: Node): void {
        const dimmer = new Node('Dimmer');
        dimmer.parent = parent;
        dimmer.layer = parent.layer;
        dimmer.addComponent(UITransform).setContentSize(750, 1334);
        const graphics = dimmer.addComponent(Graphics);
        graphics.fillColor = new Color(24, 50, 68, 155);
        graphics.rect(-375, -667, 750, 1334);
        graphics.fill();
        dimmer.on(Node.EventType.TOUCH_START, this.stopTouch, this);
        dimmer.on(Node.EventType.TOUCH_END, this.stopTouch, this);
    }

    private createCard(parent: Node, position: Vec3, width: number, height: number): void {
        const card = new Node('ResultCard');
        card.parent = parent;
        card.layer = parent.layer;
        card.setPosition(position);
        card.addComponent(UITransform).setContentSize(width, height);
        const graphics = card.addComponent(Graphics);
        graphics.fillColor = new Color(255, 247, 218, 248);
        graphics.strokeColor = new Color(211, 162, 77, 255);
        graphics.lineWidth = 8;
        graphics.roundRect(-width / 2, -height / 2, width, height, 42);
        graphics.fill();
        graphics.stroke();
        const artNode = new Node('ResultCardArt');
        artNode.parent = card;
        artNode.layer = card.layer;
        artNode.addComponent(UITransform).setContentSize(width, height);
        const sprite = artNode.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        this.resultCardSprite = sprite;
    }

    private createButton(
        parent: Node,
        name: string,
        position: Vec3,
        callback: () => void,
        text = '',
        width = 250,
        primary = true,
    ): Label {
        const button = new Node(name);
        button.parent = parent;
        button.layer = parent.layer;
        button.setPosition(position);
        button.addComponent(UITransform).setContentSize(width, 82);
        const graphics = button.addComponent(Graphics);
        graphics.fillColor = primary ? new Color(220, 142, 48, 255) : new Color(104, 137, 141, 255);
        graphics.roundRect(-width / 2, -41, width, 82, 32);
        graphics.fill();
        const label = this.createLabel(button, `${name}Label`, text, 30, Vec3.ZERO, new Color(255, 250, 226));
        button.on(Node.EventType.TOUCH_START, this.stopTouch, this);
        button.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            event.propagationStopped = true;
            callback();
        });
        return label;
    }

    private createLabel(parent: Node, name: string, text: string, fontSize: number, position: Vec3, color = new Color(255, 250, 226)): Label {
        const node = new Node(name);
        node.parent = parent;
        node.layer = parent.layer;
        node.setPosition(position);
        node.addComponent(UITransform).setContentSize(680, Math.max(100, fontSize * 2.8));
        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = Math.round(fontSize * 1.35);
        label.color = color;
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        label.enableWrapText = true;
        return label;
    }

    private stopTouch(event: EventTouch): void {
        event.propagationStopped = true;
    }

    private loadFormalUi(): void {
        loadGrid(ART_UUID.ui, 3, 3).then((frames) => {
            if (!this.isValid) return;
            this.uiFrames = frames;
            if (this.resultCardSprite) this.resultCardSprite.spriteFrame = frames[3];
        }).catch((error) => console.warn('[GameUI] Formal UI components unavailable', error));
    }
}
