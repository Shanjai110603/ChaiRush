import type Phaser from 'phaser';

/**
 * Draws still scenery once into a texture and shows it on `image`.
 * Large shapes redrawn every frame are the main cost on slow phones.
 */
export function bake(
  image: Phaser.GameObjects.Image,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
): void {
  const { scene } = image;
  const g = scene.make.graphics({}, false);
  draw(g);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  g.generateTexture(key, Math.ceil(width), Math.ceil(height));
  g.destroy();
  image.setTexture(key).setOrigin(0);
}
