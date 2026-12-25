import { glassStyles, type GlassKind } from '../config/glasses';
import {
  fewest, homecoming, lastDay, latest, newGlasses, noteDays, potter, rainLevel, seasonOf, trinkets, usableHooks, type Trinket,
} from '../config/journey';
import { notesOf } from '../config/music';
import { lives, type LifeId, type Look } from '../config/people';
import type { Away, Glass, Progress } from './progress';
import { pick, seeded, type Random } from './random';
import { eveningRiders, morningRiders, windowX } from './riders';
import { Ride, type Quality, type Rider } from './ride';

/** What came out of one glass, in the order the player sees it. */
export interface Homecoming {
  glass: Glass;
  look: Look;
  quality: Quality;
  trinket: Trinket | null;
  /** A new glass tucked inside. */
  newGlass: Glass | null;
  /** Number of the story note inside, from 1. */
  note: number | null;
}

export interface Served {
  rider: Rider;
  /** Place on the shelf this morning. */
  glass: number;
  quality: Quality | 'stolen';
}

const seedOf = (day: number, part: number) => day * 7919 + part * 104729;

/** The glasses that go out today, in order. */
export const outgoing = (progress: Progress): Glass[] => progress.shelf.slice(0, usableHooks);

/** This morning's people. The same every time it is asked, so the shelf can be arranged for them. */
export function todaysRiders(progress: Progress): Rider[] {
  const kinds = outgoing(progress).map(({ kind }) => kind);
  // Sorted, so rearranging the shelf does not change who comes.
  return morningRiders(progress.day, [...kinds].sort(), progress.moments, seeded(seedOf(progress.day, 1)));
}

export function morningRide(progress: Progress): Ride {
  const season = seasonOf(progress.day);
  return new Ride({
    mode: 'morning',
    riders: todaysRiders(progress),
    queue: outgoing(progress).map(({ kind }) => kind),
    notes: notesOf(progress.day),
    day: progress.day,
    windy: season === 'harvest',
    rain: season === 'rain' ? rainLevel : 0,
    patient: progress.taught ? 0 : 2,
  });
}

/** Sends the glasses out, and settles when each comes home and with what. Returns the lives that moved on. */
export function finishMorning(progress: Progress, served: readonly Served[], random: Random = Math.random): LifeId[] {
  const { day } = progress;
  const shelf = outgoing(progress);
  const gone = new Set<number>();
  let spareTrinkets = trinkets.filter((name) => !progress.trinkets.includes(name) && !progress.away.some((a) => a.trinket === name));
  for (const { rider, glass: place, quality } of served) {
    const glass = shelf[place];
    if (!glass) continue;
    gone.add(glass.id);
    if (glassStyles[glass.kind].once) continue;
    // The monkey always brings it back. It makes a fine hat.
    const { tonight, gift } = quality === 'stolen' ? { tonight: 1, gift: 1 } : homecoming[quality];
    const isTonight = day === 1 || random() < tonight;
    let trinket: Trinket | null = null;
    if (random() < gift) {
      const choice = pick(spareTrinkets.length > 0 ? spareTrinkets : trinkets, random);
      trinket = choice;
      spareTrinkets = spareTrinkets.filter((name) => name !== choice);
    }
    progress.away.push({
      glass: { ...glass, trips: glass.trips + 1 },
      look: rider.look,
      back: isTonight ? day : day + 1 + Math.floor(random() * latest),
      trinket,
    });
  }
  progress.shelf = progress.shelf.filter(({ id }) => !gone.has(id));
  // There is always someone to meet in the evening.
  const soonest = progress.away.reduce<Away | null>((best, away) => (!best || away.back < best.back ? away : best), null);
  if (soonest) soonest.back = Math.min(soonest.back, day);
  progress.time = 'evening';
  progress.taught = true;
  return movedOn(progress, served);
}

/** A moment counts once everyone in it has had their tea. */
function movedOn(progress: Progress, served: readonly Served[]): LifeId[] {
  const done = lives.filter(({ id, looks }) => {
    if (progress.moments.includes(id)) return false;
    return served.filter(({ rider, quality }) => rider.life === id && quality !== 'stolen').length === looks.length;
  });
  const ids = done.map(({ id }) => id);
  progress.moments.push(...ids);
  return ids;
}

/** The blue glass is on tonight's train. */
export const isLastEvening = (progress: Progress): boolean =>
  !progress.ended && progress.day >= lastDay && progress.notes >= noteDays.length;

const dueTonight = (progress: Progress) =>
  progress.away.map((away, index) => ({ away, index })).filter(({ away }) => away.back <= progress.day);

/** Something is waiting to come home that is not a trinket. */
function pending(progress: Progress): { note: number | null; kind: GlassKind | null; dueDay: number | null } {
  const note = (noteDays[progress.notes] ?? Infinity) <= progress.day ? progress.notes + 1 : null;
  const dueDay = Object.keys(newGlasses).map(Number).find((from) => from <= progress.day && !progress.found.includes(from)) ?? null;
  return { note, dueDay, kind: dueDay === null ? null : (newGlasses[dueDay] ?? null) };
}

