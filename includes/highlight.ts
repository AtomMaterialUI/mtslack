import { PluginBase } from './base.ts';
import hljs from './hljs.ts';
import { slackPluginsAPI } from './plugins.ts';

// Some of the themes of highlight.js
const HLJS_THEMES = [
  'atom-one-dark',
  'atom-one-light',
  'github',
  'github-gist',
  'monokai',
  'dracula',
  'nord',
  'solarized-dark',
  'solarized-light',
  'vs2015',
  'vs',
  'tomorrow-night',
  'gruvbox-dark',
  'gruvbox-light',
  'ocean',
  'night-owl',
  'a11y-dark',
];

class HighlightPlugin extends PluginBase {
  interval: ReturnType<typeof setInterval> | undefined;
  DEFAULT: string;
  theme: string;
  styleTagId: string;

  constructor() {
    super();
    // Mandatory
    this.name = 'highlight';
    this.desc = 'Highlight Code';
    this.longDescription = 'Highlight code using highlight.js';
    this.shortcut = 'h';

    // Specific
    this.interval = undefined;
    this.DEFAULT = 'atom-one-dark';
    this.theme = 'atom-one-dark';

    this.extraContentId = 'hljsTheme';
    this.styleTagId = `hljs-style`;
  }

  unloadLibrary() {
    clearInterval(this.interval);
    this.interval = undefined;
    document.getElementById(this.styleTagId)?.remove();
  }

  loadLibrary() {
    // Do not attempt to load more than once. The style only appears once fetched, so check the timer
    if (this.interval) {
      return;
    }

    const styles = [`https://cdnjs.cloudflare.com/ajax/libs/highlight.js/10.7.0/styles/${this.theme}.min.css`];

    styles.forEach((src) => {
      const style = fetch(src).then((response) => response.text());

      style.then((css) => {
        // Turned off or reloaded while fetching
        if (!this.enabled || document.getElementById(this.styleTagId)) {
          return;
        }

        const element = document.createElement('style');

        element.innerHTML = css;
        element.id = `hljs-style`;
        document.head.appendChild(element);
      });
    });

    // Constantly check for code messages
    this.interval = setInterval(() => {
      this.highlightMessages();
    }, 1000);
  }

  highlightMessages() {
    document.querySelectorAll<HTMLElement>('.c-mrkdwn__pre:not(.hljs)').forEach((element) => {
      const text = element.innerText;
      // If the first line contains the language
      const [firstLine, ...code] = text.split('\n') || [];

      const language = firstLine?.replace('"', '');

      if (language && !language.includes(' ') && hljs.getLanguage(language)) {
        element.innerText = code.join('\n');
        element.classList.add(language);
      }

      hljs.highlightBlock(element);
    });
  }

  extraContent() {
    // A theme saved before the list existed stays selectable
    const names = HLJS_THEMES.includes(this.theme) ? HLJS_THEMES : [this.theme, ...HLJS_THEMES];
    const options = names.map((name) => `<option${name === this.theme ? ' selected' : ''}>${name}</option>`).join('');

    return `<select id='hljsThemeValue' aria-label='Highlight theme'>${options}</select>`;
  }

  applyExtraContent() {
    this.unloadLibrary();
    this.theme = document.querySelector<HTMLSelectElement>('#hljsThemeValue')!.value;
    this.apply();
  }

  apply() {
    if (this.enabled) {
      this.loadLibrary();
      document.dispatchEvent(new CustomEvent('HighlightChanged', { detail: this.theme }));
      document.body.classList.add('mtslack--hljs');
    } else {
      this.unloadLibrary();
      document.dispatchEvent(new CustomEvent('HighlightReset', {}));
      document.body.classList.remove('mtslack--hljs');
    }
  }

  saveSettings() {
    return {
      enabled: this.enabled,
      theme: this.theme,
    };
  }
}

slackPluginsAPI.plugins.highlight = new HighlightPlugin();
