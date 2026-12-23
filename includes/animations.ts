import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class AnimationsPlugin extends PluginBase {
  tweakEnabled: boolean;

  constructor() {
    super();
    // Mandatory
    this.name = 'animations';
    this.desc = 'Animations';
    this.longDescription = 'Add animations';
    this.enabled = true;
    this.shortcut = 'a';
    this.icon = 'spiral';

    this.tweakEnabled = true;
  }

  onToolbarClick() {
    this.toggleHide();
  }

  /**
   * Toggle the setting
   */
  toggleHide() {
    this.tweakEnabled = !this.tweakEnabled;
    this.applyAnimations();
  }

  /**
   * Apply Dim
   */
  applyAnimations() {
    if (this.tweakEnabled) {
      document.body.classList.add('mtslack--animations');
    } else {
      document.body.classList.remove('mtslack--animations');
    }
    slackPluginsAPI.saveSettings();
  }

  /**
   * Apply
   */
  apply() {
    this.applyAnimations();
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

slackPluginsAPI.plugins.animations = new AnimationsPlugin();
