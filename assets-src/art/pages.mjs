import { circle, line, move, path, rect, shade, svg, times } from './style.mjs';
import { figure } from './people.mjs';
import { cup, lantern, pot, stall } from './things.mjs';

const card = (sky, ground, body) => svg(0, 0, 480, 300, `<clipPath id="c"><rect width="480" height="300" rx="26"/></clipPath><g clip-path="url(#c)">${rect(0, 0, 480, 300, 0, sky, '')}${rect(0, 222, 480, 78, 0, ground, '')}${body}</g>`);
const sun = (x, y, c = '#ffe08a') => circle(x, y, 56, c, 'opacity=".4"') + circle(x, y, 36, c, '');
const rain = times(34, (i) => line(`M${(i * 61) % 500},${(i * 37) % 210} l-8,22`, 4, '#cfe3f0'));

const blue = (x, y, scale = 1) => move(x, y, path('M-22,-52 L-16,0 L16,0 L22,-52 Z', '#4f8fd6') + path('M-14,-46 L-11,-8', '#fff', 'stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"'), scale);
const paper = (x, y, w, h, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${rect(-w / 2, -h / 2, w, h, 6, '#fff8ea')}${body}</g>`;
const writing = (x, y, widths) => widths.map((w, i) => line(`M${x},${y + i * 24} L${x + w},${y + i * 24}`, 6, '#b89878')).join('');

/** What comes home inside the glasses, and the ending. Texts are in src/i18n. */
export const pagesArt = {
  // An old photograph: a young woman at a train window with a blue glass.
  'note-1': card('#c98a4b', '#a8703c', paper(240, 150, 300, 230, rect(-132, -98, 264, 170, 4, '#ecd9b8') + rect(-96, -92, 192, 158, 16, '#cbb08a') + figure('mother', 'happy', -6, 66, 0.74) + blue(66, 56, 1), -4)),
  // A blue glass, held up at a window. Not the one.
  'note-2': card('#f7b59c', '#a84660', rect(90, 30, 300, 230, 26, '#ffe9bd') + figure('scarf', 'worried', 240, 262, 1.05) + move(352, 236, cup('#8fc0e8'), 1.2)),
  'note-3': card('#dc9a5a', '#b9743e', paper(240, 150, 330, 170, line('M70,-85 L70,85', 4) + writing(-140, -44, [170, 120, 150]) + circle(116, 0, 30, 'none', 'stroke="#d6503f" stroke-width="6"') + line('M98,0 L134,0', 6, '#d6503f'), 5)),
  'note-4': card('#7a5a80', '#4a3a60', circle(400, 60, 30, '#fff3cf', '') + times(14, (i) => circle((i * 83) % 480, 16 + ((i * 47) % 100), 3, '#fff', 'opacity=".8"')) + paper(230, 160, 300, 200, writing(-120, -60, [230, 190, 240, 120, 170]), -3)),
  // A child's drawing.
  'note-5': card('#c98a4b', '#a8703c', paper(240, 150, 340, 220, circle(-20, -46, 26, '#f7c9a0') + path('M-20,-20 L-62,70 L22,70 Z', '#5a9fd0') + line('M0,0 L56,-24', 6) + blue(70, 2, 0.8) + circle(120, -66, 20, '#ffd35c') + line('M-150,84 L150,84', 7, '#6fa85a') + line('M-140,30 L-90,30 L-90,76 M-140,30 L-140,76', 6, '#d6503f'), 3)),
  'note-6': card('#bfe0ea', '#8a8f9a', rain + figure('turban', 'calm', 90, 262, 0.82) + figure('office', 'calm', 240, 262, 0.82) + figure('uncle', 'calm', 390, 262, 0.82) + times(3, (i) => blue(90 + i * 150, 86, 0.7)) + times(3, (i) => circle(90 + i * 150, 66, 44, '#ffffff', 'opacity=".35"'))),
  'note-7': card('#39406e', '#2a2f55', circle(90, 64, 34, '#fff6d8', '') + times(16, (i) => circle((i * 97) % 480, 14 + ((i * 53) % 110), 3, '#fff', 'opacity=".8"')) + times(3, (i) => lantern(210 + i * 100, 80, i % 2 ? '#ffb84d' : '#ff5a4a')) + blue(130, 252, 2) + paper(320, 214, 190, 104, writing(-70, -22, [140, 90, 120]), -5)),
  ending: card('#ffc98a', '#a9743e', sun(240, 60) + move(-30, 14, stall(3), 0.42) + move(262, 14, stall(3), 0.42) + pot(26, 292) + pot(454, 292) + figure('grandfather', 'happy', 108, 262, 0.92) + figure('mother', 'happy', 240, 262, 0.96) + figure('meera', 'happy', 372, 262, 0.92) + shade('M0,290 L480,290 L480,300 L0,300 Z') + rect(90, 254, 300, 60, 8, '#dc9a5a') + blue(240, 262, 1.2) + move(170, 262, cup(), 0.9) + move(310, 262, cup(), 0.9)),
};
