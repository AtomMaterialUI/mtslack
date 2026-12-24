import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';
import { themes } from './runtime.ts';

class ThemePlugin extends PluginBase {
  themes: string[];
  currentTheme: number;

  constructor() {
    super();
    // Mandatory
    this.name = 'nextTheme';
    this.desc = 'Theme';
    this.longDescription = 'Choose the color theme';
    this.shortcut = 't';
    this.toggleable = false;

    // Specific
    this.extraContentId = 'customTheme';
    // Theme list
    this.themes = [
      'oceanic',
      'darker',
      'lighter',
      'palenight',
      'deepocean',
      'forest',
      'skyblue',
      'sandybeach',
      'volcano',
      'space',
      'monokai',
      'arcdark',
      'onedark',
      'onelight',
      'solardark',
      'solarlight',
      'dracula',
      'github',
      'github_dark',
      'nightowl',
      'lightowl',
      'moonlight',
      'synthwave',
      'default',
    ];
    // Current theme
    this.currentTheme = 0;
  }

  get currentThemeName() {
    return this.themes[this.currentTheme] ?? this.themes[0];
  }

  apply() {
    const name = this.currentThemeName;

    document.dispatchEvent(
      new CustomEvent('ThemeChanged', {
        detail: {
          name,
          css: themes[name],
        },
      })
    );
  }

  /**
   * Loop over themes
   */
  toggle() {
    this.selectTheme((this.currentTheme + 1) % this.themes.length);
  }

  selectTheme(index: number) {
    this.currentTheme = index;
    this.apply();
    slackPluginsAPI.saveSettings();

    const $select = document.querySelector<HTMLSelectElement>('#mtslackTheme');

    if ($select) {
      $select.value = this.currentThemeName;
    }
  }

  extraContent() {
    const options = this.themes
      .map((name) => `<option value='${name}'${name === this.currentThemeName ? ' selected' : ''}>${name}</option>`)
      .join('');

    return `<select id='mtslackTheme' aria-label='Theme'>${options}</select>`;
  }

  applyExtraContent() {
    const name = document.querySelector<HTMLSelectElement>('#mtslackTheme')!.value;

    this.selectTheme(this.themes.indexOf(name));
  }

  saveSettings() {
    return { currentTheme: this.currentTheme };
  }
}

slackPluginsAPI.plugins.nextTheme = new ThemePlugin();
