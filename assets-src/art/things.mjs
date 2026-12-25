import { circle, INK, line, move, oval, OUTLINE, path, rect, shade, shine, svg, times } from './style.mjs';

export const kettle = (metal, dark) =>
  line('M34,-74 C30,-124 112,-124 108,-74', 14) + line('M34,-74 C30,-124 112,-124 108,-74', 5, '#8a4f2a') +
  path('M40,-46 C18,-34 14,-14 -10,-7 L-4,7 C24,4 44,0 56,-12 Z', dark) +
  path('M26,-38 C26,-72 50,-78 71,-78 C92,-78 118,-72 118,-38 C118,-10 100,4 71,4 C42,4 26,-10 26,-38 Z', metal) +
  shade('M118,-38 C118,-10 100,4 71,4 C92,-6 104,-30 98,-72 C112,-66 118,-54 118,-38 Z') +
  shine('M38,-44 C38,-62 50,-68 60,-69 C50,-60 48,-44 50,-30 C42,-30 38,-36 38,-44 Z', 0.6) +
  oval(71, -78, 28, 8, dark) + circle(71, -90, 8, dark);

export const cup = (tea = '#b8692e') =>
  path('M-22,-52 L-16,0 L16,0 L22,-52 Z', '#ffffff', OUTLINE) + path('M-19,-36 L-15,-4 L15,-4 L19,-36 Z', tea, '') + path('M-19,-37 L19,-37 L18,-31 L-18,-31 Z', '#f0d3a4', '') +
  path('M-22,-52 L-16,0 L16,0 L22,-52 Z', 'none');

const steam = (x, y) => line(`M${x},${y} q-9,-12 0,-24 q9,-12 0,-24`, 5, '#ffffff');
export const flower = (x, y, r = 11, colour = '#ff9d2e') => circle(x, y, r, colour, `stroke="${INK}" stroke-width="3"`) + circle(x, y, r * 0.45, '#ffd35c', '');
const bulb = (x, y, colour) => circle(x, y, 26, colour, 'opacity=".28"') + circle(x, y + 2, 10, colour, `stroke="${INK}" stroke-width="3"`);
export const lantern = (x, y, colour = '#ff6b4a', s = 1) =>
  move(x, y, line('M0,-34 L0,-22', 4) + oval(0, 6, 46, 48, '#ffd35c', 'opacity=".25"') + oval(0, 6, 24, 28, colour) + line('M0,-20 L0,32', 3, '#ffd99a') + rect(-12, -27, 24, 9, 3, INK, '') + rect(-12, 30, 24, 8, 3, INK, ''), s);
export const pot = (x, y) =>
  move(x, y, times(5, (i) => line(`M0,-34 Q${-30 + i * 15},-60 ${-34 + i * 17},${-72 - (i % 2) * 14}`, 6, '#4f9b57')) + times(5, (i) => flower(-34 + i * 17, -76 - (i % 2) * 14, 12, ['#ff6f91', '#ffb03a', '#ffffff'][i % 3])) + path('M-32,-38 L32,-38 L24,0 L-24,0 Z', '#c8643c') + rect(-37, -48, 74, 14, 5, '#dc7a4e'));

