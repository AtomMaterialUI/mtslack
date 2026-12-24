import { execFileSync } from 'node:child_process';

export type Fonts = {
  all: string[];
  mono: string[];
};

// Run by macOS' JavaScript bridge. 0x400 is CoreText's monospace trait
/// language=JavaScript
const SCRIPT = `
ObjC.import('CoreText');
const all = ObjC.deepUnwrap(ObjC.castRefToObject($.CTFontManagerCopyAvailableFontFamilyNames()));
const mono = all.filter((name) => $.CTFontGetSymbolicTraits($.CTFontCreateWithName($(name), 12, null)) & 0x400);
JSON.stringify({ all, mono });
`;

let fonts: Fonts | undefined;

/**
 * The font families installed on this Mac
 */
export function listFonts(): Fonts {
  if (!fonts) {
    try {
      const output = execFileSync('osascript', ['-l', 'JavaScript', '-e', SCRIPT], { encoding: 'utf-8' });

      fonts = JSON.parse(output) as Fonts;
    } catch (error) {
      console.error(`Could not list the installed fonts: ${(error as Error).message}`);
      fonts = {
        all: [],
        mono: [],
      };
    }
  }

  return fonts;
}
