import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class OverlayPlugin extends PluginBase {
  constructor() {
    super();
    // Mandatory
    this.name = 'overlay';
    this.desc = 'Modal Overlays';
    this.longDescription = 'Add an overlay when modals are open';
    this.shortcut = 'o';
  }

  apply() {
    document.body.classList.toggle('mtslack--overlay', this.enabled);
  }
}

slackPluginsAPI.plugins.overlay = new OverlayPlugin();
