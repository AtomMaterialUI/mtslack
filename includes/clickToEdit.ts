import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class ClickToEditPlugin extends PluginBase {
  constructor() {
    super();
    // Mandatory
    this.name = 'clickToEdit';
    this.desc = 'Click To Edit';
    this.longDescription = 'Double click on a message to edit or copy message';
    this.enabled = true;
    this.shortcut = 'e';
  }

  // One stored reference, so that it can be removed and is never added twice
  onDoubleClick = (e: MouseEvent) => {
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
        copyItem?.click();
      }
    }
  };

  apply() {
    if (this.enabled) {
      document.addEventListener('dblclick', this.onDoubleClick);
    } else {
      document.removeEventListener('dblclick', this.onDoubleClick);
    }
  }
}

slackPluginsAPI.plugins.clickToEdit = new ClickToEditPlugin();
