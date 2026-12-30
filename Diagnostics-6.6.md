# Samsung playback and recovery checks

Baseline `81c30ee`. The test package had its own app ID and local storage, a disconnected cloud client, no Custom Home sends and muted player commands. No changes were made to production preferences or sandbox flags. Diagnostics recorded timestamped message names (including unrecognized messages), selected safe scalar values, browser media events, response types and failure categories. Raw messages, addresses and signed URLs are excluded.

## Regulus on Samsung

These are test fixtures. All four distinct titles that **reported Regulus** advanced at least once. Times are seconds after launch, rounded from the receiving app clock. Browser media events were collected separately and can arrive in batches. The test allowed extra time on some failures, while production checks for startup timeout after 22 seconds.

| Fixture | Reported server | Server selected | Duration received | First time event | Result |
|---|---|---:|---:|---:|---|
| Tulsa King S3 E09 | Regulus | 2.59 | 3.94 | 7.15 | Advanced |
| Same episode, resume at 123 s | Regulus | 1.34 | 2.75 | 7.04 | First position 123.23 s, advanced to 129 s |
| Inception | Regulus | 1.73 | 4.35 | None | Buffering, no confirmed motion by 32 s |
| Inception retry | Regulus | 1.44 | 3.46 | 6.84 | Advanced |
| Amélie | Regulus | 1.80 | 4.21 | 11.12 | Advanced |
| The Matrix | Regulus | 1.50 | 3.19 | 7.11 | Advanced |
| His Girl Friday | Wezen | 2.96 | 4.63 | 9.80 | Provider substituted Wezen, excluded from Regulus count |
| Inception control | Yildun | 2.42 | 4.50 | 6.88 | Advanced |
| Tulsa King S3 E09 control | Yildun | 1.30 | 11.11 | 13.82 | Advanced |

Selected event excerpts, elapsed milliseconds from the app clock unless marked inspector.

```text
Inception first    1725 serverchange Regulus   2523 play   2524 buffering true
                   4345 duration 8884.08       20060 inspector XHR aborted    32200 no motion
Inception retry    1442 serverchange Regulus   3458 duration 8884.08   6844 time 0.35
                   7770 inspector loadeddata / canplay  readyState 4  videoHeight 1080
Tulsa resume       1339 serverchange Regulus   2753 duration 2317.73   7035 time 123.23
                   7320 inspector loadeddata / canplay  readyState 4  videoHeight 1080
```

| Hypothesis | Finding |
|---|---|
| H1 HEVC | Unproven. Successful Regulus and Yildun runs reported H.264. The browser accepted a sample HEVC MediaSource type, which does not prove decode. No codec failure was captured. No verified HEVC source was available through server preference alone. |
| H2 Missing title | Unlikely for the original episode. It played twice on Regulus. No 404 or empty-source event established an inventory gap. A substituted server cannot establish a Regulus failure. |
| H3 Stream initialization | Possible. One Inception attempt reached duration but lacked observed loadeddata, canplay and time. An XHR aborted around 20 s. No identified manifest failure or CORS denial established a cause. Generic responses do not identify a playlist. |
| H4 Transient startup | Best supported. The same episode, including the original resume point, and the same stalled film worked on retry. This does not isolate a provider outage from network or browser timing. |
| H5 Before the frame | Excluded for these runs. The frame received the expected title path, HTTP 200 and a player serverchange. The original run reached serverchange too. |
| H6 Navigation | Excluded as a server-specific rule. The Tizen allowlist and frame policy in 81c30ee name the shared bingeapi.st origin, independent of server ID. |

Keep the default and chain unchanged. A play event alone is insufficient. Verify progression before saving a position. No relaxed sandbox test was warranted. The [BingeAPI server list](https://bingeapi.com/docs/) specifies capability and priority, not guaranteed selection. [CineSrc options](https://cinesrc.st/docs) do not guarantee English captions.

## Persistence and recovery verification

| # | Result | Evidence |
|---|---|---|
| 1 | Pass | Samsung widget restarts with no manual pin. After 17 s of Yildun playback, On requested 87 first and played on Yildun. Off requested 95 first and played on Regulus. The route is rebuilt with remembered priority, not hard-locked. |
| 2 | Pass | Before seeding, a second title retained 95 first. After its own Yildun playback and restart, it selected 87 while the reported first title retained 95 first. |
| 3 | Pass | Real restarts plus simulated Mac and TV cloud clients. Local `settings.binge66.<show.id>` contains numeric server IDs with timestamp and failure flag. No device ID in the key. Physical isolation comes from separate local stores and cloud filtering. |
| 4 | Pass | Injected a Yildun server announcement in the isolated TV app, invoked the actual report handler and restarted. 87 failed, 95 and 84 led. The VM also checks the failed ID moves to the end. Provider substitution remains possible. |
| 5 | Pass within scope | Read-only comparisons found no changes to production viewing data. Tests exercised two-way cloud merge and the Custom Home progress message using a simulated receiver. The widget deliberately sent no live launcher updates. |
| 6 | Pass | Injected failure at 117 s, asserted 114 s on the replacement URL and no additional rewind for an unconfirmed retry. |
| 7 | Pass for request | Samsung report path and synthetic switches include `sub_lang=en` on replacement requests. CineSrc consumption and displayed subtitles remain unverified. |
| 8 | Pass | Samsung diagnostic handler exposed the optimisation notice while loading Light. Simulated trusted play events cleared it on the TV and Mac. Stale Mac frames were ignored. |
| 9 | Pass | Two rapid failures wait for a single forward switch. Eight-second automatic debounce and four-switch ceiling per route, not a global timer. Manual switches bypass the interval. This chain has only three cross-frame steps. |
| 10 | Pass for duration | Missing duration defers confirmation when a reference exists. A 2600 s replacement for 2301 s was blocked. Tests cover both sides of min(90 s, 5% of reference). Duration alone cannot identify equal-length content. |
| 11 | Pass | The same title, season and episode storage key advanced to 120 s after recovery. No provider component in the key. |
| 12 | Pass | A frame removal spy read 117 s from storage at teardown before the replacement started at 114 s. |

The success threshold is 15 accumulated seconds of advancing samples. A success is preferred for seven days. Failure demotes a server for one hour, including a reported pinned server. Switching memory off ignores the records without erasing them. Automatic failure previously called the success path, and a manual switch could incorrectly reward the server. These are now distinct from an explicit report.

Run all suites from the repository root with `for t in tools/*test.cjs; do node "$t" || exit 1; done`. To reproduce the hardware checks, use a separate signed test ID, disable cloud and launcher writes, log only safe event metadata, and keep the shipping iframe policy. Clear manual preferences before measuring remembered order. Record the actual serverchange separately from the requested first ID. After a successful run, close and relaunch the test app with the same storage. Repeat with memory disabled and with a second title. Do not copy test storage to a paired app.
