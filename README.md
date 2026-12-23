# Noor Fareed

[![One island drawn four ways: film, storyboard, manga and poster, with the name Noor Fareed behind the mountain](assets/isle/share.jpg)](index.html)

Senior 3D visualizer in Dubai. I take a place from first theme to storyboard, film, manga and campaign, and I build with AI.

This repository holds my portfolio site. It opens on one island, cut into slanted panels: film, storyboard, manga and poster. Below it you can:

- play a storyboard that turns into its film, shot by shot
- switch one arrival hall between four themes, with the materials, uniform and welcome that go with each
- read a ten-page manga, from right to left
- pull an advert into any format, and see it on a billboard, in the metro and on phones
- drag the sun across a living room, or switch a villa between twelve AI redesigns

[LinkedIn](https://www.linkedin.com/in/noorfareed/) · [Instagram](https://www.instagram.com/fareedstyloz/)

## What is mine and what is AI

The images under "Renders" come from my portfolio. In the interiors chapters, 30 pieces were generated from those renders with Higgsfield: 3 relights, 12 redesigns, 3 process stages, 3 day-to-night sequences and 9 films. They are labelled on the page.

The island, its hotel "Tide House", the themes, the manga, the adverts and the people in them are invented and were generated with AI. The eight storyboard frames are ones I made with AI for an island film; the pencil boards and the moving shots were generated from them. Tide House is not a real project or client.

Depth maps come from Depth Anything, and the code was written with Claude Code.

## Running it

Plain HTML, CSS and WebGL, with no build step and no dependencies. It needs a local server, because browsers block WebGL images opened straight from disk:

```bash
python3 -m http.server 8000
```

To put it online with GitHub Pages: Settings, Pages, Deploy from a branch, then choose this branch and the root folder.

| Path | What it holds |
| --- | --- |
| `index.html` | All page text |
| `js/data.js` | Storyboard shots, themes, manga pages and lettering, advert formats, briefs, films and project images |
| `js/isle.js` | The opening island: four drawings in one picture, with the name behind the mountain |
| `js/story.js` | Storyboard player, themes, manga book and campaign |
| `js/stage.js` | The WebGL picture: parallax, front-to-back material change, lettering inside the room |
| `js/site.js` | The sun, pickers, strips and image viewer |
| `css/site.css` | Base styles, the interiors chapters and the four time-of-day palettes |
| `css/island.css` | The island chapters and the colours of each |

To add certificates, edit the "Certificates" row near the end of `index.html`.

Fonts are Smooch Sans, DM Sans, Reenie Beanie, Julius Sans One, Rakkas, Elsie Swash Caps, Bagel Fat One, Comic Neue and Reggae One, under the SIL Open Font License (see `assets/fonts`).
