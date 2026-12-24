/**
 * Turns what mtslack's code logs and throws in Slack into terminal lines. Slack's own messages are left out.
 */
import type { CdpEvent } from '../lib/cdp.ts';
import { SCRIPT_URL } from '../lib/injector.ts';

interface Frame {
  url: string;
  lineNumber: number;
}

/**
 * The bundle marks where each file starts with a comment such as `// includes/dim.ts`
 */
function locate(source: string, { lineNumber }: Frame) {
  const lines = source.split('\n');
  const file = lines
    .slice(0, lineNumber + 1)
    .findLast((line) => /^\s*\/\/ \S+\.[jt]s$/.test(line))
    ?.trim()
    .slice(3);
  const code = lines[lineNumber]?.trim().slice(0, 120);

  return `\n    at ${file ?? SCRIPT_URL}: ${code}`;
}

const text = ({ value, description, preview, type }: any): string => {
  if (preview && preview.subtype !== 'error') {
    const properties = preview.properties.map((p: any) => `${p.name}: ${p.value}`).join(', ');

    return preview.subtype === 'array' ? `[${preview.properties.map((p: any) => p.value)}]` : `{${properties}}`;
  }

  return String(value ?? description ?? type);
};

export function formatEvent({ method, params }: CdpEvent, source: string): string | undefined {
  if (method === 'Runtime.consoleAPICalled') {
    const frame: Frame | undefined = params.stackTrace?.callFrames[0];

    if (frame?.url !== SCRIPT_URL) return;

    return `[Slack ${params.type}] ${params.args.map(text).join(' ')}${locate(source, frame)}`;
  }

  if (method === 'Runtime.exceptionThrown') {
    const details = params.exceptionDetails;
    const frames: Frame[] = details.stackTrace?.callFrames ?? [details];
    const frame = frames.find(({ url }) => url === SCRIPT_URL);

    if (!frame) return;

    const message = details.exception?.description?.split('\n')[0] ?? details.text;

    return `[Slack uncaught] ${message}${locate(source, frame)}`;
  }
}
