import { circle, INK, line, move, oval, path, rect, shade, shine, svg, times } from './style.mjs';

// Every person shares one frame: the window sill is y = 0 and the head is centred on (0, -112).
const FRAME = [-105, -222, 210, 244];
const frame = (body) => svg(...FRAME, body);

const SHOULDERS = 'M-84,24 C-86,-30 -62,-52 -24,-58 L24,-58 C62,-52 86,-30 84,24 Z';
const CAP = 'M-57,-108 C-66,-190 66,-190 57,-108 C50,-138 28,-150 0,-149 C-28,-150 -50,-138 -57,-108 Z';

const hair = {
  short: { front: (c) => path(CAP, c) },
  parted: { front: (c) => path('M-57,-104 C-68,-194 70,-192 57,-104 C54,-130 40,-146 14,-152 C-6,-134 -40,-132 -57,-104 Z', c) },
  long: {
    back: (c) => path('M-62,-120 C-66,-196 66,-196 62,-120 L70,-40 C40,-26 -40,-26 -70,-40 Z', c),
    front: (c) => path('M-57,-100 C-68,-192 68,-192 57,-100 C50,-132 26,-148 2,-154 C-22,-148 -50,-132 -57,-100 Z', c),
  },
  bob: {
    back: (c) => path('M-64,-120 C-68,-198 68,-198 64,-120 L66,-74 C44,-62 -44,-62 -66,-74 Z', c),
    front: (c) => path('M-57,-112 C-64,-190 64,-190 57,-112 C40,-128 20,-130 0,-130 C-20,-130 -40,-128 -57,-112 Z', c),
  },
  curly: {
    back: (c) => times(9, (i) => circle(-64 + i * 16, -120 - Math.sin((i / 8) * Math.PI) * 52, 25, c)),
    front: (c) => path('M-54,-118 C-56,-178 56,-178 54,-118 C44,-142 24,-140 12,-148 C-4,-136 -36,-144 -54,-118 Z', c, ''),
  },
  afro: { back: (c) => circle(0, -134, 76, c), front: (c) => path('M-52,-122 C-50,-170 50,-170 52,-122 C30,-146 -30,-146 -52,-122 Z', c, '') },
  sides: { front: (c) => path('M-56,-96 C-66,-130 -58,-150 -42,-156 C-48,-134 -48,-112 -50,-96 Z M56,-96 C66,-130 58,-150 42,-156 C48,-134 48,-112 50,-96 Z', c) },
  bun: { back: (c) => circle(0, -180, 27, c), front: (c) => path(CAP, c) },
  none: {},
};

const hats = {
  turban: (c, band) =>
    path('M-66,-122 C-84,-206 84,-214 66,-122 C40,-146 -34,-150 -66,-122 Z', c) +
    line('M-60,-134 C-20,-186 30,-190 60,-168', 4, band) + line('M-50,-138 C0,-166 40,-160 64,-140', 4, band) + circle(8, -168, 9, band),
  headcloth: (c, band) =>
    path('M-60,-122 C-72,-186 72,-190 60,-122 C30,-140 -30,-140 -60,-122 Z', c) + line('M-58,-128 C-30,-146 30,-146 58,-128', 5, band) + path('M56,-140 L86,-150 L78,-118 Z', c),
  veil: (c, band) =>
    path('M-60,-110 C-72,-200 72,-200 60,-110 C48,-146 24,-158 0,-158 C-24,-158 -48,-146 -60,-110 Z', c) + line('M-58,-114 C-46,-148 -24,-158 0,-158 C24,-158 46,-148 58,-114', 6, band),
  cap: (c, band) => path('M-58,-128 C-62,-190 62,-190 58,-128 Z', c) + path('M-10,-132 C30,-138 74,-134 88,-118 C60,-116 20,-118 -10,-122 Z', band),
  beanie: (c, band) => path('M-58,-130 C-66,-204 66,-204 58,-130 Z', c) + rect(-63, -146, 126, 26, 13, band) + circle(0, -190, 14, band),
  bucket: (c, band) => path('M-46,-140 L-36,-184 C-14,-192 14,-192 36,-184 L46,-140 Z', c) + path('M-76,-122 C-56,-152 56,-152 76,-122 C40,-134 -40,-134 -76,-122 Z', band),
  peaked: (c, band) => path('M-62,-140 C-76,-196 76,-196 62,-140 Z', c) + rect(-60, -150, 120, 18, 5, band) + path('M-54,-134 C-30,-118 30,-118 54,-134 Z', '#3b2430') + circle(0, -160, 8, '#ffd35c'),
  traveller: (c, band) => path('M-42,-146 C-46,-200 -14,-196 0,-188 C14,-196 46,-200 42,-146 Z', c) + rect(-44, -160, 88, 15, 4, band) + path('M-92,-136 C-60,-160 60,-160 92,-136 C60,-122 -60,-122 -92,-136 Z', c),
};

