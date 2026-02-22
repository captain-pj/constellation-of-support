# Nova Sprite Sheets

This directory contains the nova explosion sprite sheet animations.

## Specifications

- **Frame Size**: 462px × 299px (scaled down from 770×498px by 0.6)
- **Total Frames**: 24 frames per animation
- **Layout**: Grid layout (4 columns × 6 rows)
- **Total Image Size**: 1851px × 1794px
- **Frame Rate**: ~20fps (50ms per frame)
- **Animation Duration**: ~1.2 seconds (24 frames × 50ms)

## File Naming Convention

Files should be named using the color system:

- `nova_white.png`
- `nova_tomato.png`
- `nova_orange.png`
- `nova_gold.png`
- `nova_palegreen.png`
- `nova_darkturquoise.png`
- `nova_skyblue.png`
- `nova_lightgreen.png`
- `nova_goldenrod.png`
- `nova_hotpink.png`
- `nova_royalblue.png`
- `nova_plum.png`
- `nova_cyan.png`
- `nova_darkorange.png`
- `nova_teal.png`

## How It Works

1. **Click Detection**: When a nova supporter is clicked, the general supporter click handler is bypassed
2. **Color Matching**: The system matches the supporter's color to determine which sprite sheet to use
3. **Animation Overlay**: A positioned overlay element is created over the clicked nova
4. **Frame Animation**: The sprite sheet background position animates through all 24 frames
5. **Cleanup**: The overlay is removed when the animation completes

## Technical Details

- **Positioning**: Sprite is centered on the nova element (385px left offset, 249px top offset)
- **Z-Index**: 9999 to appear above all other content
- **Performance**: Uses `image-rendering: crisp-edges` for sharp pixel art
- **Fallback**: Defaults to 'white' if supporter color is not in the color map
