import Phaser from 'phaser';
import { AlbumScene } from './scenes/AlbumScene';
import { BootScene } from './scenes/BootScene';
import { CardScene } from './scenes/CardScene';
import { DailyScene } from './scenes/DailyScene';
import { HomeScene } from './scenes/HomeScene';
import { BASE_HEIGHT, BASE_WIDTH } from './scenes/layout';
import { RideScene } from './scenes/RideScene';
import { ShelfScene } from './scenes/ShelfScene';
import { TitleScene } from './scenes/TitleScene';
import { track } from './services/analytics';
import { loadFonts } from './services/fonts';
import { language } from './services/i18n';
import { progress } from './services/progress';

// Test machines have no graphics card, and WebGL in software is too slow to play on.
const useCanvas = import.meta.env.MODE === 'e2e' && location.search === '?canvas';

track('game_start', { player: !progress.taught ? 'new' : 'returning' });

void loadFonts(language()).then(() => {
  const game = new Phaser.Game({
    type: useCanvas ? Phaser.CANVAS : Phaser.AUTO,
    backgroundColor: 0xffd9b0,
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
    loader: { baseURL: import.meta.env.BASE_URL },
    scene: [BootScene, TitleScene, RideScene, HomeScene, CardScene, ShelfScene, AlbumScene, DailyScene],
  });
  if (location.hash === '#tune') void import('./tune').then(({ openTuning }) => openTuning());
  if (import.meta.env.MODE !== 'production') Object.assign(window, { chaiRushGame: game });
});
