import fs from 'node:fs';
import path from 'node:path';

import { listFonts } from './fonts.ts';
import { getRootName } from './utils.ts';

// Names the injected script in stack traces
export const SCRIPT_URL = 'mtslack.js';

const readDist = (file: string) => fs.readFileSync(path.join(getRootName(), 'dist', file), 'utf-8');

/**
 * The script to run in a Slack client window, once per document
 */
export function buildSource() {
  /// language=JavaScript
  return `(() => {
    const run = () => {
      if (window.mtslackInjected) return;
      window.mtslackInjected = true;
      const mtslackData = {
        css: ${JSON.stringify(readDist('slack.min.css'))},
        themes: ${readDist('themes.json')},
        fonts: ${JSON.stringify(listFonts())},
      };
      ${readDist('plugins.js')}
    };

    if (window.top !== window || location.hostname !== 'app.slack.com') return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
  })();
//# sourceURL=${SCRIPT_URL}`;
}
