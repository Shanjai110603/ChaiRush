import { ride as numbers } from '../../src/config/ride';
import { eveningRide, finishEvening, finishMorning, isLastEvening, morningRide, type Homecoming, type Served } from '../../src/core/day';
import type { Progress } from '../../src/core/progress';
import type { Random } from '../../src/core/random';
import type { Quality, Ride, RideEvent, Rider } from '../../src/core/ride';

/** A simulated player. `timing` is the usual error of the thumb in seconds, both ways. */
export interface Skill {
  timing: number;
  /** Chance of letting someone pass when the next glass is not for them and one coming soon is. */
  thinks: number;
}

export const SKILLS = {
  beginner: { timing: 0.13, thinks: 0 },
  regular: { timing: 0.065, thinks: 0.5 },
  expert: { timing: 0.03, thinks: 1 },
} satisfies Record<string, Skill>;

const STEP = 1 / 60;

export interface Played {
  events: RideEvent[];
  seconds: number;
  served: Served[];
  gathered: { rider: Rider; quality: Quality }[];
}

export function playRide(ride: Ride, { timing, thinks }: Skill, random: Random): Played {
  const error = () => timing * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const played: Played = { events: [], seconds: 0, served: [], gathered: [] };
  const skip = new Set<number>();
  const judged = new Set<number>();
  let late = error();
  let hold = false;
  let early = 0;
  while (ride.phase !== 'ended' && played.seconds < 400) {
    const target = ride.riders.findIndex(
      (r, i) => !ride.done.has(i) && !skip.has(i) && r.role !== 'sleeper' && r.role !== 'monkey' && (ride.mode === 'morning' || r.returning),
    );
    const rider = ride.riders[target];
    if (rider && ride.mode === 'morning' && !judged.has(target)) {
      judged.add(target);
      const next = ride.nextGlass;
      const soon = ride.riders.slice(target + 1, target + 3).some((r) => r.wants === next);
      const left = ride.riders.length - target;
      if (rider.wants && rider.wants !== next && soon && left > ride.queue.length - ride.sent && random() < thinks) {
        skip.add(target);
        continue;
      }
    }
    if (!hold && (ride.phase === 'rolling' || ride.phase === 'still') && rider) {
      const stop = ride.position + (ride.speed * numbers.brakeTime) / 2 - late * ride.speed;
      const waits = ride.phase === 'still' || (ride.learning && ride.speed < 30 && rider.x - ride.position < 30);
      if (stop >= rider.x || waits) {
        ride.press();
        hold = true;
        early = error();
      }
    } else if (!hold && ride.phase === 'lingering') {
      ride.press();
      hold = true;
      early = error();
    } else if (hold && ride.phase === 'pouring') {
      const rate = ride.mode === 'evening' ? numbers.tray.rate : 0.6;
      if (ride.level >= ride.line + early * rate) {
        ride.release();
        hold = false;
        late = error();
      }
    } else if (hold && (ride.phase === 'still' || ride.phase === 'rolling' || ride.phase === 'lingering')) {
      ride.release();
      hold = false;
    }
    for (const event of ride.update(STEP)) {
      played.events.push(event);
      if (event.type === 'served') played.served.push({ rider: ride.riders[event.rider]!, glass: event.glass, quality: event.quality });
      if (event.type === 'stolen') played.served.push({ rider: ride.riders[event.rider]!, glass: event.glass, quality: 'stolen' });
      if (event.type === 'gathered') played.gathered.push({ rider: ride.riders[event.rider]!, quality: event.quality });
    }
    played.seconds += STEP;
  }
  return played;
}

export interface DayPlayed {
  morning: Played;
  evening: Played;
  home: Homecoming[];
  /** The blue glass was caught. */
  finished: boolean;
}

export function playDay(progress: Progress, skill: Skill, random: Random): DayPlayed {
  const morning = playRide(morningRide(progress), skill, random);
  finishMorning(progress, morning.served, random);
  const last = isLastEvening(progress);
  const evening = playRide(eveningRide(progress), skill, random);
  const home = finishEvening(progress, evening.gathered);
  const finished = last && evening.gathered.some(({ rider }) => rider.returning?.blue);
  if (finished) progress.ended = true;
  return { morning, evening, home, finished };
}
