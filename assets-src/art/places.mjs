import { circle, INK, line, move, path, rect, shade, shine, svg, times } from './style.mjs';
import { lantern } from './things.mjs';

// Trains: 800 wide, roof at y = 0, windows from y = 44 to 284, wheels end at y = 396.
const LEFTS = [58, 298, 538];
const WINDOW = 204;
const plain = 'opacity="1"';

const trainBack = ({ body, roof, inside, seat }) =>
  svg(-4, -6, 808, 300,
    path('M6,44 C6,8 30,0 60,0 L740,0 C770,0 794,8 794,44 Z', roof) + shine('M40,14 C60,8 100,8 140,8 L560,8 L560,14 Z', 0.3) + times(3, (i) => rect(150 + i * 230, -4, 60, 12, 5, roof)) +
    rect(4, 34, 792, 270, 10, body) +
    LEFTS.map((x) => rect(x, 44, WINDOW, 244, 20, inside, plain) + rect(x + 14, 214, WINDOW - 28, 80, 18, seat, plain) + shine(`M${x + 24},44 L${x + 84},44 L${x + 20},150 L${x},150 L${x},84 Z`, 0.16)).join(''));

const wheel = (x) => circle(x, 366, 27, '#5a5560') + circle(x, 366, 13, '#cfd6de') + circle(x, 366, 4, INK, '');
const trainFront = ({ body, stripe, trim }) =>
  svg(-4, 34, 808, 366,
    rect(60, 338, 680, 22, 6, '#4a4550') + [110, 190, 360, 440, 610, 690].map(wheel).join('') + rect(-2, 326, 20, 16, 4, '#4a4550') + rect(782, 326, 20, 16, 4, '#4a4550') +
    path('M4,280 L796,280 L796,334 C796,346 788,350 778,350 L22,350 C12,350 4,346 4,334 Z', body) + rect(6, 312, 788, 14, 0, stripe, '') + shade('M6,334 L794,334 L790,348 L10,348 Z') +
    LEFTS.map((x) => rect(x, 44, WINDOW, 244, 20, 'none', `stroke="${INK}" stroke-width="16"`) + rect(x, 44, WINDOW, 244, 20, 'none', `stroke="${trim}" stroke-width="7"`) + rect(x - 10, 278, WINDOW + 20, 18, 7, trim)).join(''));

const liveries = {
  nilavur: { body: '#3f86b8', roof: '#e9e3d5', stripe: '#ffd35c', trim: '#fff6e6', inside: '#ffe9bd', seat: '#c98a4b' },
  jaipur: { body: '#a8324a', roof: '#f3d9b0', stripe: '#ffc23a', trim: '#ffe2a8', inside: '#ffdcb8', seat: '#7b3f98' },
  mumbai: { body: '#f0a830', roof: '#7a4a8c', stripe: '#7a4a8c', trim: '#fff6e6', inside: '#d8eef2', seat: '#3f7fa1' },
  istanbul: { body: '#2f8f8a', roof: '#f3e3c4', stripe: '#e8604c', trim: '#fff0d8', inside: '#f7d3b0', seat: '#a8324a' },
  london: { body: '#2f5f4a', roof: '#c9ccd2', stripe: '#e9c46a', trim: '#f3ead6', inside: '#f3dfb4', seat: '#8c3f3f' },
  tokyo: { body: '#e9eef4', roof: '#4a5a8c', stripe: '#f0628a', trim: '#5b7fd0', inside: '#ffe6a8', seat: '#5b7fd0' },
};