const BULBS = ['#ffd35c', '#ff8f6b', '#8fe0c0'];
const string = (width, drops, sag) => {
  const step = width / drops;
  return (
    line(`M0,8 ${times(drops, (i) => `Q${step * (i + 0.5)},${sag * 2} ${step * (i + 1)},8 `)}`, 4) +
    times(drops * 3, (i) => {
      const at = ((i % 3) + 1) / 4;
      return bulb(step * (Math.floor(i / 3) + at), 8 + sag * 4 * at * (1 - at) + 8, BULBS[i % 3]);
    })
  );
};
const garland = (width, drops, sag, gap = 14) => {
  const step = width / drops;
  const n = Math.round(step / gap);
  return times(drops, (d) => times(n, (i) => flower(step * (d + i / n), 14 + sag * 4 * (i / n) * (1 - i / n), 10, i % 2 ? '#ff9d2e' : '#ffc23a'))) + times(drops + 1, (d) => times(3, (i) => flower(step * d, 26 + i * 16, 10, i % 2 ? '#ffc23a' : '#ff7a3a')));
};
export const awning = (width, height, a, b, n) => {
  const step = width / n;
  return times(n, (i) => path(`M${i * step},0 L${(i + 1) * step},0 L${(i + 1) * step},${height - 26} A${step / 2} 26 0 0 1 ${i * step},${height - 26} Z`, i % 2 ? a : b)) + shade(`M0,${height - 40} L${width},${height - 40} L${width},${height - 26} L0,${height - 26} Z`, 0.12);
};

/** The stall from the front, for the title and shop. It grows from a cart to a tea house. */
export function stall(stage) {
  const wood = '#b9743e';
  let s = oval(320, 408, 290, 14, INK, 'opacity=".18"');
  if (stage >= 3) {
    s += path('M40,404 L40,150 L320,40 L600,150 L600,404 Z', '#ffe0a0') + rect(76, 176, 90, 120, 44, '#ffb84d') + rect(474, 176, 90, 120, 44, '#ffb84d') + path('M10,160 L320,24 L630,160 L600,176 L320,58 L40,176 Z', '#c4473a') + circle(320, 110, 26, '#fff3cf') + line('M320,110 L320,94', 4) + line('M320,110 L332,114', 4);
    s += lantern(60, 236, '#ff6b4a') + lantern(580, 236, '#ff6b4a');
  }
  s += rect(150, 150, 16, 140, 4, '#8a5230') + rect(474, 150, 16, 140, 4, '#8a5230') + rect(164, 170, 312, 110, 4, stage >= 3 ? '#8c3f3f' : '#e9cfa2') + rect(190, 226, 260, 10, 3, '#8a5230');
  s += times(6, (i) => move(214 + i * 42, 226, cup(['#b8692e', '#e0a040', '#c9553a'][i % 3]), 0.55));
  s += move(124, 104, awning(392, 74, '#fff3dc', '#d6503f', 8));
  s += rect(110, 280, 420, 26, 8, '#dc9a5a') + rect(130, 304, 380, 74, 6, wood) + times(5, (i) => line(`M${206 + i * 76},308 L${206 + i * 76},374`, 4, '#8a5230')) + shade('M130,304 L510,304 L510,318 L130,318 Z');
  s += move(190, 278, kettle('#cfd6de', '#9aa4b0'), 0.75) + times(3, (i) => move(350 + i * 48, 282, cup(), 0.9)) + steam(350, 226) + steam(398, 226) + steam(446, 226);
  for (const x of [190, 450]) s += circle(x, 380, 30, '#8a5230') + circle(x, 380, 20, '#e9cfa2') + times(4, (i) => line(`M${x},380 L${x + 18 * Math.cos((i * Math.PI) / 2 + 0.4)},${380 + 18 * Math.sin((i * Math.PI) / 2 + 0.4)}`, 4)) + circle(x, 380, 6, INK, '');
  if (stage >= 1) s += move(124, 168, string(392, 4, 18));
  if (stage >= 2) s += move(134, 308, garland(372, 4, 14, 13)) + pot(88, 408) + pot(552, 408);
  return s;
}

