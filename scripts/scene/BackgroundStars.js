export const layers = [
    { stars: [], depth: 0.1, name: 'far' },
    { stars: [], depth: 0.3, name: 'mid' },
    { stars: [], depth: 0.6, name: 'near' }
  ];

export const generateBackgroundStars = (width, height) => {
    const starColors = [
        '#fff4ea', // Yellow (like the Sun)
        '#cad7ff', // White
        '#aabfff', // Blue-white
        '#9bb0ff', // Blue
        '#ffaaaa', // Red
        '#ffd2a1', // Orange
        '#f8f7ff', // Yellow-white
        ];
        
    layers.forEach((layer, layerIndex) => {
      layer.stars = [];
      // Generate 700 stars per layer (only for background layers)
      if (layerIndex < 3) {
        for (let i = 0; i < 700; i++) {
          const star = {
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 0.3 + Math.random() * 1.2,
            color:
              starColors[Math.floor(Math.random() * starColors.length)],
            twinkle: Math.random() * Math.PI * 2, // Random twinkle phase
          };
          layer.stars.push(star);
        }
      }
    });
  }