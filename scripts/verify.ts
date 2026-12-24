/**
 * Checks the tweaks against the real Slack app and compares with the recorded baseline.
 *
 *   npm run verify              compare with the baseline
 *   npm run verify -- --update  record a new baseline
 *
 * It only looks at the page (never at plugin internals), so that it survives refactors.
 * It needs a signed-in mtslack profile and no other mtslack window open.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Readable, Writable } from 'node:stream';

import type { Send } from '../lib/cdp.ts';
import { buildSource } from '../lib/injector.ts';
import { spawnSlack, watchWindows } from '../lib/launcher.ts';
import { getRootName } from '../lib/utils.ts';

type Results = Record<string, unknown>;
type Outcome = {
  results: Results;
  errors: string[];
};
type Settings = Record<string, string>;

const OUTPUT = path.join(getRootName(), '.verify');
const BACKUP = path.join(OUTPUT, 'settings-backup.json');
const BASELINE = path.join(getRootName(), 'scripts/verify-baseline.json');
// The settings of each workspace, and the chosen notification sound
const SETTINGS_PREFIXES = ['slack_plugins', 'mtslack_sound'];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs in the Slack page
 */
async function pageChecks() {
  const results: Results = {};
  const errors: string[] = [];

  const onError = (event: ErrorEvent) => errors.push(event.message);

  window.addEventListener('error', onError);

  const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

  const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

  const rootVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  const bodyHas = (name: string) => document.body.classList.contains(name);

  const visible = (element: HTMLElement | null) => !!element && element.offsetWidth > 0;

  const checkbox = (name: string) => $<HTMLInputElement>(`#mtslack_setting_${name}`);

  const click = async (name: string) => {
    checkbox(name).click();
    await wait();
  };

  const press = async (key: string) => {
    const keyCode = key.toUpperCase().charCodeAt(0);

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        keyCode,
        ctrlKey: true,
        altKey: true,
      })
    );
    await wait();
  };

  const check = async (name: string, run: () => unknown) => {
    try {
      results[name] = await run();
    } catch (error) {
      results[name] = `error: ${(error as Error).message}`;
    }
  };

  /**
   * Clicks a checkbox of the modal twice and records whether the effect appears and disappears
   */
  const toggle = async (name: string, isOn: () => boolean) => {
    await check(`${name}: turns on`, async () => {
      await click(name);
      return isOn();
    });
    await check(`${name}: turns off`, async () => {
      await click(name);
      return !isOn();
    });
  };

  await check('stylesheet applied', () => {
    const count = (rules: ArrayLike<CSSRule>): number => {
      return Array.from(rules).reduce((total, rule) => total + 1 + count((rule as CSSGroupingRule).cssRules ?? []), 0);
    };

    return document.adoptedStyleSheets.some((sheet) => count(sheet.cssRules) > 1000);
  });
  await check('default theme applied', () => bodyHas('mtslack--oceanic') && rootVar('--bg') === '#263238');
  await check('no toolbar buttons', () => !$('button[id^="mtslack-"]'));

  await check('tweaks modal: opens', async () => {
    $('#pluginsSection').click();
    await wait(500);
    return visible($('.mtslack-settings'));
  });
  await check('tweaks modal: listed plugins', () => document.querySelectorAll('.mtslack-setting').length);
  await check('tweaks modal: features on by default', () => {
    return [...document.querySelectorAll<HTMLInputElement>('.mtslack_setting__checkbox')]
      .filter((input) => input.checked)
      .map((input) => input.id.replace('mtslack_setting_', ''))
      .join(', ');
  });

  await toggle('accent', () => rootVar('--accent') === '#80cbc4');
  const themeLinks = rootVar('--accent2');

  await toggle('links', () => rootVar('--accent2') === '#c679dd' && themeLinks !== '#c679dd');

  const style = (selector: string, property: 'fontFamily' | 'fontSize') => getComputedStyle($(selector))[property];

  await toggle('fonts', () => style('body', 'fontFamily').includes('Roboto'));
  const code = document.createElement('code');

  code.className = 'c-mrkdwn__code';
  document.body.append(code);
  await toggle('monofonts', () => !!$('#slackCustomMonoFont') && getComputedStyle(code).fontSize === '12px');
  await toggle('hideAway', () => bodyHas('mtslack--dim'));
  await toggle('overlay', () => bodyHas('mtslack--overlay'));

  await check('animations: on by default', () => bodyHas('mtslack--animations'));
  await check('animations: turns off', async () => {
    await click('animations');
    return !bodyHas('mtslack--animations');
  });
  await check('animations: turns on', async () => {
    await click('animations');
    return bodyHas('mtslack--animations');
  });

  // Fake message and code block, so that no real message is touched
  const fake = document.createElement('div');

  /// language=HTML
  fake.innerHTML = `
    <div class="c-message_kit__actions">
      <button aria-label="More actions"></button>
      <div class="p-rich_text_section">text</div>
    </div>
    <pre class="c-mrkdwn__pre">javascript
const answer = 42;</pre>`;
  document.body.append(fake);

  let opened = 0;

  fake.querySelector('button')!.addEventListener('click', () => opened++);

  const doubleClickOpensMenu = async () => {
    opened = 0;
    fake.querySelector('.p-rich_text_section')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await wait();
    return opened > 0;
  };

  await check('clickToEdit: opens message actions', doubleClickOpensMenu);
  await check('clickToEdit: turns off', async () => {
    await click('clickToEdit');
    return !(await doubleClickOpensMenu());
  });
  await check('clickToEdit: turns back on', async () => {
    await click('clickToEdit');
    return doubleClickOpensMenu();
  });

  await check('highlight: highlights code', async () => {
    await click('highlight');
    await wait(3000);
    return !!fake.querySelector('pre.hljs span');
  });
  await check('highlight: loads its theme', () => !!$('#hljs-style'));
  await check('highlight: turns off', async () => {
    await click('highlight');
    return !bodyHas('mtslack--hljs');
  });
  await check('highlight: stays off when turned off while loading', async () => {
    checkbox('highlight').click();
    checkbox('highlight').click();
    await wait(3000);
    return !$('#hljs-style');
  });
  fake.remove();

  const row = document.createElement('div');

  row.className = 'c-virtual_list__item';
  document.body.append(row);
  await toggle('privacy', () => getComputedStyle(row).filter.startsWith('blur'));
  row.remove();

  await check('shortcut Ctrl+Alt+D toggles dim and its checkbox', async () => {
    await press('d');
    const on = bodyHas('mtslack--dim') && checkbox('hideAway').checked;

    await press('d');
    return on && !bodyHas('mtslack--dim') && !checkbox('hideAway').checked;
  });
  await check('shortcut Ctrl+Alt+C toggles accent only', async () => {
    await press('c');
    const on = rootVar('--accent') === '#80cbc4' && bodyHas('mtslack--animations');

    await press('c');
    return on && !checkbox('accent').checked;
  });

  await check('themes: number cycled before returning to the first', async () => {
    const current = () => $('#slackCustomStyle')?.textContent ?? 'default';

    const themeClasses = () => {
      return [...document.body.classList].filter((name) => /^mtslack--(?!dim|overlay|animations|hljs)/.test(name));
    };

    const seen = new Set();
    let withoutBackground = 0;

    while (!seen.has(current()) && seen.size < 40) {
      seen.add(current());
      if (current() !== 'default' && !rootVar('--bg')) {
        withoutBackground++;
      }

      await press('t');
    }

    results['themes: all define a background'] = withoutBackground === 0;
    results['themes: only the current one marks the body'] = themeClasses().length <= 1;
    return seen.size;
  });
  await check('themes: dropdown applies the chosen theme', async () => {
    const select = $<HTMLSelectElement>('#mtslackTheme');

    const choose = async (name: string) => {
      select.value = name;
      select.dispatchEvent(new Event('change'));
      await wait();
    };

    await choose('dracula');
    const applied = bodyHas('mtslack--dracula') && !bodyHas('mtslack--oceanic');

    await choose('oceanic');
    return applied && bodyHas('mtslack--oceanic');
  });

  await check('tweaks modal: every checkbox can be reached', () => {
    const unreachable = [...document.querySelectorAll('.mtslack_setting__checkbox')].filter((input) => {
      input.scrollIntoView({ block: 'center' });
      const { x, y, width, height } = input.getBoundingClientRect();

      return document.elementFromPoint(x + width / 2, y + height / 2) !== input;
    });

    return unreachable.map((input) => input.id.replace('mtslack_setting_', '')).join(', ') || true;
  });
  await check('tweaks modal: picked accent applies at once', async () => {
    await click('accent');
    const picker = $<HTMLInputElement>('#accentColor');

    picker.value = '#ff0000';
    picker.dispatchEvent(new Event('input'));
    await wait();
    const applied = rootVar('--accent') === '#ff0000';

    await click('accent');
    return applied;
  });
  await check('tweaks modal: chosen fonts and sizes apply', async () => {
    const set = async (id: string, value: string) => {
      const control = $<HTMLInputElement>(`#${id}`);

      control.value = value;
      control.dispatchEvent(new Event('change'));
      await wait();
    };

    await click('fonts');
    await click('monofonts');
    await set('fontFamily', 'Georgia');
    await set('fontSize', '18');
    await set('monoFontFamily', 'Courier New');
    await set('monoFontSize', '20');
    const applied = {
      font: style('body', 'fontFamily').includes('Georgia'),
      channelSize: style('.p-channel_sidebar__name', 'fontSize') === '18px',
      code: getComputedStyle(code).fontFamily.includes('Courier New') && getComputedStyle(code).fontSize === '20px',
    };

    await set('fontFamily', 'Roboto');
    await set('fontSize', '');
    await set('monoFontFamily', 'Monaco');
    await set('monoFontSize', '12');
    await click('fonts');
    await click('monofonts');
    code.remove();
    return (
      Object.entries(applied)
        .filter(([, ok]) => !ok)
        .map(([name]) => `not applied: ${name}`)
        .join(', ') || true
    );
  });
  await check('tweaks modal: only monospace fonts offered for code', () => {
    const count = (id: string) => $<HTMLSelectElement>(`#${id}`).options.length;

    return count('monoFontFamily') > 1 && count('monoFontFamily') < count('fontFamily');
  });
  await check('notification sound: plays ours, only when on', async () => {
    // A short silent WAV file, chosen as a user would
    const wav = new Uint8Array(1644);
    const view = new DataView(wav.buffer);

    const text = (offset: number, value: string) => wav.set(new TextEncoder().encode(value), offset);

    text(0, 'RIFF');
    view.setUint32(4, 1636, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 8000, true);
    view.setUint32(28, 16000, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, 'data');
    view.setUint32(40, 1600, true);

    const files = new DataTransfer();

    files.items.add(new File([wav], 'verify.wav', { type: 'audio/wav' }));
    const input = $<HTMLInputElement>('#soundFile');

    input.files = files.files;
    input.dispatchEvent(new Event('change'));

    let played = 0;
    const { start } = AudioBufferSourceNode.prototype;

    AudioBufferSourceNode.prototype.start = function (...args) {
      played++;
      start.apply(this, args);
    };

    /**
     * Shows a "mtslack test" notification, as the only way to reach the hook
     */
    const notify = async () => {
      const { desktop, desktopDelegate, desktopDelegates } = window as any;
      const id = `mtslack-test-${Date.now()}`;

      await desktop.notice.notify({
        id,
        msg: id,
        title: 'mtslack test',
        content: 'test',
        body: 'test',
        channel: 'D000',
        teamId: Object.keys(desktopDelegates)[0],
        userId: await desktopDelegate.getCurrentUserId(),
        silent: true,
      });
      await wait(1000);
    };

    try {
      await click('sound');
      await notify();
      const whenOn = played;

      await click('sound');
      await notify();
      return whenOn === 1 && played === 1 ? true : `played ${whenOn} times on, ${played - whenOn} off`;
    } finally {
      AudioBufferSourceNode.prototype.start = start;
    }
  });
  await check('tweaks modal: close button closes it', async () => {
    $('.mtslack-settings__close').click();
    await wait(500);
    return !$('.mtslack-settings');
  });
  await check('tweaks modal: click outside closes it', async () => {
    $('#pluginsSection').click();
    await wait(500);
    $('.mtslack-settings').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await wait(500);
    return !$('.mtslack-settings');
  });

  // The same settings are a tab of Slack's Preferences
  await check('preferences tab: shows the settings in place of Slack’s panel', async () => {
    const name = () => $('.p-ia4_home_header_menu__button, [data-qa="user-button"], .p-ia__nav__user__button');

    name().click();
    await wait(1000);
    [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')]
      .find((item) => /preferences/i.test(item.textContent!))!
      .click();
    await wait(2000);
    $('#mtslack-prefs-tab').click();
    await wait();
    return (
      visible($('.mtslack-prefs')) &&
      !visible($('.p-prefs_dialog__panel:not(.mtslack-prefs)')) &&
      $('.mtslack-prefs').querySelectorAll('.mtslack-setting').length === results['tweaks modal: listed plugins']
    );
  });
  await check('preferences tab: Slack’s tabs take over again', async () => {
    $('.p-prefs_dialog__menu [role="tab"]:not(#mtslack-prefs-tab)').click();
    await wait();
    const back = !document.querySelector('.mtslack-prefs') && visible($('.p-prefs_dialog__panel'));

    $('.p-prefs_dialog__modal .c-sk-modal__close_button').click();
    await wait(500);
    return back;
  });

  await check('channel list: rows do not overlap', () => {
    const rows = [...document.querySelectorAll('.p-channel_sidebar .c-virtual_list__item')];
    const tops = new Set(rows.map((row) => Math.round(row.getBoundingClientRect().top)));

    return rows.length > 0 && tops.size === rows.length;
  });

  window.removeEventListener('error', onError);
  results['no uncaught errors'] = errors.length === 0;
  return {
    results,
    errors,
  };
}