const monkey =
  line('M46,10 C96,10 92,-60 74,-74', 10) + line('M46,10 C96,10 92,-60 74,-74', 4, '#a8703c') +
  path('M-46,24 C-56,-30 -34,-60 0,-60 C34,-60 56,-30 46,24 Z', '#a8703c') + oval(0, -8, 26, 32, '#e9c08f') +
  circle(-54, -112, 20, '#a8703c') + circle(54, -112, 20, '#a8703c') + circle(-54, -112, 10, '#e9c08f', '') + circle(54, -112, 10, '#e9c08f', '') +
  path('M-52,-112 C-52,-170 52,-170 52,-112 C52,-72 28,-58 0,-58 C-28,-58 -52,-72 -52,-112 Z', '#a8703c') + path('M0,-134 C10,-150 42,-144 40,-112 C46,-80 22,-64 0,-64 C-22,-64 -46,-80 -40,-112 C-42,-144 -10,-150 0,-134 Z', '#e9c08f', '') +
  circle(-18, -112, 8, INK, '') + circle(18, -112, 8, INK, '') + circle(-20, -115, 2.6, '#fff', '') + circle(16, -115, 2.6, '#fff', '') + line('M-20,-84 Q0,-66 20,-84') + circle(-5, -97, 2.4, INK, '') + circle(5, -97, 2.4, INK, '') +
  circle(-40, -20, 14, '#e9c08f') + circle(-46, -34, 16, '#ffd35c') + circle(-46, -34, 9, '#f2a51f', '') + line('M-8,-160 Q0,-180 10,-162', 5);

// Small things people leave in a glass.
const trinkets = {
  flower: line('M0,42 Q-4,14 0,0', 6, '#4f9b57') + times(6, (i) => oval(17 * Math.cos(i * 1.047), -8 + 17 * Math.sin(i * 1.047), 12, 12, '#ff6f91')) + circle(0, -8, 10, '#ffd35c'),
  ticket: path('M-42,-22 L42,-22 L42,-8 A8 8 0 0 0 42,8 L42,22 L-42,22 L-42,8 A8 8 0 0 0 -42,-8 Z', '#ffe2a8') + line('M14,-22 L14,22', 3) + line('M-28,-6 L2,-6', 5, '#d6503f') + line('M-28,8 L-6,8', 5, '#d6503f'),
  feather: path('M-30,40 C-36,0 -10,-40 34,-42 C36,0 10,30 -18,30 Z', '#5a9fd0') + line('M-32,42 C-14,10 6,-14 24,-32', 4),
  shell: path('M0,34 C-46,22 -46,-34 0,-36 C46,-34 46,22 0,34 Z', '#f7b7a3') + times(3, (i) => line(`M0,30 L${-22 + i * 22},-26`, 4)),
  button: circle(0, 0, 34, '#3f9d8c') + circle(0, 0, 23, '#58b8a6', '') + circle(-8, -8, 4, INK, '') + circle(8, -8, 4, INK, '') + circle(-8, 8, 4, INK, '') + circle(8, 8, 4, INK, ''),
  marble: circle(0, 0, 32, '#8fd0e8') + path('M-20,14 C-10,-24 16,-20 20,-10 C8,-6 4,20 -20,14 Z', '#d6503f', '') + shine('M-18,-14 C-12,-24 0,-26 6,-22 C-4,-18 -10,-12 -12,-4 Z', 0.8),
  leaf: path('M-28,34 C-44,-16 0,-44 36,-36 C40,4 10,38 -28,34 Z', '#e0802f') + line('M-34,42 C-14,14 6,-8 26,-26', 4),
  key: circle(-20, -14, 18, '#ffc23a') + circle(-20, -14, 7, '#ecd3a8') + path('M-8,-4 L34,30 L28,38 L20,32 L14,38 L6,30 L10,24 L-14,6 Z', '#ffc23a'),
  bell: path('M-32,22 C-22,10 -26,-34 0,-36 C26,-34 22,10 32,22 Z', '#ffc23a') + circle(0, 30, 8, '#d6503f') + circle(0, -40, 6, '#ffc23a'),
  kite: path('M0,-44 L30,-6 L0,26 L-30,-6 Z', '#d6503f') + path('M0,-44 L30,-6 L0,-6 Z', '#ffd35c') + line('M0,26 C14,34 -10,38 6,48', 4),
  thread: rect(-24, -38, 48, 14, 5, '#dc9a5a') + rect(-24, 24, 48, 14, 5, '#dc9a5a') + rect(-20, -26, 40, 52, 4, '#7b5cc4') + times(4, (i) => line(`M-18,${-16 + i * 12} L18,${-20 + i * 12}`, 3, '#a68be0')),
  bird: path('M-36,8 C-30,-30 14,-34 20,-8 L38,-14 L26,6 C22,34 -20,38 -36,8 Z', '#8fc0a0') + path('M-20,4 C-12,-12 6,-10 8,4 C0,18 -14,16 -20,4 Z', '#5a9f78') + circle(14, -10, 4, INK, ''),
  whistle: circle(-12, 8, 26, '#cfd6de') + path('M-12,-18 L38,-18 L38,0 L10,2 Z', '#cfd6de') + circle(-12, 8, 9, INK, ''),
  star: path('M0,-40 L11,-13 L40,-12 L17,6 L25,34 L0,18 L-25,34 L-17,6 L-40,-12 L-11,-13 Z', '#ffd35c'),
  sweet: path('M-20,-8 L-44,-22 L-40,18 L-20,8 Z', '#f29bb2') + path('M20,-8 L44,-22 L40,18 L20,8 Z', '#f29bb2') + circle(0, 0, 24, '#ff6f91') + line('M-14,10 C-6,-10 6,10 14,-10', 5, '#fff'),
  boat: path('M-42,8 L42,8 L24,32 L-24,32 Z', '#fff6e6') + path('M0,8 L0,-36 L30,8 Z', '#ffffff') + path('M0,8 L0,-24 L-24,8 Z', '#d9e6ee'),
};

