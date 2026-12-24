import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class FontsPlugin extends PluginBase {
  DEFAULT_CUSTOM: string;
  DEFAULT: string;
  fontFamily: string;

  constructor() {
    super();
    // Mandatory
    this.name = 'fonts';
    this.desc = 'Custom Fonts';
    this.longDescription = 'Enter the custom fonts, separated by commas';
    this.shortcut = 'f';

    // Specific
    this.DEFAULT_CUSTOM = 'Roboto, Slack-Lato, CircularPro, appleLogo, sans-serif';
    this.DEFAULT = 'Slack-Lato, CircularPro, appleLogo, sans-serif';

    this.fontFamily = 'Roboto, Slack-Lato, CircularPro, appleLogo, sans-serif';

    this.extraContentId = 'customFonts';
  }

  extraContent() {
    return `
        <input class='c-input_text p-prefs_modal__custom_theme_input' 
               style='width:70%;'
               placeholder='Enter fonts, separated by commas' 
               id='fontFamily' 
               name='fontFamily' 
               type='text'
               value='${this.fontFamily}'>
        <button id='customFontsButton' 
                name='customFontsButton'
                class='c-button c-button--outline c-button--medium null--outline null--medium' 
                type='button'>
          Apply
        </button>`;
  }

  applyExtraContent() {
    const ff = document.querySelector<HTMLInputElement>('#fontFamily')!.value;
    if (ff) {
      this.fontFamily = ff;
      this.apply();
    }
  }

  apply() {
    if (this.enabled) {
      document.body.style.fontFamily = this.fontFamily;
      document.dispatchEvent(
        new CustomEvent('MainFontChanged', {
          detail: this.fontFamily,
        })
      );
    } else {
      document.body.style.fontFamily = this.DEFAULT;
      document.dispatchEvent(new CustomEvent('MainFontReset', {}));
    }
  }

  saveSettings() {
    return { enabled: this.enabled, fontFamily: this.fontFamily };
  }
}

slackPluginsAPI.plugins.fonts = new FontsPlugin();
