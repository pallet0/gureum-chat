# macOS Test App Design

**Date:** 2026-12-02
**Scope:** A directly executable macOS test app for a friend's Mac.

## Approved direction

Keep the existing Electron app and add macOS app builds. The user chose to make
the `.app` first and will use a friend's computer for real macOS testing.
The friend's CPU architecture is unknown, so produce separate `arm64` and `x64`
builds. This is a test delivery, with ad-hoc signing and no notarization.

## Approach

Build on macOS GitHub Actions runners, using the repository's locked Electron
31.7.7 and electron-builder 24.13.3. Package a `.app` directory with Developer ID
signing disabled, then use builder's pinned `@electron/osx-sign` dependency to
ad-hoc sign nested code and verify the finished bundle. This avoids relying on
the newer builder behavior for `mac.identity: "-"`.

Deliver each app inside a ZIP made by macOS `ditto`, preserving executable modes
and framework symlinks. Upload the ZIP, not the raw `.app` directory, as an Actions
artifact. Use a dedicated build branch; do not publish a release or change main.

The alternatives are building directly on the friend's Mac (requires a Node/npm
development setup there) and building an unsigned bundle on Windows (cannot
perform macOS signing or launch checks). macOS CI is the proposed delivery path
because the user is currently working on Windows.

## Boundaries

- Preserve the phone app, Firebase message schema, renderer behavior, and Windows
  build command. Existing overlay window and Control shortcuts are the first
  macOS test baseline; do not invent platform changes before observing a failure.
- Use the existing 512px PNG as the Mac icon.
- Require a valid local `renderer/firebase-config.js` before packaging. CI obtains
  the existing site's public Firebase client configuration over HTTPS. The file
  remains gitignored and is included in the app, as in the Windows build.
- The build must reject unsupported hosts/architectures, absent or malformed
  Firebase configuration, and an app archive missing required runtime files.
- Ad-hoc signing does not establish developer identity or remove Gatekeeper
  warnings. Document Apple's per-app Open Anyway procedure; do not disable
  Gatekeeper or request unrelated permissions.
- Keep repository documentation in English and user-facing app copy in Korean.

## Acceptance

1. Existing placement tests pass on Windows and macOS build runners.
2. Each architecture produces an ad-hoc-signed `.app`, passes strict `codesign`
   verification, and is archived with its executable permissions and symlinks.
3. The app archive contains the main/preload, renderer assets, placement module,
   and Firebase config, and excludes tests.
4. A native runner launch checks that the app stays running with network name
   resolution disabled, so CI never clears the production room on startup. It is
   a process smoke test, not proof of Firebase or presentation overlay behavior.
5. A friend-facing guide covers architecture choice, opening the test app,
   presentation/fullscreen and external display checks, click-through, banning,
   all Control shortcuts, settings/log persistence, and feedback to collect.

Real PowerPoint/Keynote overlay behavior and downloaded-app first launch remain
manual acceptance checks on the friend's Mac.
