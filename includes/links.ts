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
    return `<input type='color' id='linksColor' aria-label='Links color' value='${this.linksColor}'>`;
  }

  applyExtraContent() {
    this.linksColor = document.querySelector<HTMLInputElement>('#linksColor')!.value;
    this.apply();
  }

  apply() {
    if (this.enabled) {
      document.dispatchEvent(new CustomEvent('LinksChanged', { detail: this.linksColor }));
    } else {
      document.dispatchEvent(new CustomEvent('LinksReset', {}));
    }
  }

  saveSettings() {
    return {
      enabled: this.enabled,
      linksColor: this.linksColor,
    };
  }
}

slackPluginsAPI.plugins.links = new LinksPlugin();
