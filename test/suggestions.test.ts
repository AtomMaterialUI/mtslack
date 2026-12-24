import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildPrompt, cleanSuggestion, watchSuggestions } from '../lib/suggestions.ts';

test('keeps only what can be added to the draft', () => {
  assert.equal(cleanSuggestion('Thanks for the ', '"quick review."\nHope it helps'), 'quick review.');
  assert.equal(cleanSuggestion('Thanks for the ', 'Thanks for the review'), 'review');
  assert.equal(
    cleanSuggestion('Can you ', 'one two three four five six seven eight nine'),
    'one two three four five six seven eight'
  );
  assert.equal(cleanSuggestion('How do I ', 'I’m sorry, but I cannot help with that'), '');
});

test('puts the previous messages before the draft, one per line', () => {
  assert.equal(
    buildPrompt('Yes, ', ['Are you\ncoming?']),
    'Previous messages:\n- Are you coming?\nBeginning: Yes,\nNext words:'
  );
});

test('answers a request of the page, and ignores malformed ones', async () => {
  const sent: any[] = [];

  const send = async (method: string, params?: any, sessionId?: string) => {
    sent.push({
      method,
      params,
      sessionId,
    });
  };

  const suggestions = watchSuggestions(send, async () => 'see you');

  const call = (payload: string) => {
    return suggestions.handle({
      method: 'Runtime.bindingCalled',
      params: {
        name: 'mtslackSuggest',
        payload,
      },
      sessionId: 's1',
    });
  };

  call('not json');
  call(
    JSON.stringify({
      id: 3,
      draft: 'I will ',
      context: [],
    })
  );
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(sent.length, 1);
  assert.equal(sent[0].sessionId, 's1');
  assert.match(sent[0].params.expression, /\{"id":3,"suggestion":"see you"\}/);
});
