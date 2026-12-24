import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Readable, Writable } from 'node:stream';

import { type CdpEvent, connect, type Send } from './cdp.ts';
import { watchNotifications } from './notifications.ts';
import { watchSuggestions } from './suggestions.ts';

const CLIENT_URL = 'https://app.slack.com/client';

// Slack refuses remote debugging on its default profile, so we need our own.
const PROFILE = path.join(os.homedir(), 'Library/Application Support/mtslack');

export function findSlack() {
  const candidates = [`${os.homedir()}/Applications`, '/Applications'].map(
    (dir) => `${dir}/Slack.app/Contents/MacOS/Slack`
  );
  const binary = candidates.find((candidate) => fs.existsSync(candidate));

  if (!binary) {
    throw new Error(`Could not find Slack. Looked in:\n  ${candidates.join('\n  ')}`);
  }

  return binary;
}

export function spawnSlack() {
  return spawn(findSlack(), ['--remote-debugging-pipe', `--user-data-dir=${PROFILE}`], {
    stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
  });
}

// Called once a window is tweaked. `send` targets that window; `scriptId` is the script run on its reloads
export type OnWindow = (send: Send, scriptId: string) => void;

export function watchWindows(
  toSlack: Writable,
  fromSlack: Readable,
  getSource: () => string,
  onWindow: OnWindow = () => {},
  onEvent: (event: CdpEvent) => void = () => {}
) {
  const windows = new Map<string, Promise<void>>();

  const inject = async (targetId: string) => {
    const { sessionId } = await send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });

    await send('Page.enable', {}, sessionId);
    const source = getSource();
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source }, sessionId);
    const { exceptionDetails } = await send('Runtime.evaluate', { expression: source }, sessionId);

    if (exceptionDetails) {
      console.error(`The tweaks failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    }

    onWindow((method, params) => send(method, params, sessionId), identifier);
    await notifications.enable(sessionId);
    await suggestions.enable(sessionId);
  };

  const send = connect(toSlack, fromSlack, (event) => {
    const { method, params } = event;

    onEvent(event);
    notifications.handle(event);
    suggestions.handle(event);
    if (method === 'Target.targetDestroyed') {
      windows.delete(params.targetId);
      return;
    }

    if (method !== 'Target.targetCreated' && method !== 'Target.targetInfoChanged') {
      return;
    }

    const { targetId, type, url } = params.targetInfo;

    if (type !== 'page' || !url.startsWith(CLIENT_URL) || windows.has(targetId)) {
      return;
    }

    windows.set(
      targetId,
      inject(targetId).catch((error) => {
        windows.delete(targetId);
        console.error(`Could not tweak a Slack window: ${error.message}`);
      })
    );
  });

  const notifications = watchNotifications(send);
  const suggestions = watchSuggestions(send);

  return send('Target.setDiscoverTargets', { discover: true });
}

export function launch(getSource: () => string, onWindow?: OnWindow, onEvent?: (event: CdpEvent) => void) {
  const child = spawnSlack();
  const [, , , toSlack, fromSlack] = child.stdio as [null, null, Readable, Writable, Readable];
  const startedAt = Date.now();

  child.stderr!.on('data', (data) => {
    const refusal = String(data).match(/Refusing to launch.*/);

    if (refusal) {
      console.error(refusal[0]);
    }
  });

  child.on('error', (error) => {
    console.error(`Could not start Slack: ${error.message}`);
    process.exit(1);
  });
  child.on('exit', (code) => {
    if (Date.now() - startedAt < 5000) {
      console.error('Slack closed right away. Is another mtslack Slack window already open?');
      process.exit(1);
    }

    process.exit(code ?? 0);
  });

  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => child.kill());
  }

  watchWindows(toSlack, fromSlack, getSource, onWindow, onEvent).catch((error) => {
    console.error(`Lost the connection to Slack: ${error.message}`);
  });
}
