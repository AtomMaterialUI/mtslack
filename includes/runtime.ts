/**
 * Applies the stylesheet, themes and custom colors and fonts to the Slack document
 */

// Provided by the injector, in the scope surrounding the bundle
declare const mtslackData: {
  css: string;
  themes: Record<string, string>;
};

export const { themes } = mtslackData;

declare global {
  interface DocumentEventMap {
    ThemeChanged: CustomEvent<{
      name: string;
      css: string;
    }>;
    AccentChanged: CustomEvent<string>;
    AccentReset: CustomEvent;
    LinksChanged: CustomEvent<string>;
    LinksReset: CustomEvent;
    MainFontChanged: CustomEvent<{
      family: string;
      size: string;
    }>;
    MainFontReset: CustomEvent;
    MonoFontChanged: CustomEvent<{
      family: string;
      size: string;
    }>;
    MonoFontReset: CustomEvent;
  }
}

export function applyStylesheet() {
  // A constructed stylesheet is not subject to Slack's Content Security Policy
  const sheet = new CSSStyleSheet();

  sheet.replaceSync(mtslackData.css);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

export function markRoot() {
  document.body.parentElement!.id = 'mtslack';

  if (document.title === 'Server Error | Slack' || document.title === 'Slack System Status') {
    document.body.style.backgroundColor = 'var(--bg)';
  }
}

const removeStyle = (id: string) => document.getElementById(id)?.remove();

// Messages, the composer and the channel list
const TEXT_SELECTORS = [
  '.c-message__body',
  '.c-message_kit__blocks',
  '.p-rich_text_section',
  '.p-rich_text_list',
  '.ql-editor',
  '.p-channel_sidebar__name',
].join(', ');

function replaceStyle(id: string, css: string) {
  removeStyle(id);
  const style = document.createElement('style');

  style.type = 'text/css';
  style.id = id;
  style.innerHTML = css;
  document.head.appendChild(style);
}

export function listenForChanges() {
  document.addEventListener('ThemeChanged', ({ detail: { css, name } }) => {
    removeStyle('slackCustomStyle');
    const previous = [...document.body.classList].filter((item) => themes[item.replace('mtslack--', '')]);

    document.body.classList.remove('mtslack', ...previous);
    document.body.parentElement!.id = '';

    if (!name || name === 'default') {
      return;
    }

    replaceStyle('slackCustomStyle', css);
    document.body.classList.add('mtslack', `mtslack--${name}`);
    document.body.parentElement!.id = 'mtslack';
  });

  document.addEventListener('AccentChanged', ({ detail }) => {
    return replaceStyle('slackCustomAccent', `:root { --accent: ${detail}; --accentT: ${detail}; }`);
  });
  document.addEventListener('AccentReset', () => removeStyle('slackCustomAccent'));

  document.addEventListener('LinksChanged', ({ detail }) => {
    return replaceStyle('slackCustomLinks', `:root { --accent2: ${detail}; --accent2T: ${detail}; }`);
  });
  document.addEventListener('LinksReset', () => removeStyle('slackCustomLinks'));

  // Slack sets its text sizes on each element, so the size has to target them
  document.addEventListener('MainFontChanged', ({ detail: { family, size } }) => {
    return replaceStyle(
      'slackCustomMainFont',
      /// language=CSS
      `:root { --fontFamily: ${family}; }
      body { font-family: ${family} !important; }
      ${size ? `${TEXT_SELECTORS} { font-size: ${size} !important; }` : ''}`
    );
  });
  document.addEventListener('MainFontReset', () => removeStyle('slackCustomMainFont'));

  // Slack declares its monospace variable as important, so overriding it has to be too
  document.addEventListener('MonoFontChanged', ({ detail: { family, size } }) => {
    return replaceStyle(
      'slackCustomMonoFont',
      /// language=CSS
      `:root { --monoFont: ${family}; --font-family-monospace: ${family} !important; }
      ${size ? `pre, code { font-size: ${size} !important; }` : ''}`
    );
  });
  document.addEventListener('MonoFontReset', () => removeStyle('slackCustomMonoFont'));
}
