import { passengerKinds, REGULAR_LOOKS, type PassengerType } from '../config/passengers';

export interface Passenger {
  readonly type: PassengerType;
  /** Which face to draw. Rules ignore it. */
  readonly look: number;
  /** Seconds they will wait in all. */
  readonly patience: number;
  patienceLeft: number;
}

export function newPassenger(type: PassengerType, random: () => number, patienceScale = 1): Passenger {
  const look = Math.floor(random() * REGULAR_LOOKS);
  const patience = passengerKinds[type].patience * patienceScale;
  return { type, look, patience, patienceLeft: patience };
}

/** Picks who comes next by weight. `seen` counts who has already ridden this train. */
export function pickType(
  train: number,
  seen: ReadonlyMap<PassengerType, number>,
  random: () => number,
): PassengerType {
  const types = (Object.keys(passengerKinds) as PassengerType[]).filter((type) => {
    const kind = passengerKinds[type];
    return train >= kind.fromTrain && (seen.get(type) ?? 0) < kind.maxPerTrain;
  });
  let roll = random() * types.reduce((sum, type) => sum + passengerKinds[type].weight, 0);
  for (const type of types) {
    roll -= passengerKinds[type].weight;
    if (roll < 0) return type;
  }
  return 'regular';
}
