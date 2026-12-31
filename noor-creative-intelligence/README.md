# NOOR Creative Intelligence

The website of NOOR Creative Intelligence. It stands on its own: the portfolio one folder up is a separate site and shares no files with this one.

## See it

- **Windows:** double-click `Open website.bat`. It starts a small web server for this folder and opens the site in your browser. Close the black window to stop it.
- **Anywhere else:** run `python3 -m http.server` in this folder and open the address it prints.
- Opening `index.html` directly also works, but browsers then block the 3D pictures and photographs stand in for them.

## Put it online

Upload everything in this folder to the web space. There is nothing to build. `tools/` and `Open website.bat` are only for looking at it on your own computer. The address `www.noor-intelligences.com` is written in the first lines of `index.html` for search engines and shared links.

## What is where

| | |
|---|---|
| `index.html` | All the words |
| `css/site.css` | Colours, type and layout |
| `js/main.js` | The director: what scrolling, the pointer and the buttons do |
| `js/isle.js` | The opening: the island in four versions |
| `js/light.js` | The logo as a 3D room, lit by its own o |
| `js/flight.js` | The five films that scrolling plays |
| `js/stage.js` | Rooms that change from front to back |
| `js/logo.js` | The logo film |
| `assets/` | Pictures, films, music and fonts |

## Add a film to the villa strip

Put `name.mp4` and a still `name.jpg` in `assets/villa/`, then copy one of the `<video>` lines inside `<div class="walk">` in `index.html` and change the two names and the description.

## Good to know

- Phones get smaller pictures and upright films. The films load after the opening, and not at all when the visitor saves data.
- Visitors who ask for less motion get a calm page with everything on it. Browsers without 3D get photographs.
- Tide House is invented. The pictures, films and music were made with AI, except the original pictures of Ahanf Villa, which are 3D renders.
- The fonts are free to use under the SIL Open Font License; the licences are in `assets/fonts/`.