// The front of the train.
const engine = (body, trim) =>
  svg(-6, -6, 512, 412,
    rect(20, 336, 470, 26, 6, '#4a4550') + [80, 200, 320, 430].map((x) => circle(x, 364, 32, '#5a5560') + circle(x, 364, 15, '#cfd6de')).join('') +
    path('M490,40 L490,344 L10,344 L10,250 C10,150 60,96 150,84 L230,40 Z', body) + rect(12, 300, 478, 16, 0, trim, '') + path('M14,316 L490,316 L490,344 L10,344 Z', INK, 'opacity=".16"') +
    path('M72,196 C82,140 120,112 170,106 L210,106 L210,196 Z', '#ffe9bd') + rect(250, 86, 90, 110, 16, '#ffe9bd') + rect(376, 86, 84, 210, 14, body) + rect(390, 100, 56, 80, 10, '#ffe9bd') +
    path('M226,40 C230,18 260,8 290,8 L470,8 C486,8 494,22 492,42 Z', trim) + circle(40, 246, 18, '#fff3cf') + circle(40, 246, 34, '#ffd35c', 'opacity=".3"') + rect(0, 326, 24, 18, 5, '#4a4550') + shine('M90,180 C98,146 120,126 150,120 L160,120 C130,134 112,156 108,186 Z', 0.4));

