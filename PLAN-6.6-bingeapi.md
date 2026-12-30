# Home Cinema 6.6 — BingeAPI integration: implementation plan

> 6.6.0 shipped in `81c30ee`. See the [Samsung diagnostics and recovery checks](Diagnostics-6.6.md) for follow-up evidence. The proposed defaults in this plan remain gated.

## 1. Goals

Add **BingeAPI** (bingeapi.st) as a second streaming provider alongside CineSrc, with:

- automatic provider/server selection and cross-provider recovery;
- honest quality reporting (never badge 4K from server selection alone);
- auto English subtitles (built-in + OpenSubtitles fallback);
- per-device configuration (Samsung up to 4K, Mac starts at 1080p);
- new settings: Video Quality, Streaming Provider, Servers.

Keep Thunder disabled; do not auto-reintroduce VidRift/VidSrc on Samsung; keep 6.5.3 memory safeguards and 6.5.4 frame pacing on Mac; defer full 4K Mac renderer.

## 2. What the BingeAPI docs actually say (vs. task assumptions)

Verified against https://bingeapi.com/docs on 2026-12-30.

| Item | Task assumed | Docs confirm | Impact |
|---|---|---|---|
| Origin | bingeapi.com | `https://bingeapi.st` | Use `bingeapi.st` |
| Embed paths | — | `/embed/movie/{id}`, `/embed/tv/{id}/{s}/{e}` | Same TMDB id space as CineSrc (`mapped(show)`), good |
| `sub_lang=en` | ✓ | ✓ (`en` two-letter works) | OK |
| `sub_os=1` | ✓ | ✓ | OK |
| `resume=0` | ✓ | ✓ (every play starts at 0) | Home Cinema owns resume via `seek` |
| `autonext=0` | ✓ | ✓ | OK |
| `episodes=0` | ✓ | ✓ (hides browser) | OK |
| `download=0` | ✓ | ✓ | OK |
| Server list | Regulus/Yildun/Wezen/Sirius/Nashira/Tarazed | **Different numbers**: 95 Regulus, 87 Yildun, 84 Wezen, 80 Sirius, 88 Nashira, 94 Tarazed (plus 81/85/86/91/92/93/96) | Use `servers=` with numeric IDs, not names |
| 4K servers | 6 listed | Those 6 are "up to 4K"; Regulus is HEVC/H.265, "MIGHT NOT WORK IN SOME BROWSERS" | HEVC on Tizen is the #1 device-test gate |
| `servers=` ordering | — | tried first in given order, rest follow; unknown numbers skipped | Enables smart routing via ordered list |
| postMessage origin | — | `https://bingeapi.st`, `source: "bingeapi_player"` (events) / `"bingeapi_player_command"` (commands) | New origin + new source tags |
| Commands | — | `play,pause,toggle,seek,volume,mute,unmute,fullscreen,exitfullscreen` | No `setMuted`/`setVolume` (CineSrc-style); map `mute`/`unmute`/`volume` |
| Events | — | `play,pause,ended,time,duration,seek,volume,mute,unmute,buffering,fullscreen,exitfullscreen,serverchange,error` | `serverchange` gives active server name; `buffering` gives true/false |
| Samsung Regulus retest | Possible HEVC incompatibility | The provider lists H.265 as a possibility. Device traces also showed H.264. Four distinct Regulus titles advanced, including a successful retry after a stall. | Keep 95 then 87. Describe variable startup separately from codec capability. |
| Caption recovery | English guaranteed on every switch | BingeAPI documents `sub_lang=en&sub_os=1`. CineSrc does not document a matching language switch. | Reissue the English preference on each fallback URL as best effort. Never infer rendered captions. |
| Sandbox | CineSrc uses sandbox | Docs: **"Don't add a sandbox attribute"**; download button needs `allow-popups` | **Critical tension** — see §5 |
| Ad-free | claimed | claimed ("No ads") | Unverified until playback testing |
| Autoplay sound | — | browsers may start muted; tap to unmute | TV needs explicit unmute handling |

### 3. Architecture (current → target)

Current: `player.js` `launch()` builds a single CineSrc iframe (originURL), posts `cinesrc:command`, listens for `cinesrc:*` events. `providers.js` owns routing (`plan622`, `nextSource622`, `retryServer`). `audio.js` owns `retryServer`. Settings in `hub.js` `settings()`.

Target additions:

