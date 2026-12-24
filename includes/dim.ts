import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class DimPlugin extends PluginBase {
  constructor() {
    super();
    // Mandatory
    this.name = 'hideAway';
    this.desc = 'Dim Absent People';
    this.longDescription = 'Dim Absent People and Channels from the sidebar';
    this.shortcut = 'd';
  }

  apply() {
    document.body.classList.toggle('mtslack--dim', this.enabled);
  }
}

slackPluginsAPI.plugins.hideAway = new DimPlugin();
