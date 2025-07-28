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
    console.log(layer.src + ' loaded (' + desertLoaded + '/' + desertImages.length + ')');
    if (desertLoaded === desertImages.length) {
      console.log('All desert images loaded');
    }
  };
  layer.img.onerror = () => {
    console.error('Failed to load desert image:', layer.src);
  };
  layer.img.src = layer.src;
});

export function allDesertImagesLoaded() {
  return desertLoaded === desertImages.length;
}

let desertScroll = 0;

export const drawDesert = (ctx, width, height) => {
  if (!allDesertImagesLoaded()) {
    // Debug: Draw a semi-transparent red rectangle at the bottom
    ctx.save();
    ctx.fillStyle = 'rgba(255,0,0,0.2)';
    ctx.fillRect(0, height - 100, width, 100);
    ctx.restore();
    return;
  }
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