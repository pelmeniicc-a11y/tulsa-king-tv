# Home Cinema for Samsung TV and macOS (6.8.0)

Home Cinema runs directly on Samsung Tizen TVs. Browse shows and movies, choose episodes, save favourites, and resume playback without a Mac relay. [Read the remote guide](Guide.md) or open the [TV source](TV).

The app uses TVmaze for series metadata and CineSrc or optional BingeAPI for embedded playback. Selected classic films also support Internet Archive. Availability varies by provider. Only play content you are authorized to access.

Unpaired devices keep their library locally. Paired devices also send viewing records to your Series Cloud deployment. Recommendations are calculated locally. The optional Custom Home launcher receives a local progress summary. Search and playback make requests to external services. This repository excludes personal viewing data, signing credentials and device packages.

## Home Cinema 6.8.0

In **Settings → Audio & Video → Source selection**, choose a strategy for titles set to Auto. Existing title overrides and Samsung server pins still take priority. Explicit routing preferences are retained. The Mac uses Fast start when Smart Full HD is selected without a saved routing preference. Select Default for the previous behavior.

- **Smart** balances recent reliability, decoded dimensions, startup delay, buffering and English track indicators. **Fast start** gives more weight to speed and breaks cold Mac ties in favor of Light. **Maximum quality** gives more weight to measured resolution. All three use the existing device-specific BingeAPI list and Light and Comet, with no automatic 720p retry. CineSrc is asked for 1080p. BingeAPI manages its own quality. Strict Full HD still requires a measurable direct source.
- **Manual** uses Preferred server only. Auto in this field means Light. A provider reporting a different server stops playback. A pinned provider may still vary the quality of its stream.
- Silent startup deadlines adapt to the selected source's recent starts on the same title (6–12 seconds). A real buffering or server signal gets more time. Mac Chromium can try the next source after five consecutive low-resolution samples following a 20-second grace period. A 1920-wide cinematic crop is allowed. A source change retains the duration check and three-second rewind.
- **Info** distinguishes requested subtitles, enabled English tracks, active English cues and unverified tracks where measurable. Channel counts do not establish Dolby or surround layout. Opaque players may hide their tracks or render captions independently. No guarantee of 1080p, 4K, HDR, an ad-free feed, or English tracks on a particular embed.
- The 20-attempt history stays local. Turning off Remember track & server disables history-based selection. No cloud schema or Custom Home port changes.

### Candidate playback checks

The [developer lab](tools/provider-lab.cjs) runs only in a temporary copy of the Mac renderer. The original VidSpark, VidCore, ScreenScape, VidLink and EmbedWave probes were retired after repeated failures. Fourteen additional adapters are available for explicit retests. All fourteen failed on two different episode fixtures on the test connection, so the routine queue is currently empty. These observations are local to the test environment.

| Candidate | Observed during Mac checks |
| --- | --- |
| Gembed, FMOV | HTTP 404 |
| Stellar | HTTP 403 and frame refusal |
| Chillflix | Frame refusal and aborted load |
| Vidora | Sandbox notice, no advancing video |
| Mapple | Frame refusal and sandbox notice, no advancing video |
| VidKing | DNS lookup failed |
| Videasy | Sandbox notice |
| VidFast | Certificate validation failed |
| VidRock, VidNest, AutoEmbed | Frame policy errors |
| VidZee | HTTP 520 and frame policy error on separate attempts |
| VixSrc | HTTP 403 |

The six new adapters (Gembed through Mapple in the table) also failed movie checks. BingeAPI and CineSrc Light did not start in the isolated control runs, so a failed probe alone cannot establish that a service is offline. The lab records warnings separately and waits up to 25 samples for a player to start unless a request fails or navigation or a popup intervenes.

Run `bash tools/run-provider-lab.sh` with the signed app installed in your user Applications folder. Use `--provider=Videasy` to explicitly retest one named candidate using His Girl Friday, optionally adding `--night` for Night of the Living Dead or `--movie=TMDB_ID` for another authorized movie or `--episode=TMDB_ID:SEASON:EPISODE` with three positive numbers for an authorized episode. The provider receives the requested title identifier. No viewing database is read. The runner mutes audio, denies popups and downloads, and discards its temporary profile.