const icon = (body) => svg(-50, -50, 100, 100, body);
const icons = {
  spout: move(-36, 26, kettle('#cfd6de', '#9aa4b0'), 0.62) + line('M-42,28 L-42,44', 8, '#b8692e'),
  masala: path('M-40,-4 L40,-4 C38,30 20,42 0,42 C-20,42 -38,30 -40,-4 Z', '#c8643c') + path('M-30,-6 C-20,-26 20,-26 30,-6 Z', '#e0902f') + line('M12,-14 L38,-42', 9) + line('M12,-14 L38,-42', 4, '#e9cfa2') + move(-12, -26, times(6, (i) => oval(9 * Math.cos(i * 1.05), 9 * Math.sin(i * 1.05), 6, 4, '#7a3b1e', '')) + circle(0, 0, 4, '#ffd35c', '')),
  benches: rect(-44, -30, 88, 18, 5, '#dc9a5a') + rect(-44, -4, 88, 14, 5, '#b9743e') + rect(-36, 10, 10, 32, 3, '#8a5230') + rect(26, 10, 10, 32, 3, '#8a5230') + rect(-22, -20, 44, 18, 8, '#d6503f'),
  friend: circle(-6, 0, 36, '#3f9d6b') + path('M-22,-20 L10,-20 L10,8 L-22,8 Z', '#ffffff', '') + rect(-26, 28, 40, 12, 4, '#ffd35c') + path('M20,-38 L46,-28 L24,-14 Z', '#ffd35c') + line('M20,-40 L20,8') + circle(-6, -6, 9, '#3f9d6b', ''),
  gift: rect(-34, -10, 68, 48, 6, '#d6503f') + rect(-40, -24, 80, 20, 5, '#ff7a5c') + rect(-8, -24, 16, 62, 0, '#ffd35c') + path('M0,-24 C-34,-26 -30,-52 0,-28 C30,-52 34,-26 0,-24 Z', '#ffd35c'),
  cup: move(0, 34, cup(), 1.35),
  book: path('M0,-28 C-14,-40 -36,-38 -44,-32 L-44,30 C-34,24 -14,24 0,34 C14,24 34,24 44,30 L44,-32 C36,-38 14,-40 0,-28 Z', '#fff3dc') + line('M0,-28 L0,34') + times(3, (i) => line(`M-34,${-18 + i * 13} L-12,${-16 + i * 13}`, 4, '#c98a4b')) + move(23, 14, cup(), 0.55),
  stall: move(-42, -40, awning(84, 34, '#fff3dc', '#d6503f', 6)) + rect(-36, 12, 72, 26, 4, '#b9743e') + rect(-42, 4, 84, 12, 4, '#dc9a5a') + line('M-34,-14 L-34,4', 6) + line('M34,-14 L34,4', 6) + move(0, 4, cup(), 0.5),
};

export const thingsArt = {
  ...Object.fromEntries(Object.entries(trinkets).map(([name, body]) => [`thing-${name}`, icon(body)])),
  ...Object.fromEntries(Object.entries({ nilavur: ['#3f86b8', '#ffd35c'], jaipur: ['#a8324a', '#ffc23a'], mumbai: ['#f0a830', '#7a4a8c'], istanbul: ['#2f8f8a', '#e8604c'], london: ['#2f5f4a', '#e9c46a'], tokyo: ['#e9eef4', '#f0628a'] }).map(([id, [a, b]]) => [`engine-${id}`, engine(a, b)])),
  kettle: svg(-20, -128, 146, 142, kettle('#cfd6de', '#9aa4b0')),
  'kettle-gold': svg(-20, -128, 146, 142, kettle('#ffd35c', '#f2a51f')),
  monkey: svg(-105, -222, 210, 244, monkey),
  coin: svg(-26, -26, 52, 52, circle(0, 0, 22, '#ffd35c') + circle(0, 0, 14, '#f2a51f', '') + shine('M-14,-6 C-12,-16 0,-18 6,-15 C-2,-13 -8,-8 -9,-1 Z', 0.7)),
  'counter-lights': svg(0, -10, 720, 90, string(720, 6, 20)),
  'counter-flowers': svg(-14, 0, 748, 76, garland(720, 6, 16)),
  'counter-pot': svg(-55, -110, 110, 116, pot(0, 0)),
  'awning': svg(0, -4, 960, 112, awning(960, 104, '#fff3dc', '#d6503f', 16)),
  'lantern': svg(-50, -50, 100, 110, lantern(0, 0)),
  'wedding-garland': svg(-14, 0, 828, 76, garland(800, 5, 16)),
  ...Object.fromEntries([0, 1, 2, 3].map((stage) => [`stall-${stage}`, svg(0, 10, 640, 416, stall(stage))])),
  ...Object.fromEntries(Object.entries(icons).map(([name, body]) => [`icon-${name}`, icon(body)])),
};
