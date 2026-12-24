import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class PrivacyPlugin extends PluginBase {
  constructor() {
    super();
    // Mandatory
    this.name = 'privacy';
    this.desc = 'Privacy Blur';
    this.longDescription = 'Blurs messages, names and channels until you point at them, to share your screen';
    this.shortcut = 'p';
  }

  apply() {
    document.body.classList.toggle('mtslack--privacy', this.enabled);
  }
}

slackPluginsAPI.plugins.privacy = new PrivacyPlugin();
