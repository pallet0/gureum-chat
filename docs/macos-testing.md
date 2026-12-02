# macOS test app

This build is for testing the existing overlay on a Mac. Fullscreen presentation
and display behavior still need to be checked on real hardware.

## Download the right app

Open **Apple menu → About This Mac** and check **Chip** or **Processor**.

| Mac | App ZIP |
| --- | --- |
| Apple silicon (M1 or newer) | `GuruemChatOverlay-mac-arm64.zip` |
| Intel processor | `GuruemChatOverlay-mac-x64.zip` |

In this repository, open **Actions → macOS Test App** and select a successful run
for the `codex/macos-test-app` branch. The workflow runs when that branch is
pushed. Once the workflow is also present on the default branch, a repository
maintainer can select **Run workflow** and choose the test branch.
Download the artifact for your Mac from the run's **Artifacts** section.

GitHub wraps the download in an artifact ZIP. Extract it first, then extract the
inner app ZIP from the table above. The result is `GuruemChatOverlay.app`. Keep
the whole app bundle together; you can move it to Applications before opening it.

## Open the test app

The app is ad-hoc signed, without a paid Developer ID or Apple notarization.
macOS may block the first launch. For the test build you received from the
maintainer, follow Apple's per-app procedure:

1. Try opening `GuruemChatOverlay.app` once.
2. Open **System Settings → Privacy & Security** and find the blocked app.
3. Select **Open Anyway**, then confirm **Open** when prompted.

See [Apple's opening instructions](https://support.apple.com/en-us/102445) for
the current procedure. If the app is reported as damaged or the option is
unavailable, send the exact message to the maintainer.

## Run the checks

Run only one overlay during testing. Each launch clears the shared server chat
history before listening for new messages; starting another overlay can clear
messages during someone else's test. Existing local session logs remain.

1. Open the app and confirm that the persistent **● 구름** badge appears at the
   top left, including when no messages are arriving.
2. On a phone, open [the chat site](https://gureum-chat.web.app), choose a nickname,
   and send messages. Confirm that bubbles appear at random positions, remain
   within the screen, and disappear after their display time. Send a short burst
   to check that no more than 12 bubbles stay visible at once.
3. In normal mode, click and advance the presentation through the overlay. The
   overlay should allow clicks to reach the app underneath.
4. Test the shortcuts below while another app has focus. Use **Control (⌃)** on
   the Mac keyboard. Record any shortcut that does not work or conflicts with
   another action.
5. Run PowerPoint or Keynote in slideshow/fullscreen mode. Send new messages and
   check the badge and bubbles. Switch between fullscreen and the desktop, and
   between Spaces, then repeat.
6. If available, repeat with an external display in both mirrored and extended
   modes. Record which display is the primary display and which shows the
   slides. The current overlay targets the primary display only; check whether
   the overlay remains visible over the actual presentation screen.
7. Change the font size and display time, ban a test nickname, quit, and reopen.
   Confirm that those settings and the ban persist. Clear the ban afterward and
   confirm that new messages from that nickname appear again.

| Shortcut | Expected result |
| --- | --- |
| `Control+=` / `Control+-` | Increase / decrease font size; show a brief indicator. |
| `Control+]` / `Control+[` | Increase / decrease bubble display time; show a brief indicator. |
| `Control+Shift+B` | Toggle ban mode. Click a bubble to block that nickname locally. Ban mode exits after 30 seconds; normal click-through resumes. |
| `Control+Shift+U` | Clear all locally blocked nicknames. |
| `Control+Shift+H` | Hide / show chat bubbles; the status badge stays visible. |
| `Control+Shift+Q` | Quit the overlay. |

Bans apply to nicknames on this overlay only. Font size, display time, and bans
persist; hidden-chat and ban-mode toggles reset on restart.

## Settings, logs, and feedback

The app writes `config.json` and `logs/chat-YYYYMMDD-HHMMSS.jsonl` under Electron's
`userData` directory. For this package, look first in
`~/Library/Application Support/guruem-chat-overlay/`. If it is absent, use
**Finder → Go → Go to Folder** to open `~/Library/Application Support/` and look
for `guruem-chat-overlay` or `GuruemChatOverlay`.

Each session log records received messages, including locally banned messages
marked `banned: true`. To report a problem, send:

- Mac model/chip, macOS version, and which app ZIP you used.
- PowerPoint or Keynote version, fullscreen/Spaces behavior, and display setup
  (mirrored or extended, primary display, and presentation display).
- Which checks passed or failed, the steps to reproduce, and a screenshot or
  exact launch error.
- The relevant session log, after checking the chat text it contains.

## Build on macOS

A local build requires macOS and Node.js/npm. From the repository root:

```sh
cd apps/overlay
npm ci
```

Supply the existing deployed app's Firebase client configuration as
`renderer/firebase-config.js`. This file is gitignored but must be present and
valid before packaging. Then build the architecture you need:

```sh
npm run build:mac:app -- arm64
```

Use `npm run build:mac:app -- x64` for Intel. The output ZIP has the corresponding
name from the download table and contains `GuruemChatOverlay.app`. The GitHub
workflow obtains the public Firebase client configuration from the existing
deployed site automatically.
