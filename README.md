![Lumen](store/promo-1400x560.png)

A customizable new tab for Chrome. Choose a background, keep your favorite sites close, take notes and start a focus session.

**[Install Lumen from the Chrome Web Store](https://chromewebstore.google.com/detail/lumen/ecdbhfddeonipoefmdmgnimnildbpbif)**

![A Lumen new tab with the Hills wallpaper and a bottom dock](store/screenshots/1-home.png)

## Why it exists
Nobody stares at a new tab. You glance at it for a second before you type. Lumen is designed for that glance, and that one idea set three rules:

1. **Load instantly.** A small boot script paints the saved layout and wallpaper before the first frame. The next wallpaper is pre-loaded during idle time, so a shuffle never waits on the network.
2. **Ask nothing.** Every feature has one way in. Favorites, for example, are added and edited in one place: Settings › Favorites.
3. **Look calm.** Wallpaper first, information at the edges.

## Features
- Three layouts: **Dock** (bottom, left or right, with optional auto-hide and one or two rows), **Editorial** and **Strip**
- Clock (large, small or off) with four faces from the Geist family, plus an optional second time zone
- Search with your browser's default engine, bangs to search one site (`!yt lofi`), past searches and optional suggestions
- Up to 12 favorites, with the site’s icon or your own image
- Optional weather, from [Open-Meteo](https://open-meteo.com/)
- Notes with tasks (`[ ]`), toggles (`>`), headings (`#`) and saved links
- Backgrounds: solid colours, or photos from Unsplash and Wallhaven search and your own uploads, shuffled from a set of up to 10
- Pomodoro and count-up timers, ambient sounds and a weekly focus summary
- Frosted, liquid or solid surfaces

## Privacy
No accounts, no analytics, no ads. Notes, settings, past searches and uploaded photos are stored in your browser. Site names go to an icon service, and search, weather, suggestions and wallpapers use outside services: [PRIVACY.md](PRIVACY.md) lists each one. Unsplash and Wallhaven search go through a small server proxy (`proxy/`), so the extension ships no API key.

## Run it from source
1. Clone this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `extension/` folder.
4. Open a new tab.

## Repo layout
| Path | What it is |
| --- | --- |
| `extension/` | The Manifest V3 extension: plain HTML, CSS and JS with no build step |
| `proxy/` | The photo-search proxy: two Vercel functions, Unsplash (keeps the API key off the extension) and Wallhaven (its API has no CORS) |
| `prototypes/` | The HTML prototype the extension was ported from. Run `python3 serve.py` inside it, then open http://localhost:5173 |
| [Visual identity](store/brand/README.md) | Louver artwork, store exports and capture instructions |
| `docs/design-log.md` | Every design decision and the reasoning behind it |

## How it was made
Lumen was designed in the browser: the HTML prototype, not Figma, became the source of truth, because Figma couldn't show the details that matter on a page you see for one second. It was built with [Claude](https://claude.com/claude-code) as an AI pair. I worked with Codex on the Louver identity and store artwork. I set the direction, judged what came back and rejected what didn't meet the bar.

- [Design log](docs/design-log.md)
- [Figma explorations](https://www.figma.com/design/XVdKJ8do088Mqgk2yfAEHV): the shipped product was designed in the browser, so these screens are explorations, not the spec.