const clothes = {
  kurta: (c, d) => line('M0,-56 L0,4', 5) + line('M-22,-57 C-14,-40 14,-40 22,-57', 6, d) + times(3, (i) => circle(9, -30 + i * 14, 3, d, '')),
  sari: (c, d) => path('M-60,-44 C-30,-20 30,0 70,24 L18,24 C-20,14 -56,-4 -80,0 C-78,-24 -72,-36 -60,-44 Z', d) + line('M-78,4 C-50,2 -16,14 10,23', 4, '#ffd35c'),
  collar: (c, d) => path('M-26,-60 L0,-32 L-22,-18 L-40,-52 Z', d) + path('M26,-60 L0,-32 L22,-18 L40,-52 Z', d) + times(2, (i) => circle(0, -14 + i * 18, 3.5, d)),
  stripes: (c, d) => line('M-70,-26 L70,-26', 9, d) + line('M-80,-2 L80,-2', 9, d) + path('M-24,-58 C-14,-38 14,-38 24,-58', 'none'),
  scarf: (c, d) => path('M-40,-62 C-20,-40 20,-40 40,-62 C48,-44 36,-30 0,-28 C-36,-30 -48,-44 -40,-62 Z', d) + path('M10,-34 L36,-32 L34,14 L12,14 Z', d),
  hoodie: (c, d) => path('M-46,-60 C-30,-26 30,-26 46,-60 C56,-34 26,-12 0,-12 C-26,-12 -56,-34 -46,-60 Z', d) + line('M-14,-14 L-14,8', 4, d) + line('M14,-14 L14,8', 4, d),
  waistcoat: (c, d) => path('M-40,-56 L-6,2 L-6,24 L-72,24 C-74,-20 -62,-46 -40,-56 Z', d) + path('M40,-56 L6,2 L6,24 L72,24 C74,-20 62,-46 40,-56 Z', d),
  suit: (c, d) => path('M-24,-58 L0,-6 L24,-58 Z', '#fff') + path('M-7,-50 L7,-50 L10,-14 L0,0 L-10,-14 Z', d) + path('M-24,-60 L-4,4 L-44,-26 Z', c) + path('M24,-60 L4,4 L44,-26 Z', c),
  coat: (c, d) => path('M-24,-58 L0,-14 L24,-58 Z', d) + path('M-24,-60 L-2,4 L-46,-22 Z', c) + path('M24,-60 L2,4 L46,-22 Z', c) + line('M-26,-54 C-34,-10 -6,-8 -10,14', 5, '#4a5570') + circle(-10, 14, 8, '#cfd6de'),
  uniform: (c, d) => line('M0,-54 L0,24', 5) + times(3, (i) => circle(12, -34 + i * 18, 4.5, d)) + path('M-80,-28 L-52,-46 L-44,-32 L-76,-14 Z', d) + path('M80,-28 L52,-46 L44,-32 L76,-14 Z', d),
  apron: (c, d) => path('M-38,-34 L38,-34 L50,24 L-50,24 Z', d) + line('M-38,-34 L-26,-57', 6, d) + line('M38,-34 L26,-57', 6, d),
};

