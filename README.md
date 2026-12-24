# Constellation of Support

![A flying saucer beams a van up from the desert under a night sky full of supporters' stars, galaxies and comets.](assets/images/og-preview.jpg)

An interactive night sky made for the independent sci-fi film [Alienation](https://alienationmovie.com), to publicly thank the people who backed its development crowdfunding campaign on [Seed&Spark](https://seedandspark.com/fund/alienation#story).

Every supporter is an object in the sky, and the object depends on their level of support: a star, a nebula, a galaxy, a comet, a nova, a supernova or a UFO. Nebulae and galaxies are real objects, paired with photos and descriptions from NASA and ESA. Users can click anything to see who it the supporter is, and some objects do a lot more than that with animations and more.

**Live:** [constellationofsupport.netlify.app](https://constellationofsupport.netlify.app)

Built by [Courtney Hoskins](https://www.courtneyhoskins.com), a staff level software engineer with AI pair-programming tools (Cursor, Claude Code).

## The sky

| Tier | What you see | When you click it |
|---|---|---|
| Star | A four-pointed star in the supporter's color | Their name and social link |
| Nebula | A real nebula photo, fading out at the edges | The nebula's name, a description and a NASA/ESA link |
| Galaxy | A real galaxy photo | The galaxy's name, a description and a NASA/ESA link |
| Comet | A comet drifting across the sky, head first | Where the supporter meets Ash on the film's road trip, a link to a location from the story on google maps |
| Nova | A white dwarf with an orbiting companion star, pulling a stream of gas from it | The dwarf flares, throwing off expanding shells; novae also flare on their own at intervals |
| Supernova | An exploding star | A whole-sky event: the sky dims, a shockwave crosses the screen and makes every supporter it passes glint, and a nebula remnant with a spinning pulsar is left behind, then a full-screen thank-you |
| UFO | A small saucer hovering over the desert | A big UFO swoops in and abducts the van with its tractor beam, then a full-screen thank-you |

You can drag the sky to pan around (or swipe on a phone), search for a name or a tier, and pinch to zoom.

## How it's built

Plain JavaScript modules with no framework, bundled by [esbuild](https://esbuild.github.io), and hosted on Netlify.

The scene is three layers:

- **A background canvas** for the starfield, the desert and the big effects (novae, the supernova event). It's drawn at the size of the screen, not the size of the sky: the sky is 5000 × 2000 px to allow space for growth, but drawing all of it every frame made the page crawl on phones (about 3 fps before a change, about 18 fps after).
- **Supporters as DOM elements** in a layer that scrolls with the sky. Each one is a real, focusable element, so mouse, touch, keyboard and screen readers all work on the same thing.
- **A top canvas** for the UFO abduction, which has to fly over the supporters.

### Tiers

Every tier is a small object with the same shape, in [`scripts/tiers/`](scripts/tiers/index.js). For example:

```js
export const nebulaTier = {
  name: 'nebula',
  displayName: 'Nebula',
  level: 2,
  size: 30,
  catalog: './nebula_database.json',  // pair each supporter with a real nebula

  render(element, supporter) {
    renderCatalogImage(element, {
      size: nebulaTier.size,
      color: supporter.color,
      imageUrl: supporter.catalog?.image,
      alt: supporter.catalog?.name || 'Nebula',
      fallback: 'N',
      softEdge: true
    });
  },

  tooltip: (supporter) => catalogTooltip(supporter, 'nebula')
};
```

Tiers that need more add only what they need: `movement` (comets, UFOs), `onPin` / `onUnpin` (the nova flare, the supernova event), or `onActivate` (the UFO, which plays its abduction before it opens). Everything that's the same for every tier is in [`supporters.js`](scripts/supporters.js): sizing and placing each element, keyboard access and labels, hover, click/tap/Enter to open, tooltips and the movement each frame. Adding a tier means writing one file and listing it in `tiers/index.js`.

### Motion

Animation is based on time, not frame counts, so it plays at the same speed on a 60 Hz phone and a 120 Hz laptop. The big effects are drawn on the canvas with additive blending. The supernova's pulsar is a 3D lighthouse projected to 2D, spinning faster when it points toward you.

## Accessibility

- **Keyboard:** Tab moves through the supporters from left to right (each one is brought to the middle of the screen as it's focused), and Enter or Space opens it. Focus moves into the tooltip, so its links and close button come next. Escape closes it and puts you back where you were.
- **Screen readers:** each supporter is announced by name, tier and, for nebulae, galaxies and comets, the real object it's paired with ("Jane Doe, Galaxy: Andromeda Galaxy"). Search results and the thank-you screen are read out.
- **Reduced motion:** with the system's reduce-motion setting on, star parallax and twinkling stop, the UFOs and the van park, novae hold still, and the abduction plays as fades. Comets keep their slow drift. The setting is read live, so it takes effect without a reload.
- **Zoom:** pinch-zoom works on phones, and tooltips stay inside the zoomed-in view.

## Security and privacy

Supporter names, handles and messages come from a public crowdfunding form, so the site treats them as untrusted:

- Everything inserted into HTML is escaped, links are limited to `http(s)`, and supporter colors must be plain hex values ([`utils/sanitize.js`](scripts/utils/sanitize.js)).
- A Content Security Policy ([`netlify.toml`](netlify.toml)) only allows the site's own scripts. Even if something got past the escaping, the browser wouldn't run it.
- `supporters.json` contains only what the site shows: display names, tiers and public social handles. Form exports, emails and photo links stay out of the repo (see `.gitignore`).
- Internal files (the admin page, import tools, docs) are in the repo but answer with a 404 on the live site.

## Running it locally

You'll need [Node.js](https://nodejs.org).

```bash
npm install
npm run dev     # builds on every change and serves at http://localhost:3000
npm run build   # minified build in dist/, which is what Netlify runs
```

Logging is only switched on at `localhost`.

## Managing supporters

Supporters live in `supporters.json`, and the nebula, galaxy and comet catalogs in `*_database.json`. Scripts in [`tools/`](tools/) handle the data. Each script's usage is documented at the top of its file.

| Script | What it's for |
|---|---|
| `import-seedspark.js` | Import the Seed&Spark backer export (CSV) and spread out the positions |
| `import-supporters.js` | Import form responses (CSV) for a tier, filling any reserved spots first |
| `add-supporter.js` | Add one supporter by name and tier |
| `reserve-supporter.js` / `reserve-batch.js` | Hold spots in the sky for backers who haven't sent their details yet |

`admin.html` (local only: open it with `npm run dev`) is a small editor for the three catalogs.

## Project structure

```
index.html            the page
styles/main.css       all styles
scripts/
  main.js             starts everything; the animation loop
  supporters.js       builds and runs the supporter elements (shared by all tiers)
  tiers/              one file per tier, plus shared pieces (catalog photo, tooltip)
  movement/           how comets and UFOs move
  data/catalogs.js    loads the real-object catalogs and pairs supporters with them
  scene/              background stars, desert, nova systems, supernova event
  objects/            the abducting UFO and the van
  ui/                 tooltip, search, thank-you screen, intro box, screen-reader announcements, icons
  utils/              glow, motion setting, labels, sanitizing, drag/touch input, sprites, logging
  config/             shared constants
assets/images/        artwork, desert layers, nebula/galaxy/comet pictures
tools/                supporter import scripts
```

## Deployment

Netlify builds from `main` using [`netlify.toml`](netlify.toml): it runs `npm run build` and publishes the folder. The same file sets the security headers, the 404 rules for internal files and the list of sites allowed to embed the page.

## Credits

- Nebula and galaxy images and descriptions: [NASA](https://images.nasa.gov) and [ESA](https://www.esa.int)
- Icons: [Font Awesome Free](https://fontawesome.com) (CC BY 4.0), inlined as SVG
- Fonts: [Adobe Fonts](https://fonts.adobe.com)

## License

The code is [MIT licensed](LICENSE): use it, learn from it, build on it. The artwork, images and supporter data are © 2026 Little Oneironaut Productions, all rights reserved, apart from the NASA/ESA imagery and Font Awesome icons, which keep their own terms. [`LICENSE`](LICENSE) has the details.
