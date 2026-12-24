# Tulsa King for Samsung TV

A standalone Tizen web app with a remote-controlled episode menu. The TV connects directly to the [CineSrc embedded player](https://cinesrc.st/docs). It needs internet access and works with the Mac switched off.

**Start with [TV](TV).** The bundled menu lists 39 episodes across four seasons. Availability depends on the provider. The project includes no episodes, subtitle files, accounts or streaming credentials. Use only content you are authorized to watch.

## Controls

| Remote | In the menu | During playback |
| --- | --- | --- |
| Left / right | Change season | Seek 15 seconds |
| Up / down | Select episode | Show position / focus provider controls |
| OK | Play or resume | Pause or play |
| Back | Exit | Return to menu when the app has focus |
| Red / yellow / blue | Restart / quality / auto-next | |

Progress is stored locally on the TV. See the [usage guide](Guide.md) for details and episode data attribution.

## Build and install

Use Tizen Studio with the Samsung TV extensions, the Tizen CLI on your PATH, and a local signing profile authorized for your TV. The widget targets Samsung TV 7.0 or later. Run these commands from the repository root after configuring developer mode on your own TV.

```sh
export TIZEN_PROFILE='your-profile-name'
./tools/build-tv.sh TV
sdb connect TV_IP:26101
sdb devices
tizen install -s TV_IP:26101 -n 'Tulsa King.wgt' -- "$PWD/TV/.buildResult"
tizen run -s TV_IP:26101 -p SeriesTV01.Player
```

Replace TV_IP with the receiver address and use the exact serial from sdb devices. If your SDK produces a different filename, use the generated WGT name. Keep signing keys and profiles outside this repository. Updating an installed app requires its original signing identity. Uninstalling can erase saved progress.

## Optional projects

- [Custom Home](CustomHome) is the companion launcher. Its Tulsa King tile opens SeriesTV01.Player. Build with `./tools/build-tv.sh CustomHome`. The personal library is empty in this copy. Asset credits are in the launcher directory.
- [Series for macOS](macOS/Source) is the earlier WebKit and AVKit player. Build on macOS with Swift and the macOS SDK using `./tools/build-mac.sh`. Open `.build/Series.app` and turn off **TV app** for Mac playback or AirPlay. The original build used Swift 6.1.2 on Apple Silicon.
- [Legacy TV companion](Backup/TV-1.0.3) requires the Mac relay. Replace the documentation addresses 192.0.2.10 with the Mac address in its config.xml and player.js, and 192.0.2.20 with the TV address in Relay.swift. Build using `FFMPEG_BIN=/absolute/path/to/ffmpeg ./tools/build-mac.sh` and `./tools/build-tv.sh Backup/TV-1.0.3`. Use a trusted LAN. The relay uses HTTP. This version shares the standalone app ID and is an alternative installation. The bundled hls.js light 1.6.13 license is in that folder.
- [Dod Pieci](Backup/dod-pieci-player) is the earlier independent TV player. Build using `./tools/build-tv.sh Backup/dod-pieci-player`.

## Test status

On a Samsung CU7172 the standalone app played 1920 × 1080 video with subtitles. Pause, play and resume worked. **Audio was silent during testing** and the cause remains unresolved. Full-series playback, automatic advancement and every remote model have not been verified. The external service may change or become unavailable.
