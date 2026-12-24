import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { buildApp } from '../scripts/app.ts';

test('the app runs the built launcher, whatever its folder is called', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mtslack-'));

  t.after(() => {
    fs.rmSync(home, {
      recursive: true,
      force: true,
    });
  });

  const app = path.join(home, 'mtslack.app');
  const root = path.join(home, `o'brien $projects`);

  // `echo` stands in for Node
  buildApp(app, '/bin/echo', root);
  execFileSync(path.join(app, 'Contents/MacOS/mtslack'), { env: { HOME: home } });

  const log = fs.readFileSync(path.join(home, 'Library/Logs/mtslack.log'), 'utf-8');

  assert.equal(log, `${path.join(root, 'dist/main.js')}\n`);
});
