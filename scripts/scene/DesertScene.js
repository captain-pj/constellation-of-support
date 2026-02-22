import { error } from '../utils/logger.js';

const desertImages = [
  {
    src: 'assets/images/desert_background.png',
    img: new Image(),
    speed: 0.2,
    x: 0,
  },
  {
    src: 'assets/images/desert_midground.png',
    img: new Image(),
    speed: 0.5,
    x: 0,
  },
  {
    src: 'assets/images/desertForeground.png',
    img: new Image(),
    speed: 1.0,
    x: 0,
  },
];

let desertLoaded = 0;
desertImages.forEach((layer) => {
  layer.img.onload = () => {
    desertLoaded++;
  };
  layer.img.onerror = () => {
    error('Failed to load desert image:', layer.src);
  };
  layer.img.src = layer.src;
});

export function allDesertImagesLoaded() {
  return desertLoaded === desertImages.length;
}

let desertScroll = 0;

export const drawDesert = (ctx, width, height) => {
  desertImages.forEach((layer) => {
    let imgWidth = layer.img.width;
    let imgHeight = layer.img.height;
    let y = height - imgHeight; // flush with canvas bottom
    let x = -((desertScroll * layer.speed) % imgWidth);
    // Draw enough images to fill the canvas
    for (let i = x; i < width; i += imgWidth) {
      ctx.drawImage(layer.img, i, y);
    }
  });
}

export function updateDesertScroll(amount = 1) {
  desertScroll += amount;
}

export function getDesertScroll() {
  return desertScroll;
}