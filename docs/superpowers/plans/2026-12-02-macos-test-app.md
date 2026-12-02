# macOS Test App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Apple Silicon and Intel macOS test apps for a friend's computer.

**Architecture:** Preserve the Electron runtime and add a macOS-only build script.
macOS CI packages, ad-hoc signs, verifies, and ZIPs each app. A dedicated branch
build produces downloadable test artifacts without publishing a release.

**Tech Stack:** Existing locked Electron 31.7.7, electron-builder 24.13.3,
@electron/osx-sign, Node test runner, GitHub Actions macOS runners, ditto.

**Spec:** `docs/superpowers/specs/2026-12-02-macos-test-app-design.md`

## Global Constraints

- Preserve existing app behavior and the Windows `dist` command.
- Build `arm64` and `x64` separately; no DMG, Developer ID, or notarization yet.
- Keep `firebase-config.js` gitignored; CI uses the existing public deployed config.
- Preserve macOS executable modes and symlinks inside a `ditto` ZIP.
- Never describe a process launch smoke test as a real presentation test.

## Review Focus

- An app without valid Firebase configuration must fail before packaging.
- Selecting an unsupported architecture must fail with an actionable error.
- The archive must include all runtime files and exclude test files.
- The ad-hoc signature must be valid on each native architecture.
- The downloaded ZIP must preserve executable modes and framework symlinks.

## Task 1: Repeatable macOS test build

**Files:** `apps/overlay/scripts/build-mac-app.js`,
`apps/overlay/scripts/build-mac-app.test.mjs`, `apps/overlay/package.json`.

- [ ] Add behavior tests for architecture validation, Firebase config preflight,
  and runtime archive validation; observe failures before implementation.
- [ ] Implement `build:mac:app`, with an optional `arm64` or `x64` argument.
  Use builder's existing pinned signer, `identityValidation: false`, ad-hoc
  identity `-`, no hardening or automatic entitlements/profile mutation.
- [ ] Verify the bundle signature and make a `GuruemChatOverlay-mac-<arch>.zip`.
- [ ] Run the complete test command and verify the non-macOS command fails clearly.

## Task 2: macOS artifact builds

**Files:** `.github/workflows/macos-test-app.yml`.

- [ ] Add a manual and dedicated-branch push workflow with native arm64/x64 jobs,
  read-only repository permissions, and no release publication.
- [ ] Install locked dependencies, obtain the public Firebase config, run tests,
  invoke the build script, smoke-launch the app, and upload the ZIP artifact.
- [ ] Check the workflow and run it on a separate remote branch.
- [ ] Inspect both job results and download successful ZIP artifacts locally.

## Task 3: Test handoff and review

**Files:** `docs/macos-testing.md`, `README.md`.

- [ ] Document download/architecture choice, per-app first-launch approval,
  presentation and hotkey checks, log locations, and useful feedback.
- [ ] Link the guide without rewriting the existing README prose.
- [ ] Request an independent review; address material findings and rerun affected
  checks. Record actual CI and manual verification limits in the handoff.

## Execution notes

- User authorization covers building the selected `.app` test version now.
  Execute the plan without a second design/implementation approval cycle.
- Work in the current workspace to preserve the prior uncommitted AGENTS migration;
  do not stage, reset, or include those unrelated changes in the remote build commit.
- The initial implementation should not change `main.js`; Mac runtime behavior is
  first validated against the existing cross-platform Electron settings.
