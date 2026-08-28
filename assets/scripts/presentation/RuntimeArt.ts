import { assetManager, Rect, Size, SpriteFrame, Vec2 } from 'cc';

export const ART_UUID = Object.freeze({
    background: 'b6c503cc-2ae0-4740-bdde-975f3d64a436@f9941',
    foreground: '0d286967-867a-4f7d-9cb4-e72000a441f7@f9941',
    playerIdle: '8471af4f-4332-4fdf-8035-efb9e8c6cb8d@f9941',
    playerFly: '36128088-e1a7-4807-bf22-b6c32960dfe8@f9941',
    playerFall: 'c9363459-eb8a-43ff-bb53-1391f11bfe0e@f9941',
    playerHit: '2f1d05ae-4580-4138-9a58-208b03d9808d@f9941',
    playerDead: 'bd2dbb86-9e0c-4b45-a5d7-4e100e3c530c@f9941',
    obstacleStatic: '6c9441ed-df0f-4ae5-809f-645b897cf4e3@f9941',
    fireball: 'a892cc15-89bc-454b-ba6b-eb88df3b63ec@f9941',
    lightning: 'ea8509a2-f470-4931-a3a5-c9305c727a1a@f9941',
    windWheel: 'be660ede-3dd0-4333-91b7-6977bf0e257a@f9941',
    title: '6110bb80-16c1-4c87-a25d-4ec4c7f7aafb@f9941',
    ui: 'fa82959f-6719-4644-ba21-f0588a92f70b@f9941',
    vfx: 'd2d00f93-8f19-4f99-98ca-f7bd7be872ea@f9941',
});

export function loadSpriteFrame(uuid: string): Promise<SpriteFrame> {
    return new Promise((resolve, reject) => {
        assetManager.loadAny(uuid, (error, asset) => {
            if (error || !(asset instanceof SpriteFrame)) {
                reject(error ?? new Error(`Asset ${uuid} is not a SpriteFrame`));
                return;
            }
            resolve(asset);
        });
    });
}

export function sliceGrid(sheet: SpriteFrame, columns: number, rows: number): SpriteFrame[] {
    const texture = sheet.texture;
    const width = texture.width / columns;
    const height = texture.height / rows;
    const frames: SpriteFrame[] = [];
    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
            const frame = new SpriteFrame();
            frame.texture = texture;
            frame.rect = new Rect(
                Math.round(column * width),
                Math.round(row * height),
                Math.round((column + 1) * width) - Math.round(column * width),
                Math.round((row + 1) * height) - Math.round(row * height),
            );
            frame.originalSize = new Size(frame.rect.width, frame.rect.height);
            frame.offset = Vec2.ZERO;
            frames.push(frame);
        }
    }
    return frames;
}

export async function loadGrid(uuid: string, columns: number, rows: number): Promise<SpriteFrame[]> {
    return sliceGrid(await loadSpriteFrame(uuid), columns, rows);
}
