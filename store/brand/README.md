# Lumen / Louver

[View the identity](overview.png) · [Open the local board](../brand-board.html) · [See the design history](../../docs/images/lumen-evolution.png)

The five blades of Louver open from the corner of an L. Their changing angles echo the bands of light on the Hills wallpaper.

## Artwork

Use the outlined wordmarks as supplied. They work without installed fonts. Allow at least half the symbol’s height around the logo. Below 100 px wide, use the symbol alone. Use the square icon for Chrome.

| Use | File |
| --- | --- |
| Light backgrounds | [Pine wordmark](logo-ink.svg) and [symbol](mark-ink.svg) |
| Dark backgrounds | [Lime wordmark](logo-lime.svg) and [symbol](mark-lime.svg) |
| Single-color reverse | [White wordmark](logo-white.svg) and [symbol](mark-white.svg) |
| Chrome | [Square vector](icon.svg) and [packaged icons](../../extension/icons/) |
| Profile and cover | [Avatar](avatar.png) and [banner](banner.png) |
| Link preview | [Social card](social.png) |
| Store | [Small tile](../promo-440x280.png), [marquee](../promo-1400x560.png) and [five screenshots](../screenshots/) |

Pine #17211A and lime #E0FA86 form the primary pair. Sage #D3DBCC and paper #F6F7EE are secondary backgrounds. The lettering uses Geist at weight 560 with about −0.05 em tracking. Use Geist Serif for display numerals. See the [Geist license](../../extension/licenses/geist-OFL.txt).

## Production

The SVG wordmarks and symbols are the masters. From the repository root, run `node store/render.cjs` with Playwright and its Chromium installed. Set CHROME to an alternate Chromium executable if needed. This exports the artwork, captures local demo states and checks the Settings layout. Run `sh store/build-zip.sh` separately to package the extension. Only the extension ZIP belongs in the package upload field.

[Hills](hills.png) is an AI-generated sample upload for the campaign. It stays outside the extension. The other landscapes and favorite icons come from the prototype’s local assets. The Focus and Dock photographs are by [Andrew Ridley](https://unsplash.com/photos/Kt5hRENuotI) and [Alexey Topolyanskiy](https://unsplash.com/photos/-oWyJoSqBRM). The sample notes and fixed times are illustrative.
