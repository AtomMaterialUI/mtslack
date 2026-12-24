import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class AnimationsPlugin extends PluginBase {
  constructor() {
    super();
    // Mandatory
    this.name = 'animations';
    this.desc = 'Animations';
    this.longDescription = 'Add animations';
    this.enabled = true;
    this.shortcut = 'a';
  }

  apply() {
    document.body.classList.toggle('mtslack--animations', this.enabled);
  }
}

slackPluginsAPI.plugins.animations = new AnimationsPlugin();
