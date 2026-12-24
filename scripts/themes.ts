/**
 * Turns themes.yml into the CSS variables of each theme, keyed by theme id
 */
import fs from 'node:fs';

import yaml from 'js-yaml';

interface ThemeSource {
  name: string;
  className: string;
  [color: string]: string;
}

/**
 * For Slack variables that take the channels rather than a color
 */
const toRgb = (hex: string) => {
  return hex
    .match(/[\da-f]{2}/gi)!
    .map((channel) => parseInt(channel, 16))
    .join(', ');
};

const toTheme = (theme: ThemeSource) => {
  return {
    name: theme.name,
    id: theme.className,
    primary: theme.attributes,
    primaryT: `${theme.attributes}70`,
    accent: theme.accent,
    accentT: `${theme.accent}70`,
    accent2: theme.keywords,
    accent2T: `${theme.keywords}70`,
    bg: theme.background,
    fg: theme.foreground,
    // For Slack's older variables, which take the channels rather than a color
    fgRgb: toRgb(theme.foreground),
    bgRgb: toRgb(theme.background),
    borderRgb: toRgb(theme.border),
    text: theme.text,
    selectBg: theme.selectBg,
    selectFg: theme.selectFg,
    selectFg2: theme.selectFg2,
    button: theme.button,
    buttonRgb: toRgb(theme.button),
    secondBg: theme.second,
    disabled: theme.disabled,
    contrast: theme.contrast,
    overlay: theme.overlay,
    active: theme.table,
    border: theme.border,
    hl: theme.hl,
    tree: theme.tree,
    notif: theme.notif,
    excluded: theme.excluded,

    yellow: theme.attributes,
    green: theme.strings,
    cyan: theme.operators,
    blue: theme.functions,
    purple: theme.keywords,
    red: theme.tags,
    red2: theme.tags,
    orange: theme.numbers,
    orange2: theme.numbers,
    gray: theme.comments,
    silver: theme.vars,
    black: theme.contrast,
  };
};

const generateCSS = (theme: ReturnType<typeof toTheme>) => {
  /// language=CSS
  return `
:root {
  /* Modify these to change your theme colors: */
  --primary: ${theme.primary};
  --primaryT: ${theme.primaryT};
  --accent: ${theme.accent};
  --accentT: ${theme.accentT};
  --accent2: ${theme.accent2};
  --accent2T: ${theme.accent2T};
  --bg: ${theme.bg};
  --fg: ${theme.fg};
  --fgRgb: ${theme.fgRgb};
  --bgRgb: ${theme.bgRgb};
  --borderRgb: ${theme.borderRgb};
  --text: ${theme.text};
  --selectBg: ${theme.selectBg};
  --selectFg: ${theme.selectFg};
  --selectFg2: ${theme.selectFg2};
  --button: ${theme.button};
  --buttonRgb: ${theme.buttonRgb};
  --secondBg: ${theme.secondBg};
  --disabled: ${theme.disabled};
  --contrast: ${theme.contrast};
  --overlay: ${theme.overlay};
  --active: ${theme.active};
  --border: ${theme.border};
  --hl: ${theme.hl};
  --tree: ${theme.tree};
  --notif: ${theme.notif};
  --excluded: ${theme.excluded};

  --yellow: ${theme.yellow};
  --green: ${theme.green};
  --cyan: ${theme.cyan};
  --blue: ${theme.blue};
  --purple: ${theme.purple};
  --red: ${theme.red};
  --red2: ${theme.red2};
  --orange: ${theme.orange};
  --orange2: ${theme.orange2};
  --gray: ${theme.gray};
  --silver: ${theme.silver};
  --black: ${theme.black};
}
`;
};

export const buildThemes = (file: string) => {
  const { material, other } = yaml.load(fs.readFileSync(file, 'utf-8')) as Record<string, ThemeSource[]>;

  return Object.fromEntries(
    [...material, ...other].filter(Boolean).map((theme) => [theme.className, generateCSS(toTheme(theme))])
  );
};
