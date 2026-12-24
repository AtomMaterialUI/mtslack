import { PluginBase } from './base.ts';
import type { Settings } from './plugins.ts';

// Provided by the injector, in the scope surrounding the bundle
declare const mtslackData: {
  fonts: {
    all: string[];
    mono: string[];
  };
};

const MIN_SIZE = 8;
const MAX_SIZE = 32;

const escapeHtml = (text: string) => {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll("'", '&#39;').replaceAll('"', '&quot;');
};

/**
 * Reads the former setting, a list of fonts with an optional size: "12px Fira Code,monospace".
 * A single family name, as saved now, is returned as it is.
 */
export function parseFontList(value: string, installed: string[]) {
  const [, size = '', list] = value.trim().match(/^(?:(\d+(?:\.\d+)?)px\s+)?(.*)$/)!;
  const families = list
    .split(',')
    .map((family) => family.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);

  return {
    family: families.find((family) => installed.includes(family)) ?? families[0] ?? '',
    size,
  };
}

/**
 * A plugin choosing one installed font and its size
 */
export abstract class FontPlugin extends PluginBase {
  fontFamily = '';
  fontSize = ''; // In pixels, empty to keep Slack's sizes

  // Ids of the two controls
  abstract familyId: string;
  abstract sizeId: string;
  abstract fallback: string;

  abstract installed(): string[];
  abstract change(family: string, size: string): void;
  abstract reset(): void;

  apply() {
    if (!this.enabled) {
      this.reset();
      return;
    }

    const size = Number(this.fontSize);

    this.change(
      `${JSON.stringify(this.fontFamily)}, ${this.fallback}`,
      size ? `${Math.min(MAX_SIZE, Math.max(MIN_SIZE, size))}px` : ''
    );
  }

  extraContent() {
    const installed = this.installed();
    // A saved font that was since uninstalled stays selectable
    const families = installed.includes(this.fontFamily) ? installed : [this.fontFamily, ...installed];
    const options = families.map((family) => {
      const selected = family === this.fontFamily ? ' selected' : '';
      // The style sits on a child, as <selectedcontent> copies the content of the option but not its attributes
      const style = escapeHtml(`font-family: ${JSON.stringify(family)}`);

      return `<option${selected}><span style='${style}'>${escapeHtml(family)}</span></option>`;
    });

    /// language=HTML
    return `
      <div class='mtslack-setting__font'>
        <select id='${this.familyId}' aria-label='Font'>
          <button><selectedcontent></selectedcontent></button>
          ${options.join('')}
        </select>
        <input type='number' id='${this.sizeId}' aria-label='Size in pixels' placeholder='Size'
               min='${MIN_SIZE}' max='${MAX_SIZE}' value='${escapeHtml(this.fontSize)}'>
      </div>`;
  }

  applyExtraContent() {
    this.fontFamily = document.querySelector<HTMLSelectElement>(`#${this.familyId}`)!.value;
    this.fontSize = document.querySelector<HTMLInputElement>(`#${this.sizeId}`)!.value;
    this.apply();
  }

  loadSettings(settings: Settings = {}) {
    const { monoFontFamily, fontFamily = monoFontFamily, fontSize, ...rest } = settings;

    super.loadSettings(rest);
    if (typeof fontFamily === 'string') {
      const saved = parseFontList(fontFamily, mtslackData.fonts.all);

      this.fontFamily = saved.family || this.fontFamily;
      this.fontSize = typeof fontSize === 'string' ? fontSize : saved.size;
    }
  }

  saveSettings() {
    return {
      enabled: this.enabled,
      fontFamily: this.fontFamily,
      fontSize: this.fontSize,
    };
  }
}

export const installedFonts = () => mtslackData.fonts.all;

export const installedMonoFonts = () => mtslackData.fonts.mono;
