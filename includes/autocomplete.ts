import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';
import { WordModel } from './words.ts';

// Its own key: shared by the workspaces
const STORAGE = 'mtslack_words';
const EDITOR = '[data-qa="message_input"] .ql-editor';
const SEND_BUTTON = '[data-qa="texty_send_button"]';
// Slack's own list of mentions, emojis and commands
const SLACK_MENU = '.c-texty_autocomplete';
const PANE = '.p-view_contents';
const MESSAGE_TEXT = '[data-qa="message_container"] [data-qa="message-text"]';
const CODE = 'code, pre, .ql-code-block, .c-mrkdwn__pre';
// How long to stop typing before asking the model
const PAUSE = 300;

declare global {
  interface Window {
    // Added by the launcher
    mtslackSuggest?: (payload: string) => void;
  }
}

const load = () => {
  try {
    return new WordModel(JSON.parse(localStorage.getItem(STORAGE) ?? '[]'));
  } catch (error) {
    console.error('Could not read the learned words', error);
    return new WordModel();
  }
};

const withoutCode = ($element: Element) => {
  const $copy = $element.cloneNode(true) as Element;

  $copy.querySelectorAll(CODE).forEach(($code) => $code.remove());

  return $copy;
};

/**
 * The text of a message being written, without its code
 */
const messageText = ($editor: Element) => {
  return Array.from(withoutCode($editor).querySelectorAll('p, li'), ($line) => $line.textContent).join('\n');
};

/**
 * The last two messages above the composer, in its pane
 */
const recentMessages = ($editor: Element) => {
  const $messages = [...($editor.closest(PANE)?.querySelectorAll(MESSAGE_TEXT) ?? [])];

  return $messages
    .filter(($message) => $message.compareDocumentPosition($editor) & Node.DOCUMENT_POSITION_FOLLOWING)
    .slice(-2)
    .map(($message) => withoutCode($message).textContent!);
};

/**
 * The line being typed, when the cursor is at its end
 */
const currentDraft = () => {
  const selection = getSelection();

  if (!selection?.isCollapsed || !selection.anchorNode) return;

  const $node = selection.anchorNode;
  const $element = $node instanceof Element ? $node : $node.parentElement;
  const $editor = $element?.closest<HTMLElement>(EDITOR);
  const $line = $element?.closest('p');

  if (!$editor || !$line || $element!.closest('code, pre, blockquote, li')) return;

  const caret = selection.getRangeAt(0);
  const before = caret.cloneRange();
  const after = caret.cloneRange();

  before.setStart($line, 0);
  after.setEnd($line, $line.childNodes.length);

  if (after.toString()) return;

  return {
    $editor,
    $line,
    caret,
    // The editor swaps trailing spaces for non-breaking ones, and back
    text: before.toString().replaceAll('\u00a0', ' '),
  };
};

class AutocompletePlugin extends PluginBase {
  private model = load();
  private $ghost = document.createElement('div');
  private dismissed = '';
  private frame = 0;
  private timer = 0;
  private request = {
    id: 0,
    text: '',
  };
  // The model's last answer, and the draft it was for
  private answer = {
    text: '',
    suggestion: '',
  };

  constructor() {
    super();
    // Mandatory
    this.name = 'autocomplete';
    this.desc = 'Autocomplete';
    this.longDescription =
      "Suggests how your message may go on, from the words you send and Apple's on-device model, which reads your " +
      'draft and the last two messages. Tab accepts, Escape dismisses';
    this.shortcut = 's';

    this.extraContentId = 'learnedWords';
    this.$ghost.className = 'mtslack-ghost';
  }

  apply() {
    if (this.enabled) {
      window.addEventListener('keydown', this.onKeyDown, true);
      window.addEventListener('click', this.onClick, true);
      window.addEventListener('scroll', this.scheduleUpdate, true);
      document.addEventListener('selectionchange', this.scheduleUpdate);
      document.addEventListener('focusout', this.scheduleUpdate);
      window.addEventListener('mtslack:suggestion', this.onSuggestion);
    } else {
      window.removeEventListener('keydown', this.onKeyDown, true);
      window.removeEventListener('click', this.onClick, true);
      window.removeEventListener('scroll', this.scheduleUpdate, true);
      document.removeEventListener('selectionchange', this.scheduleUpdate);
      document.removeEventListener('focusout', this.scheduleUpdate);
      window.removeEventListener('mtslack:suggestion', this.onSuggestion);
      clearTimeout(this.timer);
      this.hide();
    }
  }

