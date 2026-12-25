import { circle, INK, line, move, oval, path, rect, shade, svg, times } from './style.mjs';
import { figure } from './people.mjs';
import { cup, flower, kettle, lantern, pot, stall } from './things.mjs';

const steel = kettle('#cfd6de', '#9aa4b0');
const card = (sky, ground, body) => svg(0, 0, 480, 300, `<clipPath id="c"><rect width="480" height="300" rx="26"/></clipPath><g clip-path="url(#c)">${rect(0, 0, 480, 300, 0, sky, '')}${rect(0, 222, 480, 78, 0, ground, '')}${body}</g>`);
const sun = (x, y, c = '#ffe08a') => circle(x, y, 56, c, 'opacity=".4"') + circle(x, y, 36, c, '');
const steam = (x, y) => line(`M${x},${y} q-12,-16 0,-32 q12,-16 0,-32`, 6, '#ffffff');
const ginger = (x, y, s) => move(x, y, path('M-60,10 C-70,-16 -40,-26 -24,-14 C-26,-44 6,-46 8,-18 C24,-34 58,-28 54,-4 C76,4 66,30 42,24 C30,40 4,34 2,20 C-14,36 -50,34 -60,10 Z', '#e0b070') + line('M-34,-4 q8,6 6,16', 4, '#a8703c') + line('M18,-8 q8,6 4,18', 4, '#a8703c'), s);
const rain = times(34, (i) => line(`M${(i * 61) % 500},${(i * 37) % 210} l-8,22`, 4, '#cfe3f0'));

/** Twelve recipe pages, in the order they come home. Texts are in src/i18n. */
export const pagesArt = {
  'page-1': card('#ffd9a8', '#a9c96a', sun(390, 80) + path('M0,222 Q120,130 260,200 Q380,150 480,206 L480,230 L0,230 Z', '#7fae9a') + move(140, 236, steel, 1.5) + steam(330, 170) + move(330, 250, cup(), 1.3)),
  'page-2': card('#ffe9bd', '#c98a4b', ginger(180, 170, 1.5) + ginger(330, 210, 1) + rect(270, 80, 120, 70, 8, '#fff6e6') + line('M288,104 L372,104', 5, '#c98a4b') + line('M288,126 L350,126', 5, '#c98a4b')),
  'page-3': card('#f7b59c', '#c9566a', [90, 240, 390].map((x) => path(`M${x - 54},222 L${x - 54},130 C${x - 54},80 ${x - 12},78 ${x},56 C${x + 12},78 ${x + 54},80 ${x + 54},130 L${x + 54},222 Z`, '#ffe2c0')).join('') + times(9, (i) => oval(70 + i * 42, 252 + (i % 3) * 12, 17, 9, '#9fbf6a') + line(`M${58 + i * 42},${252 + (i % 3) * 12} L${82 + i * 42},${252 + (i % 3) * 12}`, 3))),
  'page-4': card('#ffd9b8', '#a84660', figure('turban', 'happy', 150, 232, 1) + figure('grandfather', 'happy', 330, 232, 1) + move(240, 252, cup(), 1.1)),
  'page-5': card('#cfe6ee', '#8a8f9a', rain + path('M60,150 C60,40 300,40 300,150 C270,130 250,130 240,150 C220,130 200,130 180,150 C160,130 140,130 120,150 C105,130 80,130 60,150 Z', '#d6503f') + line('M180,60 L180,236', 7) + times(3, (i) => move(330 + i * 44, 250, cup(), 0.95))),
  'page-6': card('#bfe0ea', '#4fa3b8', sun(90, 70, '#fff3c8') + times(8, (i) => line(`M${20 + i * 60},${250 + (i % 2) * 20} q14,-10 28,0`, 5, '#bfe6ea')) + path('M130,200 L390,200 L350,256 L170,256 Z', '#f0a830') + line('M260,200 L260,60', 7) + path('M270,66 L270,186 L360,186 Z', '#fff6e6') + move(212, 198, cup(), 1)),
  'page-7': card('#f2a58e', '#8c5a7a', circle(180, 170, 62, '#d6333f') + path('M180,112 C184,90 200,82 214,84', 'none') + path('M190,104 C206,84 236,88 240,96 C226,112 204,114 190,104 Z', '#6fa85a') + path('M290,110 C300,150 300,160 292,176 C286,214 366,214 360,176 C352,160 352,150 362,110 Z', '#ffffff') + path('M298,150 C300,160 298,168 295,178 C292,206 360,206 357,178 C354,168 352,160 354,150 Z', '#e0802f', '') + oval(326, 224, 60, 12, '#d6503f')),
  'page-8': card('#7a5a80', '#4a3a60', circle(400, 70, 34, '#fff3cf', '') + times(18, (i) => circle((i * 83) % 480, 20 + ((i * 47) % 120), 3, '#fff', 'opacity=".8"')) + rect(110, 120, 260, 120, 8, '#fff3dc') + path('M110,126 L240,200 L370,126', 'none') + circle(240, 196, 20, '#d6333f') + times(2, (i) => lantern(56 + i * 368, 170, '#ff6b4a', 0.9))),
  'page-9': card('#c3ccd6', '#7f8a86', rain + circle(160, 130, 78, '#fff8e6') + times(12, (i) => circle(160 + 60 * Math.cos((i * Math.PI) / 6), 130 + 60 * Math.sin((i * Math.PI) / 6), 4, INK, '')) + line('M160,130 L160,84', 8) + line('M160,130 L192,146', 8) + rect(280, 150, 130, 84, 12, '#5f8fc0') + path('M410,168 C444,168 444,216 410,216', 'none') + steam(345, 136)),
  'page-10': card('#d9c6a8', '#8c6a4a', figure('ginger', 'happy', 130, 240, 1) + figure('afro', 'calm', 350, 240, 1) + rect(196, 206, 90, 20, 6, '#b9743e') + move(224, 206, cup('#d9a878'), 0.9) + move(262, 206, cup('#d9a878'), 0.9)),
  'page-11': card('#39406e', '#2a2f55', circle(90, 70, 36, '#fff6d8', '') + times(5, (i) => lantern(150 + i * 72, 70 + (i % 2) * 14, i % 2 ? '#ffb84d' : '#ff5a4a')) + path('M150,170 L330,170 C326,236 290,256 240,256 C190,256 154,236 150,170 Z', '#5a7f6a') + oval(240, 170, 90, 18, '#a8cf6a') + path('M210,166 C214,146 240,146 250,160 C240,172 222,174 210,166 Z', '#4f9b57')),
  'page-12': card('#ffcf96', '#a9743e', sun(400, 70) + move(66, 26, stall(2), 0.55) + times(7, (i) => flower(30 + i * 70, 284, 12, i % 2 ? '#ff9d2e' : '#ffc23a'))),
  ending: card('#ffc98a', '#a9743e', sun(240, 60) + move(-20, 14, stall(3), 0.4) + move(260, 14, stall(3), 0.4) + pot(30, 290) + pot(450, 290) + figure('grandfather', 'happy', 175, 262, 1.05) + figure('meera', 'happy', 305, 262, 1.05) + shade('M0,290 L480,290 L480,300 L0,300 Z') + rect(130, 254, 220, 60, 8, '#dc9a5a') + move(240, 262, cup(), 1)),
};
