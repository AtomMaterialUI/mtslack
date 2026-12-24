import { FontPlugin, installedMonoFonts } from './fontPlugin.ts';
import { slackPluginsAPI } from './plugins.ts';

class MonoFontsPlugin extends FontPlugin {
  familyId = 'monoFontFamily';
  sizeId = 'monoFontSize';
  fallback = 'Monaco, Menlo, Consolas, monospace';
  installed = installedMonoFonts;

  constructor() {
    super();
    // Mandatory
    this.name = 'monofonts';
    this.desc = 'Custom Monospace Font';
    this.longDescription = 'Choose the font and the size of code';
    this.shortcut = 'm';

    // Specific
    this.fontFamily = 'Monaco';
    this.fontSize = '12';

    this.extraContentId = 'customMonoFonts';
  }

  change(family: string, size: string) {
    document.dispatchEvent(
      new CustomEvent('MonoFontChanged', {
        detail: {
          family,
          size,
        },
      })
    );
  }

  reset() {
    document.dispatchEvent(new CustomEvent('MonoFontReset', {}));
  }
}

slackPluginsAPI.plugins.monofonts = new MonoFontsPlugin();