  extraContent() {
    /// language=HTML
    return `
      <div class='mtslack-setting__words'>
        <span id='wordsCount'></span>
        <button type='button'>Forget</button>
      </div>`;
  }

  onControlsReady($controls: HTMLElement) {
    const $count = $controls.querySelector('#wordsCount')!;

    const showCount = () => ($count.textContent = `${this.model.size} words learned`);

    showCount();
    $controls.querySelector('button')!.addEventListener('click', () => {
      this.model = new WordModel();
      localStorage.removeItem(STORAGE);
      this.hide();
      showCount();
    });
  }

  private scheduleUpdate = () => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.update());
  };

  private hide() {
    this.$ghost.remove();
  }

  /**
   * What is left of the model's answer, when the draft still follows it
   */
  private fromAnswer(draft: string) {
    const { text, suggestion } = this.answer;

    if (!text || !draft.startsWith(text)) return '';

    const typed = draft.slice(text.length);

    return suggestion.startsWith(typed) ? suggestion.slice(typed.length) : '';
  }

  /**
   * Only asks after a space: the model is poor at finishing a word
   */
  private ask($editor: Element, text: string) {
    clearTimeout(this.timer);

    if (!/\S\s$/.test(text) || text === this.request.text) return;

    this.timer = window.setTimeout(() => {
      this.request = {
        id: this.request.id + 1,
        text,
      };
      window.mtslackSuggest?.(
        JSON.stringify({
          id: this.request.id,
          draft: text,
          context: recentMessages($editor),
        })
      );
    }, PAUSE);
  }

  private onSuggestion = (event: Event) => {
    const { id, suggestion } = (event as CustomEvent).detail;

    if (id !== this.request.id) return;

    this.answer = {
      text: this.request.text,
      suggestion,
    };
    this.scheduleUpdate();
  };

  private update() {
    const draft = currentDraft();

    if (!draft || draft.$editor !== document.activeElement || document.querySelector(SLACK_MENU)) {
      clearTimeout(this.timer);
      this.hide();
      return;
    }

    const { $editor, $line, caret, text } = draft;
    // Slack opens its own list on these
    const blocked = /(^|\s)[@#:/]\S*$/.test(text) || text === this.dismissed;
    const suggestion = blocked ? '' : this.model.suggest(text) || this.fromAnswer(text);

    if (suggestion || blocked) {
      clearTimeout(this.timer);
    } else {
      this.ask($editor, text);
    }

    const position = caret.getBoundingClientRect();

    if (!suggestion || !position.height) {
      this.hide();
      return;
    }

    this.$ghost.textContent = suggestion;
    Object.assign(this.$ghost.style, {
      font: getComputedStyle($line).font,
      left: `${position.right}px`,
      top: `${position.top}px`,
      lineHeight: `${position.height}px`,
      maxWidth: `${$editor.getBoundingClientRect().right - position.right}px`,
    });
    document.body.append(this.$ghost);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const { key, shiftKey, ctrlKey, altKey, metaKey, isComposing } = event;

    if (isComposing) return;

    if (key === 'Enter' && !shiftKey && !altKey) {
      this.learnOnceSent((event.target as Element).closest(EDITOR));
      return;
    }

    if (!this.$ghost.isConnected || shiftKey || ctrlKey || altKey || metaKey) return;

    if (key !== 'Tab' && key !== 'Escape') return;

    event.preventDefault();
    event.stopImmediatePropagation();
    const suggestion = this.$ghost.textContent!;

    this.hide();

    if (key === 'Tab') {
      document.execCommand('insertText', false, suggestion);
    } else {
      this.dismissed = currentDraft()?.text ?? '';
    }
  };

  private onClick = ({ target }: MouseEvent) => {
    let $composer = (target as Element).closest(SEND_BUTTON);

    while ($composer && !$composer.querySelector(EDITOR)) {
      $composer = $composer.parentElement;
    }

    this.learnOnceSent($composer?.querySelector(EDITOR) ?? null);
  };

  /**
   * Slack empties the composer when it sends. Otherwise, the key or the click did something else.
   */
  private learnOnceSent($editor: Element | null) {
    if (!$editor) return;

    const text = messageText($editor);

    setTimeout(() => {
      if ($editor.textContent) return;

      this.hide();
      this.model.learn(text);
      localStorage.setItem(STORAGE, JSON.stringify(this.model));
    }, 100);
  }
}

slackPluginsAPI.plugins.autocomplete = new AutocompletePlugin();
