/**
 * Learns which words follow which, to guess how a sentence goes on. Keeps counts, never whole messages.
 */
const MAX_WORDS = 4;
const MAX_CONTEXTS = 5000;
const MAX_WORD_LENGTH = 30;
const MIN_COUNT = 2;
const MIN_SHARE = 0.4;
const MIN_PREFIX = 2;

const SENTENCE_END = /[.!?;]+(?:\s|$)|\n/;
// Leaves out numbers, links, mentions and the like, which are not worth keeping and may be secrets
const WORD = /^\p{L}[\p{L}'’-]*$/u;

export type Counts = [string, [string, number][]][];

const clean = (token: string) => token.replace(/^[("“‘']+|[,:)"”’']+$/g, '');

const isWord = (word: string) => WORD.test(word) && word.length <= MAX_WORD_LENGTH;

const mostFrequent = (entries: [string, number][]) => {
  return entries.reduce<[string, number]>((best, entry) => (entry[1] > best[1] ? entry : best), ['', 0]);
};

/**
 * The contexts of the next word, from the most precise to any
 */
const contextsOf = (previous: string[]) => {
  const words = previous.slice(-2).map((word) => word.toLowerCase());

  return [...words.map((_, index) => words.slice(index).join(' ')), ''];
};

export class WordModel {
  private counts: Map<string, Map<string, number>>;

  constructor(saved: Counts = []) {
    this.counts = new Map(saved.map(([context, words]) => [context, new Map(words)]));
  }

  get size() {
    return this.counts.get('')?.size ?? 0;
  }

  learn(text: string) {
    for (const sentence of text.split(SENTENCE_END)) {
      let previous: string[] = [];

      for (const token of sentence.split(/\s+/).filter(Boolean)) {
        const word = clean(token);

        // Phrases do not jump over what was left out
        if (!isWord(word)) {
          previous = [];
          continue;
        }

        contextsOf(previous).forEach((context) => this.count(context, word));
        previous.push(word);
      }
    }

    this.trim();
  }

  /**
   * What to add to the draft, or nothing when unsure
   */
  suggest(draft: string) {
    const tokens = draft.split(SENTENCE_END).at(-1)!.split(/\s+/).filter(Boolean);
    const partial = /\s$/.test(draft) ? '' : (tokens.pop() ?? '');
    const previous: string[] = [];

    for (const word of tokens.map(clean).reverse()) {
      if (!isWord(word)) {
        break;
      }

      previous.unshift(word);
    }

    let suggestion = '';

    if (partial) {
      const word = this.complete(partial, previous);

      if (!word) return '';

      suggestion = word.slice(partial.length);
      previous.push(word);
    }

    for (let added = partial ? 1 : 0; added < MAX_WORDS; added++) {
      const word = this.next(previous);

      if (!word) {
        break;
      }

      suggestion += suggestion || partial ? ` ${word}` : word;
      previous.push(word);
    }

    return suggestion;
  }

  toJSON(): Counts {
    return [...this.counts].map(([context, words]) => [context, [...words]]);
  }

  private complete(partial: string, previous: string[]) {
    if (partial.length < MIN_PREFIX || !isWord(partial)) return '';

    const prefix = partial.toLowerCase();

    for (const context of contextsOf(previous)) {
      const matches = [...(this.counts.get(context) ?? [])].filter(([word]) => {
        return word.length > prefix.length && word.toLowerCase().startsWith(prefix);
      });
      const [word, count] = mostFrequent(matches);

      if (count >= MIN_COUNT) return word;
    }

    return '';
  }

  private next(previous: string[]) {
    // Any context would suggest the most common word everywhere
    for (const context of contextsOf(previous).slice(0, -1)) {
      const words = [...(this.counts.get(context) ?? [])];
      const total = words.reduce((sum, [, count]) => sum + count, 0);
      const [word, count] = mostFrequent(words);

      if (count >= MIN_COUNT && count / total >= MIN_SHARE) return word;
    }

    return '';
  }

  private count(context: string, word: string) {
    const words = this.counts.get(context) ?? new Map<string, number>();

    words.set(word, (words.get(word) ?? 0) + 1);
    // Moves the context to the end, so that the first ones are the least recently used
    this.counts.delete(context);
    this.counts.set(context, words);
  }

  private trim() {
    for (const context of this.counts.keys()) {
      if (this.counts.size <= MAX_CONTEXTS) {
        break;
      }

      if (context) {
        this.counts.delete(context);
      }
    }

    const words = this.counts.get('');

    if (words && words.size > MAX_CONTEXTS) {
      const kept = [...words].sort(([, a], [, b]) => b - a).slice(0, MAX_CONTEXTS);

      this.counts.set('', new Map(kept));
    }
  }
}
