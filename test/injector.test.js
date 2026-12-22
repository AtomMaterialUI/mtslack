import assert from 'node:assert/strict';
import vm from 'node:vm';
import { test } from 'node:test';

import { buildSource } from '../lib/injector.js';

test('builds a self-contained script with the local stylesheet', () => {
  const source = buildSource();

  assert.doesNotThrow(() => new vm.Script(source));
  assert.match(source, /mtslack--animations/);
  assert.doesNotMatch(source, /raw\.githubusercontent\.com\/mallowigi/);
});
