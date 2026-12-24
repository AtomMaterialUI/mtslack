import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';

import { connect } from '../lib/cdp.ts';
import { watchWindows } from '../lib/launcher.ts';

const tick = () => new Promise((resolve) => setImmediate(resolve));

function fakeSlack() {
  const toSlack = new PassThrough();
  const fromSlack = new PassThrough();
  const sent: {
    id: number;
    method: string;
    params: any;
    sessionId?: string;
  }[] = [];

  toSlack.on('data', (data) => {
    for (const part of String(data).split('\0').filter(Boolean)) {
      sent.push(JSON.parse(part));
    }
  });

  const emit = (message: object) => fromSlack.write(`${JSON.stringify(message)}\0`);

  const reply = (result = {}) => {
    for (const { id } of sent)
      emit({
        id,
        result,
      });
  };

  const target = (targetId: string, url: string, type = 'page') => {
    return emit({
      method: 'Target.targetCreated',
      params: {
        targetInfo: {
          targetId,
          url,
          type,
        },
      },
    });
  };

  return {
    toSlack,
    fromSlack,
    sent,
    reply,
    target,
  };
}

test('reassembles split and merged messages, and rejects protocol errors', async () => {
  const slack = fakeSlack();
  const events: string[] = [];
  const send = connect(slack.toSlack, slack.fromSlack, (event) => events.push(event.method));
  const first = send('A');
  const second = send('B');

  const wire = `{"id":1,"result":{"ok":true}}\0{"method":"E"}\0{"id":2,"error":{"message":"nope"}}\0`;
  const rejected = assert.rejects(second, /nope/);

  slack.fromSlack.write(wire.slice(0, 10));
  slack.fromSlack.write(wire.slice(10));

  assert.deepEqual(await first, { ok: true });
  await rejected;
  assert.deepEqual(events, ['E']);
});

test('reports tweaks that fail to start', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const slack = fakeSlack();

  watchWindows(slack.toSlack, slack.fromSlack, () => 'SOURCE');

  slack.target('a', 'https://app.slack.com/client/T1');
  for (let i = 0; i < 5; i++) {
    await tick();
    slack.reply({
      sessionId: 's1',
      exceptionDetails: {
        text: 'Uncaught',
        exception: { description: 'boom' },
      },
    });
  }

  await tick();

  assert.deepEqual(error.mock.calls[0]?.arguments, ['The tweaks failed: boom']);
});

test('injects each Slack client window once and ignores other pages', async () => {
  const slack = fakeSlack();

  watchWindows(slack.toSlack, slack.fromSlack, () => 'SOURCE');

  slack.target('a', 'https://slack.com/signin');
  slack.target('b', 'https://app.slack.com/client/T1', 'worker');
  slack.target('c', 'https://app.slack.com/client/T1');
  slack.target('c', 'https://app.slack.com/client/T1/C2');
  for (let i = 0; i < 5; i++) {
    await tick();
    slack.reply({ sessionId: 's1' });
  }

  await tick();

  const attached = slack.sent.filter((m) => m.method === 'Target.attachToTarget');

  assert.deepEqual(
    attached.map((m) => m.params.targetId),
    ['c']
  );
  const onLoad = slack.sent.find((m) => m.method === 'Page.addScriptToEvaluateOnNewDocument');

  assert.deepEqual([onLoad?.sessionId, onLoad?.params.source], ['s1', 'SOURCE']);
  assert.ok(slack.sent.some((m) => m.method === 'Runtime.evaluate' && m.params.expression === 'SOURCE'));
});
