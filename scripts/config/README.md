# Configuration Constants

This directory contains centralized configuration constants for the constellation-of-support project.

## Usage

### Import the entire config object:

```javascript
import { CONFIG } from './config/constants.js';

// Use specific sections
const canvasWidth = CONFIG.CANVAS.WIDTH;
const cometSpeed = CONFIG.COMET.MOVE_AMOUNT;
```

### Import specific config sections:

```javascript
import { CANVAS_CONFIG, COMET_CONFIG } from './config/constants.js';

// Use directly
const canvasWidth = CANVAS_CONFIG.WIDTH;
const cometSpeed = COMET_CONFIG.MOVE_AMOUNT;
```

### Import individual values:

```javascript
import { CONFIG } from './config/constants.js';

// Destructure what you need
const { WIDTH, HEIGHT } = CONFIG.CANVAS;
const { UPDATE_INTERVAL, MOVE_AMOUNT } = CONFIG.COMET;
```

## Available Configuration Sections

### `CANVAS` - Canvas and rendering settings

- `WIDTH`: Canvas width (5000px)
- `HEIGHT`: Canvas height (2000px)
- `DESERT_START_Y`: Y-coordinate where desert begins (800px)
- `SKY_AREA_HEIGHT`: Height of the sky area (2000px)
- `SKY_UPPER_BOUND`: Upper boundary multiplier for sky positioning (0.8)
- `SKY_LOWER_BOUND`: Lower boundary multiplier for sky positioning (0.1)

### `COMET` - Comet movement settings

- `UPDATE_INTERVAL`: Update frequency in milliseconds (16ms = 60fps)
- `MOVE_AMOUNT`: Movement speed in pixels per frame (0.17)
- `WRAP_OFFSET`: Distance from edge for wrapping (50px)
- `VELOCITY_X_RANGE`: X velocity range { MIN: 0.6, MAX: 2.4 }
- `VELOCITY_Y_RANGE`: Y velocity range { MIN: -0.3, MAX: 0.3 }

### `TOOLTIP` - Tooltip positioning and sizing

- `OFFSET_X`: Horizontal offset from supporter (35px)
- `OFFSET_Y`: Vertical offset from supporter (70px)
- `MAX_WIDTH`: Maximum tooltip width (250px)
- `MIN_WIDTH`: Minimum tooltip width (250px)

### `SUPPORTER` - Supporter appearance settings

- `DEFAULT_SIZE`: Default supporter size (30px)
- `GLOW_INTENSITY`: Glow effect opacity (0.4)
- `HOVER_SCALE`: Scale factor on hover (5.0)

### `ANIMATION` - Animation timing

- `FADE_DURATION`: Fade transition duration (300ms)
- `GLOW_DURATION`: Glow transition duration (200ms)
- `ROTATION_DURATION`: Full rotation cycle (20000ms)

### `DATABASE` - Database connection settings

- `CACHE_DURATION`: Cache lifetime (300000ms = 5min)
- `RETRY_ATTEMPTS`: Number of retry attempts (3)
- `TIMEOUT`: Request timeout (10000ms = 10s)

### `PERFORMANCE` - Performance tuning

- `MAX_FPS`: Maximum frames per second (60)
- `BATCH_SIZE`: Elements to process per frame (100)
- `DEBOUNCE_DELAY`: Input debouncing delay (16ms)

## Benefits

1. **Single Source of Truth**: All configuration values are defined in one place
2. **Easy Maintenance**: Change a value once, affects all files
3. **Type Safety**: Clear structure makes it easy to see what's available
4. **Documentation**: Self-documenting configuration with clear naming
5. **Flexibility**: Easy to add new configuration sections or values

## Adding New Configuration

To add new configuration values:

1. Add them to the appropriate section in `constants.js`
2. Add a comment explaining what the value controls
3. Update this README if adding new sections
4. Consider adding individual exports for the new section

## Example: Adding New Values

```javascript
// In constants.js
export const CONFIG = {
  // ... existing sections ...

  NEW_SECTION: {
    NEW_VALUE: 42,
    ANOTHER_VALUE: 'example',
  },
};

// Export the new section
export const NEW_SECTION_CONFIG = CONFIG.NEW_SECTION;
```
