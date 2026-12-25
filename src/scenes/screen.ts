import Phaser from 'phaser';
import { colours } from '../config/look';

/** Calls `layOut` now and whenever the game area changes size, until the scene ends. */
export function onResize(scene: Phaser.Scene, layOut: (width: number, height: number) => void): void {
  let { width, height } = scene.scale.gameSize;
  const check = () => {
    const size = scene.scale.gameSize;
    // The event also fires when nothing changed.
    if (size.width === width && size.height === height) return;
    ({ width, height } = size);
    layOut(width, height);
  };
  scene.scale.on(Phaser.Scale.Events.RESIZE, check);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off(Phaser.Scale.Events.RESIZE, check));
  layOut(width, height);
}

/** Runs `action` for Space or Enter, after a short wait so a key still held does not skip a screen. */
export function onConfirm(scene: Phaser.Scene, action: () => void): void {
  scene.time.delayedCall(500, () => {
    for (const key of ['SPACE', 'ENTER']) {
      scene.input.keyboard?.addKey(key).on(Phaser.Input.Keyboard.Events.DOWN, action);
    }
  });
}

/** A cream card with the house outline, centred on (0, 0). */
export function panel(scene: Phaser.Scene, width: number, height: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(colours.ink).fillRoundedRect(-width / 2 - 6, -height / 2 - 6, width + 12, height + 18, 42);
  g.fillStyle(colours.panelShade).fillRoundedRect(-width / 2, -height / 2, width, height + 6, 36);
  g.fillStyle(colours.panel).fillRoundedRect(-width / 2, -height / 2, width, height, 36);
  return g;
}
