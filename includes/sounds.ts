// Not part of the bundle yet: index.ts does not import it
import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

class SoundsPlugin extends PluginBase {
  sounds: string;
  observer: MutationObserver | undefined;

  constructor() {
    super();
    // Mandatory
    this.name = 'sounds';
    this.desc = 'Custom Sounds';
    this.longDescription = 'Sounds';
    this.shortcut = 's';

    this.sounds = '12px Monaco,Menlo,Consolas,Courier New,monospace';
  }

  applyExtraContent() {
    const ff = document.querySelector<HTMLInputElement>('#sounds')!.value;
    if (ff) {
      this.sounds = ff;
      this.apply();
    }
  }

  apply() {
    this.observer?.disconnect();
    this.observer = undefined;
    if (!this.enabled) {
      return;
    }

    const $targetNode = document.querySelector('.c-virtual_list__scroll_container');
    const config = { childList: true, subtree: true };
    const callback = async (mutationsList: MutationRecord[]) => {
      for (const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          for (const node of mutation.addedNodes) {
            console.log('node', node);
            if ((node as Element).classList.contains('c-virtual_list__item')) {
              await this.playAudio();
            }
          }
        }
      }
    };
    this.observer = new MutationObserver(callback);
    this.observer.observe($targetNode!, config);
  }

  async playAudio() {
    const audio = new Audio('https://cdn.freesound.org/previews/186/186719_105499-lq.mp3');
    await audio.load();
    return audio.play();
  }

  saveSettings() {
    return { enabled: this.enabled, sounds: this.sounds };
  }
}

slackPluginsAPI.plugins.sounds = new SoundsPlugin();
