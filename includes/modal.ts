/**
 * The Tweaks modal: turns plugins on and off and configures them
 */
import type { PluginBase } from './base.ts';

const ID = 'mtslack-modal';

export function showModal(title: string, plugins: PluginBase[], onChange: () => void) {
  if (document.getElementById(ID)) return;

  // A native dialog brings the backdrop, the focus handling and closing with Escape
  const $dialog = document.createElement('dialog');

  $dialog.id = ID;
  $dialog.className = 'mtslack-settings';
  /// language=HTML
  $dialog.innerHTML = `
    <div class='mtslack-settings__panel' tabindex='-1' autofocus>
      <header class='mtslack-settings__header'>
        <h1>${title}</h1>
        <button type='button' class='mtslack-settings__close' aria-label='Close'>×</button>
      </header>
      <div class='mtslack-settings__list'></div>
    </div>`;

  $dialog.querySelector('.mtslack-settings__list')!.append(...plugins.map((plugin) => createSetting(plugin, onChange)));
  $dialog.querySelector('.mtslack-settings__close')!.addEventListener('click', () => $dialog.close());
  // Only the backdrop targets the dialog itself, as the panel covers all of it
  $dialog.addEventListener('mousedown', ({ target }) => {
    if (target === $dialog) {
      $dialog.close();
    }
  });
  $dialog.addEventListener('close', () => $dialog.remove());
  // Slack cancels the default action of Escape, so neither the dialog nor its lists close by themselves
  $dialog.addEventListener('keydown', ({ key, target }) => {
    if (key === 'Escape' && !closeOpenList(target)) {
      $dialog.close();
    }
  });

  document.body.append($dialog);
  $dialog.showModal();
}

/**
 * Closes the list of the select the event comes from, if it is open
 */
export function closeOpenList(target: EventTarget | null) {
  const $list = (target as Element).closest('select');

  if (!$list?.matches(':open')) return false;

  // Nothing closes the list of a select, apart from taking the select off the page
  $list.replaceWith($list);
  $list.focus();
  return true;
}

export function createSetting(plugin: PluginBase, onChange: () => void) {
  const $setting = document.createElement('section');

  $setting.className = 'mtslack-setting';
  const id = `mtslack_setting_${plugin.name}`;

  const shortcut = plugin.shortcut ? `<kbd>Ctrl+Alt+${plugin.shortcut.toUpperCase()}</kbd>` : '';
  const checkbox = plugin.toggleable
    ? `<input type='checkbox' role='switch' class='mtslack_setting__checkbox' id='${id}'>`
    : '';

  /// language=HTML
  $setting.innerHTML = `
    <label class='mtslack-setting__head'${plugin.toggleable ? ` for='${id}'` : ''}>
      <span class='mtslack-setting__name'>${plugin.desc} ${shortcut}</span>
      ${checkbox}
    </label>
    <p class='mtslack-setting__desc'>${plugin.longDescription}</p>`;

  const $checkbox = $setting.querySelector<HTMLInputElement>('.mtslack_setting__checkbox');

  if ($checkbox) {
    $checkbox.checked = plugin.enabled;
    $checkbox.addEventListener('change', () => plugin.set($checkbox.checked));
  }

  if (plugin.extraContentId) {
    const $controls = document.createElement('div');

    $controls.id = plugin.extraContentId;
    $controls.className = 'mtslack-setting__controls';
    $controls.innerHTML = plugin.extraContent();

    for (const $control of $controls.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')) {
      // Colors follow the picker live; text applies on Enter or when leaving the field
      $control.addEventListener($control.type === 'color' ? 'input' : 'change', () => {
        plugin.applyExtraContent();
        onChange();
      });
    }

    plugin.onControlsReady($controls);
    $setting.append($controls);
  }

  return $setting;
}
