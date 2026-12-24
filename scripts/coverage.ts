/**
 * Reports the colors on screen in Slack that do not come from the current theme
 */

type Kind = 'backgrounds' | 'texts' | 'borders';

interface OffTheme {
  color: string;
  count: number;
  area: number;
  where: string[];
}

export type Coverage = Record<
  Kind,
  {
    total: number;
    themed: number;
    offTheme: OffTheme[];
  }
> | null;

/**
 * Runs in the Slack page, so it cannot use anything outside its own body
 */
export function measureCoverage(): Coverage {
  const themeStyle = document.getElementById('slackCustomStyle');

  if (!themeStyle) return null;

  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;

  const paint = (color: string) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    return canvas.getImageData(0, 0, 1, 1).data;
  };

  const parsed = new Map<
    string,
    {
      rgb: number[];
      alpha: number;
    }
  >();

  /**
   * Painted opaque for the channels, as translucent pixels lose precision
   */
  const parse = (color: string) => {
    let result = parsed.get(color);

    if (!result) {
      const [, , , alpha] = paint(color);
      const [r, g, b] = paint(`rgb(from ${color} r g b / 1)`);

      result = {
        rgb: [r, g, b],
        alpha: alpha / 255,
      };
      parsed.set(color, result);
    }

    return result;
  };

  const hex = (color: string) => {
    const { rgb, alpha } = parse(color);
    const value = `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;

    return alpha < 0.995 ? `${value} at ${Math.round(alpha * 100)}%` : value;
  };

  // Read from the document, so that custom accent and link colors count as part of the theme
  const root = getComputedStyle(document.documentElement);
  const palette = [...themeStyle.textContent!.matchAll(/(--[\w-]+)\s*:/g)]
    .map(([, name]) => root.getPropertyValue(name).trim())
    .filter((value) => CSS.supports('color', value))
    .map((value) => parse(value).rgb);

  const isThemed = (color: string) => {
    return palette.some((rgb) => parse(color).rgb.every((channel, i) => Math.abs(channel - rgb[i]) <= 3));
  };

  /**
   * Slack's readable classes start with p- or c-; others, often hashed, need a readable ancestor to be found
   */
  const readable = (element: Element) => [...element.classList].filter((name) => /^(p|c)-/.test(name));

  const describe = (element: Element) => {
    const own = readable(element).slice(0, 2);

    if (own.length) return `.${own.join('.')}`;

    const name = element.classList.length ? `.${element.classList[0]}` : element.localName;

    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const [anchor] = readable(parent);

      if (anchor) return `.${anchor} ${name}`;
    }

    return name;
  };

  const found: Record<Kind, Map<string, OffTheme>> = {
    backgrounds: new Map(),
    texts: new Map(),
    borders: new Map(),
  };
  const totals = {
    backgrounds: 0,
    texts: 0,
    borders: 0,
  };
  const themed = {
    backgrounds: 0,
    texts: 0,
    borders: 0,
  };

  const record = (kind: Kind, color: string, element: Element, area: number) => {
    if (parse(color).alpha < 0.05) return;

    totals[kind]++;
    if (isThemed(color)) {
      themed[kind]++;
      return;
    }

    const key = hex(color);
    const entry = found[kind].get(key) ?? {
      color: key,
      count: 0,
      area: 0,
      where: [],
    };

    entry.count++;
    entry.area += area;
    const where = describe(element);

    if (entry.where.length < 3 && !entry.where.includes(where)) {
      entry.where.push(where);
    }

    found[kind].set(key, entry);
  };

  for (const element of document.body.querySelectorAll('*')) {
    const box = element.getBoundingClientRect();
    const area = box.width * box.height;
    const onScreen = area > 0 && box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight;

    if (
      !onScreen ||
      !element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      })
    )
      continue;

    const style = getComputedStyle(element);

    if (area >= 400) {
      record('backgrounds', style.backgroundColor, element, area);
    }

    if ([...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())) {
      record('texts', style.color, element, area);
    }

    const borders = new Set(
      ['top', 'right', 'bottom', 'left']
        .filter((side) => style.getPropertyValue(`border-${side}-style`) !== 'none')
        .filter((side) => parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0)
        .map((side) => style.getPropertyValue(`border-${side}-color`))
    );

    for (const color of borders) record('borders', color, element, area);
  }

  const summarize = (kind: Kind) => {
    return {
      total: totals[kind],
      themed: themed[kind],
      // Backgrounds matter by the space they take, texts and borders by how often they appear
      offTheme: [...found[kind].values()].sort((a, b) => {
        return kind === 'backgrounds' ? b.area - a.area : b.count - a.count;
      }),
    };
  };

  return {
    backgrounds: summarize('backgrounds'),
    texts: summarize('texts'),
    borders: summarize('borders'),
  };
}

const SHOWN = 8;

export function formatCoverage(coverage: Coverage) {
  if (!coverage) return 'No theme is active: pick one other than the default to measure coverage.';

  return Object.entries(coverage)
    .map(([kind, { total, themed, offTheme }]) => {
      const lines = [`${kind}: ${themed} of ${total} on theme`];

      for (const { color, count, where } of offTheme.slice(0, SHOWN)) {
        lines.push(`  ${color.padEnd(16)} ${String(count).padStart(4)}×  ${where.join('  ')}`);
      }

      if (offTheme.length > SHOWN) {
        lines.push(`  and ${offTheme.length - SHOWN} more colors`);
      }

      return lines.join('\n');
    })
    .join('\n');
}
