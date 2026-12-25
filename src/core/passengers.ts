import { passengerKinds, type PassengerType } from '../config/passengers';

export interface Passenger {
  readonly type: PassengerType;
  /** Picks the picture: from 0 up to 1. Rules ignore it. */
  readonly look: number;
  /** Seconds they will wait in all. */
  readonly patience: number;
  patienceLeft: number;
}

export function newPassenger(type: PassengerType, random: () => number, patienceScale = 1): Passenger {
  const patience = passengerKinds[type].patience * patienceScale;
  return { type, look: random(), patience, patienceLeft: patience };
}

/** Picks who comes next by weight. */
export function pickType(train: number, random: () => number): PassengerType {
  const types = (Object.keys(passengerKinds) as PassengerType[]).filter(
    (type) => train >= passengerKinds[type].fromTrain && passengerKinds[type].weight > 0,
  );
  let roll = random() * types.reduce((sum, type) => sum + passengerKinds[type].weight, 0);
  for (const type of types) {
    roll -= passengerKinds[type].weight;
    if (roll < 0) return type;
  }
  return 'regular';
}