export function eveningRide(progress: Progress): Ride {
  const due = dueTonight(progress);
  const { note, kind } = pending(progress);
  const surprises = (note ? 1 : 0) + (kind ? 1 : 0);
  const random = seeded(seedOf(progress.day, 2));
  const riders = eveningRiders(due, (index) => (progress.away[index]?.trinket ?? null) !== null, random, progress.day);
  // Whoever is caught first brings the story, so the first few glasses always look full.
  riders.slice(0, surprises).forEach((rider) => {
    if (rider.returning) rider.returning.full = true;
  });
  const last = isLastEvening(progress);
  return new Ride({ mode: 'evening', riders: last ? withBlueGlass(riders) : riders, day: progress.day, last, patient: progress.taughtEvening ? 0 : 1 });
}

/** On the last evening everyone is aboard, waving, and the final window holds the blue glass. */
function withBlueGlass(riders: readonly Rider[]): Rider[] {
  const crowd: Look[] = ['doctor', 'fringe', 'capboy', 'guard', 'uncle', 'flowers', 'turban', 'curls'];
  const all = [...riders];
  let window = 0;
  while (windowX(window) <= (riders.at(-1)?.x ?? 0)) window += 1;
  for (const look of crowd) all.push({ look, role: 'regular', wants: null, x: windowX(window++) });
  all.push({
    look: 'grandmother',
    role: 'regular',
    wants: null,
    x: windowX(window),
    returning: { index: -1, kind: 'plain', full: true, blue: true },
  });
  return all;
}

/** Takes in the glasses that were caught. The rest ride home another evening. */
export function finishEvening(progress: Progress, gathered: readonly { rider: Rider; quality: Quality }[]): Homecoming[] {
  const { day } = progress;
  const home: Homecoming[] = [];
  const caught = new Set<number>();
  for (const { rider, quality } of gathered) {
    if (!rider.returning || rider.returning.blue) continue;
    const away = progress.away[rider.returning.index];
    if (!away) continue;
    caught.add(rider.returning.index);
    const { note, kind, dueDay } = pending(progress);
    let newGlass: Glass | null = null;
    if (note !== null) progress.notes += 1;
    else if (kind && dueDay !== null) {
      newGlass = { id: progress.nextId++, kind, trips: 0 };
      progress.found.push(dueDay);
    }
    if (away.trinket && !progress.trinkets.includes(away.trinket)) progress.trinkets.push(away.trinket);
    home.push({ glass: away.glass, look: away.look, quality, trinket: away.trinket, newGlass, note });
  }
  const left: Away[] = progress.away
    .filter((_, index) => !caught.has(index))
    .map((away) => ({ ...away, back: Math.max(away.back, day + 1) }));
  progress.away = left;
  progress.homecomings += home.length;
  progress.taughtEvening = true;
  const returned = home.flatMap(({ glass, newGlass }) => (newGlass ? [glass, newGlass] : [glass]));
  progress.shelf.push(...returned.sort((a, b) => a.id - b.id));
  nextDay(progress);
  return home;
}

function nextDay(progress: Progress): void {
  progress.day += 1;
  progress.time = 'morning';
  // Neighbours bring a few back when the shelf is nearly bare.
  while (progress.shelf.length < fewest && progress.away.length > 0) {
    const [first] = progress.away.splice(0, 1);
    if (first) progress.shelf.push(first.glass);
  }
  if (progress.day < potter.fromDay) return;
  const cups = progress.shelf.filter(({ kind }) => kind === 'clay').length;
  for (let i = cups; i < potter.cups; i++) {
    const cup: Glass = { id: progress.nextId++, kind: 'clay', trips: 0 };
    // Clay cups join the end of the hooks in use, never the cupboard.
    progress.shelf.splice(Math.min(progress.shelf.length, usableHooks - 1), 0, cup);
  }
}

/** Swaps two places on the shelf. */
export function swap(progress: Progress, a: number, b: number): void {
  const first = progress.shelf[a];
  const second = progress.shelf[b];
  if (!first || !second) return;
  progress.shelf[a] = second;
  progress.shelf[b] = first;
}

/** Today's train: one morning, the same for everyone on a date, with set glasses. */
export function dailyRide(date: string): Ride {
  const seed = [...date].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7);
  const random = seeded(seed);
  const kinds: GlassKind[] = ['plain', 'cutting', 'two', 'curved', 'plain', 'mug', 'cracked', 'two'];
  const queue = kinds.map((kind) => ({ kind, at: random() })).sort((a, b) => a.at - b.at).map(({ kind }) => kind);
  const day = 12;
  return new Ride({
    mode: 'morning',
    riders: morningRiders(day, [...queue].sort(), ['guard1', 'guard2', 'student1', 'student2', 'strangers1', 'strangers2', 'strangers3'], random),
    queue,
    notes: notesOf(1 + Math.floor(random() * 6)),
    day,
  });
}
