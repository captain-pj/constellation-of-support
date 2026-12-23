// Galaxy tier supporter configuration
import { createGlowFunctions } from '../utils/glowUtils.js';
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { log } from '../utils/logger.js';

export const galaxyTier = {
  name: 'galaxy',
  displayName: 'Galaxy',
  getColor: (supporter) => {
    // Use the supporter's assigned color, or fallback to default
    return (supporter && supporter.color) ? supporter.color : '#3498db';
  },
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 1, // Larger size for galaxies (70px)
  render: (element, supporter) => {
    const color = galaxyTier.getColor(supporter);
    const size = galaxyTier.getSize();
    
    // Get galaxy data if available
    const galaxyData = supporter.galaxyData;
    let imageUrl = '';
    let galaxyName = 'Galaxy';
    
    if (galaxyData && galaxyData.thumbnail_filename) {
      log(`🌌 Galaxy ${supporter.id}: Using database image - ${galaxyData.name}`);
      // Use the thumbnail filename from the database
      imageUrl = `./assets/images/thumbnails/galaxies/${galaxyData.thumbnail_filename}`;
      galaxyName = galaxyData.name;
    } else {
      // Fallback to a default image
      imageUrl = 'https://images-assets.nasa.gov/image/PIA12348/PIA12348~small.jpg';
      galaxyName = 'Galaxy';
    }
    
    // Create galaxy element with glow
    element.innerHTML = `
      <!-- Galaxy glow background (only visible on hover/pinned) -->
      <div class="galaxy-glow" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: 1px;
        height: 1px;
        background: transparent;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        transition: all 0.3s ease;
        z-index: -1;
      "></div>

      <!-- Galaxy image container -->
      <div class="galaxy-image" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: ${size}px;
        height: ${size}px;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${size * 0.4}px;
        color: white;
        font-weight: bold;
        text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
      ">
        <img src="${imageUrl}" 
             alt="" 
             style="
               width: 100%;
               height: 100%;
               object-fit: cover;
               border-radius: 50%;
             "
        />
        <span style="display: none;">G</span>
      </div>
    `;

    // If the picture fails to load, show the "G" placeholder instead (handler
    // added in JS rather than inline onerror="" so the CSP can block inline code)
    const img = element.querySelector('img');
    img?.addEventListener('error', () => {
      img.style.display = 'none';
      if (img.nextElementSibling) img.nextElementSibling.style.display = 'flex';
    });

    // Store the color and glow element for later use
    element.dataset.galaxyColor = color;
    element.dataset.galaxyName = galaxyName;
    const glowElement = element.querySelector('.galaxy-glow');
    
    // Use shared glow utility functions
    createGlowFunctions(element, color, size, glowElement);
  }
}; 