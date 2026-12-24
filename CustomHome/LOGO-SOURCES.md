# Logo polish v0.3.1 — 22 October 2026

This is an asset and optical-sizing revision of v0.3.0. The eight apps, dock, artwork/content engine, library, Netflix import, ranking, HDMI fixtures, settings, keyboard behaviour and offline support are unchanged. No TV operations or packaging were performed.

## Verified official vector sources

| Logo | Official source | Extraction and permitted project changes |
|---|---|---|
| Go3 | TV3's [official group logo downloads](https://www.tv3.lt/apie/logotipai), [Go3.zip](https://www.tv3.lt/Uploads/zips/tv3grupe/Go3.zip), `Go3/RGB/Go3_logo_RGB.pdf`, page 4 | Official black monochrome variant: three original outline paths converted losslessly from vector PDF into SVG. Original transforms retained; canvas trimmed to remove page padding. Black paint replaced with currentColor. No tracing or typography substitution. |
| Tet+ | Tet's current [official Tet+ user guide](https://www.tet.lv/images/tet-palidziba/tet-tv-plus-lietosanas-rokasgramata.pdf), cover page 1, top-left wordmark | Two original vector outlines extracted from the cover SVG representation, including the genuine joined lettering and original plus. Original PDF transforms retained. Colour/gradient presentation reduced to currentColor; no path reconstruction. Verified visually against the current public [Tet+ homepage](https://www.tet.plus/). The old 2024 `tettvplus_logo.svg` URL now returns HTML and was not used. |
| Disney+ | Current public [Disney+ website](https://www.disneyplus.com/), exact `DisneyPlusLogo` component (`data-testid=disney-plus-logo`, viewBox `0 0 736 402`) | All nine original vector path strings retained without rounding, tracing or redrawing. White paint inherits currentColor. The public JS bundle's exact URL and SHA-256 are recorded in the provenance manifest. Visually cross-checked with [Disney's official 2024 logo press page](https://press.disneyplus.com/about/disney-plus-logo-2024). The favicon, which is not the full wordmark, was not used. |

`assets/logo-originals/manifest.json` records original-source hashes, source URLs, path counts and final SVG hashes. `assets/logo-originals/*-vector.svg` are the locally retained extracted vectors; `assets/icons/{go3,tet,disney}.svg` are their identical runtime-ready copies. The official Go3 vector PDF is retained for inspection. The complete Tet guide and Disney website script are not redistributed because they contain unrelated content; their original bytes are hashed for provenance.

All downloads occurred on 22 October 2026. Public branding documents/components were accessed without accounts or private streaming APIs. These URLs are documentation only; the launcher never requests them at runtime. No external fonts, scripts, images or CDN are referenced by the new SVGs.

## Optical sizing audit

Logos retain `xMidYMid meet` and their natural aspect ratios. A common centred icon holder provides alignment. The selected tile's existing 3 px lift and 1.06 enlargement are preserved. SVG flex shrinking is disabled so wide wordmarks cannot be squeezed inside the holder.

| Dock logo | Nominal SVG box at 100% | Decision |
|---|---:|---|
| Netflix | 61 × 61 px | Existing genuine N geometry retained. |
| Go3 | 90 × 39 px | Genuine wordmark; trim original page whitespace. |
| Tet+ | 94 × 32 px | Genuine wide joined-letter wordmark. |
| YouTube | 68 × 68 px | Geometry retained; small optical increase from 64 px. The play-button silhouette occupies the native viewBox. |
| Spotify | 62 × 62 px | Geometry retained; slight optical reduction from 64 px. |
| PC | 64 × 64 px | Existing monitor outline retained; no change needed. |
| HBO Max | 88 × 88 px | Existing HBO geometry retained; increased box compensates for substantial vertical whitespace around its horizontal wordmark. This is the existing compact HBO mark, not a redesigned Max logo. |
| Disney+ | 104 × 57 px | Genuine full wordmark and arc; extra width preserves letter clarity. |

These are SVG boxes, not identical painted bounds. Preserving perceived size requires different boxes for tall symbols and horizontal wordmarks. All Apps uses the same nominal dimensions; launch screens scale the same artwork uniformly by 1.7. Preferences' application picker uses the same All Apps renderer. Text-only selectors remain text. All icon-bearing screens call the same canonical Home.icon function.

Selected logos inherit white; unselected logos inherit #959aa0. The existing hover tint, focus outline and accessibility labels remain. 75% and 125% icon settings are checked for fit. Visual inspection is from the 1920×1080 browser render; actual television viewing-distance legibility remains a later hardware validation, without any TV connection in this phase.

## Copyright and trademarks

These three official logos are **not CC0 assets**. Copyright/trademark rights remain with Go3/TV3, Tet and Disney respectively. A public download or publicly served component does not grant a blanket redistribution or modification licence. They are included here as local app-identification assets in this personal browser prototype, with source attribution and minimal monochrome adaptation; no affiliation, endorsement or ownership is claimed. Do not treat this project as a new licence for the marks. Before public/commercial distribution, review each owner's applicable permissions and branding rules, including monochrome treatments. Other existing Simple Icons assets retain their bundled CC0 notice; trademark rights remain separate.

The superseded rough vectors exist only in the explicit test/review fixture `tests/fixtures/logo-before-v0.3.0.json` and the before/after comparison. They are removed from the runtime icon map. Review images show actual SVG browser rendering, not AI-generated logo approximations.
