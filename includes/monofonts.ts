import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class MonoFontsPlugin extends PluginBase {
  DEFAULT_CUSTOM: string;
  monoFontFamily: string;
  monoFontsEnabled: boolean;

  constructor() {
    super();
    // Mandatory
    this.name = 'monofonts';
    this.desc = 'Custom Monospace Fonts';
    this.longDescription = 'Enter the font size and custom monospace fonts, separated by commas';
    this.enabled = true;
    this.shortcut = 'm';
    this.icon = 'code';

    // Specific
    this.DEFAULT_CUSTOM = '12px Fira Code,JetBrains Mono,Operator Mono,Monaco,Menlo,Consolas,Courier New,monospace';

    this.monoFontFamily = '12px Monaco,Menlo,Consolas,Courier New,monospace';
    this.monoFontsEnabled = false;

    this.extraContentId = 'customMonoFonts';
  }

  get tooltipDesc() {
    return `${this.desc} (current: ${this.monoFontFamily})`;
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

  extraContentOnClick() {
    const ff = document.querySelector<HTMLInputElement>('#monoFontFamily')!.value;
    if (ff) {
      this.monoFontFamily = ff;
      this.applyFonts();
    }
  }

  onToolbarClick() {
    this.toggleFonts();
  }

  /**
   * Toggle the setting
   */
  toggleFonts() {
    this.monoFontsEnabled = !this.monoFontsEnabled;
    this.applyFonts();
  }

  /**
   * Apply fonts
   */
  applyFonts() {
    if (this.monoFontsEnabled) {
      // The field holds an optional size followed by the families: "12px Fira Code,monospace"
      const [, size, family] = this.monoFontFamily.trim().match(/^(?:(\d+(?:\.\d+)?(?:px|pt|em|rem))\s+)?(.*)$/)!;
      document.dispatchEvent(new CustomEvent('MonoFontChanged', { detail: { family, size } }));
    } else {
      document.dispatchEvent(new CustomEvent('MonoFontReset', {}));
    }
    slackPluginsAPI.saveSettings();
  }

  /**
   * Apply
   */
  apply() {
    this.applyFonts();
  }

  /**
   * Save Settings
   * @returns {{fontFamily: string, fontsEnabled: boolean, enabled: boolean}}
   */
  saveSettings() {
    return {
      enabled: this.enabled,
      monoFontFamily: this.monoFontFamily,
      monoFontsEnabled: this.monoFontsEnabled,
    };
  }

  isApplied() {
    return this.monoFontsEnabled;
  }
}

slackPluginsAPI.plugins.monofonts = new MonoFontsPlugin();
