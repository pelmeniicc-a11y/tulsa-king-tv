# Bundled SVG icon provenance

Version 0.2.1, reviewed 22 October 2026. No external icon library, icon font, CDN or network request is used at runtime.

| Icons | Source and licence |
|---|---|
| Netflix, YouTube, Spotify, Apple TV | Simple Icons release **11.15.0**; SVG paths under **CC0 1.0 Universal**. Original assets: `https://github.com/simple-icons/simple-icons/tree/11.15.0/icons`. Full licence bundled at `assets/icons/LICENSE-SIMPLE-ICONS.md`. |
| Disney+, Prime Video, Plex, Go3 | Independently drawn compact monochrome brand approximations for this project. Disney uses a D/arc/plus mark; Prime uses a play/smile mark; Plex uses a chevron; Go3 uses geometric Go3 strokes. These are not official downloadable brand assets. |
| Internet (Dod Pieci) | Monochrome tracing of the two-line logo supplied by the owner for this launcher. |
| PC, empty slot and UI controls | Independently authored SVG paths for this project. All Apps, Preferences, Back, Close, Home, Pin, Edit, Reset, Recovery, Weather, chevrons, information and simulation controls. |

Adaptations of CC0 assets: remove embedded title/role where the parent button supplies an accessible name, use `currentColor`, and optically size the symbol. Source SVG files and the exact runtime strings are both included. `icons.js` contains only the selected path data, not library code. UI SVGs have decorative `aria-hidden` semantics; buttons retain accessible names and titles.

For reuse, the independently authored SVG path geometry is also dedicated under CC0 1.0, to the extent rights held by the project author permit. Brand names, logos and trademarks remain the property of their owners. CC0 does not grant trademark rights, imply endorsement or override brand usage policies. The application is a personal browser prototype, unaffiliated with Samsung or any streaming provider. Recheck brand policies before public distribution or store submission.

Version 0.3.0: HBO uses the `hbo.svg` path from Simple Icons 11.15.0 (CC0; https://cdn.jsdelivr.net/npm/simple-icons@11.15.0/icons/hbo.svg). The app's accessible name is HBO Max; its recognizable compact icon uses the HBO mark. Tet+ is an original monochrome vector approximation of the tet+ identity, with the same currentColor rendering as other brands. These marks identify simulated apps and do not imply affiliation. The existing Simple Icons licence is included. All logos remain subject to their owners' trademark rights.

## v0.3.1 — replacement notice

The earlier original approximations of Go3, Tet+ and Disney+ are superseded and removed from the runtime. These three now use exact official vector geometry, not Simple Icons/CC0 or project-owned marks. See LOGO-SOURCES.md for official sources, transformations, source hashes, copyright and trademark limits. This section supersedes earlier descriptions of these three as original project drawings. The before/after test fixture is retained only for review. Other icon licences remain unchanged.

PlayStation mark (v0.4.15): Simple Icons 11.15.0 `playstation.svg`, CC0 1.0, https://raw.githubusercontent.com/simple-icons/simple-icons/11.15.0/icons/playstation.svg. Exact path geometry, currentColor, decorative SVG semantics. PlayStation trademarks remain owned by Sony; no endorsement implied. This replaces the generic controller mark.
