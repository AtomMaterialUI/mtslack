import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class LinksPlugin extends PluginBase {
  linksColor: string;

  constructor() {
    super();
    // Mandatory
    this.name = 'links';
    this.desc = 'Custom links color';
    this.longDescription = 'Change the links color';
    this.shortcut = 'l';

    // Specific
    this.linksColor = '#c679dd';

    this.extraContentId = 'customLinks';
  }

  extraContent() {
    return `
      <div class='c-color_picker__container' role='presentation'>
                <span class='c-color_picker__color_block_container'>
                    <button id='customLinksColor'
                            class='c-button-unstyled c-color_picker__color_block'
                            type='button'
                            style='background: ${this.linksColor};'></button>
                </span>
        <span class='c-color_picker__hex_hash'>#</span>
        <input id='linksColor'
               name='linksColor'
               class='c-color_picker__input'
               type='text'
               value='${this.linksColor.slice(1)}'
               style='min-width: auto;'>
        <button id='customLinksButton'
                name='customLinksButton'
                class='c-button c-button--outline c-button--medium null--outline null--medium' type='button'>
          Apply
        </button>
      </div>`;
  }

  applyExtraContent() {
    const value = document.querySelector<HTMLInputElement>('#linksColor')!.value;
    if (value) {
      this.linksColor = `#${value}`;
      document.getElementById('customLinksColor')!.style.background = this.linksColor;
      this.apply();
    }
  }

  apply() {
    if (this.enabled) {
      document.dispatchEvent(new CustomEvent('LinksChanged', { detail: this.linksColor }));
    } else {
      document.dispatchEvent(new CustomEvent('LinksReset', {}));
    }
  }

  saveSettings() {
    return { enabled: this.enabled, linksColor: this.linksColor };
  }
}

slackPluginsAPI.plugins.links = new LinksPlugin();
