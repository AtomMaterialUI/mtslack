// Entry point of the plugins bundle. The import order is the order of the plugins in the modal.
import { slackPluginsAPI } from './plugins.ts';
import './base.ts';
import './themes.ts';
import './highlight.ts';
import './accent.ts';
import './links.ts';
import './fonts.ts';
import './monofonts.ts';
import './clickToEdit.ts';
import './dim.ts';
import './overlay.ts';
import './animations.ts';
import './sound.ts';
import './autocomplete.ts';
import './privacy.ts';
import { applyStylesheet, listenForChanges, markRoot, themes } from './runtime.ts';

applyStylesheet();
slackPluginsAPI.init();
markRoot();
listenForChanges();

// Theme right away: the plugins only start once they find the workspace
document.dispatchEvent(
  new CustomEvent('ThemeChanged', {
    detail: {
      name: 'oceanic',
      css: themes.oceanic,
    },
  })
);
