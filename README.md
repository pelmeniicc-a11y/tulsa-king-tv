# Series 5.1.0 for Samsung TV

Series runs directly on Samsung Tizen TVs. Browse shows and movies, choose episodes, save favourites, and resume playback without a Mac relay. [Read the remote guide](Guide.md) or open the [TV source](TV).

The app uses TVmaze for series metadata and CineSrc for embedded playback. Selected classic films also support Internet Archive. Availability varies by provider. Only play content you are authorized to access.

Watch history, recommendations and backups stay in the app on your TV. The optional Custom Home launcher receives a local progress summary. Search and playback make requests to external services. This repository excludes personal viewing data, signing credentials and device packages.

## Series 5.1

Home remembers the selected button for each title during the session; wrapping past Resume/Episodes shows “Title n of m in progress”. Focused recommendations show a reason when one is available. Settings opens on History & ratings. Appearance & Playback includes optional intro prompt timing and a **Hide Skip intro after** control (Never / 9 seconds). The credits card shows time remaining and lets you keep watching. See the [remote guide](Guide.md) for focus and playback controls.

## Series 5.0

Home puts the current episode and its progress over full-screen artwork. Press OK to resume, Right then OK for episodes or film details, or Down for recommendations. Browse one row of five landscape cards at a time. Library contains My List only. Settings → History & ratings holds viewing history and feedback.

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

## Data and testing

See [credits](TV/CREDITS.txt) for the catalogue and asset sources. The catalogue is intended for personal, non-commercial use. Artwork belongs to its respective owners.

Run both regression suites with a recent Node.js version.

```sh
node tools/series-test.cjs
node tools/series-v4-test.cjs
```

## Test status

On a Samsung CU7172 the standalone app played 1920 × 1080 video with subtitles. Pause, play and resume worked. The player unmute fix restored audio. The standalone guide includes episode artwork and local watch tracking. Custom Home shows the latest shared resume point when available. Full-series playback, automatic advancement and every remote model have not been verified. The external service may change or become unavailable.
