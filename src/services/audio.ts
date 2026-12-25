import type { PourResult } from '../core/scoring';

const LOUDNESS = 0.5;
/** A rising five-note scale, so a run of Perfects climbs. */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880];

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
  private isMuted = false;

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
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : LOUDNESS, this.context.currentTime, 0.02);
    }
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
    gain.gain.setTargetAtTime(0.55, context.currentTime, 0.03);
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
    this.pour.body.frequency.setTargetAtTime(600 + level * 1300, now, 0.02);
    this.pour.ring.frequency.setTargetAtTime(320 * 2 ** (level * 2), now, 0.02);
  }

  stopPour(): void {
    this.pour?.stop();
    this.pour = null;
  }

  result(result: PourResult, streak: number): void {
    switch (result) {
      case 'perfect': {
        const root = SCALE[Math.min(streak, SCALE.length) - 1] ?? 523.25;
        this.bell(root, 0, 0.5);
        this.bell(root * 1.5, 0.07, 0.45);
        this.bell(root * 2, 0.14, 0.5);
        break;
      }
      case 'good':
        this.bell(523.25, 0, 0.32);
        break;
      case 'short':
        this.slide(300, 400, 0.12, 0.16);
        break;
      case 'over':
        this.slide(330, 220, 0.26, 0.2);
        break;
      case 'spill':
        this.slide(420, 90, 0.4, 0.28);
        this.splash();
        break;
    }
  }

  whistle(long: boolean): void {
    const { context, master, noise } = this;
    if (!context || !master || !noise) return;
    const now = context.currentTime;
    const length = long ? 0.9 : 0.35;
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
    gain.gain.setValueAtTime(0.16, now + length - 0.1);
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

  star(index: number): void {
    this.bell([523.25, 659.25, 880][index] ?? 523.25, 0, 0.5);
  }

  gaveUp(): void {
    this.slide(280, 200, 0.22, 0.1);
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
    this.master.connect(context.destination);
    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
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

  private slide(from: number, to: number, seconds: number, volume: number): void {
    const { context, master } = this;
    if (!context || !master) return;
    const now = context.currentTime;
    const tone = new OscillatorNode(context, { type: 'triangle', frequency: from });
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
    const gain = new GainNode(context, { gain: volume });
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
