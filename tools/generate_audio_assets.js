const fs = require('fs');
const path = require('path');

const sampleRate = 22050;
const root = path.resolve(__dirname, '..', 'assets', 'resources', 'audio');

function ensureDirectory(directory) {
    fs.mkdirSync(directory, { recursive: true });
}

function envelope(time, duration, attack = 0.02, release = 0.12) {
    return Math.min(1, time / attack, Math.max(0, (duration - time) / release));
}

function renderWav(file, duration, sampleAt) {
    const count = Math.ceil(duration * sampleRate);
    const data = Buffer.alloc(count * 2);
    for (let index = 0; index < count; index += 1) {
        const time = index / sampleRate;
        const sample = Math.max(-1, Math.min(1, sampleAt(time, duration)));
        data.writeInt16LE(Math.round(sample * 32767), index * 2);
    }
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + data.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(data.length, 40);
    ensureDirectory(path.dirname(file));
    fs.writeFileSync(file, Buffer.concat([header, data]));
}

const sine = (frequency, time) => Math.sin(Math.PI * 2 * frequency * time);
const triangle = (frequency, time) => 2 * Math.asin(sine(frequency, time)) / Math.PI;
const noise = (time) => {
    const value = Math.sin(time * 12593.137) * 43758.5453;
    return (value - Math.floor(value)) * 2 - 1;
};

function writeSfx(name, duration, sampleAt) {
    renderWav(path.join(root, 'sfx', `${name}_v01.wav`), duration, sampleAt);
}

writeSfx('sfx_ear_flap', 0.18, (t, d) => {
    const frequency = 520 - 210 * (t / d);
    return envelope(t, d, 0.006, 0.08) * (triangle(frequency, t) * 0.26 + noise(t) * 0.06);
});
writeSfx('sfx_score_chime', 0.42, (t, d) => {
    const notes = [880, 1108.73, 1318.51];
    const note = notes[Math.min(notes.length - 1, Math.floor(t / 0.11))];
    return envelope(t, d, 0.008, 0.13) * (sine(note, t) * 0.28 + sine(note * 2, t) * 0.07);
});
writeSfx('sfx_player_hit', 0.55, (t, d) => {
    const fall = 150 - 90 * (t / d);
    return envelope(t, d, 0.005, 0.24) * (triangle(fall, t) * 0.34 + noise(t) * 0.13);
});
writeSfx('sfx_ui_tap', 0.12, (t, d) => envelope(t, d, 0.003, 0.07) * sine(720, t) * 0.22);
writeSfx('sfx_lightning_warning', 0.48, (t, d) => envelope(t, d, 0.01, 0.12) * sine(260 + t * 520, t) * 0.2);
writeSfx('sfx_lightning_strike', 0.72, (t, d) => envelope(t, d, 0.002, 0.4) * (noise(t) * 0.36 + sine(74, t) * 0.18));
writeSfx('sfx_fireball_whoosh', 0.5, (t, d) => envelope(t, d, 0.02, 0.18) * (noise(t) * 0.12 + sine(180 - t * 90, t) * 0.18));

const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const melody = [0, 2, 3, 5, 3, 2, 1, 3, 4, 3, 2, 0, 1, 2, 4, 3];
renderWav(path.join(root, 'music', 'bgm_sky_palace_day_v01.wav'), 24, (t, d) => {
    const beat = 0.75;
    const index = Math.floor(t / beat) % melody.length;
    const local = t % beat;
    const lead = scale[melody[index]];
    const bass = scale[melody[Math.floor(index / 2) % melody.length]] / 2;
    const leadEnv = Math.exp(-local * 2.5);
    const breath = 0.82 + 0.18 * Math.sin(Math.PI * 2 * t / 6);
    return breath * (sine(lead, t) * 0.11 * leadEnv + sine(lead * 2, t) * 0.025 * leadEnv + triangle(bass, t) * 0.045);
});

console.log(`Generated original audio assets in ${root}`);
