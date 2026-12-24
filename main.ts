#!/usr/bin/env node
import os from 'node:os';

import { buildSource } from './lib/injector.ts';
import { launch } from './lib/launcher.ts';
import { getPackageJson } from './lib/utils.ts';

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
    const source = buildSource();

    launch(() => source);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
