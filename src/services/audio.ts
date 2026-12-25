import { noteHeights } from '../config/glasses';
import type { Season } from '../config/journey';
import { pitchOf, ROOT } from '../config/music';
import type { Quality } from '../core/ride';
import { progress, save } from './progress';

const LOUDNESS = 0.65;
const MUSIC = 0.75;
/** How far ahead notes are planned, in seconds, and how often, in milliseconds. */
const LOOKAHEAD = 0.35;
const PLAN_EVERY = 120;

type Ambience = 'birds' | 'rain' | 'crowd' | 'wind' | 'crickets';
const AMBIENCE: Record<Season, Ambience> = { summer: 'birds', rain: 'rain', mist: 'crickets', festival: 'crowd', harvest: 'wind' };

interface PourSound {
  gain: GainNode;
  body: BiquadFilterNode;
  ring: BiquadFilterNode;
  stop(): void;
}

/** All sound is synthesised here, so Phase 1 ships no audio files. */
class Audio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private pour: PourSound | null = null;
  private isMuted = progress.muted;
  private music: GainNode | null = null;
  private season: Season | null = null;
  private playing: { stop: () => void } | null = null;

  get muted(): boolean {
    return this.isMuted;
  }

  /** Call from input handlers. Browsers keep sound off until the player touches the page. */
  unlock(): void {
    try {
      if (!this.context) this.create();
      if (this.context?.state !== 'running') this.context?.resume().catch(() => undefined);
    } catch {
      // No Web Audio here. The game plays fine without sound.
    }
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    progress.muted = muted;
    save();
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : LOUDNESS, this.context.currentTime, 0.02);
    }
  }

  /** Sets the background: a soft drone with the season's sounds. Null stops it. */
  playBackground(season: Season | null): void {
    if (season === this.season) return;
    this.season = season;
    this.startMusic();
  }

  /**
   * Plays a tune as notes of the five-note scale. Null is a gap, where someone was missed.
   * Returns its length in seconds.
   */
  playTune(notes: readonly (number | null)[], beat = 0.26): number {
    const { context, master } = this;
    if (!context || !master) return 0;
    notes.forEach((note, i) => {
      if (note !== null) this.bell(pitchOf(noteHeights[note] ?? 0.5), 0.1 + i * beat, 0.3);
    });
    return notes.length * beat;
  }

  /** Carries on after a tab switch, if sound had started at all. */
  resume(): void {
    if (this.context) this.unlock();
  }

  suspend(): void {
    this.context?.suspend().catch(() => undefined);
  }

  startPour(level: number): void {
    this.stopPour();
    const { context, master, noise } = this;
    if (!context || !master || !noise) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const body = new BiquadFilterNode(context, { type: 'bandpass', Q: 0.9 });
    // A narrow band gives the note a glass makes as it fills.
    const ring = new BiquadFilterNode(context, { type: 'bandpass', Q: 14 });
    const ringGain = new GainNode(context, { gain: 1.7 });
    const gain = new GainNode(context, { gain: 0 });
    source.connect(body).connect(gain);
    source.connect(ring).connect(ringGain).connect(gain);
    gain.connect(master);
    gain.gain.setTargetAtTime(0.38, context.currentTime, 0.04);
    source.start(0, Math.random());
    this.pour = {
      gain,
      body,
      ring,
      stop: () => {
        gain.gain.cancelScheduledValues(context.currentTime);
        gain.gain.setTargetAtTime(0, context.currentTime, 0.025);
        source.stop(context.currentTime + 0.2);
      },
    };
    this.setPourLevel(level);
  }

  setPourLevel(level: number): void {
    if (!this.pour || !this.context) return;
    const now = this.context.currentTime;
    this.pour.body.frequency.setTargetAtTime(420 + level * 900, now, 0.02);
    // The sound climbs to the note of the line, and reaches it exactly there.
    this.pour.ring.frequency.setTargetAtTime(pitchOf(level), now, 0.02);
  }

  stopPour(): void {
    this.pour?.stop();
    this.pour = null;
  }

  /** A served glass rings the note it was filled to. */
  served(level: number, quality: Quality): void {
    const note = pitchOf(level);
    if (quality === 'untidy') {
      this.slide(note, note * 0.8, 0.28, 0.2);
      this.splash();
      return;
    }
    this.bell(note, 0, quality === 'good' ? 0.3 : 0.5);
    if (quality !== 'good') this.bell(note * 1.5, 0.08, 0.3);
    if (quality === 'just') this.bell(note * 2, 0.16, 0.42);
  }

  /** A glass set down on the tray. */
  clink(gentle: boolean): void {
    this.bell(gentle ? 1318.5 : 1108.7, 0, 0.22);
    if (gentle) this.bell(1760, 0.06, 0.18);
  }

  /** The brakes: a sigh, and the carriages bumping together. */
  brake(speed: number): void {
    const { context, master, noise } = this;
    if (!context || !master || !noise) return;
    const now = context.currentTime;
    const source = new AudioBufferSourceNode(context, { buffer: noise });
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 2600, Q: 5 });
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.22);
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0.05 + speed / 6000, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    source.connect(filter).connect(gain).connect(master);
    source.start(now, Math.random());
    source.stop(now + 0.26);
    this.thud(0.1, 0.16);
    this.thud(0.17, 0.09);
  }

  /** Wheels over a rail joint. */
  joint(strength: number): void {
    this.thud(0, 0.07 * strength);
    this.thud(0.075, 0.05 * strength);
  }

  puffOne(): void {
    this.puff(0);
  }

  whistle(long: boolean): void {
    const { context, master, noise } = this;
    if (!context || !master || !noise) return;
    const now = context.currentTime;
    const length = long ? 0.9 : 0.35;
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.08);
    gain.gain.setValueAtTime(0.1, now + length - 0.1);
    gain.gain.linearRampToValueAtTime(0, now + length);
    gain.connect(master);
    // Three close notes and some breath make a steam whistle.
    for (const frequency of [587, 698, 880]) {
      const tone = new OscillatorNode(context, { type: 'triangle', frequency: frequency * 0.94 });
      tone.frequency.setValueAtTime(frequency * 0.94, now);
      tone.frequency.linearRampToValueAtTime(frequency, now + 0.1);
      tone.connect(gain);
      tone.start(now);
      tone.stop(now + length);
    }
    const breath = new AudioBufferSourceNode(context, { buffer: noise });
    const band = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1800, Q: 1 });
    breath.connect(band).connect(gain);
    breath.start(now);
    breath.stop(now + length);
  }

  /** Puffs of steam, getting closer together as a train leaves or further apart as it stops. */
  chug(leaving: boolean): void {
    const gaps = [0, 0.38, 0.7, 0.96, 1.18, 1.36];
    const times = leaving ? gaps : gaps.map((gap) => 1.36 - gap);
    for (const time of times) this.puff(time);
  }

  rush(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => this.bell(note, 0.12 + i * 0.09, 0.45));
  }

  tap(): void {
    this.slide(520, 700, 0.07, 0.14);
  }

  /** Something was inside. */
  found(): void {
    [659.25, 783.99, 1046.5].forEach((note, i) => this.bell(note, i * 0.07, 0.4));
  }

  page(): void {
    [440, 523.25, 659.25, 880].forEach((note, i) => this.bell(note, i * 0.16, 0.35));
  }

  monkey(leaving: boolean): void {
    [0, 0.1, 0.2].forEach((delay, i) => this.slide(leaving ? 900 - i * 140 : 620 + i * 160, leaving ? 700 - i * 140 : 900 + i * 160, 0.08, 0.13, delay));
  }

  hush(): void {
    this.slide(280, 200, 0.22, 0.12);
  }

  private puff(delay: number): void {
    const { context, master, noise } = this;
    if (!context || !master || !noise) return;
    const start = context.currentTime + delay;
    const source = new AudioBufferSourceNode(context, { buffer: noise });
    const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 700 });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
    source.stop(start + 0.2);
  }

  private create(): void {
    const context = new AudioContext({ latencyHint: 'interactive' });
    this.context = context;
    this.master = new GainNode(context, { gain: this.isMuted ? 0 : LOUDNESS });
    // Many sounds at once must never crackle.
    const limiter = new DynamicsCompressorNode(context, { threshold: -9, knee: 6, ratio: 16, attack: 0.002, release: 0.15 });
    this.master.connect(limiter).connect(context.destination);
    this.music = new GainNode(context, { gain: MUSIC });
    this.music.connect(this.master);
    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.startMusic();
  }

  private startMusic(): void {
    this.playing?.stop();
    this.playing = null;
    const { context, music, season } = this;
    if (!context || !music || !season) return;
    const bus = new GainNode(context, { gain: 0 });
    bus.gain.setTargetAtTime(1, context.currentTime, 0.6);
    bus.connect(music);
    const endAmbience = this.startAmbience(AMBIENCE[season], bus);
    let bar = 0;
    let at = context.currentTime + 0.1;
    const plan = () => {
      // After a pause the clock has moved on. Carry on from now, not from the notes missed.
      at = Math.max(at, context.currentTime);
      while (at < context.currentTime + LOOKAHEAD) {
        // Root and fifth only, so any note the player pours belongs.
        this.drone(ROOT / 2, at, 3.4, 0.16, bus);
        this.drone((ROOT / 2) * (bar % 4 === 3 ? 4 / 3 : 1.5), at + 1.5, 2.6, 0.09, bus);
        bar += 1;
        at += 3;
      }
    };
    const timer = setInterval(plan, PLAN_EVERY);
    this.playing = {
      stop: () => {
        clearInterval(timer);
        endAmbience();
        bus.gain.setTargetAtTime(0, context.currentTime, 0.2);
        setTimeout(() => bus.disconnect(), 1500);
      },
    };
  }

  private drone(frequency: number, at: number, length: number, volume: number, bus: GainNode): void {
    const { context } = this;
    if (!context) return;
    const tone = new OscillatorNode(context, { type: 'triangle', frequency });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.7);
    gain.gain.linearRampToValueAtTime(0.0001, at + length);
    tone.connect(gain).connect(bus);
    tone.start(at);
    tone.stop(at + length + 0.02);
  }

  private thud(delay: number, volume: number): void {
    const { context, master } = this;
    if (!context || !master) return;
    const at = context.currentTime + delay;
    const tone = new OscillatorNode(context, { frequency: 150 });
    tone.frequency.setValueAtTime(150, at);
    tone.frequency.exponentialRampToValueAtTime(62, at + 0.07);
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
    tone.connect(gain).connect(master);
    tone.start(at);
    tone.stop(at + 0.1);
  }

  /** Quiet background for a season. Returns a function that ends it. */
  private startAmbience(kind: Ambience, bus: GainNode): () => void {
    const { context, noise } = this;
    if (!context || !noise) return () => undefined;
    const beds = {
      birds: { frequency: 500, volume: 0.03, swell: 0.1 },
      crowd: { frequency: 420, volume: 0.09, swell: 0.4 },
      wind: { frequency: 480, volume: 0.1, swell: 0.13 },
      rain: { frequency: 2400, volume: 0.05, swell: 0.05 },
      crickets: { frequency: 300, volume: 0.04, swell: 0.1 },
    };
    const bed = beds[kind];
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type: kind === 'rain' ? 'bandpass' : 'lowpass', frequency: bed.frequency });
    const gain = new GainNode(context, { gain: bed.volume });
    const swell = new OscillatorNode(context, { frequency: bed.swell });
    const depth = new GainNode(context, { gain: bed.volume * 0.6 });
    swell.connect(depth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(bus);
    source.start();
    swell.start();
    const calls = kind === 'birds' || kind === 'crickets' ? setInterval(() => this.call(kind, bus), 2600) : undefined;
    return () => {
      clearInterval(calls);
      source.stop(context.currentTime + 1);
      swell.stop(context.currentTime + 1);
    };
  }

  /** A few quick chirps. */
  private call(kind: 'birds' | 'crickets', bus: GainNode): void {
    const { context } = this;
    if (context?.state !== 'running' || Math.random() < 0.35) return;
    const base = kind === 'birds' ? 2200 + Math.random() * 1400 : 4300;
    const gap = kind === 'birds' ? 0.13 : 0.055;
    for (let i = 0; i < 4; i++) {
      const at = context.currentTime + i * gap;
      const tone = new OscillatorNode(context, { frequency: base });
      if (kind === 'birds') {
        tone.frequency.setValueAtTime(base, at);
        tone.frequency.exponentialRampToValueAtTime(base * 1.35, at + 0.07);
      }
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.045, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, at + gap * 0.8);
      tone.connect(gain).connect(bus);
      tone.start(at);
      tone.stop(at + gap);
    }
  }

  private bell(frequency: number, delay: number, volume: number): void {
    const { context, master } = this;
    if (!context || !master) return;
    const start = context.currentTime + delay;
    [1, 2.76].forEach((partial, i) => {
      const tone = new OscillatorNode(context, { frequency: frequency * partial });
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume / (1 + i * 5), start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6 / (1 + i));
      tone.connect(gain).connect(master);
      tone.start(start);
      tone.stop(start + 0.65);
    });
  }

  private slide(from: number, to: number, seconds: number, volume: number, delay = 0): void {
    const { context, master } = this;
    if (!context || !master) return;
    const now = context.currentTime + delay;
    const tone = new OscillatorNode(context, { type: 'triangle', frequency: from });
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    tone.connect(gain).connect(master);
    tone.start(now);
    tone.stop(now + seconds);
  }

  private splash(): void {
    const { context, master, noise } = this;
    if (!context || !master || !noise) return;
    const now = context.currentTime;
    const source = new AudioBufferSourceNode(context, { buffer: noise });
    const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 2400 });
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.4);
    const gain = new GainNode(context, { gain: 0.5 });
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
    source.stop(now + 0.5);
  }
}

/** One for the whole game: browsers limit how many audio contexts a page may open. */
export const sounds = new Audio();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sounds.stopPour();
    sounds.suspend();
  } else {
    sounds.resume();
  }
});