- **Provider abstraction**: a small `providerAdapter` interface with two impls: `cinesrcAdapter` (existing logic, refactored) and `bingeAdapter` (new). Each exposes: `buildURL(show, ep, pos, params)`, `origin`, `parseEvent(msg)`, `sendCommand(frame, cmd, args)`, `servers()`, `qualityCaps()`.
- **Routing engine** (extract from `providers.js`): unified `planRoute(providerPref, qualityPref, device)` returning an ordered list of `{provider, server}` candidates. Smart UHD chain:
  `verified previous source → BingeAPI 4K (Regulus 95, Yildun 87) → other 4K (Wezen 84, Sirius 80, Nashira 88, Tarazed 94) → best 1080p (BingeAPI HD / CineSrc Light) → CineSrc Comet → 720p`.
- **Quality state**: enum `{verified-uhd, capable-uhd, unknown}`. BingeAPI can never be "verified-uhd" from API alone (no resolution exposed) → at best "capable-uhd" for 4K servers, "unknown" for actual delivered resolution. CineSrc = "unknown". Only mark "verified-uhd" if device-side measurement confirms (Tizen media info) — not available in sandboxed iframe, so effectively deferred.
- **Cross-provider recovery**: on buffering/error, save pos, switch candidate, verify duration within tolerance (existing `resumeAt`/duration check), seek to pos−3s, re-request subs (`sub_lang=en&sub_os=1`), show non-blocking "Optimising playback…" overlay, debounce switches (min interval + max switches per session).
- **Settings**: three new menus — Video Quality, Streaming Provider, Servers (with capability labels). Thunder stays disabled; VidRift/VidSrc not auto-reintroduced on Samsung.
- **Per-device**: Samsung max 4K, Mac max 1080p initially; server perf history device-specific (already is, via `settings.reliability.*` keyed by show+device implicitly via localStorage per device).

### 4. BingeAPI player params (exact)

```
sub_lang=en
sub_os=1
resume=0
autonext=0
episodes=0
download=0
```

