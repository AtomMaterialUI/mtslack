// Entry point of the plugins bundle. The order matters: each file registers itself on the API of the previous ones.
import './plugins.js';
import './base.js';
import './hljs.js';
import './highlight.js';
import './themes.js';
import './accent.js';
import './links.js';
import './fonts.js';
import './monofonts.js';
import './clickToEdit.js';
import './dim.js';
import './overlay.js';
import './animations.js';

window.slackPluginsAPI.init();
