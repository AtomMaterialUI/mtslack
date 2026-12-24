import { FontPlugin, installedFonts } from './fontPlugin.ts';
import { slackPluginsAPI } from './plugins.ts';

class FontsPlugin extends FontPlugin {
  familyId = 'fontFamily';
  sizeId = 'fontSize';
  fallback = 'Slack-Lato, CircularPro, appleLogo, sans-serif';
  installed = installedFonts;

  constructor() {
    super();
    // Mandatory
    this.name = 'fonts';
    this.desc = 'Custom Font';
    this.longDescription = 'Choose the font and the size of messages and channel names';
    this.shortcut = 'f';

    // Specific
    this.fontFamily = 'Roboto';

    this.extraContentId = 'customFonts';
  }

  change(family: string, size: string) {
    document.dispatchEvent(
      new CustomEvent('MainFontChanged', {
        detail: {
          family,
          size,
        },
      })
    );
  }

  reset() {
    document.dispatchEvent(new CustomEvent('MainFontReset', {}));
  }
}

slackPluginsAPI.plugins.fonts = new FontsPlugin();
