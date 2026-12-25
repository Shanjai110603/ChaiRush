import Phaser from 'phaser';
import { colours } from './config/look';
import { BASE_HEIGHT, BASE_WIDTH } from './scenes/layout';
import { PlayScene } from './scenes/PlayScene';
import { ResultsScene } from './scenes/ResultsScene';

const FONT_WAIT = 1500;

/** Loads the font, but never holds the game up for long. */
async function loadFont(): Promise<void> {
  const font = new FontFace('Baloo 2', `url(${import.meta.env.BASE_URL}assets/fonts/baloo-2-latin.woff2)`, {
    weight: '400 800',
  });
  const loaded = font.load().then(
    () => void document.fonts.add(font),
    () => undefined,
  );
  await Promise.race([loaded, new Promise<void>((resolve) => setTimeout(resolve, FONT_WAIT))]);
}

// Test machines have no graphics card, and WebGL in software is too slow to play on.
const useCanvas = import.meta.env.MODE === 'e2e' && location.search === '?canvas';

void loadFont().then(() => {
  new Phaser.Game({
    type: useCanvas ? Phaser.CANVAS : Phaser.AUTO,
    backgroundColor: colours.counter,
    banner: false,
    disableContextMenu: true,
    // Sound is made in services/audio.ts.
    audio: { noAudio: true },
    input: { activePointers: 2 },
    scale: {
      parent: 'game',
      mode: Phaser.Scale.EXPAND,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: BASE_WIDTH,
      height: BASE_HEIGHT,
    },
    scene: [PlayScene, ResultsScene],
  });
});
