/**
 * Adds a "Slack Tweaks" tab to Slack's Preferences, with the same settings as the Tweaks modal
 */
import type { PluginBase } from './base.ts';
import { closeOpenList, createSetting } from './modal.ts';

const TAB_ID = 'mtslack-prefs-tab';

export function watchPreferences(getPlugins: () => PluginBase[], onChange: () => void) {
  // Slack creates the dialog anew each time, and may redraw it, so look for it after every change
  new MutationObserver((mutations) => {
    const $menu = document.querySelector('.p-prefs_dialog__menu');

    if (!$menu) return;

    if (!document.getElementById(TAB_ID)) {
      addTab($menu, getPlugins, onChange);
    } else if (mutations.some(selectsSlackTab)) {
      // Slack can also change tabs from the keyboard, without a click
      closePanel($menu);
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ['aria-selected'],
  });
}

const selectsSlackTab = ({ type, target }: MutationRecord) => {
  return (
    type === 'attributes' &&
    (target as Element).id !== TAB_ID &&
    (target as Element).matches('.p-prefs_dialog__menu [aria-selected="true"]')
  );
};

function addTab($menu: Element, getPlugins: () => PluginBase[], onChange: () => void) {
  const $tab = document.createElement('button');

  $tab.id = TAB_ID;
  $tab.type = 'button';
  $tab.role = 'tab';
  $tab.ariaSelected = 'false';
  $tab.className = 'c-button-unstyled c-tabs__tab c-tabs__tab--full_width';
  /// language=HTML
  $tab.innerHTML = `
    <div class='c-tabs__tab_icon--left'><i class='c-icon c-icon--bolt-filled'></i></div>
    <span class='c-tabs__tab_content'>Slack Tweaks</span>`;
  $menu.append($tab);

  $menu.addEventListener('click', ({ target }) => {
    const $clicked = (target as Element).closest('[role="tab"]');

    if ($clicked === $tab) {
      openPanel($menu, getPlugins(), onChange);
    } else if ($clicked) {
      closePanel($menu);
    }
  });
}

/**
 * Our panel sits next to Slack's, which the stylesheet hides for as long as ours exists
 */
function openPanel($menu: Element, plugins: PluginBase[], onChange: () => void) {
  if (document.querySelector('.mtslack-prefs')) return;

  const $panel = document.createElement('div');

  $panel.role = 'tabpanel';
  // Slack only shows the panel marked as active
  $panel.className =
    'p-prefs_dialog__panel c-tabs__tab_panel--vertical c-tabs__tab_panel c-tabs__tab_panel--active mtslack-prefs';
  $panel.append(...plugins.map((plugin) => createSetting(plugin, onChange)));
  // Escape closes an open list only, not the whole of Preferences
  $panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && closeOpenList(event.target)) {
      event.stopPropagation();
    }
  });
  $menu.parentElement!.append($panel);
  markTab(true);
}

function closePanel($menu: Element) {
  $menu.parentElement!.querySelector('.mtslack-prefs')?.remove();
  markTab(false);
}

function markTab(selected: boolean) {
  const $tab = document.getElementById(TAB_ID)!;

  $tab.classList.toggle('c-tabs__tab--active', selected);
  $tab.ariaSelected = String(selected);
}