// Scenery: x = 0 is the middle, y = 0 is the rail. The middle 720 can be tall, as it shows above
// the train on phones. The sides stay below 440, since wide screens crop there.
const W = 1300;
const H = 780;
const scene = (body) => svg(-W, -H, W * 2, H, body);
const soft = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-opacity=".55"`;
const hill = (points, fill) => path(`M${-W - 10},10 L${-W - 10},${points[0]} ${points.slice(1).map(([cx, cy, x, y]) => `Q${cx},${cy} ${x},${y}`).join(' ')} L${W + 10},10 Z`, fill, soft);
const cloud = (x, y, s, fill = '#fff', opacity = 0.85) => move(x, y, path('M-70,20 C-100,20 -98,-14 -66,-12 C-60,-46 -14,-50 0,-26 C20,-46 62,-34 58,-6 C92,-8 92,20 64,20 Z', fill, `opacity="${opacity}"`), s);
const palm = (x, y, s) =>
  move(x, y, path('M-9,0 C-6,-70 4,-130 18,-180 L30,-176 C16,-126 10,-66 11,0 Z', '#a8703c', soft) + [[-86, -196], [-70, -246], [-4, -270], [92, -258], [118, -204], [80, -150], [-44, -152]].map(([tx, ty]) => path(`M24,-182 Q${(tx + 24) / 2},${Math.min(ty, -182) - 44} ${tx},${ty} Q${(tx + 24) / 2 + 6},${Math.min(ty, -182) - 8} 24,-182 Z`, '#3f8f5a', soft)).join('') + circle(16, -172, 9, '#7a4a2a', soft) + circle(34, -170, 9, '#7a4a2a', soft), s);
const hut = (x, wall, roof, s = 1) => move(x, 0, rect(-70, -92, 140, 100, 3, wall, soft) + path('M-92,-84 L-52,-142 L52,-142 L92,-84 Z', roof, soft) + rect(-16, -56, 32, 60, 3, '#7a4a2a', soft) + rect(-54, -64, 26, 26, 3, '#ffe0a0', soft) + rect(30, -64, 26, 26, 3, '#ffe0a0', soft), s);
const grid = (x, y, cols, rows, dx, dy, w, h, fill, pick = () => true) => times(cols * rows, (i) => (pick(i) ? rect(x + (i % cols) * dx, y + Math.floor(i / cols) * dy, w, h, 2, fill, '') : ''));
const tower = (x, w, h, fill, lit, step = 26) => rect(x - w / 2, -h, w, h + 8, 3, fill, soft) + grid(x - w / 2 + 11, -h + 16, Math.floor((w - 12) / 20), Math.floor((h - 20) / step), 20, step, 10, 14, lit, (i) => (i * 7 + Math.abs(x)) % 5 !== 0);
const bush = (x, s, fill) => move(x, 4, path('M-60,0 C-70,-30 -40,-44 -26,-32 C-16,-56 22,-54 26,-32 C50,-44 70,-22 58,0 Z', fill, soft), s);

const arch = (x, y, w, h, fill) => path(`M${x - w / 2},${y} L${x - w / 2},${y - h * 0.55} C${x - w / 2},${y - h * 0.85} ${x - w * 0.12},${y - h * 0.86} ${x},${y - h} C${x + w * 0.12},${y - h * 0.86} ${x + w / 2},${y - h * 0.85} ${x + w / 2},${y - h * 0.55} L${x + w / 2},${y} Z`, fill, soft);
const dome = (x, y, r, fill, tip = '#ffd35c') => line(`M${x},${y - r * 1.15} L${x},${y - r * 1.5}`, 5, tip) + path(`M${x - r},${y} C${x - r * 1.12},${y - r * 0.9} ${x - r * 0.3},${y - r} ${x},${y - r * 1.25} C${x + r * 0.3},${y - r} ${x + r * 1.12},${y - r * 0.9} ${x + r},${y} Z`, fill, soft);
const kiosk = (x, y, s, c, d) => move(x, y, rect(-30, -8, 60, 10, 2, c, soft) + times(3, (i) => rect(-26 + i * 21, -46, 8, 40, 2, c, soft)) + rect(-34, -54, 68, 10, 2, c, soft) + dome(0, -54, 30, d), s);
const minaret = (x, h, fill) => rect(x - 9, -h, 18, h + 6, 2, fill, soft) + rect(x - 15, -h * 0.72, 30, 9, 2, fill, soft) + rect(x - 14, -h, 28, 8, 2, fill, soft) + path(`M${x - 11},${-h} L${x},${-h - 64} L${x + 11},${-h} Z`, '#5a6a9a', soft);
const gull = (x, y, s = 1) => line(`M${x - 20 * s},${y} q${10 * s},${-12 * s} ${20 * s},0 q${10 * s},${-12 * s} ${20 * s},0`, 4, '#5a4a5a');

const scenes = {
  nilavur:
    circle(150, -520, 120, '#fff1c2', 'opacity=".45"') + circle(150, -520, 74, '#ffe08a', '') + cloud(-240, -640, 1.1, '#fff', 0.7) + cloud(300, -690, 0.8, '#fff', 0.6) + cloud(-760, -470, 1, '#fff', 0.7) + cloud(820, -500, 1.2, '#fff', 0.7) +
    hill([-330, [-1050, -470, -760, -340], [-520, -560, -220, -500], [60, -640, 330, -470], [560, -350, 800, -370], [1050, -440, 1310, -300]], '#9fb8d0') +
    hill([-220, [-950, -360, -620, -230], [-380, -470, -60, -400], [230, -480, 480, -290], [760, -180, 960, -250], [1150, -330, 1310, -220]], '#7fae9a') +
    hill([-120, [-900, -210, -500, -150], [-100, -330, 260, -280], [600, -120, 860, -130], [1100, -190, 1310, -110]], '#a9c96a') +
    palm(-250, -210, 1.15) + palm(-190, -200, 0.85) + palm(270, -230, 1.05) + palm(-640, -30, 1.15) + palm(-1010, -30, 1) + palm(690, -30, 1.2) + palm(1080, -30, 0.95) +
    hut(-830, '#fff0d6', '#d0694a') + hut(-480, '#f7d9a8', '#c4553f', 0.95) + hut(500, '#fff0d6', '#d0694a') + hut(900, '#f7d9a8', '#c4553f', 1.05) + bush(-700, 1, '#6fa85a') + bush(-360, 0.9, '#6fa85a') + bush(630, 1.1, '#6fa85a') + bush(1040, 1, '#6fa85a'),
  jaipur:
    circle(-190, -650, 64, '#fff1c2', 'opacity=".9"') + cloud(210, -690, 1, '#fff', 0.6) + cloud(-840, -520, 1.1, '#fff', 0.6) + cloud(800, -540, 1, '#fff', 0.6) +
    hill([-240, [-900, -400, -560, -270], [-200, -160, 200, -280], [620, -430, 900, -280], [1100, -200, 1310, -290]], '#e3b48a') +
    rect(-330, -470, 660, 480, 4, '#f2927c', soft) + rect(-215, -590, 430, 126, 4, '#f7a58c', soft) + times(7, (i) => arch(-270 + i * 90, -330, 54, 92, i % 2 ? '#ffd9b8' : '#c9566a')) + times(7, (i) => arch(-270 + i * 90, -200, 54, 92, i % 2 ? '#c9566a' : '#ffd9b8')) + times(4, (i) => arch(-150 + i * 100, -490, 52, 78, '#c9566a')) + rect(-345, -480, 690, 14, 3, '#fff0d6', soft) + rect(-345, -322, 690, 12, 3, '#fff0d6', soft) +
    kiosk(-280, -480, 1.05, '#fff0d6', '#e8705f') + kiosk(280, -480, 1.05, '#fff0d6', '#e8705f') + kiosk(-140, -592, 1, '#fff0d6', '#e8705f') + kiosk(140, -592, 1, '#fff0d6', '#e8705f') + kiosk(0, -592, 1.4, '#fff0d6', '#e8705f') +
    [-1, 1].map((d) => move(d * 760, 0, rect(-300, -210, 600, 220, 4, '#f2a08a', soft) + times(6, (i) => arch(-240 + i * 96, 0, 62, 150, i % 2 ? '#c9566a' : '#a84660')) + rect(-312, -222, 624, 16, 3, '#fff0d6', soft) + kiosk(-240, -222, 1, '#fff0d6', '#e8705f') + kiosk(0, -222, 1.3, '#fff0d6', '#e8705f') + kiosk(240, -222, 1, '#fff0d6', '#e8705f'))).join('') + bush(-1160, 1.2, '#7f9f5a') + bush(1160, 1.2, '#7f9f5a') + bush(-420, 0.9, '#7f9f5a') + bush(420, 0.9, '#7f9f5a'),
  mumbai:
    circle(-170, -620, 62, '#fff6d8', '') + cloud(170, -690, 1.2) + cloud(-820, -510, 1.2) + cloud(900, -530, 1) + gull(60, -640) + gull(110, -610, 0.7) + gull(-600, -440) + gull(640, -430) +
    [[-300, 92, 430], [-205, 74, 520], [-120, 88, 390], [-30, 80, 560], [60, 96, 440], [160, 78, 530], [250, 92, 400], [325, 66, 470]].map(([x, w, h], i) => tower(x, w, h, ['#8fb3c9', '#a9c3d6', '#c8b6d8', '#9cc0c4'][i % 4], '#fff3c8')).join('') +
    [[-1180, 96, 260], [-1070, 84, 330], [-960, 100, 240], [-850, 80, 380], [-740, 96, 280], [-630, 84, 350], [-520, 90, 250], [-420, 84, 320], [430, 90, 330], [530, 84, 250], [630, 96, 370], [740, 84, 270], [850, 100, 340], [960, 84, 240], [1070, 92, 380], [1180, 90, 280]].map(([x, w, h], i) => tower(x, w, h, ['#9cc0c4', '#c8b6d8', '#8fb3c9', '#e0c3a8'][i % 4], '#fff3c8')).join('') +
    rect(-W - 10, -130, W * 2 + 20, 140, 0, '#4fa3b8', soft) + times(44, (i) => line(`M${-1280 + i * 60},${-104 + (i % 3) * 32} q12,-9 24,0`, 4, '#bfe6ea')) +
    [-900, -260, 250, 820].map((x, i) => move(x, -72, path('M-64,0 L64,0 L44,30 L-46,30 Z', i % 2 ? '#d6503f' : '#f0a830', soft) + line('M0,0 L0,-84', 5) + path('M6,-82 L6,-10 L58,-10 Z', '#fff6e6', soft), 1)).join('') + rect(-W - 10, -26, W * 2 + 20, 40, 0, '#e3cfa8', soft),
  istanbul:
    path('M212,-692 A56,56 0 1 0 244,-616 A46,46 0 1 1 212,-692 Z', '#fff3cf', '') + cloud(-210, -680, 1.1, '#ffd9c0', 0.6) + cloud(800, -500, 1.2, '#ffd9c0', 0.6) + cloud(-900, -520, 1, '#ffd9c0', 0.6) + gull(-90, -650) + gull(-40, -620, 0.7) + gull(620, -440) + gull(-560, -430) +
    hill([-190, [-900, -330, -560, -230], [-200, -330, 120, -300], [560, -260, 800, -240], [1100, -310, 1310, -200]], '#9a6f94') +
    minaret(-290, 590, '#f3d9c0') + minaret(290, 590, '#f3d9c0') + rect(-230, -330, 460, 340, 4, '#f0c9ae', soft) + dome(-160, -330, 70, '#6f86b8') + dome(160, -330, 70, '#6f86b8') + rect(-120, -410, 240, 86, 4, '#f5d6bd', soft) + dome(0, -410, 118, '#7f98c9') + times(5, (i) => arch(-180 + i * 90, -190, 50, 100, '#8c5a7a')) + times(5, (i) => arch(-88 + i * 44, -344, 26, 48, '#ffd98a')) +
    [-1, 1].map((d) => move(d * 800, 0, minaret(-150, 340, '#f3d9c0') + rect(-110, -160, 220, 170, 4, '#f0c9ae', soft) + dome(0, -160, 96, '#7f98c9') + times(3, (i) => arch(-64 + i * 64, -20, 40, 84, '#8c5a7a')) + times(3, (i) => rect(150 + i * 88, -130 - (i % 2) * 44, 82, 180, 3, ['#d98a7a', '#e8b48a', '#c97a8c'][i], soft) + path(`M${142 + i * 88},${-130 - (i % 2) * 44} l49,-36 l49,36 Z`, '#a8504a', soft) + grid(166 + i * 88, -110 - (i % 2) * 44, 2, 2, 32, 40, 18, 24, '#ffd98a')))).join('') +
    times(6, (i) => rect(-560 + i * 84 + (i > 2 ? 620 : 0), -112 - (i % 2) * 34, 80, 160, 3, ['#e8b48a', '#c97a8c', '#d98a7a'][i % 3], soft) + grid(-544 + i * 84 + (i > 2 ? 620 : 0), -92 - (i % 2) * 34, 2, 2, 30, 38, 17, 22, '#ffd98a')) + rect(-W - 10, -22, W * 2 + 20, 34, 0, '#7a5a80', soft),
  london:
    cloud(-200, -690, 1.5, '#eef0f3', 0.9) + cloud(240, -640, 1.3, '#eef0f3', 0.9) + cloud(-760, -500, 1.5, '#eef0f3', 0.8) + cloud(820, -520, 1.4, '#eef0f3', 0.8) + cloud(-1130, -420, 1, '#eef0f3', 0.7) +
    hill([-170, [-800, -260, -400, -200], [0, -250, 400, -200], [900, -260, 1310, -170]], '#93a8a0') +
    rect(-52, -590, 104, 600, 3, '#c9a876', soft) + rect(-64, -604, 128, 20, 3, '#dcc094', soft) + path('M-56,-604 L0,-728 L56,-604 Z', '#5f7a74', soft) + line('M0,-728 L0,-756', 5) + circle(0, -536, 38, '#fff8e6', soft) + line('M0,-536 L0,-562', 5) + line('M0,-536 L17,-526', 5) + times(3, (i) => rect(-34 + i * 26, -476, 15, 96, 7, '#8a6f4a', '')) + rect(-60, -370, 120, 12, 2, '#dcc094', soft) +
    [-1, 1].map((d) => times(3, (i) => move(d * (124 + i * 98), 0, rect(-48, -330 + i * 24, 96, 340, 3, ['#b5654a', '#cbb394', '#a85a48'][i], soft) + path(`M-52,${-330 + i * 24} L0,${-392 + i * 24} L52,${-330 + i * 24} Z`, '#5a5f6e', soft) + rect(18, -400 + i * 24, 18, 40, 2, '#8a4a3a', soft) + grid(-32, -300 + i * 24, 2, 5, 40, 58, 24, 36, '#ffe6a8')))).join('') +
    [-1, 1].map((d) => times(9, (i) => move(d * (450 + i * 96), 0, rect(-47, -210 - (i % 3) * 22, 94, 230, 3, ['#cbb394', '#b5654a', '#d9c6a8', '#a85a48'][i % 4], soft) + path(`M-52,${-210 - (i % 3) * 22} L0,${-262 - (i % 3) * 22} L52,${-210 - (i % 3) * 22} Z`, '#5a5f6e', soft) + rect(14, -276 - (i % 3) * 22, 18, 38, 2, '#8a4a3a', soft) + grid(-32, -186 - (i % 3) * 22, 2, 3, 40, 58, 24, 36, '#ffe6a8') + rect(-12, -44, 24, 50, 2, ['#c4473a', '#2f5f8a', '#2f6f4a'][i % 3], soft)))).join('') +
    [-380, 380, -940, 940].map((x) => rect(x - 4, -170, 8, 176, 2, '#3a3f4a', '') + rect(x - 14, -204, 28, 36, 5, '#ffe6a8', soft) + path(`M${x - 18},-204 L${x},-222 L${x + 18},-204 Z`, '#3a3f4a', '')).join(''),
  tokyo:
    circle(200, -640, 58, '#fff6d8', '') + times(46, (i) => circle(-1250 + ((i * 397) % 2500), -400 - ((i * 173) % 360), 2 + (i % 3), '#fff', 'opacity=".8"')) +
    path('M-420,-240 L-60,-600 C-30,-622 20,-622 50,-600 L420,-240 Z', '#6a78b0', soft) + path('M-150,-510 L-60,-600 C-30,-622 20,-622 50,-600 L140,-510 L90,-536 L50,-500 L0,-540 L-50,-502 L-100,-538 Z', '#f3f5ff', '') +
    [[-310, 90, 330], [-215, 78, 400], [215, 84, 420], [310, 90, 340]].map(([x, w, h], i) => tower(x, w, h, ['#4a5590', '#5a4f8c'][i % 2], i % 2 ? '#ff9fc0' : '#ffe08a')).join('') +
    [0, 1, 2, 3, 4].map((i) => move(0, -i * 84, rect(-74 + i * 9, -84, 148 - i * 18, 90, 2, '#e8604c', soft) + rect(-46 + i * 6, -62, 92 - i * 12, 44, 3, '#ffe08a', soft) + path(`M${-124 + i * 12},-76 Q${-84 + i * 9},-86 ${-64 + i * 8},-112 L${64 - i * 8},-112 Q${84 - i * 9},-86 ${124 - i * 12},-76 Z`, '#39406e', soft))).join('') + line('M0,-448 L0,-520', 7, '#ffd35c') +
    [[-1190, 92, 300], [-1090, 80, 370], [-990, 96, 260], [-890, 84, 400], [-790, 92, 290], [-690, 80, 350], [-590, 90, 250], [-490, 84, 330], [-400, 78, 270], [400, 78, 290], [490, 84, 370], [590, 90, 260], [690, 80, 390], [790, 92, 300], [890, 84, 350], [990, 96, 270], [1090, 80, 400], [1190, 92, 300]].map(([x, w, h], i) => tower(x, w, h, ['#4a5590', '#5a4f8c', '#3f5f94'][i % 3], ['#ffe08a', '#ff9fc0', '#8fe6f0'][i % 3])).join('') +
    line('M-1300,-150 Q-900,-90 -480,-170 Q-240,-110 0,-150 Q240,-110 480,-170 Q900,-90 1300,-150', 4) + [-1200, -1060, -920, -780, -640, -380, -200, 200, 380, 640, 780, 920, 1060, 1200].map((x, i) => lantern(x, -88 - (i % 2) * 10, i % 2 ? '#ffb84d' : '#ff5a4a', 0.95)).join(''),
};

export const placesArt = Object.fromEntries([
  ...Object.entries(scenes).map(([id, body]) => [`scene-${id}`, scene(body)]),
  ...Object.entries(liveries).flatMap(([id, livery]) => [
    [`train-${id}-back`, trainBack(livery)],
    [`train-${id}-front`, trainFront(livery)],
  ]),
]);
