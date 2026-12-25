export type GlassSize = 'small' | 'medium' | 'tall';
export type PassengerType = 'regular' | 'student' | 'grandmother' | 'hurried' | 'traveller';

/** `height` is in game units. `rate` scales how fast the level rises. */
export const glassSizes: Record<GlassSize, { height: number; rate: number }> = {
  small: { height: 165, rate: 1.1 },
  medium: { height: 215, rate: 1 },
  tall: { height: 260, rate: 0.9 },
};

export interface PassengerKind {
  glass: GlassSize;
  /** Seconds before they give up. Stops while their tea is being poured. */
  patience: number;
  /** Multiplies base pay and tip. */
  pay: number;
  /** Multiplies the tip again. */
  tip: number;
  /** How often they appear, relative to the others. The Traveller has a schedule instead, in story.ts. */
  weight: number;
  /** First train they ride, so new faces turn up a few at a time. */
  fromTrain: number;
}

export const passengerKinds: Record<PassengerType, PassengerKind> = {
  regular: { glass: 'medium', patience: 8, pay: 1, tip: 1, weight: 50, fromTrain: 1 },
  grandmother: { glass: 'small', patience: 12, pay: 1, tip: 1.3, weight: 18, fromTrain: 1 },
  student: { glass: 'tall', patience: 8, pay: 1.2, tip: 1, weight: 20, fromTrain: 2 },
  hurried: { glass: 'medium', patience: 4.5, pay: 1.8, tip: 1, weight: 14, fromTrain: 3 },
  traveller: { glass: 'medium', patience: 12, pay: 1, tip: 1, weight: 0, fromTrain: 2 },
};

/** Pictures for regulars. Each station lists its own in stations.ts. */
export type RegularLook =
  | 'uncle'
  | 'flowers'
  | 'farmer'
  | 'curls'
  | 'turban'
  | 'veil'
  | 'capboy'
  | 'office'
  | 'captain'
  | 'scarf'
  | 'ginger'
  | 'afro'
  | 'fringe'
  | 'bucket';
