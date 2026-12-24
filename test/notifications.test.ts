import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

import { findNotify, muteCondition } from '../lib/notifications.ts';

test('finds the body of the notify function in the minified preload', () => {
  /// language=JavaScript
  const source = 'var a;\nx=()=>({notify:e_=>(0,eS.FW)(W.$p.NOTIFY,e_),other:1})';
  const found = findNotify(source)!;

  assert.equal(found.argument, 'e_');
  assert.equal(found.lineNumber, 1);
  assert.ok(source.split('\n')[1].slice(found.columnNumber).startsWith('(0,eS.FW)'));
  assert.equal(findNotify('notify:e=>this.listeners.notify(e)'), undefined);
});

test('mutes a notification only when the page has a sound and Slack would play one', () => {
  const run = (
    dataset: object,
    notification: {
      silent: boolean;
      sound?: string;
    }
  ) => {
    let signals = 0;
    const context = {
      e: { ...notification },
      document: { documentElement: { dataset } },
      window: { dispatchEvent: () => signals++ },
      CustomEvent: class {},
    };
    const pauses = vm.runInNewContext(muteCondition('e'), context);

    assert.equal(pauses, false);
    return {
      ...context.e,
      signals,
    };
  };

  // As Slack's page sends a message: the desktop app is the one to add a sound
  const message = { silent: true };
  const on = { mtslackSound: 'on' };

  assert.deepEqual(run(on, message), {
    silent: true,
    sound: 'none',
    signals: 1,
  });
  assert.deepEqual(run({}, message), {
    ...message,
    signals: 0,
  });
  assert.equal(
    run(on, {
      silent: true,
      sound: 'none',
    }).signals,
    0
  ); // A reminder
});
