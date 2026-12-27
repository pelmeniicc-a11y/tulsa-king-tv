# Series Cloud and Desktop

This is a single-household service. The public source uses a non-routable placeholder. Local playback and browsing work without pairing. Never commit your own installation values, private exports, built apps or signing profiles.

## Build

1. Deploy Cloud/worker/index.js as a module Worker with a D1 binding named DB. Apply Cloud/drizzle/0000_library.sql once. For Sites, copy worker and drizzle into the ESM Worker project and include the migration directory in the build output.
2. Generate an owner key with at least 32 cryptographically random bytes encoded as URL-safe base64 without padding. Store the key with no trailing newline in the owner Mac's ~/Library/Application Support/Series Cloud/owner, directory mode 0700 and file mode 0600. Set the Site secret BOOT_HASH to the lowercase SHA-256 hex digest of the key's UTF-8 bytes. Deploy after setting it. Require HTTPS. Verify unauthenticated POST requests to /api return 401 before adding records.
3. In a private build copy replace https://series.example.invalid with your Site origin in TV/config.xml, TV/sync.js and macOS/Desktop/main.swift. Keep the public checkout sanitized.
4. Run python3 tools/prepare-artwork.py. Use tools/build-desktop.sh with an output path such as "$HOME/Applications/Home Cinema.app" on a Mac with Swift and WebKit. Build to a fresh path outside cloud-synced folders. The script signs locally for this Mac. Keep the previous app backed up.
5. For Samsung use tools/build-tv.sh TV with the original signing profile. Install in place without uninstalling. Keep the Custom Home ID, Series ID and trusted message port unchanged.

## Pairing contract

Use a private provisioning script and HTTPS POST /api with JSON and an Authorization Bearer header. Keep credentials out of command history, logs, URLs and builds. Use a separate deployment for each household.

- Before pairing, back up each device. Seed a new empty deployment once as owner using op sync, rev 0, and data containing the Series storage map of strings. Include library.v1 with at least one title, feedback.v1, netflix.v1, netflix.extra, activity.v1 and maze title records for last, duration, position and watched only. Omit settings and migration flags. Read it back with op sync and compare before connecting another device.
- As owner request op ticket with numeric type 0 for TV, 1 for Mac or 2 for dashboard. Each ticket expires after five minutes. Pass the ticket privately to SeriesCloud.pair in the app's local main frame through the authorized TV developer session. For Mac write the ticket without a newline to the private file enroll alongside owner before starting the app. It is consumed on launch. A different nonempty local library blocks initial replacement. Reconcile it privately before pairing.
- Apps exchange tickets for individual random bearer credentials. The server stores hashes. The local apps retain credentials in their own Web storage. Protect developer access and the Mac account. A dashboard session can manage devices and backups. Sign out after use and disconnect lost devices. Rotate the owner key and redeploy if compromised.
- The public HTTP surface serves the login page. Authentication protects records. This is server-readable storage, not end-to-end encryption. The owner and hosted service can access records. Exported JSON contains personal information.

## Sync and recovery

The clients poll about every 15 seconds while active and attempt synchronization on pause and exit. Resume after an abrupt quit can lag until the device reopens. Offline edits stay local. Revision checks reject stale writes. Unrelated edits merge by record and title. For competing changes to the same field the already accepted cloud change wins. Return Home to apply changes deferred during playback. Avoid watching the same episode simultaneously. The server retains up to 20 recent revisions. Frequent progress saves can turn that window over quickly. Keep independent backup exports.

Run node tools/series-test.cjs, node tools/series-v4-test.cjs and node tools/series-cloud-test.cjs from the repository root. The cloud tests use synthetic in-memory devices.
