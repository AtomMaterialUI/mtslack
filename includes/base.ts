import { type Plugin, type Settings, slackPluginsAPI } from './plugins.ts';

export abstract class PluginBase implements Plugin {
  // Mandatory parameters
  name: string;
  longDescription: string; // Description to show in the settings
  enabled: boolean; //Whether the plugin is enabled
  shortcut: string; // Assign a shortcut key
  icon: string; // Icon to put on the toolbar

  // Toolbar button
  $el!: HTMLButtonElement;
  $tooltip?: HTMLElement | null;
  $settingEl?: HTMLElement;

  // Extra content for settings
  extraContentId: string | null;

  shortCutListener: (e: KeyboardEvent) => void;

  // An accessor rather than a field, so that a plugin can compute its description
  #desc = '';

  constructor() {
    this.name = 'pluginBase';
    this.desc = 'A plugin description';
    this.longDescription = 'Description to show in the settings';
    this.enabled = true;
    this.shortcut = '';
    this.icon = '';
    this.extraContentId = null;

    this.shortCutListener = (e) => {
      if (!this.enabled) {
        return;
      }
      if (e.altKey && e.ctrlKey && String.fromCharCode(e.keyCode).toLowerCase() === this.shortcut) {
        this.onToolbarClick();
        this.addIcon();
      }
    };
  }

  get desc() {
    return this.#desc;
  }

  set desc(desc: string) {
    this.#desc = desc;
  }

  /**
   * Action to run when clicking on the toolbar button
   */
  callback(_enabled?: boolean) {
    this.toggle();
  }

  get tooltipDesc() {
    return this.desc;
  }

  /**
   * Action to run upon initialization
   */
  init() {
    // Next Theme
    const $toolbarBtn = document.createElement('button');
    $toolbarBtn.id = `mtslack-${this.name}`;
    this.$el = $toolbarBtn;

    // First remove lingering elements
    const $oldEl = document.getElementById($toolbarBtn.id);
    if ($oldEl) {
      $oldEl.remove();
    }

    $toolbarBtn.className =
      'c-button-unstyled p-classic_nav__right__button p-classic_nav__right__button--sidebar p-classic_nav__right__sidebar p-classic_nav__no_drag';
    this.addIcon();
    $toolbarBtn.addEventListener('click', () => {
      this.onToolbarClick();
      this.addIcon();
    });
    // Add tooltip
    slackPluginsAPI.addTooltip(this);

    const $header = document.querySelector('.p-classic_nav__right_header');
    const $newHeader = document.querySelector('.p-top_nav__right');
    const $newNewHeader = document.querySelector('.p-ia4_top_nav__right_container');

    if ($header) {
      // Add buttons
      $header.appendChild($toolbarBtn);
    } else if ($newHeader) {
      // Add buttons
      $newHeader.prepend($toolbarBtn);
    } else if ($newNewHeader) {
      // Add buttons
      $newNewHeader.prepend($toolbarBtn);
    }

    // Show or hide the toolbar button according to settings
    this.toggleDisplay();

    // Apply preferences
    this.apply();

    // Shortcuts
    this.listenShortcuts();
  }

  listenShortcuts() {
    if (this.shortcut) {
      document.addEventListener('keydown', this.shortCutListener);
    }
  }

  /**
   * What to do on toolbar click
   */
  onToolbarClick() {
    // Send event on change
    document.dispatchEvent(
      new CustomEvent('pluginOnChange', {
        detail: {
          plugin: this,
        },
      })
    );
  }

  /**
   * Toggle this plugin
   */
  toggle() {
    this.toggleDisplay();
    slackPluginsAPI.saveSettings();
  }

  /**
   * Show or hide the toolbar button
   */
  toggleDisplay() {
    if (this.enabled) {
      this.$el.style.display = 'flex';
    } else {
      this.$el.style.display = 'none';
    }
  }

  /**
   * Load settings for this plugin
   */
  loadSettings(settings: Settings = {}) {
    Object.assign(this, settings);
  }

  /**
   * Return settings to save
   */
  abstract saveSettings(): Settings;

  /**
   * Change the enabled state
   */
  switch(enabled: boolean) {
    this.enabled = enabled;
    this.toggle();
  }

  /**
   * Add icon to the toolbar button
   */
  addIcon() {
    this.$el.innerHTML = `
      <i class='c-icon c-icon-plugin c-icon--${this.icon} c-icon-selected--${this.isApplied()}' 
         type='magic' aria-hidden='true'></i>`;
  }

  /**
   * Apply the plugin
   */
  abstract apply(): void;

  /**
   * Return the html code for the extra content
   */
  extraContent() {
    return '';
  }

  /**
   * Action executed on clicking apply
   */
  extraContentOnClick() {
    // to be implemented
  }

  abstract isApplied(): boolean;
}
