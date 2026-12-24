import assert from 'node:assert/strict';
import { test } from 'node:test';

import { WordModel } from '../includes/words.ts';

const learned = (...messages: string[]) => {
  const model = new WordModel();

  messages.forEach((message) => model.learn(message));
  return model;
};

test('completes a word and goes on with the phrase', () => {
  const model = learned('let me know if that works', 'let me know if that works');

  assert.equal(model.suggest('Please let me kn'), 'ow if that works');
  assert.equal(model.suggest('let me '), 'know if that works');
});

test('stays quiet when unsure', () => {
  const model = learned('see you tomorrow', 'see you soon', 'see you later');

  assert.equal(model.suggest('see you '), '');
  assert.equal(model.suggest('tomo'), '');
});

test('keeps no number, link or mention, and does not join the words around them', () => {
  const message = 'token abc123 then https://example.com by @someone';
  const model = learned(message, message);

  assert.deepEqual(
    model
      .toJSON()
      .find(([context]) => context === '')![1]
      .map(([word]) => word),
    ['token', 'then', 'by']
  );
  assert.equal(model.suggest('token '), '');
});

test('survives being saved', () => {
  const saved = JSON.stringify(learned('good morning', 'good morning'));

  assert.equal(new WordModel(JSON.parse(saved)).suggest('good '), 'morning');
});
