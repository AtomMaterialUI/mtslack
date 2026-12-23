import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class OverlayPlugin extends PluginBase {
  tweakEnabled: boolean;

  constructor() {
    super();
    // Mandatory
    this.name = 'overlay';
    this.desc = 'Modal Overlays';
    this.longDescription = 'Add an overlay when modals are open';
    this.enabled = true;
    this.shortcut = 'o';
    this.icon = 'share-screen';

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
    this.applyOverlay();
  }

  /**
   * Apply Dim
   */
  applyOverlay() {
    if (this.tweakEnabled) {
      document.body.classList.add('mtslack--overlay');
    }
    else {
      document.body.classList.remove('mtslack--overlay');
    }
    slackPluginsAPI.saveSettings();
  }

  /**
   * Apply
   */
  apply() {
    this.applyOverlay();
  }

  /**
   * Save Settings
   */
  saveSettings() {
    return {
      enabled: this.enabled,
      tweakEnabled: this.tweakEnabled
    };
  }

  isApplied() {
    return this.tweakEnabled;
  }
}

slackPluginsAPI.plugins.overlay = new OverlayPlugin();
