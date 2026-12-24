import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class AccentPlugin extends PluginBase {
  accentColor: string;

  constructor() {
    super();
    // Mandatory
    this.name = 'accent';
    this.desc = 'Custom accent color';
    this.longDescription = 'Change the accent color';
    this.shortcut = 'c';

    // Specific
    this.accentColor = '#80cbc4';

    this.extraContentId = 'customAccent';
  }

  extraContent() {
    return `
        <div class='c-color_picker__container' role='presentation'>
            <span class='c-color_picker__color_block_container'>
                <button id='customAccentColor' 
                        class='c-button-unstyled c-color_picker__color_block' 
                        type='button'
                        style='background: ${this.accentColor};'></button>
            </span>
            <span class='c-color_picker__hex_hash'>#</span> 
            <input id='accentColor' 
                   name='accentColor' 
                   class='c-color_picker__input' 
                   type='text'
                   value='${this.accentColor.slice(1)}' 
                   style='min-width: auto;'>
            <button id='customAccentButton' 
                    name='customAccentButton'
                    class='c-button c-button--outline c-button--medium null--outline null--medium' type='button'>
                Apply
            </button>
        </div>`;
  }

  applyExtraContent() {
    const value = document.querySelector<HTMLInputElement>('#accentColor')!.value;
    if (value) {
      this.accentColor = `#${value}`;
      document.getElementById('customAccentColor')!.style.background = this.accentColor;
      this.apply();
    }
  }

  apply() {
    if (this.enabled) {
      document.dispatchEvent(new CustomEvent('AccentChanged', { detail: this.accentColor }));
    } else {
      document.dispatchEvent(new CustomEvent('AccentReset', {}));
    }
  }

  saveSettings() {
    return { enabled: this.enabled, accentColor: this.accentColor };
  }
}

slackPluginsAPI.plugins.accent = new AccentPlugin();
