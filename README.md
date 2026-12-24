# mtslack (Material Themed Slack)

<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
[![All Contributors](https://img.shields.io/badge/all_contributors-1-orange.svg?style=flat-square)](#contributors-)
<!-- ALL-CONTRIBUTORS-BADGE:END -->

Beautify your Slack application from a list of popular themes!!!

**mtslack is being revived.** The new launcher works with the Slack desktop app on macOS. Many tweaks and styles predate
today's Slack interface and may look or behave wrong.

-------------

# Features


**Theme List**:

- Material Oceanic ![oceanic.png](doc/v2/oceanic.png)
- Material Darker ![darker.png](doc/v2/darker.png)
- Material Palenight ![palenight.png](doc/v2/palenight.png)
- Material Lighter ![lighter.png](doc/v2/lighter.png)
- Material DeepOcean ![deepocean.png](doc/v2/deepocean.png)
- Material Forest
- Material Sky Blue
- Material Sandy Beach
- Material Volcano
- Monokai Pro ![monokai.png](doc/v2/monokai.png)
- Arc Dark ![arcdark.png](doc/v2/arcdark.png)
- Dracula ![dracula.png](doc/v2/dracula.png)
- GitHub ![github.png](doc/v2/github.png)
- GitHub Dark ![github_dark.png](doc/v2/github_dark.png)
- Atom One Dark ![onedark.png](doc/v2/onedark.png)
- Atom One Light ![onelight.png](doc/v2/onelight.png)
- Solarized Dark ![solardark.png](doc/v2/solardark.png)
- Solarized Light ![solarlight.png](doc/v2/solarlight.png)
- Night Owl ![nightowl.png](doc/v2/nightowl.png)
- Light Owl ![lightowl.png](doc/v2/lighto``wl.png)
- Moonlight ![moonlight.png](doc/v2/moonlight.png)
- SynthWave '84

----------------------------

# Pledge

If you like this plugin, you can buy me a beer (or a coffee, or something else)
using [PayPal](https://paypal.me/mallowigi?locale.x=en_US)

You can also support this theme by subscribing to the
OpenCollective. [[Become a sponsor](https://opencollective.com/atom-material-themes-and-plugins#sponsor)]

## Backers

Thank you to all our backers! 🙏 [[Become a backer](https://opencollective.com/atom-material-themes-and-plugins#backer)]

<a href="https://opencollective.com/atom-material-themes-and-plugins#backers" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/backers.svg?width=890"></a>

Check also : <https://www.material-theme.com/docs/support-us/>

## Sponsors

Support this project by becoming a sponsor. Your logo will show up here with a link to your
website. [[Become a sponsor](https://opencollective.com/atom-material-themes-and-plugins#sponsor)]

<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/0/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/0/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/1/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/1/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/2/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/2/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/3/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/3/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/4/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/4/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/5/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/5/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/6/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/6/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/7/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/7/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/8/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/8/avatar.svg"></a>
<a href="https://opencollective.com/atom-material-themes-and-plugins/sponsor/9/website" target="_blank"><img src="https://opencollective.com/atom-material-themes-and-plugins/sponsor/9/avatar.svg"></a>

# Installation

macOS only, with Node 24 or newer.

This version is not on npm yet (`npm install -g mtslack` installs the old, non-working release). Install it from a clone:

```sh
npm install
npm install -g .
```

Then run `mtslack`. Slack opens with your tweaks, using its own profile
(`~/Library/Application Support/mtslack`), so you have to sign in once.

- Keep the terminal open while you use that window. Press Ctrl+C to close it.
- Start Slack through `mtslack`: opening it normally gives you the untouched app.
- `mtslack` never modifies Slack.app.

### Open it like an app

From a clone, run `npm run app` to create `~/Applications/mtslack.app`. Open it from Spotlight or Finder, or keep it in
the Dock. No terminal is needed, and quitting Slack stops it.

- It runs the code of your clone. Run `npm run app` again after pulling changes, moving the folder or changing your
  Node version.
- What it prints goes to `~/Library/Logs/mtslack.log`.
- Slack keeps its own Dock icon while it runs.

### Troubleshooting

- **The sign-in link opens your normal Slack:** quit the normal Slack, then sign in again from the `mtslack` window.
- **"Slack closed right away":** another `mtslack` window is probably still open.

----

### Slack Tweaks

Since version 2.0 you can also profit from a bunch of **Slack Tweaks** to make the application more enjoyable. The bolt
button in the bottom right corner opens them. You also find them in Slack's **Preferences**, in the **Slack Tweaks**
tab at the bottom of the list.

Each tweak has a switch to turn it on or off, and most have a `Ctrl+Alt` shortcut. These settings are saved in the
application's Local Storage.

#### Theme (Ctrl+Alt+T)

Pick a theme from the list. The shortcut loops over the themes.

#### Highlight Code [NEW!] (Ctrl+Alt+H)

Automatically detects code blocks and highlight then using highlight.js. You can annotate the code blocks by setting the
language name as the first line.

Example: to annotate the code as a javascript code, write:

```
javascript
function foo() {
}
```

#### Modal Overlays (Ctrl+Alt+O)

Display an overlay whenever settings are open.

#### Dim Absent People (Ctrl+Alt+D)

Dim absent people in the sidebar, making the present ones more prominent.

#### Custom Fonts (Ctrl+Alt+F)

Pick one of your installed fonts, previewed in the list, in the Slack Tweaks, and optionally a size in pixels for
messages and channel names.

#### Custom Monospace Fonts (Ctrl+Alt+M)

Pick one of your installed monospace fonts and the size of code in the Slack Tweaks. Restart mtslack to list newly
installed fonts.

#### Accent Color (Ctrl+Alt+C)

Switch the current theme's accent color with the one of your choice. You can set the desired color in the Slack Tweaks.

#### Links Color (Ctrl+Alt+L)

Switch the current theme's links color with the one of your choice. You can set the desired color in the Slack Tweaks.

#### Click to Edit (Ctrl+Alt+E)

Double click on your messages to edit it. If you double click on other people's messages, it will copy it to clipboard.

#### Animations (Ctrl+Alt+A)

Add animations to your Slack window.

#### Autocomplete (Ctrl+Alt+S)

Shows how your sentence may go on, in grey after the cursor. Tab accepts it and Escape dismisses it. It is off by
default.

- Phrases you often send come first. It learns them from the messages you send while it is on, and a phrase has to be
  sent twice before it is suggested.
- Otherwise, once you pause after a space, Apple's on-device model suggests what comes next. It reads your draft and the
  last two messages above it. Nothing leaves your Mac, and nothing is logged. Check that your company allows it.
- The model needs an Apple Silicon Mac on macOS 26 or later with Apple Intelligence turned on, and Xcode's command
  line tools when building. Without them, only learned phrases are suggested.
- Word counts, not whole messages, are kept on your Mac in the `mtslack` profile. Numbers, links, mentions and code are
  left out. "Forget" in the Slack Tweaks erases them.
- There are no suggestions in lists, quotes and code, or while Slack shows its own list of names or emojis.

#### Privacy Blur (Ctrl+Alt+P)

Blurs messages, names and channels, for when you share your screen. Point at one to read it. It is off by default, and
stays on until you turn it off. It does not cover macOS notifications.

#### Notification Sound

Play your own sound for message notifications. Turn it on and choose an audio file of up to 1 MB in the Slack Tweaks.

- Muted channels, Slack's "Do Not Disturb" and reminders stay silent.
- The app checks macOS Focus and your sound preference too late for this tweak to see them: your sound still plays
  during a Focus, or with Slack's sound set to "None". Turn the tweak off to silence it.
- Only message notifications change, not huddles or calls.
- This hooks into Slack's internal code, so an update can break it. Slack's own sound then plays, and the terminal
  says why.


----

# Development

## Building

This project consists in three parts:

- The launcher, which starts Slack and injects the tweaks (`main.ts` and `lib`)
- The plugins (`includes`)
- The styles (`styles`), plain CSS with native nesting, and the themes (`styles/themes.yml`)

The code is TypeScript. Node runs the launcher, scripts and tests from source; the published package is bundled JavaScript.

Run `npm install`, then `npm run dev`: it starts Slack with your tweaks and reloads the window with every change to the
plugins, styles or themes. Close any other `mtslack` window first. Changes to the launcher need a restart.

DevTools cannot be opened in this window, so `npm run dev` prints what `mtslack` code logs and throws in your terminal.
Press Enter there to list the backgrounds, texts and borders of the screen open in Slack that do not use a theme color.

To build without starting Slack, run `npm run build`, or `npm run watch` to rebuild on every change.

## Checking

- `npm run lint` checks and `npm run format` fixes the code with [oxlint and oxfmt](https://oxc.rs). The coding style
  is described in [AGENTS.md](AGENTS.md). The styles are only linted, by [Biome](https://biomejs.dev).
- `npm run typecheck` runs the type check.
- `npm test` runs the tests.
- `npm run verify` checks the tweaks in the real Slack app. It needs the `mtslack` profile to be signed in, so it only
  runs locally.

GitHub Actions runs the first three on every pull request.

# License

Apache 2.0

# Acknowledgements

Thanks to <https://github.com/widget-/slack-black-theme> for the idea!

# License

Apache 2.0

## Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->``
<table>
  <tr>
    <td align="center"><a href="https://github.com/Saghen"><img src="https://avatars.githubusercontent.com/u/10467983?v=4" width="100px;" alt=""/><br /><sub><b>Saghen</b></sub></a><br /><a href="https://github.com/mallowigi/mtslack/issues?q=author%3ASaghen" title="Bugs, Infrastructure and Themes">🐛🚇🎨</a></td>
    <td align="center"><a href="https://github.com/daniloisr"><img src="https://avatars.githubusercontent.com/u/157134?v=4?s=100" width="100px;" alt=""/><br /><sub><b>Danilo Resende</b></sub></a><br /><a href="https://github.com/mallowigi/mtslack/issues?q=author%3Adaniloisr" title="Bug reports">🐛</a></td>
    <td align="center"><a href="https://github.com/jlevier"><img src="https://avatars.githubusercontent.com/u/74258557?v=4?s=100" width="100px;" alt=""/><br /><sub><b>jlevier</b></sub></a><br /><a href="https://github.com/mallowigi/mtslack/issues?q=author%3Ajlevier" title="Bug reports">🐛</a></td>
    <td align="center"><a href="https://github.com/sid-maddy"><img src="https://avatars.githubusercontent.com/u/10049286?v=4?s=100" width="100px;" alt=""/><br /><sub><b>Siddhesh Mhadnak</b></sub></a><br /><a href="https://github.com/mallowigi/mtslack/issues?q=author%3Asid-maddy" title="Bug reports">🐛</a></td>
  </tr>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification.
Contributions of any kind welcome!
