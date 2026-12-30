# Home Cinema for Samsung TV and macOS (6.6.0)

Open **Home Cinema** from Custom Home. The TV can run independently. Internet is required for playback, remote artwork and guide updates.

## Home Cinema 6.6.0

**Settings → Audio & Video → Auto playback** changes automatic playback on this device. Default keeps your previous playback policy. To try the combined route, select **Smart UHD** on Samsung or **Smart HD + Binge** on Mac. A specific provider selected on a title takes precedence. Clear any per-title CineSrc server pin on Samsung to let Auto use the combined route.

- Samsung prioritizes Regulus and Yildun. Mac requests HD servers in the in-app Chromium player. **BingeAPI first choice** changes server priority. The provider can still pick another server. The existing video quality control applies to compatible providers, not the BingeAPI iframe.
- The combined route tries BingeAPI, then requests CineSrc Light and Comet at 1080p and Light at 720p. On recovery it backs up three seconds. A mismatched running time can prevent resuming. Selecting **BingeAPI** alone disables automatic cross-provider fallback.
- Press Down on the TV or move to the top edge of the Mac player for controls. **Info** reports what the provider exposes. **Report a problem** locally marks the reported server as unsuccessful when memory is on and switches to CineSrc. No report is uploaded.
- English subtitles are requested with OpenSubtitles fallback. Check language and timing during playback. The [BingeAPI player](https://bingeapi.com/docs/) controls its own tracks. “4K capable” describes a server, not measured video resolution. Availability, ad behavior and surround sound can vary.

## Home Cinema 6.5.5

**Show updates** retry automatically and fall back to a different episode set without losing credits already cached for the show. If a refreshed guide has no usable episodes, the previously cached episodes remain playable and the app keeps the saved credits.

**Mac in-app renderer** renders video inside the desktop app with a bounded frame reader so a single heavy frame cannot stall the main thread. Pacing fixes keep playback in step with the OS clock across the in-app renderer, the Opera player path and the local relay. The frame-memory tooling and renderer packaging were updated to match.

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

## Home focus

```text
             Top menu
                ↑ ↓
         Episodes or Details
                ↑ ↓
    Title 1 ↔ Title 2 ↔ Title 3          OK to play or resume
                ↑ ↓
        Recommendations                  Left / Right to browse
                ↑ ↓
            More rows
```

With multiple active titles, press Left or Right to switch shows. Press Up then OK to open the episode guide or film details. Up twice reaches the menu. Without an active title, Up from the first row goes directly to the top menu. Settings opens on History & ratings. On Not interested, use Blue → Clear rating to restore a title. When focus wraps past Resume/Episodes to another in-progress title, a notice reads “Title n of m in progress”.

## Navigation

- With one title in progress, Right selects Episodes or Details and Up reaches the top menu.
- Press Down for recommendations, then Up to return.
- Up and Down move between shelves. Left and Right move between titles. Press Up above the first shelf to reach Home, Movies, Series, Library, Search and Settings.
- On a browsing row, OK opens the title page with Play or Resume highlighted. Green saves a title. Blue opens ratings. Choose a rating with Up or Down and press OK. You can also open More → Rate. The next shelf redraw uses your new preferences.
- On the title page use Left and Right to select Play, My List or More. Press Down to choose a season with Left and Right, then Down again to choose an episode. OK plays the selected episode. More contains playback preferences and ratings. Play uses the recommendation. Green toggles watched, Red restarts, Yellow changes preferred quality, Blue toggles auto-next.
- In playback, OK pauses or plays. Left and Right seek 15 seconds by default. Hold to accelerate on remotes that send repeated presses. Up shows playback information and timing. Down opens the player bar. Back dismisses it or leaves playback. Player mute affects only playback.
- In Movies, Yellow searches films locally. From Home, Yellow also searches TVmaze for shows. Series data and movie years may differ from a provider's listing.

## Intro and credits

- When Skip intro is visible, press OK to jump to the episode's timed intro end. Back dismisses it. Play/Pause remains available on the media key. Outside a prompt, OK still toggles playback.
- During credits, OK on Next episode starts the following episode. Left selects Keep watching, Right returns to Next episode. Left then OK dismisses the prompt. While the card is visible, dismiss it before seeking. The time shown is the estimated time to the end of the video, when enabled. A known post-credits scene takes priority. Back hides the prompt and lets the credits play. The existing Auto-next setting and countdown still apply at the actual end.
- During series playback, Down opens the player controls. Navigate right past Audio to Next episode. Using this before the credits keeps normal progress tracking. The final available episode has no Next episode button.
- The player uses local IntroDB timestamps. Some edits differ. If no suitable credit timestamp exists, a manual prompt appears in the final 4% (at most 75 seconds) unless credits are marked absent. Without a usable intro marker the player retains normal seeking and does not guess an intro length. A prompt alone never triggers a jump.

## Netflix list and ratings

Imported list records appear in My List. Double thumbs-up maps to Love this, thumbs-up to Like and thumbs-down to Dislike. Library contains only My List. Settings → History & ratings separates Liked, Disliked and Unlinked Netflix titles. Unlinked entries are kept out of preference scoring. Metadata and playback availability vary by title. Private exports and local app snapshots should stay out of public packages.

## Continue Watching

Open More → Remove from Continue Watching to hide a title without losing your history. Reopen it from Settings → History & ratings → On this TV and use More to restore it, or play again. Continue Watching follows saved progress. Other shelves remember the selected episode during this session.

## Search

Typing shows local matches immediately. Outside Movies, searches of two or more characters also send the text to TVmaze after a short pause. Press Right from the last keyboard column to choose a match, or Find to browse separate Series and Movies shelves. Back returns to the keyboard. The TV stores up to four recent searches separately from watch backups. Clear them in Settings.

## Appearance & Playback

Skip intro defaults to Always with no timeout. Once per episode prevents another prompt when revisiting the intro during the same app session. The optional five- or nine-second timeout hides the button without seeking. Back dismisses it. Holding seek shows the current ×2 or ×4 speed on supported remotes.

Use Left or Right to adjust each setting. Focus glow, high contrast and animations have individual switches. Reduced motion also suppresses automatic previews. The preview switch in Settings retains its value.

- **Smart** shows progress during pause, status, seeking or controls. **Always** leaves a thin line during playback. **Minimal** shows the line only with controls. Progress requires a known duration.
- The player bar closes after 4, 6 or 8 seconds. Seek steps are 10, 15 or 30 seconds. Remaining time and estimated finish can be switched off individually. Finish time uses the TV clock and assumes uninterrupted playback.
- Enable Auto-next under More to advance after a confirmed episode end. Choose a 5, 10 or 15 second countdown or Immediate. OK selects Play now. Right then OK cancels, as does Back. The default countdown is 10 seconds. A provider that sends no end event cannot trigger it.

## Discovery and ratings

- Home shows Top picks for you when viewing data or positive preferences are available. With no history it starts with top-rated titles. Shared actors, creators, genres or themes can appear under a recommendation. Different shelves appear depending on available matches.
- Open a title and select More → More like this for related series and films. Back from those shelves returns to the original title. Some suggestions share a cast member rather than a genre.
- Love this has the strongest positive weight. Like favours similar titles. Dislike reduces related scores. Not interested hides the title from discovery without deleting progress. Open Settings → History & ratings → Not interested, then Blue → Clear rating to restore it. Search and personal history remain accessible.
- The TV considers viewing dates, distinct Netflix episode matches, completion, repeat visits, My List, explicit ratings, genres, themes, credits, decade and available language and country data. Repeated short starts may reduce a score slightly after a month. Removing a card from Continue Watching does not record a dislike. Franchise grouping uses title patterns and can miss related titles.
- Watch again can include imported movie entries even when completion is unknown. Recently added draws from the new catalogue, sorted by premiere date. The catalogue is a snapshot, not a live list of provider releases.

## Settings → History & ratings → My activity

Select the My activity card. Left and Right switch between Overview, My taste, Most watched, Monthly and Recent. Up and Down page through long lists. Back returns to History & ratings.

TV time is an estimate based on confirmed playback advances since 4.4. It excludes large jumps and saves when leaving playback. Abrupt interruptions can lose time. Monthly counts use available matched episode dates and other imported entries. Duplicate episode dates may already have been collapsed by import. Most watched combines imported counts with TV episode flags, which can overlap. Recent lists the latest activity per tracked series and imported film or other entry.

Activity is saved locally, included in snapshots and synchronized on paired devices. Older snapshots predate the new time counters. Restoring one replaces current activity along with the other saved data. Playback providers, artwork hosts and TVmaze still receive their usual playback, image, search and metadata requests.

## Recommendations and updates

For You and Movie picks use viewing frequency, saved titles, ratings, genre and theme overlap, and available actor and creator credits. These are local ranking signals. The app does not infer a completion from a Netflix date. A title in the history-only group opens a search with its name filled in. Use the date and year to check ambiguous matches.

The TV checks followed, played and imported shows when opened, skipping titles updated within 24 hours. Updates pause during playback. Use Settings → Refresh seasons & episodes for an immediate check. The new episodes shelf opens the latest qualifying aired episode. Select the normal show card to return to your prior point.

## Playback choices

CineSrc is the default. Choose Light or Comet from More. For eligible Archive classics use Provider to choose CineSrc, Archive or Auto + Archive. The last choice opts into switching to the Archive version after a 25-second active stall, even if captions are absent. An explicit provider error or blocked playback does not trigger a switch. A different cut may need Start over. Archive files have fixed quality.

The playback bar offers Mute, CC and Audio. CineSrc controls its own captions and available audio languages. On direct video the app cycles exposed tracks. Night of the Living Dead has an automatic English caption file. Timing and recognition may vary. Blue toggles direct captions.

## Backup and restore

Settings → Save private backup creates a verified manual snapshot on the TV. A separate snapshot is made on app startup if the daily copy is missing or over 24 hours old. Restore requires two OK presses and reloads the app. It replaces current positions, watched flags, list, ratings, imported history and saved playback preferences. Undo last restore retrieves the pre-restore snapshot. Disposable metadata and server IDs are excluded.

The TV snapshots are local to the app. Uninstalling or clearing storage may delete them. Keep a separate private copy for recovery. Never include personal data or signed widgets in a public repository.

## Sources

TVmaze supplies TV metadata. Movie records use athanasso/movie-tv-offline-database and prust/wikipedia-movie-data. See TV/CREDITS.txt for attribution and licensing. A catalogue entry is not a guarantee of stream availability.


## Earlier versions

### Tulsa King 2.1.0 · Samsung TV

Open Tulsa King in Custom Home. The TV needs internet access. You can shut down the Mac. The older Series Dock app is optional and its TV app checkbox belongs to the previous companion version.

#### Continue watching

The guide opens on your last episode, or suggests the next unwatched one when you finish. Press Play or Play/Pause from the menu to jump straight to the suggestion. OK opens the highlighted episode. The Green button marks the selection watched or unwatched. Marking watched clears its saved position.

The app marks an episode watched at 95% or when playback ends. Existing positions are preserved. Earlier versions did not track completion. Remaining time is approximate until playback provides a duration. The TV stores your history locally. Custom Home 0.4.26 caches the latest recommendation received from the player when both apps are running and signed by the same author.

#### Remote

- Left and right change season. Up and down select the episode.
- OK opens the episode or resumes from the timestamp shown. Red restarts it.
- Yellow cycles Auto, 1080p and 720p preferences. Blue toggles automatic next episode.
- During playback, OK toggles pause. Left and right seek 15 seconds. Up shows elapsed time. Down toggles the playback bar. Use Left and Right to select a control and OK to activate it. Up closes the bar. Back returns to episodes. Back again exits.
- If the provider is unavailable, return to the menu and retry. The TV app relies on CineSrc and its available tracks. Quality is a preference, not a guarantee.

The menu contains 39 Tulsa King episodes across four seasons. Playback positions and preferences are stored on this TV. Mac progress is separate. This standalone version has no Mac relay or LAN address dependency. The app does not set TV or soundbar volume. The working player unmute command is retained.

Episode titles from [TVmaze](https://www.tvmaze.com/) via [the show listing](https://api.tvmaze.com/singlesearch/shows?q=tulsa%20king&embed=episodes), adapted into a local episode list under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). Playback uses the [CineSrc embed interface](https://cinesrc.st/docs).
