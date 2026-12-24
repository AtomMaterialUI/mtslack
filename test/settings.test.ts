import assert from 'node:assert/strict';
import { test } from 'node:test';

// Defined by the build
Object.assign(globalThis, { __VERSION__: 'test' });

const { PluginBase } = await import('../includes/base.ts');
const { parseFontList } = await import('../includes/fontPlugin.ts');

class Feature extends PluginBase {
  apply() {}
}

const load = (settings: Record<string, unknown>) => {
  const feature = new Feature();

  feature.loadSettings(settings);
  return feature;
};

test('takes the state of a feature from the old flag, not from the old button visibility', () => {
  assert.equal(
    load({
      enabled: true,
      tweakEnabled: false,
    }).enabled,
    false
  );
  assert.equal(
    load({
      enabled: false,
      accentColorEnabled: true,
    }).enabled,
    true
  );
  assert.equal('accentColorEnabled' in load({ accentColorEnabled: true }), false);
});

test('reads the current format as it is', () => {
  assert.equal(load({ enabled: true }).enabled, true);
});

test('turns a saved list of fonts into the first installed one and its size', () => {
  assert.deepEqual(parseFontList('12px Fira Code,"Courier New",monospace', ['Courier New']), {
    family: 'Courier New',
    size: '12',
  });
  assert.deepEqual(parseFontList('Roboto, sans-serif', []), {
    family: 'Roboto',
    size: '',
  });
  assert.deepEqual(parseFontList('Fira Code', ['Fira Code']), {
    family: 'Fira Code',
    size: '',
  });
});
