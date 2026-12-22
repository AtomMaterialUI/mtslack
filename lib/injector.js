import fs from 'fs';
import path from 'path';

import themes from './themes.js';
import { getDirName } from './utils.js';

const readDist = (file) => fs.readFileSync(path.join(getDirName(), '../dist', file), 'utf-8');

// The JS we want to inject
const generateJS = (css, plugins) => {
  // language=JavaScript
  return `

    // Preload themes in the app
    window.themePresets = ${JSON.stringify(themes.getThemesCSS())};

    document.addEventListener('DOMContentLoaded', function () {
      // A constructed stylesheet is not subject to Slack's Content Security Policy
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(${JSON.stringify(css)});
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

      // Plugins
      ${plugins};

      document.body.parentElement.id = 'mtslack';

      if (document.title === 'Server Error | Slack' || document.title === 'Slack System Status') {
        document.body.style.backgroundColor = 'var(--bg)';
      }
    });

    document.addEventListener('ThemeChanged', function (e) {
      const css = e.detail.css;
      const name = e.detail.name;
      let s = document.getElementById('slackCustomStyle');
      if (s) {
        s.remove();
      }
      document.body.classList.remove('mtslack');
      document.body.parentElement.id = '';

      if (!name || name === 'default') {
        return;
      }
      s = document.createElement('style');
      s.type = 'text/css';
      s.innerHTML = css;
      s.id = 'slackCustomStyle';
      document.head.appendChild(s);
      document.body.classList.add('mtslack', 'mtslack--' + name);
      document.body.parentElement.id = 'mtslack';
    });

    document.addEventListener('AccentChanged', function (e) {
      const customAccent = e.detail;
      let s = document.getElementById('slackCustomAccent');
      if (s) {
        s.remove();
      }

      s = document.createElement('style');
      s.type = 'text/css';
      s.id = 'slackCustomAccent';
      s.innerHTML = \`:root { --accent: \${customAccent}; --accentT: \${customAccent}; }\`;
      document.head.appendChild(s);
    });

    document.addEventListener('AccentReset', function (e) {
      let s = document.getElementById('slackCustomAccent');
      if (s) {
        s.remove();
      }
    });

    document.addEventListener('LinksChanged', function (e) {
      const customLinks = e.detail;
      let s = document.getElementById('slackCustomLinks');
      if (s) {
        s.remove();
      }

      s = document.createElement('style');
      s.type = 'text/css';
      s.id = 'slackCustomLinks';
      s.innerHTML = \`:root { --accent2: \${customLinks}; --accent2T: \${customLinks}; }\`;
      document.head.appendChild(s);
    });

    document.addEventListener('LinksReset', function (e) {
      let s = document.getElementById('slackCustomLinks');
      if (s) {
        s.remove();
      }
    });

    document.addEventListener('MainFontChanged', function (e) {
      const font = e.detail;
      let s = document.getElementById('slackCustomMainFont');
      if (s) {
        s.remove();
      }

      s = document.createElement('style');
      s.type = 'text/css';
      s.id = 'slackCustomMainFont';
      s.innerHTML = \`:root { --fontFamily: \${font}; }\`;
      document.head.appendChild(s);
    });

    document.addEventListener('MainFontReset', function (e) {
      let s = document.getElementById('slackCustomMainFont');
      if (s) {
        s.remove();
      }
    });

    document.addEventListener('MonoFontChanged', function (e) {
      const font = e.detail;
      let s = document.getElementById('slackCustomMonoFont');
      if (s) {
        s.remove();
      }

      s = document.createElement('style');
      s.type = 'text/css';
      s.id = 'slackCustomMonoFont';
      s.innerHTML = \`:root { --monoFont: \${font}; }\`;
      document.head.appendChild(s);
    });

    document.addEventListener('MonoFontReset', function (e) {
      let s = document.getElementById('slackCustomMonoFont');
      if (s) {
        s.remove();
      }
    });

    document.dispatchEvent(new CustomEvent('DOMContentLoaded'));

    // Theme right away: the plugins only start once they find the workspace
    document.dispatchEvent(new CustomEvent('ThemeChanged', {
      detail: { name: 'oceanic', css: window.themePresets.oceanic }
    }));
  `;
};

/**
 * The script to run in a Slack client window, once per document
 */
export function buildSource() {
  return `(() => {
    const run = () => {
      if (window.mtslackInjected) return;
      window.mtslackInjected = true;
      ${generateJS(readDist('slack.min.css'), readDist('plugins.js'))}
    };

    if (window.top !== window || location.hostname !== 'app.slack.com') return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
  })();`;
}
