/**
 * Lets the page replace the sound of notifications.
 *
 * The page cannot do it: the function it calls to notify is frozen. So a breakpoint in Slack's preload script, whose
 * condition never pauses, mutes the notification and tells the page to play its own sound.
 */
import type { CdpEvent, Send } from './cdp.ts';

const PRELOAD = '/dist/preload.bundle.js';
const NOTIFY = /notify:([\w$]+)=>(?=\(0,[\w$.]+\)\([\w$.]+NOTIFY,)/;

/**
 * The start of the body of the preload's notify function, and the name of its argument
 */
export function findNotify(source: string) {
  const match = source.match(NOTIFY);

  if (!match) return;

  const before = source.slice(0, match.index! + match[0].length).split('\n');

  return {
    argument: match[1],
    lineNumber: before.length - 1,
    columnNumber: before.at(-1)!.length,
  };
}

/**
 * Only mutes once the page says it has a sound to play, so that a notification never goes silent.
 * Slack's page sends messages as `silent`: the desktop app adds the sound afterwards, unless it is 'none'.
 */
export const muteCondition = (argument: string) => {
  /// language=JavaScript
  return `(() => {
  if (document.documentElement.dataset.mtslackSound && ${argument}.sound !== 'none') {
    ${argument}.sound = 'none';
    ${argument}.silent = true;
    window.dispatchEvent(new CustomEvent('mtslack:notify'));
  }
})(), false`;
};

const warn = (reason: string) => console.error(`Slack keeps its own notification sound: ${reason}`);

export function watchNotifications(send: Send) {
  const preloaded = new Set<string>();

  /**
   * Each load of the window parses the preload script anew
   */
  const hook = async (sessionId: string, scriptId: string) => {
    const { scriptSource } = await send('Debugger.getScriptSource', { scriptId }, sessionId);
    const found = findNotify(scriptSource);

    if (!found) {
      warn('its notify function was not found.');
      return;
    }

    const { argument, lineNumber, columnNumber } = found;
    const location = {
      scriptId,
      lineNumber,
      columnNumber,
    };

    await send(
      'Debugger.setBreakpoint',
      {
        location,
        condition: muteCondition(argument),
      },
      sessionId
    );
  };

  return {
    handle({ method, params, sessionId }: CdpEvent) {
      if (method === 'Debugger.paused') {
        // Only a `debugger` statement of Slack's can pause: never leave the window frozen
        send('Debugger.resume', {}, sessionId).catch(() => {});
      } else if (method === 'Debugger.scriptParsed' && params.url.endsWith(PRELOAD)) {
        preloaded.add(sessionId!);
        hook(sessionId!, params.scriptId).catch((error) => warn(error.message));
      }
    },

    async enable(sessionId: string) {
      try {
        // Reports the scripts already parsed before it answers
        await send('Debugger.enable', {}, sessionId);
        if (!preloaded.has(sessionId)) {
          warn('its preload script was not found.');
        }
      } catch (error) {
        warn((error as Error).message);
      }
    },
  };
}
