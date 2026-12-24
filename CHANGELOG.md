# Changelog

## 40.0.0 - 2026-12-25

### Added

- **Autocomplete** (Ctrl+Alt+S, off by default): suggests how your sentence may go on, from phrases you often send and
  from Apple's on-device model. Nothing leaves your Mac.
- **Privacy Blur** (Ctrl+Alt+P, off by default): blurs messages, names and channels while you share your screen.
- **Notification Sound**: play your own sound for message notifications.
- **App launcher**: from a clone, `npm run app` creates `~/Applications/mtslack.app`, so no terminal is needed.

## 33.0.0 - 2026-12-24

### Added

- A **Slack Tweaks** tab in Slack's Preferences.
- Pick fonts and their sizes from your installed fonts.

### Changed

- Themes use color tokens that follow today's Slack interface.

## 32.0.0 - 2026-12-22

mtslack is revived for the Slack desktop app on macOS.

### Changed

- A new launcher starts Slack with your tweaks, without modifying Slack.app. It uses its own profile, so you sign in
  once.
- The code is now TypeScript and the styles plain CSS. Node 24 or newer is required.
