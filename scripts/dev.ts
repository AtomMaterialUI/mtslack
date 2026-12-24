/**
 * Starts Slack with the tweaks, then reloads it with every change to the plugins, styles or themes.
 * Prints what mtslack's code logs and throws in Slack, and on Enter the off-theme colors on screen.
 *
 *   npm run dev
 *
 * Changes to the launcher itself need a restart.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import type { Send } from '../lib/cdp.ts';
import { buildSource } from '../lib/injector.ts';
import { launch } from '../lib/launcher.ts';
import { getRootName } from '../lib/utils.ts';
import { formatEvent } from './console.ts';
import { formatCoverage, measureCoverage } from './coverage.ts';

const root = getRootName();
const windows = new Map<Send, string>();
let source = buildSource();

const reload = async () => {
  const next = buildSource();

  if (next === source) return;

  source = next;

  let reloaded = 0;

  for (const [send, scriptId] of windows) {
    try {
      await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: scriptId });
      const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source });

      windows.set(send, identifier);
      await send('Page.reload');
      reloaded++;
    } catch {
      windows.delete(send); // The window was closed
    }
  }

  console.log(`Reloaded ${reloaded} Slack window(s).`);
};

launch(
  () => source,
  (send, scriptId) => {
    windows.set(send, scriptId);
    // Reports console messages and errors, including those from before this call
    send('Runtime.enable').catch((error) => console.error(`No Slack console: ${error.message}`));
  },
  (event) => {
    const line = formatEvent(event, source);

    if (line) {
      console.log(line);
    }
  }
);

const report = async () => {
  for (const send of windows.keys()) {
    try {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression: `(${measureCoverage})()`,
        returnByValue: true,
      });

      if (exceptionDetails) {
        console.error(`No report: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
      } else {
        console.log(`\n${formatCoverage(result.value)}\n`);
      }
    } catch {
      windows.delete(send); // The window was closed
    }
  }
};

process.stdin.on('data', report);
console.log('Press Enter to list the off-theme colors of the screen open in Slack.');

const builder = spawn(process.execPath, [path.join(root, 'scripts/build.ts'), '--watch'], { stdio: 'inherit' });

process.on('exit', () => builder.kill());

// Reloads run one after the other, once the build has stopped writing
let pending: NodeJS.Timeout | undefined;
let queue = Promise.resolve();

fs.watch(path.join(root, 'dist'), () => {
  clearTimeout(pending);
  pending = setTimeout(() => {
    queue = queue.then(reload).catch((error) => console.error(error.message));
  }, 300);
});