const extras = {
  moustache: (c) => path('M0,-94 C-10,-104 -30,-100 -36,-86 C-22,-84 -8,-84 0,-90 C8,-84 22,-84 36,-86 C30,-100 10,-104 0,-94 Z', c, ''),
  beard: (c) => path('M-55,-110 C-56,-60 -30,-48 0,-46 C30,-48 56,-60 55,-110 C46,-92 30,-96 0,-97 C-30,-96 -46,-92 -55,-110 Z M-18,-86 C-10,-78 10,-78 18,-86 C10,-68 -10,-68 -18,-86 Z', c, 'fill-rule="evenodd"'),
  glasses: () => circle(-22, -116, 18, 'rgba(255,255,255,.3)') + circle(22, -116, 18, 'rgba(255,255,255,.3)') + line('M-4,-118 L4,-118', 5),
  bindi: () => circle(0, -139, 4.5, '#d6333f', ''),
  jasmine: () => times(6, (i) => circle(-60 + i * 9, -130 - Math.sin((i / 6) * 1.7) * 38, 7, '#fff8e8', `stroke="${INK}" stroke-width="2"`)),
  earrings: (c) => circle(-55, -88, 6, c) + circle(55, -88, 6, c),
  headphones: (c) => line('M-58,-116 C-62,-200 62,-200 58,-116', 12) + line('M-58,-116 C-62,-200 62,-200 58,-116', 5, c) + rect(-72, -134, 24, 42, 11, c) + rect(48, -134, 24, 42, 11, c),
  pack: (c) => path('M-58,-50 L-44,-56 L-36,24 L-60,24 Z', c) + path('M58,-50 L44,-56 L36,24 L60,24 Z', c),
  watch: (c, skin) => path('M50,24 L46,-30 C46,-44 74,-44 74,-30 L78,24 Z', skin) + rect(43, -30, 36, 14, 4, INK, '') + circle(61, -23, 17, '#fff') + line('M61,-23 L61,-33', 4) + line('M61,-23 L69,-23', 4),
};

function person({ skin, hairStyle = 'none', hairColour = '#2f2230', top, trim, cut, hat, hatColours, add = [], shawl }) {
  const locks = hair[hairStyle];
  return (
    (shawl ? path('M-68,-120 C-74,-206 74,-206 68,-120 L88,24 L-88,24 Z', shawl) : '') +
    (locks.back?.(hairColour) ?? '') +
    path(SHOULDERS, top) +
    shade('M20,-56 C62,-52 86,-30 84,24 L46,24 C50,-10 42,-40 20,-56 Z') +
    path('M-17,-74 L-20,-52 C-8,-42 8,-42 20,-52 L17,-74 Z', skin) +
    clothes[cut](top, trim) +
    circle(-55, -108, 11, skin) + circle(55, -108, 11, skin) +
    path('M-55,-118 C-55,-180 55,-180 55,-118 C55,-76 30,-54 0,-54 C-30,-54 -55,-76 -55,-118 Z', skin) +
    shade('M55,-118 C55,-76 30,-54 0,-54 C26,-64 42,-92 40,-150 C50,-140 55,-130 55,-118 Z', 0.1) +
    (locks.front?.(hairColour) ?? '') +
    (hat ? hats[hat](...hatColours) : shine('M-36,-160 C-26,-172 -8,-174 2,-170 C-10,-166 -24,-160 -30,-150 Z', 0.22)) +
    line('M-3,-108 C-7,-100 -4,-97 3,-98', 4) +
    add.map(([name, ...colours]) => extras[name](...colours)).join('')
  );
}

const SKIN = { a: '#8d5a3b', b: '#b97a50', c: '#d9a06f', d: '#f0c49b', e: '#7b4d36' };

