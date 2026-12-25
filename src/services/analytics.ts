import type { UpgradeId } from '../config/upgrades';

/** Everything the game reports. No names, no free text, nothing that identifies a person. */
interface Events {
  game_start: { player: 'new' | 'returning' };
  tutorial_done: { seconds: number };
  train_complete: { train: number; served: number; perfects: number };
  upgrade_bought: { upgrade: UpgradeId; level: number };
  page_found: { page: number };
}

declare global {
  interface Window {
    /** Google Analytics, only when the host page loads it. See docs/RELEASE.md. */
    gtag?: (command: 'event', name: string, data: Record<string, unknown>) => void;
  }
}

/** Does nothing unless the page the game sits on has analytics. */
export function track<Name extends keyof Events>(name: Name, data: Events[Name]): void {
  try {
    window.gtag?.('event', name, data);
  } catch {
    // Reporting must never stop play.
  }
}
