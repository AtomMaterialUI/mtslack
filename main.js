#!/usr/bin/env node
import os from 'os';

import { buildSource } from './lib/injector.js';
import { launch } from './lib/launcher.js';
import { getPackageJson } from './lib/utils.js';

const { version } = getPackageJson();

if (process.argv.includes('--version') || process.argv.includes('-v')) {
  console.log(version);
} else if (os.type() !== 'Darwin') {
  console.error('mtslack currently supports macOS only.');
  process.exit(1);
} else {
  console.log(`mtslack ${version}: starting Slack with your tweaks.`);
  console.log('Keep this terminal open. Press Ctrl+C to close this Slack window.');
  try {
    launch(buildSource());
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
