export enum GameState {
    Boot = 'Boot',
    Ready = 'Ready',
    Playing = 'Playing',
    Paused = 'Paused',
    Dying = 'Dying',
    Result = 'Result',
}

const LEGAL_TRANSITIONS: Readonly<Record<GameState, readonly GameState[]>> = {
    [GameState.Boot]: [GameState.Ready],
    [GameState.Ready]: [GameState.Playing, GameState.Paused],
    [GameState.Playing]: [GameState.Paused, GameState.Dying],
    [GameState.Paused]: [GameState.Ready, GameState.Playing],
    [GameState.Dying]: [GameState.Result],
    [GameState.Result]: [GameState.Ready, GameState.Paused],
};

export function canTransition(from: GameState, to: GameState): boolean {
    return LEGAL_TRANSITIONS[from].indexOf(to) >= 0;
}