function readSettings(prefixes: string[]) {
  return Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => prefixes.some((prefix) => key.startsWith(prefix)))
  );
}

function writeSettings(prefixes: string[], settings: Settings) {
  for (const key of Object.keys(localStorage)) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      localStorage.removeItem(key);
    }
  }

  for (const [key, value] of Object.entries(settings)) {
    localStorage.setItem(key, value);
  }
}

async function run(send: Send): Promise<Outcome> {
  const evaluate = async <A extends unknown[], R>(fn: (...args: A) => R, ...args: A): Promise<Awaited<R>> => {
    const expression = `(${fn})(...${JSON.stringify(args)})`;
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });

    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }

    return result.value;
  };

  const waitForTweaks = async () => {
    for (let i = 0; i < 60; i++) {
      await sleep(1000);
      const ready = await evaluate(() => {
        const sidebar = document.querySelector('.p-channel_sidebar .c-virtual_list__item');

        // Slack reopens on the last view used, and the checks need the channel list of Home
        if (!sidebar) {
          Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'))
            .find((tab) => tab.textContent!.startsWith('Home'))
            ?.click();
        }

        return !!sidebar && !!document.getElementById('pluginsSection');
      });

      if (ready) {
        return sleep(5000);
      }
    }

    throw new Error('The tweaks did not appear. Is the mtslack profile signed in?');
  };

  const reload = async () => {
    await send('Page.reload');
    await sleep(3000);
    await waitForTweaks();
  };

  const screenshot = async (name: string) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });

    fs.writeFileSync(path.join(OUTPUT, `${name}.png`), Buffer.from(data, 'base64'));
  };

  await send('Page.bringToFront');
  await waitForTweaks();

  // A backup left behind means a previous run was interrupted: it holds the real settings
  if (!fs.existsSync(BACKUP)) {
    fs.writeFileSync(BACKUP, JSON.stringify(await evaluate(readSettings, SETTINGS_PREFIXES)));
  }

  try {
    await evaluate(writeSettings, SETTINGS_PREFIXES, {});
    await reload();
    await screenshot('workspace');

    const { results, errors } = await evaluate(pageChecks);

    await evaluate(() => {
      for (const key of ['C', 'D']) {
        const keyCode = key.charCodeAt(0);

        document.dispatchEvent(
          new KeyboardEvent('keydown', {
            keyCode,
            ctrlKey: true,
            altKey: true,
          })
        );
      }
    });
    await reload();
    results['settings survive a reload'] = await evaluate(() => {
      return (
        document.body.classList.contains('mtslack--dim') &&
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() === '#ff0000'
      );
    });

    await evaluate(() => document.getElementById('pluginsSection')!.click());
    await sleep(1000);
    await screenshot('tweaks-modal');

    // A real key press: events created by the page cannot close a dialog
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', {
        type,
        key: 'Escape',
        code: 'Escape',
        windowsVirtualKeyCode: 27,
      });
    }

    await sleep(500);
    results['tweaks modal: Escape closes it'] = await evaluate(() => !document.getElementById('mtslack-modal'));

    return {
      results,
      errors,
    };
  } finally {
    await evaluate(writeSettings, SETTINGS_PREFIXES, JSON.parse(fs.readFileSync(BACKUP, 'utf-8')));
    await send('Page.reload');
    await sleep(8000);
    fs.rmSync(BACKUP);
  }
}

