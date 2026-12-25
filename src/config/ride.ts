/** Every number behind the thumb. Distances are game units, times are seconds. */
export const ride = {
  /** Longest step one slow frame may add. */
  maxStep: 0.05,
  carriage: { length: 816, windows: [160, 400, 640] },
  /** Room before the first window, so the player sees it coming. */
  runUp: 900,
  speed: {
    /** Fastest roll on day 1 and from day `fullDay`, before steam. */
    first: 230,
    full: 400,
    fullDay: 20,
    perSteam: 16,
    wind: 50,
    acceleration: 560,
  },
  brakeTime: 0.2,
  catch: {
    /** Distance between spout and glass once stopped. */
    clean: 26,
    reach: 66,
    /** Help that pulls the stop towards the glass. Fades from day 1 to day `helpUntil`. */
    helpFirst: 44,
    help: 16,
    helpUntil: 8,
  },
  pour: {
    perfectFirst: 0.065,
    perfect: 0.045,
    good: 0.14,
    /** A pour stopped short may go on if the thumb returns this soon. */
    linger: 0.75,
    lingerHurried: 0.4,
  },
  /** Raising the tray in the evening. */
  tray: { rate: 0.95, line: 0.72, perfect: 0.07, good: 0.2 },
  steam: { golden: 7, goldenRiders: 4 },
  guard: { riders: 4, slower: 0.65 },
} as const;
