/** Everyone with a picture. `skin` colours the arm that holds the glass, `sleeve` the cloth. */
export const looks = {
  uncle: { skin: 0x8d5a3b, sleeve: 0xfbf3e2 },
  flowers: { skin: 0xb97a50, sleeve: 0x1f9a8c },
  farmer: { skin: 0x7b4d36, sleeve: 0x8fb7d9 },
  curls: { skin: 0x8d5a3b, sleeve: 0xef8d3c },
  turban: { skin: 0xb97a50, sleeve: 0xfff6e6 },
  veil: { skin: 0xd9a06f, sleeve: 0xf4a63c },
  capboy: { skin: 0xb97a50, sleeve: 0xffffff },
  office: { skin: 0xd9a06f, sleeve: 0x5a8fd0 },
  captain: { skin: 0xf0c49b, sleeve: 0xffffff },
  scarf: { skin: 0xd9a06f, sleeve: 0xf3e3c4 },
  ginger: { skin: 0xf0c49b, sleeve: 0xe0b040 },
  afro: { skin: 0x7b4d36, sleeve: 0x34466e },
  fringe: { skin: 0xf0c49b, sleeve: 0xf29bb2 },
  bucket: { skin: 0xf0c49b, sleeve: 0xe9dcc3 },
  student: { skin: 0xb97a50, sleeve: 0x7b5cc4 },
  doctor: { skin: 0xb97a50, sleeve: 0xffffff },
  grandmother: { skin: 0xd9a06f, sleeve: 0xb8478a },
  hurried: { skin: 0xd9a06f, sleeve: 0x4a5570 },
  guard: { skin: 0x8d5a3b, sleeve: 0x2f4a7a },
  monkey: { skin: 0xa8703c, sleeve: 0xa8703c },
} as const;
export type Look = keyof typeof looks;

export const regulars: readonly Look[] = [
  'uncle', 'flowers', 'farmer', 'curls', 'turban', 'veil', 'capboy',
  'office', 'captain', 'scarf', 'ginger', 'afro', 'fringe', 'bucket',
];

/** What a person does, beyond wanting tea. */
export type Role = 'regular' | 'grandmother' | 'hurried' | 'sleeper' | 'guard' | 'monkey';

/** First day each role appears, and the chance that a window holds one. The guard and monkey come once a day at most. */
export const roles: Record<Exclude<Role, 'regular'>, { fromDay: number; chance: number }> = {
  grandmother: { fromDay: 2, chance: 0.12 },
  hurried: { fromDay: 4, chance: 0.1 },
  sleeper: { fromDay: 4, chance: 0.12 },
  guard: { fromDay: 6, chance: 0.6 },
  monkey: { fromDay: 6, chance: 0.4 },
};

/** Lives seen in glances. Each step waits for the one before, then rides every day until served. */
export const lives = [
  { id: 'student1', day: 2, looks: ['student'], after: null },
  { id: 'guard1', day: 5, looks: ['guard'], after: null },
  { id: 'strangers1', day: 7, looks: ['fringe', 'capboy'], after: null },
  { id: 'strangers2', day: 14, looks: ['fringe', 'capboy'], after: 'strangers1' },
  { id: 'student2', day: 18, looks: ['doctor'], after: 'student1' },
  { id: 'strangers3', day: 21, looks: ['fringe', 'capboy'], after: 'strangers2' },
  { id: 'guard2', day: 24, looks: ['guard'], after: 'guard1' },
] as const satisfies readonly { id: string; day: number; looks: readonly Look[]; after: string | null }[];
export type LifeId = (typeof lives)[number]['id'];
