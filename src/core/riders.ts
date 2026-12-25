import type { GlassKind } from '../config/glasses';
import { wantsFrom } from '../config/journey';
import { lives, regulars, roles, type LifeId, type Look, type Role } from '../config/people';
import { ride } from '../config/ride';
import type { Away } from './progress';
import { pick, shuffled, type Random } from './random';
import type { Rider } from './ride';

type Person = Omit<Rider, 'x'>;

/** Position of a window, counted along the whole train. */
export function windowX(window: number): number {
  const { length, windows } = ride.carriage;
  return Math.floor(window / windows.length) * length + (windows[window % windows.length] ?? 0);
}

/** Lives that should be on board today. */
export function livesDue(day: number, moments: readonly LifeId[]): (typeof lives)[number][] {
  return lives.filter(
    ({ id, day: from, after }) => day >= from && !moments.includes(id) && (after === null || moments.includes(after)),
  );
}

/** People come in small groups, with empty windows between so the train can run. */
function seat(groups: readonly Person[][], random: Random, day: number): Rider[] {
  const riders: Rider[] = [];
  let window = 0;
  for (const group of groups) {
    for (const person of group) riders.push({ ...person, x: windowX(window++) });
    window += day === 1 ? 1 : 1 + Math.floor(random() * 2);
  }
  return riders;
}

function inGroups(people: readonly Person[], random: Random, day: number): Person[][] {
  const groups: Person[][] = [];
  const rest = [...people];
  while (rest.length > 0) groups.push(rest.splice(0, day === 1 ? 1 : 2 + Math.floor(random() * 3)));
  return groups;
}

/** The morning train: enough people who love the glasses on the shelf, some who love others, and a few surprises. */
export function morningRiders(day: number, shelf: readonly GlassKind[], moments: readonly LifeId[], random: Random): Rider[] {
  const showWants = day >= wantsFrom;
  const wanted = shuffled(shelf, random);
  const extras = day === 1 ? 1 : Math.ceil(shelf.length * 0.35);
  const kinds = [...wanted, ...Array.from({ length: extras }, () => pick(shelf.length > 0 ? shelf : (['plain'] as const), random))];
  let looks: Look[] = [];
  const nextLook = (): Look => {
    if (looks.length === 0) looks = shuffled(regulars, random);
    return looks.pop() ?? 'uncle';
  };
  const appears = (role: Exclude<Role, 'regular'>) => day >= roles[role].fromDay && random() < roles[role].chance;

  const people: Person[] = kinds.map((kind) => {
    const wants = showWants ? kind : null;
    if (appears('grandmother')) return { look: 'grandmother', role: 'grandmother', wants };
    if (appears('hurried')) return { look: 'hurried', role: 'hurried', wants };
    return { look: nextLook(), role: 'regular', wants };
  });
  const insert = (person: Person, from = 1) => people.splice(from + Math.floor(random() * Math.max(1, people.length - from)), 0, person);
  for (let i = 0; i < kinds.length; i++) if (appears('sleeper')) insert({ look: nextLook(), role: 'sleeper', wants: null });
  if (appears('monkey')) insert({ look: 'monkey', role: 'monkey', wants: null }, 2);

  let guardAboard = false;
  for (const life of livesDue(day, moments)) {
    const together = life.id !== 'strangers1';
    const place = 1 + Math.floor(random() * Math.max(1, Math.min(people.length - 1, shelf.length - life.looks.length)));
    life.looks.forEach((look, i) => {
      if (look === 'guard') guardAboard = true;
      const role: Role = look === 'guard' ? 'guard' : 'regular';
      people.splice(together ? place + i : place + i * 3, 0, { look, role, wants: null, life: life.id });
    });
  }
  if (!guardAboard && moments.includes('guard1') && !moments.includes('guard2') && appears('guard')) {
    insert({ look: 'guard', role: 'guard', wants: null });
  }
  return seat(inGroups(people, random, day), random, day);
}

/** The evening train: this morning's people in reverse, holding what they owe. */
export function eveningRiders(due: readonly { away: Away; index: number }[], full: (index: number) => boolean, random: Random, day: number): Rider[] {
  const people: Person[] = [...due].reverse().map(({ away, index }) => ({
    look: away.look,
    role: away.look === 'monkey' ? 'monkey' : 'regular',
    wants: null,
    returning: { index, kind: away.glass.kind, full: full(index) },
  }));
  return seat(inGroups(people, random, day), random, day);
}
