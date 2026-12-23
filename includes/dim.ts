import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class DimPlugin extends PluginBase {
  tweakEnabled: boolean;

  constructor() {
    super();
    // Mandatory
    this.name = 'hideAway';
    this.desc = 'Dim Absent People';
    this.longDescription = 'Dim Absent People and Channels from the sidebar';
    this.enabled = true;
    this.shortcut = 'd';
    this.icon = 'channels';

    this.tweakEnabled = false;
  }

  onToolbarClick() {
    this.toggleHide();
  }

  /**
   * Toggle the setting
   */
  toggleHide() {
    this.tweakEnabled = !this.tweakEnabled;
    this.applyDim();
  }

  /**
   * Apply Dim
   */
  applyDim() {
    if (this.tweakEnabled) {
      document.body.classList.add('mtslack--dim');
    } else {
      document.body.classList.remove('mtslack--dim');
    }
    slackPluginsAPI.saveSettings();
  }

  /**
   * Apply
   */
  apply() {
    this.applyDim();
  }

  /**
   * Save Settings
   */
  saveSettings() {
    return {
      enabled: this.enabled,
      tweakEnabled: this.tweakEnabled,
    };
  }

  isApplied() {
    return this.tweakEnabled;
  }
}

slackPluginsAPI.plugins.hideAway = new DimPlugin();