Results distinguish provider progress, advancing video frame counters, visible picture changes and English text tracks. An advancing clock alone can accompany a static warning screen. Check actual picture, dialogue, captions, controls, advertising and resume before considering any production integration. Retirement is reviewed manually in the lab registry. An explicit retest never promotes a provider automatically.

## Home Cinema 6.7.0

**Settings → Audio & Video → Playback target** controls this device. Balanced keeps existing quality recovery. Smart Full HD requests 1080p where possible and skips the 720p retry. Smart UHD prefers the established Samsung UHD order on Auto. Strict Full HD requires a measurable direct source with at least 1080 vertical pixels at startup. Data Saver requests 720p on Auto CineSrc. Embedded players can ignore requests, change quality, or withhold track information.

- **Binge HD + CineSrc** is an optional title setting. Markab and Yildun are ranked by title history, recent failures, startup delay and stability. The player can pick its own server. A confirmed stall can try the unused member once before Light and Comet at a requested 1080p. A rate limit reported to the Mac renderer pauses BingeAPI requests for the reported interval (up to one day, two minutes when unspecified). The TV may only receive a generic error.
- Open **Info** during playback or **Recent playback** in Audio & Video. Up to 20 recent source attempts are stored on this device. Turning off Remember track & server stops recording and ranking by that history. The local log excludes URLs, subtitles, media content and credentials. Mac Chromium samples dimensions, track language indicators and frame counts where available. English requests alone do not establish that dialogue or captions were received.
- **Report a problem** offers eight choices. Wrong episode stops playback. Other issues request a source switch when available. On TV press Down, select Report a problem, choose with arrows and confirm with OK. Back cancels.
- Auto skip is optional. Automatic intro and credits actions require matching cut timings. The early countdown uses playback time, honors Keep watching and avoids markers with a post-credits scene. Without a reliable match the regular prompt and end-of-episode behavior remain available.
- Paired builds include the last confirmed episode checkpoint (position, duration, time and numeric BingeAPI server when known) in the existing library record. When both devices change the same episode, matching checkpoint timestamps allow the newer edit to win, including a rewind. Device clocks should be accurate. Old clients retain the previous conflict policy. Custom Home still uses the trusted progress port.

Run all regression suites from the repository root with `for test in tools/*test.cjs; do node "$test" || exit 1; done`. The tests use synthetic profiles. Real provider availability, picture, audio and caption delivery require device checks.

## Home Cinema 6.6.0

**Settings → Audio & Video → Auto playback** changes automatic playback on this device. Default keeps your previous playback policy. To try the combined route, select **Smart UHD** on Samsung or **Smart HD + Binge** on Mac. A specific provider selected on a title takes precedence. Clear any per-title CineSrc server pin on Samsung to let Auto use the combined route.

