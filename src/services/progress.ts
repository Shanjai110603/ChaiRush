import type { Progress } from '../core/progress';
import { parseSave, serialise } from '../core/save';

const KEY = 'chai-rush';

function load(): Progress {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    // Storage is blocked. The game still plays, it just starts fresh each visit.
    return parseSave(null);
  }
}

export const progress = load();

/** Call after every change worth keeping. */
export function save(): void {
  try {
    localStorage.setItem(KEY, serialise(progress));
  } catch {
    // Full or blocked storage must never stop play.
  }
}
