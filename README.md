# Noor Fareed

[![A Dubai living room at dusk, rendered by Noor Fareed](assets/hero/dusk.webp)](index.html)

Senior 3D visualizer and interior designer in Dubai, working with AI.

This repository holds my portfolio site. Drag the sun across the room to take one render from day to night, switch a villa living room between twelve AI redesigns, or scroll a stair hall from pencil sketch to finished image.

[LinkedIn](https://www.linkedin.com/in/noorfareed/) · [Instagram](https://www.instagram.com/fareedstyloz/)

## What is mine and what is AI

The project images under "Renders" come from my portfolio. Thirty pieces were generated from those renders with Higgsfield: 3 relights, 12 redesigns, 3 process stages, 3 day-to-night sequences and 9 films. They are labelled on the page. Depth maps come from Depth Anything, and the code was written with Claude Code.

## Running it

Plain HTML, CSS and WebGL, with no build step and no dependencies. It needs a local server, because browsers block WebGL images opened straight from disk:

```bash
python3 -m http.server 8000
```

To put it online with GitHub Pages: Settings, Pages, Deploy from a branch, then choose this branch and the root folder.

| Path | What it holds |
| --- | --- |
| `index.html` | All page text |
| `js/data.js` | Briefs, films and project images |
| `js/stage.js` | The WebGL picture: parallax, front-to-back material change, lettering inside the room |
| `js/site.js` | The sun, pickers, strips and image viewer |
| `css/site.css` | Styles and the four time-of-day palettes |

To add certificates, edit the "Certificates" row near the end of `index.html`.

Fonts are Smooch Sans and DM Sans, under the SIL Open Font License (see `assets/fonts`).
