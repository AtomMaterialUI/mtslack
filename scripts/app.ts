/**
 * Creates ~/Applications/mtslack.app, to start mtslack from the Dock or Spotlight. The app runs this checkout: keep it
 * where it is, or run this again.
 *
 *   npm run app
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { findSlack } from '../lib/launcher.ts';
import { getPackageJson, getRootName } from '../lib/utils.ts';

// Homebrew's links survive its upgrades, unlike the folders they lead to
const NODE_LINKS = ['/opt/homebrew/bin/node', '/usr/local/bin/node'];

const quote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;

const stableNode = () => {
  const link = NODE_LINKS.find((candidate) => {
    return fs.existsSync(candidate) && fs.realpathSync(candidate) === fs.realpathSync(process.execPath);
  });

  return link ?? fs.realpathSync(process.execPath);
};

/**
 * macOS asks the app that started Slack to justify the use of these, for huddles
 */
const plist = (version: string) => {
  /// language=XML
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>mtslack</string>
  <key>CFBundleIdentifier</key>
  <string>com.mallowigi.mtslack</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleExecutable</key>
  <string>mtslack</string>
  <key>CFBundleIconFile</key>
  <string>icon</string>
  <key>CFBundleShortVersionString</key>
  <string>${version}</string>
  <key>LSUIElement</key>
  <true/>
  <key>LSArchitecturePriority</key>
  <array>
    <string>arm64</string>
    <string>x86_64</string>
  </array>
  <key>NSMicrophoneUsageDescription</key>
  <string>Slack uses the microphone for huddles and clips.</string>
  <key>NSCameraUsageDescription</key>
  <string>Slack uses the camera for huddles and clips.</string>
</dict>
</plist>
`;
};

const launchScript = (node: string, main: string) => {
  /// language=Shell Script
  return `#!/bin/sh
mkdir -p "$HOME/Library/Logs"
${quote(node)} ${quote(main)} > "$HOME/Library/Logs/mtslack.log" 2>&1 ||
  osascript -e 'display notification "See Library/Logs/mtslack.log" with title "mtslack could not start"'
`;
};

export function buildApp(app: string, node: string, root: string, icon?: string) {
  const contents = path.join(app, 'Contents');
  const executable = path.join(contents, 'MacOS/mtslack');

  fs.rmSync(app, {
    recursive: true,
    force: true,
  });
  fs.mkdirSync(path.dirname(executable), { recursive: true });
  fs.mkdirSync(path.join(contents, 'Resources'));
  fs.writeFileSync(path.join(contents, 'Info.plist'), plist(getPackageJson().version));
  fs.writeFileSync(executable, launchScript(node, path.join(root, 'dist/main.js')), { mode: 0o755 });

  if (icon && fs.existsSync(icon)) {
    fs.copyFileSync(icon, path.join(contents, 'Resources/icon.icns'));
  }
}

if (import.meta.main) {
  const app = path.join(os.homedir(), 'Applications/mtslack.app');
  // Slack's own icon, taken from the copy installed here
  const icon = path.join(findSlack(), '../../Resources/electron.icns');

  buildApp(app, stableNode(), path.resolve(getRootName()), icon);
  console.log(`Created ${app}`);
}
