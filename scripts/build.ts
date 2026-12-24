/**
 * Builds what gets injected into Slack, into dist/
 *
 *   npm run build      build once
 *   npm run watch      rebuild on every change
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import * as esbuild from 'esbuild';

import { getPackageJson, getRootName } from '../lib/utils.ts';
import { buildThemes } from './themes.ts';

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
const cssVersion: esbuild.Plugin = {
  name: 'css-version',

  setup(build) {
    build.onLoad({ filter: /version\.css$/ }, ({ path: file }) => {
      return {
        contents: fs.readFileSync(file, 'utf-8').replace('%%VERSION%%', version),
        loader: 'css',
      };
    });
  },
};

// npm runs the launcher directly, so it has to stay executable
const executable: esbuild.Plugin = {
  name: 'executable',

  setup(build) {
    build.onEnd(({ errors }) => {
      if (!errors.length) {
        fs.chmodSync(path.join(dist, 'main.js'), 0o755);
      }
    });
  },
};

const options: esbuild.BuildOptions = {
  absWorkingDir: root,
  bundle: true,
  charset: 'utf8',
  logLevel: 'warning',
};

const builds: esbuild.BuildOptions[] = [
  {
    ...options,
    entryPoints: ['styles/index.css'],
    outfile: 'dist/slack.min.css',
    minify: true,
    plugins: [cssVersion],
  },
  {
    ...options,
    entryPoints: ['includes/index.ts'],
    outfile: 'dist/plugins.js',
    format: 'iife',
    define: { __VERSION__: JSON.stringify(version) },
  },
  // Node does not strip types inside node_modules, so the launcher ships as JavaScript
  {
    ...options,
    entryPoints: ['main.ts'],
    outfile: 'dist/main.js',
    platform: 'node',
    format: 'esm',
    plugins: [executable],
  },
];

/**
 * The helper that runs Apple's model. It needs Xcode's command line tools and a recent macOS: everything else
 * works without it.
 */
const buildHelper = () => {
  const source = path.join(root, 'lib/suggest.swift');
  const binary = path.join(dist, 'mtslack-suggest');

  if (process.platform !== 'darwin') return;

  if (fs.existsSync(binary) && fs.statSync(binary).mtimeMs > fs.statSync(source).mtimeMs) return;

  try {
    // Without a target, the helper would only run on this version of macOS or later
    execFileSync('swiftc', ['-O', '-target', 'arm64-apple-macos26.0', '-o', binary, source], { stdio: 'pipe' });
  } catch (error) {
    const { stderr, message } = error as Error & { stderr?: Buffer };
    const reason = stderr?.toString().match(/error: .*/)?.[0] ?? message;

    console.warn(`Autocomplete will only use learned words, the model's helper did not build: ${reason}`);
  }
};

writeThemes();
buildHelper();

if (watch) {
  for (const config of builds) {
    const context = await esbuild.context({
      ...config,
      logLevel: 'info',
    });

    await context.watch();
  }

  // Watch the folder: editors that save by renaming would detach a watcher on the file
  fs.watch(path.dirname(themesFile), (_, name) => {
    if (name !== path.basename(themesFile)) return;

    try {
      writeThemes();
    } catch (error) {
      console.error((error as Error).message);
    }
  });
} else {
  await Promise.all(builds.map((config) => esbuild.build(config)));
}
