/**
 * Builds what gets injected into Slack, into dist/
 *
 *   npm run build      build once
 *   npm run watch      rebuild on every change
 */
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

import { getPackageJson, getRootName } from '../lib/utils.js';
import { buildThemes } from './themes.js';

const root = getRootName();
const dist = path.join(root, 'dist');
const themesFile = path.join(root, 'styles/themes.yml');
const version = `v${getPackageJson().version}`;
const watch = process.argv.includes('--watch');

const writeThemes = () => {
  fs.mkdirSync(dist, { recursive: true });
  fs.writeFileSync(path.join(dist, 'themes.json'), JSON.stringify(buildThemes(themesFile)));
};

// esbuild has no `define` for CSS
const cssVersion = {
  name: 'css-version',
  setup(build) {
    build.onLoad({ filter: /version\.css$/ }, ({ path: file }) => ({
      contents: fs.readFileSync(file, 'utf-8').replace('%%VERSION%%', version),
      loader: 'css',
    }));
  },
};

const options = {
  absWorkingDir: root,
  bundle: true,
  charset: 'utf8',
  logLevel: 'warning',
};

const builds = [
  {
    ...options,
    entryPoints: ['styles/index.css'],
    outfile: 'dist/slack.min.css',
    minify: true,
    plugins: [cssVersion],
  },
  {
    ...options,
    entryPoints: ['includes/index.js'],
    outfile: 'dist/plugins.js',
    format: 'iife',
    define: { __VERSION__: JSON.stringify(version) },
  },
];

writeThemes();

if (watch) {
  for (const config of builds) {
    const context = await esbuild.context({ ...config, logLevel: 'info' });
    await context.watch();
  }
  // Watch the folder: editors that save by renaming would detach a watcher on the file
  fs.watch(path.dirname(themesFile), (_, name) => {
    if (name !== path.basename(themesFile)) return;
    try {
      writeThemes();
    } catch (error) {
      console.error(error.message);
    }
  });
} else {
  await Promise.all(builds.map((config) => esbuild.build(config)));
}