Plus `servers=<ordered list>` for smart routing. Home Cinema owns resume/episode progression/selection; hide download button. Subtitle sync controls where provider supports them (BingeAPI exposes timing adjust in player UI; we can't drive it via postMessage — only via `sub_url` for our own file).

### 5. Risks / blockers (must resolve before code or before making BingeAPI default UHD)

1. **Sandbox and navigation**. The production restriction `allow-scripts allow-same-origin allow-presentation` worked for the Samsung retests. Both providers share a restrictive frame policy with explicit origins. No popup, top navigation or download permission was added. Keep this boundary unchanged.
2. **4K verification impossible via API**: Neither provider exposes resolution/bitrate pre-playback. "4K verified" can only be set by device-side measurement (Tizen media info) which the sandboxed iframe can't provide. Realistically BingeAPI = "capable-uhd" max; "verified-uhd" effectively deferred until device-side probing exists. **Flag: honest state for BingeAPI is "capable-uhd"/"unknown", never "verified-uhd" from API.**
3. **Regulus startup on Tizen**. The original stall followed server selection. The same episode subsequently resumed at 123.23 seconds. Another title stalled after duration and recovered on retry. H4 fits the evidence, with the exact upstream cause unresolved. Successful H.264 samples do not establish HEVC decoding. Keep the existing Smart UHD order and sandbox. Retain the 22-second startup guard and check the reported server, since the provider may substitute another one.
4. **Ad-free claim unverified**: Treat as unverified until playback testing on real titles.
5. **Mismatched titles**: Sirius/Wezen "MIGHT SHOW MISMATCHED TITLES" — identity+duration gate must reject mismatches (already exists for CineSrc; reuse).
6. **Nashira/Tarazed have no built-in subs** — OpenSubtitles fallback (`sub_os=1`) must work; if OS fails, reject (no English subs gate).
7. **Autoplay muted on TV**: BingeAPI may start muted; need explicit unmute after first interaction.
8. **VPN/welcome page**: BingeAPI shows bot-check welcome page for VPN/data-centre IPs — may affect some setups.

### 6. Per-device configuration

| | Samsung | MacBook |
|---|---|---|
| Max quality | 4K | 1080p initially |
| Smart UHD | after verification | optional after perf test |
| BingeAPI | test Tizen compat | test embedded Chromium |
| History | shared | shared |
| Server perf history | device-specific (already) | device-specific (already) |

Mac 4K renderer remains a separate, performance-tested upgrade (4K ≈ 33.2 MB/frame vs 8.3 MB at 1080p). Not in 6.6.

### 7. Implementation increments (reviewable)

**Increment A — Provider abstraction + BingeAPI adapter (no routing change yet)**
- Extract CineSrc logic from `player.js`/`providers.js` into `cinesrcAdapter`.
- Add `bingeAdapter` (URL build, origin, event parse, command send) using `bingeapi.st`.
- Add `originURL`-style constant `bingeOrigin = 'https://bingeapi.st'`.
- Sandbox compatibility probe: load BingeAPI iframe under existing sandbox in a test page; record result. If it fails, stop and escalate (no weakening).
- Tests: adapter unit tests for URL building, event parsing, command mapping.

**Increment B — Settings menus**
- Add "Video Quality", "Streaming Provider", "Servers" to `settings()` in hub.js.
- New prefs: `settings.qualityMode66` (smart-uhd/smart-hd/auto/4k/1080/720/data-saver), `settings.providerMode66` (auto/bingeapi/cinesrc/personal), `settings.serverPin66` (auto or server id).
- Server list with capability labels: `Regulus — 4K capable · HEVC · Multi audio`, `CineSrc Light — HD · Previously reliable`.
- Keep Thunder disabled; don't auto-add VidRift/VidSrc on Samsung.

**Increment C — Unified routing engine**
- Refactor `plan622`/`nextSource622`/`retryServer` into a provider-agnostic router.
- Implement smart UHD chain + gates (identity+duration, English audio, English subs, no ad problems).
- Per-title successful-server memory (already partly exists via `settings.reliability.*`; extend to provider+server).
- Tests: routing order, gate rejection, fallback.

**Increment D — Cross-provider recovery + debounce**
- Save pos, switch candidate, duration check, seek pos−3s, re-request subs, non-blocking overlay, debounce.
- Watch history stays associated with episode regardless of provider.
- Tests: debounce, pos−3s seek, duration tolerance.

**Increment E — Quality state labels + quality info panel**
- Implement enum + UI badge rules ("4K verified" only on device-confirmed; otherwise "4K capable"/"Quality unknown").
- "Report a problem" action for unexposed fields.
- Tests: label mapping.

**Increment F — Mac integration**
- BingeAPI under embedded Chromium; max 1080p initially; reuse 6.5.3/6.5.4 safeguards.
- Per-device server perf history (already device-local via localStorage).

**Increment G — Tests + verification**
- Routing, fallback/debounce, quality-state labels, resume-position handling.
- Device verification: Regulus + Yildun on Samsung + Mac (quality, subs, audio, startup, buffering, ads, remote, sandbox).

### 8. Verification gates before making BingeAPI default UHD

Test Regulus and Yildun on real movies + episodes, both Samsung and Mac:
- delivered video quality / HEVC decoding on Tizen
- English subtitles (built-in + OpenSubtitles fallback, timing/sync)
- actual audio format (5.1/Atmos not guaranteed)
- startup time, buffering
- advertising (validate ad-free claim)
- remote-control compatibility
- sandboxed-iframe compatibility (without weakening protection)

If successful: BingeAPI becomes preferred UHD candidate; CineSrc Light + Comet remain reliable HD fallbacks.

### 9. Open questions needing provider-docs re-check

1. Whether BingeAPI works under a sandboxed iframe at all (docs say no). If not, BingeAPI cannot be used without weakening protection — escalate.
2. Whether `sub_lang=en` (two-letter) is accepted or whether `eng` is required. Docs say two-letter works; verify in playground.
3. Whether `volume` command accepts 0–1 float or only 1–100 percentage on all browsers.
4. Whether `serverchange` fires for the first server reliably (needed for honest quality state).
5. Whether BingeAPI exposes any resolution/bitrate via postMessage (docs don't mention it) — if not, "4K verified" stays deferred.
6. Whether the download page's `allow-popups` requirement can be satisfied without sandbox weakening (probably not — download button stays hidden via `download=0`, which is already the plan).

### 10. Out of scope for 6.6

- Full 4K Mac renderer (separate performance-tested upgrade).
- VidRift/VidSrc auto-reintroduction on Samsung.
- Thunder re-enablement.
- Real 4K verification via device-side probing (deferred).

## 11. What I will implement now (first increment)

Increment A only: provider abstraction scaffolding + BingeAPI adapter (URL build, origin, event parse, command map) + a sandbox compatibility probe note, plus unit-testable pure functions for URL building and event parsing. No routing change, no settings change, no player change. This keeps existing tests green while establishing the seam for later increments.
