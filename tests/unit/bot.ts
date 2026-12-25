import type { TrainRules } from '../../src/core/rules';
import { TrainRun } from '../../src/core/train';

/** A simulated player. `error` is the usual miss from the line, `reaction` the pause between glasses. */
export interface Skill {
  error: number;
  reaction: number;
}

export const SKILLS = {
  beginner: { error: 0.13, reaction: 1 },
  regular: { error: 0.06, reaction: 0.5 },
  expert: { error: 0.025, reaction: 0.3 },
} satisfies Record<string, Skill>;

/** Repeatable random numbers (mulberry32). */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function playTrain(skill: Skill, rules: TrainRules, random: () => number): { run: TrainRun; gaveUp: number; rushes: number } {
  const run = new TrainRun({ rules, random });
  const step = 1 / 60;
  const miss = () => skill.error * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let column = -1;
  let stopAt = 0;
  let rest = 0;
  let gaveUp = 0;
  let rushes = 0;
  while (run.phase !== 'gone') {
    const monkey = run.stall.windows.findIndex((window) => window.phase === 'monkey');
    if (monkey >= 0) run.press('bot', monkey);
    for (const event of run.update(step)) {
      if (event.type === 'gaveUp') gaveUp += 1;
      if (event.type === 'rushStarted') rushes += 1;
    }
    const { windows } = run.stall;
    if (column >= 0) {
      const window = windows[column];
      if (window?.phase !== 'waiting' || window.glass.level >= stopAt) {
        run.release('bot');
        column = -1;
        rest = skill.reaction;
      }
      continue;
    }
    rest -= step;
    if (rest > 0 || run.phase !== 'stopped') continue;
    // Serve whoever is closest to giving up.
    column = windows
      .map((window, index) => ({ window, index }))
      .filter(({ window }) => window.phase === 'waiting')
      .sort((a, b) => a.window.passenger.patienceLeft - b.window.passenger.patienceLeft)[0]?.index ?? -1;
    const glass = windows[column]?.glass;
    if (!glass) continue;
    stopAt = glass.target + miss();
    run.press('bot', column);
  }
  return { run, gaveUp, rushes };
}
