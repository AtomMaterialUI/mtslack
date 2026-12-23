import { PluginBase } from './base.ts';
import { slackPluginsAPI } from './plugins.ts';
import { themes } from './runtime.ts';

class NextThemePlugin extends PluginBase {
  themes: string[];
  currentTheme: number;

  constructor() {
    super();
    // Mandatory
    this.name = 'nextTheme';
    // this.desc = 'Loop over installed themes';
    this.longDescription = 'Add a button in the toolbar to loop over installed themes';
    this.enabled = true;
    this.shortcut = 't';
    this.icon = 'magic';

    // Specific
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

  get desc() {
    return `Loop over installed themes (current: ${this.themes[this.currentTheme]})`;
  }

  set desc(_: string) {}

  get currentThemeName() {
    return this.themes[this.currentTheme || 0];
  }

  apply() {
    this.applyTheme();
  }

  onToolbarClick() {
    this.nextTheme();
    super.onToolbarClick();
  }

  saveSettings() {
    return {
      enabled: this.enabled,
      currentTheme: this.currentTheme,
    };
  }

  /**
   * Loop over themes
   */
  nextTheme() {
    this.currentTheme = (this.currentTheme + 1) % this.themes.length;

    this.applyTheme();
  }

  applyTheme() {
    document.dispatchEvent(
      new CustomEvent('ThemeChanged', {
        detail: {
          name: this.themes[this.currentTheme],
          css: themes[this.themes[this.currentTheme]],
        },
      }),
    );
    slackPluginsAPI.saveSettings();
  }

  isApplied() {
    return false;
  }
}

slackPluginsAPI.plugins.nextTheme = new NextThemePlugin();