const cast = {
  // Regulars. Each station picks from these in config/stations.ts.
  uncle: { skin: SKIN.a, hairStyle: 'short', top: '#fbf3e2', trim: '#d6503f', cut: 'kurta', add: [['moustache', '#2f2230']] },
  flowers: { skin: SKIN.b, hairStyle: 'long', top: '#1f9a8c', trim: '#ef8d3c', cut: 'sari', add: [['bindi'], ['jasmine'], ['earrings', '#ffd35c']] },
  farmer: { skin: SKIN.e, hat: 'headcloth', hatColours: ['#f4c443', '#d6503f'], top: '#8fb7d9', trim: '#fff', cut: 'kurta', add: [['beard', '#eee6dc']] },
  curls: { skin: SKIN.a, hairStyle: 'curly', top: '#ef8d3c', trim: '#7b3f98', cut: 'scarf' },
  turban: { skin: SKIN.b, hat: 'turban', hatColours: ['#e8518d', '#ffd35c'], top: '#fff6e6', trim: '#e8518d', cut: 'waistcoat', add: [['moustache', '#4a3a3a']] },
  veil: { skin: SKIN.c, shawl: '#d6333f', hat: 'veil', hatColours: ['#d6333f', '#ffd35c'], top: '#f4a63c', trim: '#d6333f', cut: 'sari', add: [['bindi'], ['earrings', '#ffd35c']] },
  capboy: { skin: SKIN.b, hairStyle: 'short', hat: 'cap', hatColours: ['#3f7fc1', '#ffd35c'], top: '#fff', trim: '#d6503f', cut: 'stripes' },
  office: { skin: SKIN.c, hairStyle: 'bob', top: '#5a8fd0', trim: '#fff', cut: 'collar', add: [['glasses']] },
  captain: { skin: SKIN.d, hairStyle: 'sides', hairColour: '#8a8078', top: '#fff', trim: '#8c3f3f', cut: 'waistcoat', add: [['beard', '#8a8078']] },
  scarf: { skin: SKIN.c, shawl: '#4f9b6e', hat: 'veil', hatColours: ['#4f9b6e', '#cfe8c0'], top: '#f3e3c4', trim: '#4f9b6e', cut: 'scarf' },
  ginger: { skin: SKIN.d, hairStyle: 'long', hairColour: '#c9552b', hat: 'beanie', hatColours: ['#3c6e71', '#f3e3c4'], top: '#e0b040', trim: '#3c6e71', cut: 'scarf' },
  afro: { skin: SKIN.e, hairStyle: 'afro', top: '#34466e', trim: '#fff', cut: 'collar', add: [['glasses']] },
  fringe: { skin: SKIN.d, hairStyle: 'bob', hairColour: '#262033', top: '#f29bb2', trim: '#fff', cut: 'collar', add: [['earrings', '#fff']] },
  bucket: { skin: SKIN.d, hairStyle: 'sides', hairColour: '#d9d4d0', hat: 'bucket', hatColours: ['#6f8f5f', '#88a877'], top: '#e9dcc3', trim: '#6f8f5f', cut: 'waistcoat', add: [['glasses']] },
  // The others.
  // The student grows up to be the doctor.
  student: { skin: SKIN.b, hairStyle: 'parted', top: '#7b5cc4', trim: '#a68be0', cut: 'hoodie', add: [['pack', '#3f7fc1'], ['headphones', '#ffd35c']] },
  grandmother: { skin: SKIN.c, hairStyle: 'bun', hairColour: '#ece6e2', top: '#b8478a', trim: '#f1a7c8', cut: 'sari', add: [['glasses'], ['bindi'], ['earrings', '#ffd35c']] },
  hurried: { skin: SKIN.c, hairStyle: 'parted', hairColour: '#4a2f28', top: '#4a5570', trim: '#d6503f', cut: 'suit', add: [['watch', null, SKIN.c]] },
  traveller: { skin: SKIN.b, hairStyle: 'long', hairColour: '#4a2f28', hat: 'traveller', hatColours: ['#a8703c', '#ffd35c'], top: '#4f8f86', trim: '#f4a63c', cut: 'scarf', add: [['pack', '#8a4f2a']] },
  guard: { skin: SKIN.a, hairStyle: 'sides', hairColour: '#8a8078', hat: 'peaked', hatColours: ['#2f4a7a', '#ffd35c'], top: '#2f4a7a', trim: '#ffd35c', cut: 'uniform', add: [['moustache', '#8a8078']] },
  doctor: { skin: SKIN.b, hairStyle: 'parted', top: '#ffffff', trim: '#7b5cc4', cut: 'coat' },
  mother: { skin: SKIN.b, hairStyle: 'long', hairColour: '#4a3a48', top: '#3f7fc1', trim: '#bfe0f2', cut: 'sari', add: [['bindi'], ['earrings', '#ffd35c']] },
  // The stall.
  ravi: { skin: SKIN.a, hairStyle: 'parted', top: '#f4a63c', trim: '#fff6e6', cut: 'apron', add: [['beard', '#2f2230']] },
  meera: { skin: SKIN.b, hairStyle: 'long', top: '#d6503f', trim: '#ffe2a8', cut: 'apron', add: [['bindi'], ['earrings', '#ffd35c'], ['jasmine']] },
  grandfather: { skin: SKIN.b, hairStyle: 'sides', hairColour: '#f1ece8', top: '#fbf3e2', trim: '#c98a4b', cut: 'kurta', add: [['glasses'], ['moustache', '#f1ece8']] },
};

