import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatEvent } from '../scripts/console.ts';

/// language=JavaScript
const source = `(() => {
  // includes/dim.ts
  console.log("dim", on);
})();`;

const frame = (url: string) => {
  return {
    url,
    lineNumber: 2,
  };
};

const logged = (url: string) => {
  return {
    method: 'Runtime.consoleAPICalled',
    params: {
      type: 'log',
      args: [{ value: 'dim' }, { value: true }],
      stackTrace: { callFrames: [frame(url)] },
    },
  };
};

test('prints what mtslack logs, with the file and line of code, and nothing from Slack', () => {
  assert.equal(
    formatEvent(logged('mtslack.js'), source),
    '[Slack log] dim true\n    at includes/dim.ts: console.log("dim", on);'
  );
  assert.equal(formatEvent(logged('https://a.slack-edge.com/app.js'), source), undefined);
});

test('prints errors that pass through mtslack code', () => {
  const thrown = (callFrames: object[]) => {
    return {
      method: 'Runtime.exceptionThrown',
      params: {
        exceptionDetails: {
          text: 'Uncaught',
          exception: { description: 'Error: boom\n    at x' },
          stackTrace: { callFrames },
        },
      },
    };
  };

  assert.match(
    formatEvent(thrown([frame('slack.js'), frame('mtslack.js')]), source)!,
    /^\[Slack uncaught] Error: boom/
  );
  assert.equal(formatEvent(thrown([frame('slack.js')]), source), undefined);
});
