import { type Settings, slackPluginsAPI } from './plugins.ts';

// Flags that used to hold the on/off state, when `enabled` only meant "show the toolbar button"
const LEGACY_STATE_KEYS = [
  'tweakEnabled',
  'accentColorEnabled',
  'linksColorEnabled',
  'fontsEnabled',
  'monoFontsEnabled',
  'highlightEnabled',
];

export abstract class PluginBase {
  // Mandatory parameters
  name: string;
  desc: string;
  longDescription: string; // Description to show in the settings
  enabled: boolean; // Whether the feature is on
  shortcut: string; // Key to press with Ctrl+Alt

  // Whether the plugin can be turned on and off
  toggleable: boolean;

  // Extra content for settings
  extraContentId: string | null;

  shortCutListener: (e: KeyboardEvent) => void;

  constructor() {
    this.name = 'pluginBase';
    this.desc = 'A plugin description';
    this.longDescription = 'Description to show in the settings';
    this.enabled = false;
    this.shortcut = '';
    this.toggleable = true;
    this.extraContentId = null;

    this.shortCutListener = (e) => {
      if (e.altKey && e.ctrlKey && String.fromCharCode(e.keyCode).toLowerCase() === this.shortcut) {
        this.toggle();
      }
    };
  }

  /**
   * Action to run upon initialization
   */
  init() {
    this.apply();

    if (this.shortcut) {
      document.addEventListener('keydown', this.shortCutListener);
    }
  }

  /**
   * Turn the feature on or off
   */
  set(enabled: boolean) {
    this.enabled = enabled;
    this.apply();
    slackPluginsAPI.saveSettings();

    // The modal may be open while a shortcut is used
    const $checkbox = document.querySelector<HTMLInputElement>(`#mtslack_setting_${this.name}`);

    if ($checkbox) {
      $checkbox.checked = enabled;
    }
  }

  toggle() {
    this.set(!this.enabled);
  }

  /**
   * Load settings for this plugin
   */
  loadSettings(settings: Settings = {}) {
    const loaded = { ...settings };

    for (const key of LEGACY_STATE_KEYS) {
      if (key in loaded) {
        loaded.enabled = loaded[key];
        delete loaded[key];
      }
    }

    Object.assign(this, loaded);
  }

  /**
   * Return settings to save
   */
  saveSettings(): Settings {
    return { enabled: this.enabled };
  }

  /**
   * Put the page in line with the current state. Must be safe to call repeatedly.
   */
  abstract apply(): void;

  /**
   * Return the html code for the extra content
   */
  extraContent() {
    return '';
  }

  /**
   * Action executed on using a control of the extra content
   */
  applyExtraContent() {
    // to be implemented
  }

  /**
   * Action to run on the extra content, each time it is created
   */
  onControlsReady(_$controls: HTMLElement) {
    // to be implemented
  }
}
