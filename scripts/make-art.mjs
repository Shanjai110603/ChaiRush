// Writes every picture in public/assets/art from the drawings in assets-src/art.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pagesArt } from '../assets-src/art/pages.mjs';
import { peopleArt } from '../assets-src/art/people.mjs';
import { placesArt } from '../assets-src/art/places.mjs';
import { thingsArt } from '../assets-src/art/things.mjs';

const OUT = 'public/assets/art';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const files = Object.entries({ ...peopleArt, ...thingsArt, ...placesArt, ...pagesArt });
for (const [name, content] of files) writeFileSync(`${OUT}/${name}.svg`, content);
console.log(`${files.length} pictures, ${Math.round(files.reduce((sum, [, c]) => sum + c.length, 0) / 1024)} KB`);
