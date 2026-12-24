import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';

// Its own key: too big to be repeated in the settings of every workspace
const STORAGE = 'mtslack_sound';
const MAX_BYTES = 1024 * 1024;
const NO_FILE = 'No file chosen: Slack’s sound is used';

type Sound = {
  name: string;
  data: string;
};

const decodeBase64 = (data: string) => Uint8Array.from(atob(data), (char) => char.charCodeAt(0)).buffer;

const encodeBase64 = (bytes: ArrayBuffer) => {
  return btoa(Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join(''));
};

class SoundPlugin extends PluginBase {
  private context = new AudioContext();
  private buffer: AudioBuffer | undefined;
  private fileName = '';

  constructor() {
    super();
    // Mandatory
    this.name = 'sound';
    this.desc = 'Notification Sound';
    this.longDescription = 'Play your own sound for message notifications';

    this.extraContentId = 'customSound';

    // Sent by the launcher's hook when it mutes a notification
    window.addEventListener('mtslack:notify', () => this.play());
    this.restore();
  }

  apply() {
    // Tells the hook that it may mute Slack's sound
    const { dataset } = document.documentElement;

    if (this.enabled && this.buffer) {
      dataset.mtslackSound = 'on';
    } else {
      delete dataset.mtslackSound;
    }
  }

  extraContent() {
    /// language=HTML
    return `
      <div class='mtslack-setting__sound'>
        <input type='file' id='soundFile' accept='audio/*' aria-label='Sound file'>
        <button type='button'>Play</button>
      </div>
      <p class='mtslack-setting__desc' id='soundName'></p>`;
  }

  applyExtraContent() {
    const file = document.querySelector<HTMLInputElement>('#soundFile')!.files?.[0];

    if (file) {
      this.choose(file);
    }
  }

  onControlsReady($controls: HTMLElement) {
    // The name is set as text, as it comes from a file
    $controls.querySelector('#soundName')!.textContent = this.fileName || NO_FILE;
    $controls.querySelector('button')!.addEventListener('click', () => this.play());
  }

  private async restore() {
    try {
      const sound: Sound | null = JSON.parse(localStorage.getItem(STORAGE)!);

      if (!sound) return;

      this.buffer = await this.context.decodeAudioData(decodeBase64(sound.data));
      this.fileName = sound.name;
      this.apply();
    } catch (error) {
      console.error('Could not read the saved sound', error);
    }
  }

  private async choose(file: File) {
    const show = (text: string) => {
      const $name = document.querySelector('#soundName');

      if ($name) {
        $name.textContent = text;
      }
    };

    if (file.size > MAX_BYTES) {
      show('This file is over 1 MB: choose a shorter sound');
      return;
    }

    try {
      const bytes = await file.arrayBuffer();
      const data = encodeBase64(bytes); // Before decoding, which empties the buffer
      const buffer = await this.context.decodeAudioData(bytes);

      localStorage.setItem(
        STORAGE,
        JSON.stringify({
          name: file.name,
          data,
        } satisfies Sound)
      );
      this.buffer = buffer;
      this.fileName = file.name;
      show(file.name);
      this.apply();
    } catch {
      show('This file could not be used');
    }
  }

  private async play() {
    if (!this.buffer) return;

    await this.context.resume();
    const source = this.context.createBufferSource();

    source.buffer = this.buffer;
    source.connect(this.context.destination);
    source.start();
  }
}

slackPluginsAPI.plugins.sound = new SoundPlugin();
