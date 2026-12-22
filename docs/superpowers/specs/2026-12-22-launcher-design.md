# mtslack launcher: design

## Intent
mtslack was archived because styles could no longer be injected into Slack desktop. A spike showed they can.
Bring back a way to launch Slack with the tweaks. The tweaks being outdated is acceptable for this version.

## Goals
- `mtslack` starts Slack with the existing theme (Oceanic by default), stylesheet and plugins.
- Tweaks reappear after a reload, and in every workspace window.
- Slack.app is never modified.
- The channel list is readable (rows no longer stacked).

## Non-goals
- Fixing stale selectors, layouts or plugins, other than the channel list.
- Windows and Linux.
- Publishing a new npm release.

## Constraints (Slack 4.53.304, macOS)
- Remote debugging is refused unless `--user-data-dir` points outside Slack's default profiles.
- Patching the app is blocked in practice by ASAR integrity checks and code signing.

## Approaches
1. **Debugging pipe on a separate profile (chosen).** App untouched, survives updates, no network port.
   Slack must be started by mtslack, with its own sign-in.
2. **Patch the app and re-sign.** Normal launch keeps working, but every update undoes it and it breaks Slack's signature.
3. **Browser extension for web Slack.** Sturdy, but no desktop app.

## Design
- `mtslack` launches directly: no menu and no auto-update check (it could overwrite the local version).
- Slack runs with `--remote-debugging-pipe --user-data-dir="~/Library/Application Support/mtslack"`.
- mtslack stays running in the terminal to re-inject. Ctrl+C closes this Slack; quitting Slack ends mtslack.
- Each `https://app.slack.com/client` window receives the current injector script, the local `dist/slack.min.css`
  (no download from GitHub) and `dist/plugins.js`.
- A clear message is printed if Slack is missing, exits early, or refuses the flags.
- The patching, clipboard and dev-tools commands are removed, along with dependencies only they used.
- README: replace the deprecation notice and installation steps.

## Known issues accepted for this version
- The plugin toolbar crowds the search bar and the Tweaks button is partly cut off.
- Plugin buttons are untested.

## Left to the builder
File layout, the protocol client, and how to test it.
