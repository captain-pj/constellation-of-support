# Constellation of Support

An interactive starfield visualization that displays your supporters as celestial objects. Each supporter becomes a star, nebula, galaxy, or other cosmic entity in a beautiful animated space scene.

## Features

- **Interactive Starfield**: Navigate through a vast space with parallax scrolling
- **Supporter Visualization**: Each supporter is represented as a unique celestial object
- **Social Media Integration**: Click on stars to see supporter details and social links
- **Dynamic Objects**: Comets and UFOs traverse the starfield
- **Desert Parallax**: Beautiful desert floor with multiple layers
- **Responsive Design**: Works on desktop and mobile devices

## Live Demo

Visit the live site: [Your Netlify URL will go here]

## Local Development

### Prerequisites

- A modern web browser
- Local development server (optional, for testing)

### Setup

1. Clone the repository:

   ```bash
   git clone [your-repo-url]
   cd constellation-of-support
   ```

2. Start a local server:

   ```bash
   # Using Python 3
   python -m http.server 8000

   # Using Node.js
   npx serve .

   # Using PHP
   php -S localhost:8000
   ```

3. Open your browser and navigate to `http://localhost:8000`

## Project Structure

```
constellation-of-support/
├── index.html              # Main application file
├── styles/
│   └── main.css           # Application styles
├── scripts/
│   ├── ui/
│   │   └── Tooltip.js     # Tooltip functionality
│   ├── scene/
│   │   ├── BackgroundStars.js
│   │   └── DesertScene.js
│   └── supporters/
│       └── Stars.js       # Star rendering logic
├── assets/
│   └── images/
│       ├── desert_*.png   # Desert parallax images
│       └── thumbnails/    # Nebula thumbnails
├── supporters.json        # Supporter data
├── nebula_database.json   # Nebula information
└── galaxy_database.json   # Galaxy information
```

## Deployment

### Netlify (Recommended)

1. **Connect to GitHub**:

   - Push your code to a GitHub repository
   - Connect your repository to Netlify

2. **Deploy Settings**:

   - Build command: (leave empty)
   - Publish directory: `.` (root directory)
   - The `netlify.toml` file is already configured

3. **Custom Domain** (Optional):
   - Add your custom domain in Netlify settings
   - Configure DNS records as instructed

### Manual Deployment

1. Upload all files to your web server
2. Ensure your server supports static file hosting
3. Configure proper MIME types for JSON files

## Configuration

### Adding Supporters

Edit `supporters.json` to add new supporters:

```json
{
  "id": "supporter-18",
  "x": 2500,
  "y": 1200,
  "backer": {
    "name": "New Supporter",
    "tier": "star",
    "socialhandle": "@newsupporter",
    "socialplatform": "instagram"
  }
}
```

### Supported Social Platforms

- Instagram
- X (Twitter)
- YouTube
- TikTok
- LinkedIn
- Facebook
- Bluesky
- Snapchat
- Twitch
- Discord

### Supporter Tiers

- **Star**: Small, twinkling stars
- **Nova**: Medium stars with nebula images
- **Supernova**: Large, bright stars
- **Nebula**: Stars with nebula image overlays
- **Galaxy**: Stars with galaxy image overlays
- **Comet**: Moving objects that traverse the screen
- **UFO**: Flying objects with light effects

## Performance

- Optimized for 60fps animation
- Efficient culling for off-screen objects
- Lazy loading of nebula and galaxy images
- Responsive design for various screen sizes

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

[Your chosen license]

## Support

For questions or issues, please open an issue on GitHub or contact [your contact information].
