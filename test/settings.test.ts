import assert from 'node:assert/strict';
import { test } from 'node:test';

// Defined by the build
Object.assign(globalThis, { __VERSION__: 'test' });

const { PluginBase } = await import('../includes/base.ts');

class Feature extends PluginBase {
  apply() {}
}

const load = (settings: Record<string, unknown>) => {
  const feature = new Feature();
  feature.loadSettings(settings);
  return feature;
};

test('takes the state of a feature from the old flag, not from the old button visibility', () => {
  assert.equal(load({ enabled: true, tweakEnabled: false }).enabled, false);
  assert.equal(load({ enabled: false, accentColorEnabled: true }).enabled, true);
  assert.equal('accentColorEnabled' in load({ accentColorEnabled: true }), false);
});

test('reads the current format as it is', () => {
  assert.equal(load({ enabled: true }).enabled, true);
});
