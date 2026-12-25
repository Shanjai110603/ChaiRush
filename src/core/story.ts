import { dailyGift, PAGE_COUNT, pageTrains } from '../config/story';
import type { Progress } from './progress';

/** True while a page that should be home by this train is still out there. */
export function travellerDue(train: number, pages: number): boolean {
  return pages < PAGE_COUNT && pages < pageTrains.filter((from) => train >= from).length;
}

/** The daily visitor comes once a calendar day, after the first train. `today` is any text unique to the day. */
export function giftWaiting(progress: Progress, today: string): boolean {
  return progress.train > 1 && progress.lastGift !== today;
}

export function takeGift(progress: Progress, today: string): number {
  if (!giftWaiting(progress, today)) return 0;
  progress.lastGift = today;
  progress.coins += dailyGift;
  return dailyGift;
}
