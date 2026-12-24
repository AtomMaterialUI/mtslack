import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class MonoFontsPlugin extends PluginBase {
  DEFAULT_CUSTOM: string;
  monoFontFamily: string;

  constructor() {
    super();
    // Mandatory
    this.name = 'monofonts';
    this.desc = 'Custom Monospace Fonts';
    this.longDescription = 'Enter the font size and custom monospace fonts, separated by commas';
    this.shortcut = 'm';

    // Specific
    this.DEFAULT_CUSTOM = '12px Fira Code,JetBrains Mono,Operator Mono,Monaco,Menlo,Consolas,Courier New,monospace';

    this.monoFontFamily = '12px Monaco,Menlo,Consolas,Courier New,monospace';

    this.extraContentId = 'customMonoFonts';
  }

  extraContent() {
    return `
        <input class='c-input_text p-prefs_modal__custom_theme_input' 
               style='width:70%'
               placeholder='Enter monospace fonts, separated by commas' 
               id='monoFontFamily'
               name='monoFontFamily' 
               type='text' 
               value='${this.monoFontFamily}'>
        <button id='customMonoFontsButton' 
                name='customMonoFontsButton'
                class='c-button c-button--outline c-button--medium null--outline null--medium' type='button'>
          Apply
        </button>`;
  }

  applyExtraContent() {
    const ff = document.querySelector<HTMLInputElement>('#monoFontFamily')!.value;
    if (ff) {
      this.monoFontFamily = ff;
      this.apply();
    }
  }

  apply() {
    if (this.enabled) {
      // The field holds an optional size followed by the families: "12px Fira Code,monospace"
      const [, size, family] = this.monoFontFamily.trim().match(/^(?:(\d+(?:\.\d+)?(?:px|pt|em|rem))\s+)?(.*)$/)!;
      document.dispatchEvent(new CustomEvent('MonoFontChanged', { detail: { family, size } }));
    } else {
      document.dispatchEvent(new CustomEvent('MonoFontReset', {}));
    }
  }

  saveSettings() {
    return { enabled: this.enabled, monoFontFamily: this.monoFontFamily };
  }
}

slackPluginsAPI.plugins.monofonts = new MonoFontsPlugin();
