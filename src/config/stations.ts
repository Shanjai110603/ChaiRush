import type { RegularLook } from './passengers';

export type StationId = 'nilavur' | 'jaipur' | 'mumbai' | 'istanbul' | 'london' | 'tokyo';
export type SpecialId = 'wedding' | 'night' | 'monsoon';

export interface Drink {
  /** Multiplies how fast it pours. The control never changes. */
  pourSpeed: number;
  colour: number;
  light: number;
  foam: number;
}

export interface Station {
  id: StationId;
  /** First train that stops here. */
  fromTrain: number;
  drink: Drink;
  looks: readonly RegularLook[];
  /** Sky from top to horizon. */
  sky: readonly [number, number];
  platform: number;
  counter: number;
  cloth: readonly [number, number];
  drizzle?: boolean;
}

export const stations: readonly Station[] = [
  {
    id: 'nilavur',
    fromTrain: 1,
    drink: { pourSpeed: 1, colour: 0xb8692e, light: 0xd08a4a, foam: 0xf0d3a4 },
    looks: ['uncle', 'flowers', 'farmer', 'curls'],
    sky: [0x9fd0e6, 0xffd9b0],
    platform: 0xd9b98a,
    counter: 0xb9743e,
    cloth: [0xd6503f, 0xfff3dc],
  },
  {
    id: 'jaipur',
    fromTrain: 6,
    drink: { pourSpeed: 1, colour: 0xa8502a, light: 0xcf7a3f, foam: 0xf3cf9a },
    looks: ['turban', 'veil', 'uncle', 'flowers'],
    sky: [0xffc58f, 0xffe9d2],
    platform: 0xe0a88a,
    counter: 0xa8604a,
    cloth: [0xe8518d, 0xffe2a8],
  },
  {
    id: 'mumbai',
    fromTrain: 13,
    drink: { pourSpeed: 1.15, colour: 0x9c5526, light: 0xc27c40, foam: 0xeac592 },
    looks: ['capboy', 'office', 'curls', 'flowers', 'uncle'],
    sky: [0x8fd0e8, 0xe6f6f6],
    platform: 0xb9c0c4,
    counter: 0x9a6a48,
    cloth: [0x3f7fa1, 0xfff3dc],
  },
  {
    id: 'istanbul',
    fromTrain: 21,
    drink: { pourSpeed: 1.05, colour: 0xd9782a, light: 0xf2a24a, foam: 0xffdca0 },
    looks: ['captain', 'scarf', 'office', 'fringe'],
    sky: [0x7a6aa8, 0xf5a58c],
    platform: 0xb890a0,
    counter: 0x8c5a4a,
    cloth: [0x2f8f8a, 0xfff0d8],
  },
  {
    id: 'london',
    fromTrain: 29,
    drink: { pourSpeed: 0.85, colour: 0xc99560, light: 0xdfb485, foam: 0xf7e6cc },
    looks: ['ginger', 'afro', 'captain', 'office'],
    sky: [0x9fb0c0, 0xdde3e8],
    platform: 0x9aa3a8,
    counter: 0x7a5a44,
    cloth: [0x2f5f8a, 0xf3ead6],
    drizzle: true,
  },
  {
    id: 'tokyo',
    fromTrain: 37,
    drink: { pourSpeed: 1, colour: 0x7fa845, light: 0xa8c96a, foam: 0xdcecb0 },
    looks: ['fringe', 'bucket', 'capboy', 'office'],
    sky: [0x1d2350, 0x5a4f8c],
    platform: 0x6a6f9a,
    counter: 0x6a4a50,
    cloth: [0xc4473a, 0xfff3dc],
  },
];

/** Every fifth train is special, taking turns. */
export const specialEvery = 5;
export const specials: readonly { id: SpecialId; tips: number; pay: number; patience: number }[] = [
  { id: 'wedding', tips: 2, pay: 1, patience: 1 },
  { id: 'night', tips: 1, pay: 1, patience: 1 },
  { id: 'monsoon', tips: 1, pay: 1.4, patience: 0.75 },
];
