import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class ClickToEditPlugin extends PluginBase {
  tweakEnabled: boolean;

  constructor() {
    super();
    // Mandatory
    this.name = 'clickToEdit';
    this.desc = 'Click To Edit';
    this.longDescription = 'Double click on a message to edit or copy message';
    this.enabled = true;
    this.shortcut = 'e';
    this.icon = 'pencil';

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
    this.applyClickToEdit();
  }

  doEdit(e: MouseEvent) {
    const target = e.target as Element;
    if (target.classList.contains('p-rich_text_section')) {
      const container = target.closest('.c-message_kit__actions');
      if (!container) return;

      const toolbar = container.querySelector<HTMLElement>('[aria-label="More actions"]');
      if (!toolbar) return;

      toolbar.click();

      const editItem = document.querySelector<HTMLElement>('[data-qa="edit_message"]');
      if (editItem) {
        editItem.click();
      } else {
        const copyItem = document.querySelector<HTMLElement>('[data-qa="copy_link"]');
        copyItem && copyItem.click();
      }
    }
  }

  /**
   * Apply Dim
   */
  applyClickToEdit() {
    if (this.tweakEnabled) {
      document.addEventListener('dblclick', (e) => this.doEdit(e));
    } else {
      document.removeEventListener('dblclick', (e) => this.doEdit(e));
    }
    slackPluginsAPI.saveSettings();
  }

  /**
   * Apply
   */
  apply() {
    this.applyClickToEdit();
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

slackPluginsAPI.plugins.clickToEdit = new ClickToEditPlugin();
