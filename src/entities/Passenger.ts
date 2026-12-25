import Phaser from 'phaser';
import { ART_SCALE } from '../config/look';
import type { Look } from '../config/people';

export type Mood = 'waiting' | 'asleep' | 'worried' | 'cross' | 'happy' | 'calm' | 'meh' | 'shocked' | 'sad';
/** Everyone with a picture, on the train or at the stall. */
export type Figure = Look | 'ravi' | 'meera' | 'mother' | 'grandfather';

/** A figure with a face laid over it. Origin at the window sill. */
export class PassengerView extends Phaser.GameObjects.Container {
  private readonly figure: Phaser.GameObjects.Image;
  private readonly face: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    super(scene);
    // The pictures share one frame, 222 above the sill and 22 below.
    const picture = (key: string) => scene.add.image(0, 0, key).setOrigin(0.5, 222 / 244).setScale(1 / ART_SCALE);
    this.figure = picture('person-uncle');
    this.face = picture('face-waiting');
    this.add([this.figure, this.face]);
    scene.add.existing(this);
  }

  become(figure: Figure, mood: Mood): this {
    this.figure.setTexture(figure === 'monkey' ? 'monkey' : `person-${figure}`);
    this.face.setVisible(figure !== 'monkey');
    return this.setMood(mood);
  }

  setMood(mood: Mood): this {
    this.face.setTexture(`face-${mood}`);
    return this;
  }
}
