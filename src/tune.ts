import { ride } from './config/ride';

/**
 * A panel for tuning the feel while playing. Opened with #tune at the end of the address,
 * so players never see it. "Copy" gives the numbers to paste into config/ride.ts.
 */
interface Dial {
  name: string;
  min: number;
  max: number;
  step: number;
  get: () => number;
  set: (value: number) => void;
}

const dial = <T extends object>(name: string, from: T, key: keyof T, min: number, max: number, step: number): Dial => ({
  name,
  min,
  max,
  step,
  get: () => from[key] as number,
  set: (value) => {
    from[key] = value as T[keyof T];
  },
});

const dials: readonly Dial[] = [
  dial('Brake time', ride, 'brakeTime', 0.06, 0.4, 0.01),
  dial('Speed, first day', ride.speed, 'first', 120, 600, 10),
  dial('Speed, later days', ride.speed, 'full', 200, 900, 10),
  dial('Pick-up', ride.speed, 'acceleration', 200, 2500, 50),
  dial('Pause after serving', ride, 'rest', 0, 0.3, 0.01),
  dial('Help with catching', ride.catch, 'help', 0, 60, 2),
  dial('Clean catch', ride.catch, 'clean', 8, 60, 2),
  dial('Pour speed', ride.pour, 'speed', 0.5, 2, 0.05),
  dial('Perfect zone', ride.pour, 'perfect', 0.02, 0.1, 0.005),
  dial('Room for a late thumb', ride.pour, 'late', 0, 0.05, 0.002),
  dial('Tray speed', ride.tray, 'rate', 0.5, 2.5, 0.05),
];

const KEY = 'chai-rush-tune';

function read(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function write(values: Record<string, number>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(values));
  } catch {
    // Only the panel forgets.
  }
}

export function openTuning(): void {
  const usual = dials.map((d) => d.get());
  const kept = read();
  const box = document.createElement('details');
  box.id = 'tune';
  box.style.cssText =
    'box-sizing:border-box;position:fixed;left:8px;bottom:8px;width:min(330px,calc(100vw - 16px));max-height:70vh;overflow:auto;background:#fff3dc;color:#3b2430;border:3px solid #3b2430;border-radius:14px;padding:10px;font:600 14px system-ui;z-index:9';
  const title = document.createElement('summary');
  title.textContent = 'Tune the feel';
  title.style.cssText = 'padding:8px;cursor:pointer';
  box.append(title);
  const rows = dials.map((d) => {
    const row = document.createElement('label');
    row.style.cssText = 'display:block;margin:8px 4px';
    const text = document.createElement('span');
    const slider = document.createElement('input');
    Object.assign(slider, { type: 'range', min: String(d.min), max: String(d.max), step: String(d.step) });
    slider.style.cssText = 'display:block;width:100%;height:30px';
    const show = () => {
      slider.value = String(d.get());
      text.textContent = `${d.name}: ${Number(d.get().toFixed(3))}`;
    };
    const stored = kept[d.name];
    if (typeof stored === 'number') d.set(stored);
    slider.addEventListener('input', () => {
      d.set(Number(slider.value));
      show();
      write(Object.fromEntries(dials.map((each) => [each.name, each.get()])));
    });
    show();
    row.append(text, slider);
    box.append(row);
    return show;
  });
  const button = (name: string, act: () => void) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.style.cssText = 'min-height:44px;margin:4px;padding:0 16px;font:inherit';
    b.addEventListener('click', act);
    box.append(b);
    return b;
  };
  const copy = button('Copy numbers', () => {
    const text = dials.map((d) => `${d.name}: ${Number(d.get().toFixed(3))}`).join('\n');
    navigator.clipboard.writeText(text).then(
      () => (copy.textContent = 'Copied'),
      () => (copy.textContent = 'Could not copy'),
    );
  });
  button('Reset', () => {
    dials.forEach((d, i) => d.set(usual[i] ?? d.get()));
    rows.forEach((show) => show());
    write({});
  });
  // The game listens on the whole window, so touches on the panel must stop here.
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'keydown']) box.addEventListener(type, (event) => event.stopPropagation());
  // Give the space bar back to the game after every touch.
  for (const type of ['click', 'change']) box.addEventListener(type, () => (document.activeElement as HTMLElement | null)?.blur());
  document.body.append(box);
}
