import { PluginBase } from './base.ts';
import hljs from './hljs.ts';
import { slackPluginsAPI } from './plugins.ts';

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
      let [firstLine, ...code] = text.split('\n') || [];
      if (firstLine) {
        firstLine = firstLine.replace('"', '');
        if (!firstLine.includes(' ') && hljs.getLanguage(firstLine)) {
          element.innerText = code.join('\n');
          element.classList.add(firstLine);
        }
      }
      hljs.highlightBlock(element);
    });
  }

  extraContent() {
    return `
        <input class='c-input_text p-prefs_modal__custom_theme_input' 
               style='width:70%;'
               placeholder='Enter your highlight.js theme' 
               id='hljsThemeValue'
               name='hljsThemeValue' 
               type='text' 
               value='${this.theme}'>
        <button id='hljsThemeButton' 
                name='hljsThemeButton' 
                class='c-button c-button--outline c-button--medium null--outline null--medium' 
                type='button'>
          Apply
        </button>`;
  }

  applyExtraContent() {
    this.unloadLibrary();
    this.theme = document.querySelector<HTMLInputElement>('#hljsThemeValue')!.value || this.DEFAULT;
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
    return { enabled: this.enabled, theme: this.theme };
  }
}

slackPluginsAPI.plugins.highlight = new HighlightPlugin();