- Samsung prioritizes Regulus and Yildun. Mac requests HD servers in the in-app Chromium player. **BingeAPI first choice** changes server priority. The provider can still pick another server. The existing video quality control applies to compatible providers, not the BingeAPI iframe.
- The combined route tries BingeAPI, then requests CineSrc Light and Comet at 1080p and Light at 720p. On recovery it backs up three seconds. A mismatched running time can prevent resuming. Selecting **BingeAPI** alone disables automatic cross-provider fallback.
- Press Down on the TV or move to the top edge of the Mac player for controls. **Info** reports what the provider exposes. **Report a problem** locally marks the reported server as unsuccessful when memory is on and switches to CineSrc. No report is uploaded.
- English subtitles are requested with OpenSubtitles fallback. Check language and timing during playback. The [BingeAPI player](https://bingeapi.com/docs/) controls its own tracks. “4K capable” describes a server, not measured video resolution. Availability, ad behavior and surround sound can vary.

## Home Cinema 6.5.5

Background show updates retry temporary failures once, then request episodes separately and keep cached cast and crew. Rate limits pause the queue. Failed updates get one delayed recheck. An isolated show failure no longer triggers the service warning. This release also includes the Mac in-app renderer and frame pacing fixes from 6.5.2–6.5.4.

## Home Cinema 6.5.1

**Top picks for you** highlights series. **New for you** includes recent series and films. Both keep the leading choice and look for different interests among close alternatives in the first ten. Companion talk shows receive less credit for sharing a franchise with a scripted series. Movie picks keep their existing ordering rules.

**Not interested** hides that title. **Dislike** and **Suggest fewer like this** also influence similar picks. On Samsung press Blue on a recommendation to rate, adjust or hide it for 30 days. Open History & ratings → Adjusted recommendations to clear a preference, or Not interested to clear a rating. On Mac right-click a card to make or clear an adjustment. A Mac card must be at least 70% visible for 1.8 seconds to count toward repetition control.

## Home Cinema 6.5.0

**Your release calendar** appears on Home when there are upcoming episodes for series you follow, and under **New & upcoming** on Mac. Dates use month-day. The app combines the schedule feed with episode guides already fetched for your library. A brief in-app notice on Home highlights shows airing today, at most once per UTC day. Dates depend on guide coverage and do not guarantee playback availability.

**Continue watching** supports removal without clearing progress. Right-click a title on Mac or use More on TV. To bring it back, open History, find **Removed from Continue Watching**, then choose Restore to Continue Watching.

Paired 6.5 devices share recommendation adjustments by title. Browsing impressions and playback settings stay local. Ranking gives more weight to matches supported by several favourites and less to a single cast overlap. Deploy the matching Cloud worker before updating clients. It retains adjustments when 6.4 clients sync viewing data.

**Storage & backups** shows an estimate of localStorage usage, the daily backup date when available and library totals. For a portable copy, choose **Cloud dashboard** in Mac Settings and export a backup. Keep exported files private.

Playback info shows sustained waits of at least three seconds when the player reports regular progress. Counts apply to the current source and exclude pauses and seeks. Direct players recheck language selection. The Mac VidRift window retries English audio selection after a reset. Embedded providers may withhold track details. A reported selection cannot confirm audible dialogue or caption rendering.

## Home Cinema 6.4.0

**New for you** combines recent movies and series with a personal match from the past 180 days. It skips titles already in the main picks. On Samsung, open **More options → Similar titles & recommendations** to browse related titles or adjust suggestions. Choosing **Already seen** here only changes recommendations. Use **Mark watched** to update history.

Turning off **Remember track & server** ignores automatic server history and stops recording new outcomes. Manual server choices still apply. Catalogue updates wait for browsing to resume before rebuilding franchise links.

## Home Cinema 6.3.3

Open **More in this franchise** on a title page to browse related movies and series. On Samsung, use **Left/Right** to browse and **Up/Down** to switch between release and storyline order. On Mac, use the order buttons above the row. The app remembers the choice on each device. Storyline order is available for curated timelines. Unplaced titles appear at the end, and series are ordered as whole titles.

On Samsung, pressing **Back** at the Home screen opens an exit prompt with **Stay** selected. Press **Down** and **OK** to leave. Custom Home 0.4.29 also fixes the noon and midnight clock display.

On Mac, use **⌘1–7** for the sidebar sections, **⌃⌘S** to toggle the sidebar, **⌘O** to open a local video and **⌘,** for Settings. **Playback → Audio & Video** opens the desktop playback preferences directly.

## Samsung playback

Smart HD requests 1080p on Light. A slow start or repeated stalls trigger one 720p retry at the saved position. If necessary, Auto can then try Comet. A recent failure can temporarily move Light behind Comet. Pinning a server in **More → CineSrc** keeps automatic retries on that server. Thunder, VidRift and VidSrc are excluded on Samsung.

Choose **Settings → Audio & Video → Video quality** to change the preference. Existing manual HD selections stay in place. Previous Auto settings start in Smart HD. Choose Auto again to let CineSrc choose the resolution.

Press **Up** or choose **Down → Info** during playback. The panel separates requested quality from decoded resolution. CineSrc does not report decoded resolution, buffer depth or audio format through its documented interface. Direct players show these details when available. Press OK or Back to dismiss the panel.

The loading screen shows the requested server and quality. On a slow start, Smart HD waits 20 seconds before retrying at 720p. A server rejection or explicit playback error can trigger earlier failover. The title page can show a server with confirmed playback in the past seven days. This is a hint, not a pin.

On Samsung, the Home Cinema heading shows pending sync, offline sync, pairing errors or full storage when applicable. Return Home after playback to let a pending library update apply. The show metadata banner is separate from cloud sync. Cached titles remain browsable during an outage.

### Known limitations

Server availability, actual quality and English tracks depend on the source. Direct Archive titles still need internet access. Avoid watching the same episode on two devices simultaneously. Verify playback, sound and remote behavior on your own TV before relying on a new build.

## Desktop in 6.2

Use the sidebar to browse, open My List or review History. Search with **⌘F** and use Discover to combine type, genre, year and network. People and theme matches depend on available metadata. **⌘1–7** jump to sections. Right-click a title for ratings, more or less like this, already watched and 30-day hiding. Refresh rotates suggestions. These adjustments stay on the device. Ratings and viewing records still sync for paired devices.

Click Home in the top bar to switch to Work. Work remembers a separate volume for compatible players and disables hover previews and automatic next episodes. The break timer is under Settings. **⌘H** hides the app and requests a pause. Changing the default audio output also requests a pause. External players may ignore these requests.

During playback use Space, arrows (15 seconds), M for mute, F for fullscreen, P for the floating window, I for an available cue and Esc to return. Native PiP and AirPlay need compatible direct video. Open video uses a separate local AVKit player. Local files and external browser sessions have no catalogue progress link.

## Franchise discovery

Home Cinema matches films and series against an offline Wikidata index when the catalogue loads or receives new titles. It also checks for explicit spin-off, sequel and prequel references, and for numbered or subtitled instalments with a matching cast or creator credit. The curated series links remain available for gaps in public metadata.

Top picks and Movie picks use strong viewing or rating signals and explain related titles with “Same franchise”. Cross-media matches carry less weight. A shared genre alone does not establish a franchise. Coverage depends on catalogue metadata and some relationships may be missing or inaccurate.

The app needs no metadata account or external profile lookup. To refresh the bundled public snapshot before packaging, run `python3 tools/franchises.py` from the repository root. This fetches public Wikidata statements only and regenerates `TV/franchises.js`. The app uses that snapshot offline until the next build.

### Verify a public Mac build

Prepare the assets with `python3 tools/prepare-artwork.py`. Use a fresh output folder outside synced Documents to avoid Finder metadata invalidating signature verification.

```sh
out="$(mktemp -d)/Home Cinema.app"
bash tools/build-desktop.sh "$out"
codesign --verify --deep --strict "$out"
```

This tests the public build. Your paired installation has its own private cloud configuration.

## Mac playback

CineSrc Light now uses the same Opera GX connection as VidRift. Move the pointer to the top edge for Home Cinema controls. Choose In app in the VidRift & Light window setting to use WebKit. CineSrc manages its own subtitles.

Top picks can now explain a match as “Same franchise” for linked series you liked or watched extensively. Watched and hidden titles remain excluded.

VidRift requests English subtitles on each new playback and retries when tracks load late. CC English means the player reports English selected. Actual caption delivery depends on the source. Use CC retry if selection fails. Turning captions off applies to this playback only.

VidRift in Opera GX remains the Mac default. Smart HD starts with a 1080p preference and can request 720p in the same VidRift session after a stall. CineSrc reopens at the saved point. Quality preferences are local. Use the quality menu in the player or Audio & Video in Settings.

Use **Info** or **⌘I** in Home Cinema to see playback details. With focus in the app, **I** opens details unless an episode prompt is active. Opera handles its own keyboard focus. Use **⌘P** for supported native video or **⇧⌘M** for the floating window. Work mode still suppresses previews and automatic advancement.

Choose **Play** or **Resume** as usual. On macOS, Auto starts with VidRift in Opera GX, then tries CineSrc Thunder, CineSrc Light, VidSrc and CineSrc Comet. The app remembers successful sources by title for seven days and temporarily lowers the priority of failed ones. Select a specific provider to pin it. Existing CineSrc server preferences are kept for manual use. Samsung continues using its own provider settings.

Leave Home Cinema running during playback. Opera handles video, fullscreen, subtitles, picture in picture and server controls. Use **Back** to return to the title. **Stats** shows the reported source, track labels and playback timing. **Switch source** moves to another provider at the last confirmed position. From Home Cinema, use **⌘J** to switch, **⌘K** to play or pause and **⌘I** for stats. The Work profile turns off automatic next episodes and uses its own app volume preference.

Only Opera GX is detected automatically. Settings → VidRift & Light window switches between Opera GX and an isolated in-app WebKit view. The in-app view is used if Opera GX is absent. Some sources stall in WebKit. The separate **Browser only** link has no Home Cinema progress link. English audio and captions are requested where offered. Provider availability, commands, picture quality, intro markers and audio languages vary. Use only material you are authorized to play.

### Privacy and verification

The Opera launcher uses a temporary private HTML page and an authenticated, single-connection WebSocket bound to 127.0.0.1. It removes the launch file after pairing or shutdown. Only playback options for the current title, controls and status travel over this connection. The player has no library or cloud credentials. Opera uses its normal browser profile, including its own history and site settings. The in-app player has an ephemeral data store. See the [VidRift player API](https://vidrift.net/docs/) and [VidSrc events](https://vidsrc.io/vidsrc/docs/).

Progress is accepted only from the active session for the matching title and episode. An initial seek alone cannot confirm playback. A conflicting runtime during resume stops playback to protect existing progress. The test suite covers fallback order, failed starts, mismatched progress, stale events, pause and Work mode. The optional Mac diagnostic flag `--verify-provider` plays a muted network test in an unpaired temporary app library and reports to provider-test.json in the app support directory. It can open an Opera tab.

## Audio & Video in 6.1

Open **Settings → Audio & Video**, or choose **Playback → Audio & Video** on Mac. Choose best available, prefer 5.1 or prefer stereo. English tracks take priority over other languages. Atmos priority applies only to explicitly identified tracks. The stereo fallback switch applies to known channel counts. English captions and the caption toggle apply to direct video. The video quality preference is sent to CineSrc, which determines the actual stream. A fixed MP4 has no alternate renditions.

Press Down during playback to open the controls. **Info** shows source metadata and **Denon** requests a read-only receiver check. **Audio** cycles compatible direct tracks. **Try other audio** switches CineSrc servers. The last direct movie format can appear on the title page. The player distinguishes verified layouts from a channel count. A source badge does not confirm the receiver output. Neither stereo upmixing nor a Dolby Digital Plus codec alone establishes Atmos.

For eligible Archive films choose **More → Provider → Archive**. Auto direct playback uses Samsung AVPlay when available, with HTML fallback on preparation or selection failure. Movies requiring the bundled sidecar captions stay on HTML. Mac uses WebKit with AVFoundation inspection. The embedded catalogue stays in CineSrc, which does not expose codec, channel, bitrate, language or layout information. Auto server choice uses observed startup time, success and failures within the last week. Manual selection overrides it. The app does not fetch private provider manifests.

Receiver diagnostics are opt-in. The Mac reads a private IPv4 address from a file named receiver in the existing Series Cloud application support directory. The private TV build requires receiverOrigin in audio.js and the same exact origin in config.xml access and connect-src. Use the paired receiver address on port 60006. Never commit the configured copy. A user request sends GetAudioConfig only, with no volume, routing or DSP changes. Available fields depend on the receiver, firmware and network permissions. Receiver readings stay local. An unavailable status can mean the TV blocked a local request.

## Series 6.0

Open **Home Cinema** on either device. In Settings, **Cloud sync** shows the sync state. Select it to sync now. Watch history, Netflix imports, My List, ratings, activity and resume positions sync across devices. Playback preferences, provider choices, searches and artwork caches stay on each device. Library continues to show My List only.

On Mac, use the mouse or arrow keys and Return, Space to pause, Escape to go back, Command-F to search, and Control-Command-F for full screen. AirPlay and Picture in Picture depend on native video support. The embedded provider controls its own media.

Open **Home Cinema → Cloud dashboard** on the enrolled owner Mac. Paste the one-time code into the dashboard. Use it to review history, disconnect devices and export a private backup. Import and restore replace the shared library. Export first and let any pending offline edits finish syncing.

See [cloud setup and builds](Cloud/README.md).

## Playback and responsiveness in 5.3.1

CineSrc controls the tracks inside its embedded player. Its [documented interface](https://cinesrc.st/docs) supports server preference but does not expose a language selector or guarantee English audio and captions.

For embedded playback, press Down, select **Try other audio** and press OK to switch sources. This restarts the player at the saved position and remembers the server choice for that title. Different sources may offer different cuts, languages or resolutions. Use More on the title page to choose another server. The native Archive player selects English audio and caption tracks when identified. Some Archive films have only an unlabelled original soundtrack.

The app reuses Home elements for focus changes, delays large artwork requests during rapid navigation and keeps cached recommendations for ordinary position updates.

## Series 5.2

Continue watching shows up to three active titles side by side. Left and Right select a title. OK plays it, Up selects Episodes or Details and Down browses recommendations. Focus stays on your choice until you move it.

## Series 5.1

Focused recommendations show a reason when one is available. Settings opens on History & ratings. Appearance & Playback includes optional intro prompt timing and a **Hide Skip intro after** control (Never / 5 seconds / 9 seconds). The credits card shows time remaining and lets you keep watching. See the [remote guide](Guide.md) for focus and playback controls.

## Series 5.0

Home puts the current episode and its progress over full-screen artwork. Press OK to resume, or Down for recommendations. Browse one row of five landscape cards at a time. Library contains My List only. Settings → History & ratings holds viewing history and feedback.

The episode guide and player use the same gold focus treatment. The credits prompt previews the following episode. Version 5.0.2 includes the poster fallback, a wider credits prompt and a compact Skip intro button. The application ID, storage format and Custom Home integration are unchanged.

## Playback markers

The player offers Skip intro and Next episode using bundled [IntroDB](https://api.introdb.app/open-data/) timing data. See [the guide](Guide.md) for remote behavior and fallback timing. Contains data from IntroDB (introdb.app), available under the ODbL. The adapted database in TV/segments.js is available under the same license. No playback lookup or additional account is required for these markers.

## Discovery

The bundled catalogue now contains 5,000 series and 10,026 films. Recommendations run on the TV. Home combines personal picks with related titles, favourite genres and exploratory shelves. Open More → More like this for related movies and series, or Settings → History & ratings → My activity for viewing trends. See [the guide](Guide.md) for ratings, privacy and limitations.

The release includes the generated [series catalogue](TV/catalogue.js), so building requires no private viewing export or metadata credentials. The catalogue joins TVmaze listings to the existing IMDb and TMDB mapping, supplements credits where available, and limits discovery to a subset of mapped shows. [Source credits and terms](TV/CREDITS.txt) apply. The artwork and episode guides for additional titles load on demand.

Run the regression checks with Node using `node tools/series-test.cjs` and `node tools/series-v4-test.cjs`. They use synthetic in-memory data.

## Display and playback

Continue Watching shows episode artwork and progress. Browse with stronger focus cues, live search results and session memory for shelves and episode selections. Settings → Appearance & Playback includes high contrast, reduced motion, progress visibility, seek intervals and the next-episode timer.

Update in place with the original signing identity and app ID to keep TV storage. Keep a private backup before updating.

## Build and install

Use Tizen Studio with the Samsung TV extensions, the Tizen CLI on your PATH, and a local signing profile authorized for your TV. The widget targets Samsung TV 7.0 or later. From the repository root, prepare the artwork with Python 3 and curl. This downloads 349 TVmaze images for the app and launcher and verifies their checksums. Enable developer mode on the TV before installing.

```sh
python3 tools/prepare-artwork.py
export TIZEN_PROFILE='your-profile-name'
./tools/build-tv.sh TV
sdb connect TV_IP:26101
sdb devices
tizen install -s TV_IP:26101 -n 'Series.wgt' -- "$PWD/TV/.buildResult"
tizen run -s TV_IP:26101 -p SeriesTV01.Player
```

Replace TV_IP with the receiver address and use the exact serial from sdb devices. If your SDK produces a different filename, use the generated WGT name. Keep signing keys and profiles outside this repository. Updating an installed app requires its original signing identity. Uninstalling can erase saved progress.

## Optional projects

- [Custom Home](CustomHome) is the companion launcher. Its Series tile opens SeriesTV01.Player. Build with `./tools/build-tv.sh CustomHome`. The personal library is empty in this copy. Asset credits are in the launcher directory.
- [Series for macOS](macOS/Source) is the earlier WebKit and AVKit player. Build on macOS with Swift and the macOS SDK using `./tools/build-mac.sh`. Open `.build/Series.app` and turn off **TV app** for Mac playback or AirPlay. The original build used Swift 6.1.2 on Apple Silicon.
- [Legacy TV companion](Backup/TV-1.0.3) requires the Mac relay. Replace the documentation addresses 192.0.2.10 with the Mac address in its config.xml and player.js, and 192.0.2.20 with the TV address in Relay.swift. Build using `FFMPEG_BIN=/absolute/path/to/ffmpeg ./tools/build-mac.sh` and `./tools/build-tv.sh Backup/TV-1.0.3`. Use a trusted LAN. The relay uses HTTP. This version shares the standalone app ID and is an alternative installation. The bundled hls.js light 1.6.13 license is in that folder.
- [Dod Pieci](Backup/dod-pieci-player) is the earlier independent TV player. Build using `./tools/build-tv.sh Backup/dod-pieci-player`.

## Source layout

Keep the script order in `TV/index.html` when packaging. These scripts share one page. `player.js` owns the current frame and playback clock. `hub.js` and `discovery.js` build browsing views. `providers.js` owns server selection and Smart HD recovery. `series.js` starts the TV UI and checks the playback clock. `playback-ui.js` and `cues.js` render controls. `sync.js` handles paired data, and `desktop.js` activates the Mac shell when its native bridge is present.

Keep the existing package ID and storage keys for in-place TV upgrades. `Backup/` contains legacy applications, separate from current release sources.

## Data and testing

See [credits](TV/CREDITS.txt) for the catalogue and asset sources. The catalogue is intended for personal, non-commercial use. Artwork belongs to its respective owners.

Run the regression suites with a recent Node.js version.

```sh
node tools/series-test.cjs
node tools/series-v4-test.cjs
node tools/series-cloud-test.cjs
node tools/series-tv-test.cjs
```

## Test status

Smart HD has been tested with simulated player events. Verification on Samsung hardware is pending. On a Samsung CU7172 an earlier version played 1920 × 1080 video with subtitles. Pause, play and resume worked. The player unmute fix restored audio. The standalone guide includes episode artwork and local watch tracking. Custom Home shows the latest shared resume point when available. Full-series playback, automatic advancement and every remote model have not been verified. The external service may change or become unavailable.

## Optional expanded catalogue

The base build works with the bundled metadata. Generate supplemental data locally before building to add up to 14,000 mapped shows, separate guide-only entries and 15,000 films. The generated data is excluded from this source release.

1. With Node 20 or newer run `node tools/fetch-catalogue.cjs` to populate a local pages directory. Keep this cache outside commits. The fetcher skips cached pages and can be rerun.
2. Provide an authorized movie export as movies.zip with a UTF-8 CSV first. Required columns are id, adult (False for included records), title, release_date, vote_count, keywords, original_language, poster_path, overview, runtime, popularity, genres, vote_average, cast, directors and backdrop_path. Use ISO dates and comma-separated lists.
3. Run `python3 tools/expand.py movies.zip pages > TV/expansion.js` from the repository root with Python 3.10 or later. Keep the generated file private. Rebuild the app.
4. Paired clients fetch a cached schedule via the authenticated catalogue operation. The optional TMDB_TOKEN worker secret enables weekly movie trends and recent and upcoming movie queries. Keep credentials out of the clients and source tree.

Show metadata comes from [TVmaze](https://www.tvmaze.com/api) under CC BY-SA. Movie data and artwork are subject to their source terms. This product uses the TMDB API but is not endorsed or certified by TMDB. A metadata match does not establish streaming availability.