const eyes = (r, y = -116) => circle(-22, y, r, INK, '') + circle(22, y, r, INK, '') + circle(-24, y - r / 3, r / 3.2, '#fff', '') + circle(20, y - r / 3, r / 3.2, '#fff', '');
const brows = (inner, outer) => line(`M-33,${outer} L-12,${inner}`, 5) + line(`M33,${outer} L12,${inner}`, 5);
const cheeks = oval(-37, -96, 9, 6, '#ff6f61', 'opacity=".35"') + oval(37, -96, 9, 6, '#ff6f61', 'opacity=".35"');
const closed = (up) => line(`M-32,-114 Q-22,${up ? -128 : -104} -12,-114`, 5) + line(`M12,-114 Q22,${up ? -128 : -104} 32,-114`, 5);

const faces = {
  waiting: eyes(7) + brows(-136, -134) + line('M-10,-82 Q0,-75 10,-82'),
  asleep: closed(false) + line('M-7,-80 Q0,-84 7,-80'),
  worried: eyes(7) + brows(-141, -132) + line('M-11,-79 Q-4,-85 1,-79 Q6,-74 12,-80'),
  cross: eyes(7, -114) + brows(-128, -140) + line('M-14,-74 Q0,-86 14,-74') + cheeks,
  happy: closed(true) + path('M-22,-90 Q0,-94 22,-90 Q18,-62 0,-62 Q-18,-62 -22,-90 Z', '#8c2f39') + path('M-11,-68 Q0,-76 11,-68 Q0,-61 -11,-68 Z', '#ff8f87', '') + cheeks,
  calm: eyes(7) + brows(-138, -136) + line('M-16,-86 Q0,-70 16,-86') + cheeks,
  meh: eyes(7) + brows(-134, -138) + line('M-13,-78 L13,-84'),
  shocked: eyes(10, -118) + brows(-148, -146) + oval(0, -77, 9, 12, '#8c2f39'),
  sad: eyes(7) + brows(-143, -131) + line('M-12,-75 Q0,-86 12,-75'),
};

export const peopleArt = Object.fromEntries([
  ...Object.entries(cast).map(([name, look]) => [`person-${name}`, frame(person(look))]),
  ...Object.entries(faces).map(([name, body]) => [`face-${name}`, frame(body)]),
]);

/** A person with a face, for pictures. */
export const figure = (name, mood, x, y, scale) => move(x, y, person(cast[name]) + faces[mood], scale);