function report({ results, errors }: Outcome) {
  if (errors.length) {
    console.log(`Page errors:\n  ${errors.join('\n  ')}`);
  }

  if (process.argv.includes('--update') || !fs.existsSync(BASELINE)) {
    fs.writeFileSync(BASELINE, `${JSON.stringify(results, null, 2)}\n`);
    for (const [name, value] of Object.entries(results)) {
      console.log(`  ${value === false || String(value).startsWith('error') ? '✗' : '✓'} ${name}: ${value}`);
    }

    console.log('Baseline recorded.');
    return 0;
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf-8'));
  const names = [...new Set([...Object.keys(baseline), ...Object.keys(results)])];
  const changed = names.filter((name) => baseline[name] !== results[name]);

  for (const name of changed) {
    console.log(`  ✗ ${name}: expected ${baseline[name]}, got ${results[name]}`);
  }

  console.log(`${names.length - changed.length}/${names.length} checks match the baseline.`);
  return changed.length ? 1 : 0;
}

fs.mkdirSync(OUTPUT, { recursive: true });

const child = spawnSlack();
const [, , , toSlack, fromSlack] = child.stdio as [null, null, Readable, Writable, Readable];

child.stderr!.resume();

let finished = false;

const finish = (code: number) => {
  finished = true;
  child.kill();
  process.exit(code);
};

child.on('exit', () => {
  if (!finished) {
    console.error('Slack closed. Is another mtslack Slack window already open?');
    process.exit(1);
  }
});
setTimeout(() => {
  console.error('Timed out.');
  finish(1);
}, 300_000).unref();

const source = buildSource();
let started = false;

watchWindows(
  toSlack,
  fromSlack,
  () => source,
  (send) => {
    if (started) return;

    started = true;
    run(send)
      .then((outcome) => finish(report(outcome)))
      .catch((error) => {
        console.error(error.message);
        finish(1);
      });
  }
);
