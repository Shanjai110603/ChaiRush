/**
 * Every number behind the thumb. Distances are game units, times are seconds.
 * Open the game with #tune at the end of the address to change the feel while playing.
 */
export const ride = {
  /** Longest step one slow frame may add. */
  maxStep: 0.05,
  carriage: { length: 816, windows: [160, 400, 640] },
  /** Room before the first window, so the player sees it coming. */
  runUp: 900,
  speed: {
    /** Fastest roll on day 1 and from day `fullDay`, before steam. */
    first: 270,
    full: 480,
    fullDay: 20,
    perSteam: 16,
    wind: 50,
    acceleration: 1000,
    /** Share of top speed the train leaves with. */
    start: 0.16,
  },
  brakeTime: 0.17,
  /** The train stands still this long after a glass is served, before it leans into motion. */
  rest: 0.07,
  catch: {
    /** Distance between spout and glass once stopped. */
    clean: 26,
    reach: 66,
    /** Help that pulls the stop towards the glass. Fades from day 1 to day `helpUntil`. */
    helpFirst: 44,
    help: 18,
    /** Pressed too soon, the train rolls on this far to reach the glass. A rough catch at best. */
    early: 170,
    /** Pressed too late, it eases back from this far past. Also a rough catch at best. */
    late: 115,
    helpUntil: 8,
  },
  pour: {
    /** Multiplies how fast every glass fills. Each glass has its own rate in glasses.ts. */
    speed: 1,
    perfectFirst: 0.065,
    perfect: 0.045,
    good: 0.14,
    /** Extra room above the line, for the moment a thumb takes to lift. */
    late: 0.012,
    /** A pour stopped short may go on if the thumb returns this soon. */
    linger: 0.75,
    lingerHurried: 0.4,
  },
  /** Raising the tray in the evening. */
  tray: { rate: 1.15, line: 0.72, perfect: 0.07, good: 0.2 },
  steam: { golden: 7, goldenRiders: 4 },
  guard: { riders: 4, slower: 0.65 },
};
