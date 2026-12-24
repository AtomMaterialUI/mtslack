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
    return `<input type='color' id='accentColor' aria-label='Accent color' value='${this.accentColor}'>`;
  }

  applyExtraContent() {
    this.accentColor = document.querySelector<HTMLInputElement>('#accentColor')!.value;
    this.apply();
  }

  apply() {
    if (this.enabled) {
      document.dispatchEvent(new CustomEvent('AccentChanged', { detail: this.accentColor }));
    } else {
      document.dispatchEvent(new CustomEvent('AccentReset', {}));
    }
  }

  saveSettings() {
    return {
      enabled: this.enabled,
      accentColor: this.accentColor,
    };
  }
}

slackPluginsAPI.plugins.accent = new AccentPlugin();
