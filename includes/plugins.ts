import type { PluginBase } from './base.ts';

declare const __VERSION__: string;

export type Settings = Record<string, unknown>;

export interface Plugin {
  name: string;
  desc: string;
  enabled: boolean;
  longDescription?: string;
  $settingEl?: HTMLElement;
  extraContentId?: string | null;
  extraContent?(): string;
  extraContentOnClick?(): void;
  callback(enabled: boolean): void;
  init?(): void;
  switch?(enabled: boolean): void;
  loadSettings?(settings: Settings): void;
  saveSettings?(): Settings;
}

const main: Plugin = {
  name: 'main',
  desc: 'Enable custom plugins',
  enabled: true,
  callback() {
    slackPluginsAPI.togglePlugins();
  },
};

export const slackPluginsAPI = {
  LOCAL_STORAGE: 'slack_plugins',
  pluginsEnabled: true,
  version: __VERSION__,
  // Loaded plugins
  plugins: { main } as Record<string, Plugin>,

  pluginsUI: undefined as HTMLDivElement | undefined,
  interval: undefined as ReturnType<typeof setInterval> | undefined,
  clientLoaded: false,
  $workspace: undefined as Element | undefined,
  $tooltipText: undefined as Element | null | undefined,
  $tooltipContainer: undefined as HTMLDivElement | undefined,

  /**
   * Toggle all plugins
   */
  togglePlugins() {
    this.pluginsEnabled = !this.pluginsEnabled;
    Object.values(this.plugins).forEach((plugin) => {
      // Activate/Disable the plugin
      plugin.switch?.(this.pluginsEnabled);

      // Disable options
      if (plugin.$settingEl) {
        if (this.pluginsEnabled) {
          plugin.$settingEl.classList.remove('c-plugins--disabled');
        } else {
          plugin.$settingEl.classList.add('c-plugins--disabled');
        }
      }
    });
  },

  _insertTooltip() {
    const $tooltipContainer = document.createElement('div');
    $tooltipContainer.style.cssText = 'display: none;';
    $tooltipContainer.className = 'mtslack-tooltip';
    $tooltipContainer.innerHTML = `
    <div class="ReactModalPortal2">
        <div class="ReactModal__Overlay ReactModal__Overlay--after-open c-popover c-popover--no-pointer c-popover--z_above_fs c-popover--fade" 
        >
            <div class="ReactModal__Content ReactModal__Content--after-open popover c-popover__content" 
                 tabindex="-1"
                 style=""
            >
                <div role="presentation">
                    <div id="mt-tooltip"
                         role="tooltip" 
                         class="c-tooltip__tip c-tooltip__tip--top c-tooltip__tip--small" 
                         data-qa="tooltip-tip" 
                         data-sk="tooltip"
                    >
                        Slack Tweaks
                        <div class="c-tooltip__tip__arrow" style="left: 63.8906px; right: initial;"/>
                    </div>
                </div>
           </div>
       </div>
    </div>
    `;

    this.$tooltipText = $tooltipContainer.querySelector('#mt-tooltip');
    this.$tooltipContainer = $tooltipContainer;
    document.body.append($tooltipContainer);
  },

  /**
   * Create the plugin section in the sidebar
   */
  _insertPluginSection() {
    const $fabButton = document.createElement('div');
    $fabButton.id = 'pluginsSection';
    $fabButton.innerHTML = `<button class='p-fab c-icon c-icon--bolt-filled'></button>`;
    $fabButton.addEventListener('mouseover', () => {
      this.$tooltipContainer!.style.display = 'block';
    });
    $fabButton.addEventListener('mouseout', () => {
      this.$tooltipContainer!.style.display = 'none';
    });
    $fabButton.addEventListener('click', () => {
      this._showPluginsUI();
    });

    // Add on the top
    this.$workspace!.append($fabButton);
  },

  /**
   * Display the plugins settings modal
   */
  _showPluginsUI() {
    if (!this.pluginsUI) {
      this.pluginsUI = this._createPluginsUI();
    }
    document.body.append(this.pluginsUI);
    document.body.classList.add('ReactModal__Body--open');
    document.getElementsByClassName('p-client_container')[0].setAttribute('aria-hidden', 'true');
  },

  /**
   * Generate the plugin settings UI.
   */
  _createPluginsUI(): HTMLDivElement {
    // Modal
    const $reactModal = document.createElement('div');
    $reactModal.className = 'ReactModalPortal';

    // Overlay
    const $reactOverlay = document.createElement('div');
    $reactOverlay.className = 'ReactModal__Overlay ReactModal__Overlay--after-open c-sk-overlay';
    $reactModal.appendChild($reactOverlay);

    // Contents
    const $wrapper = document.createElement('div');
    $wrapper.className = 'ReactModal__Content c-sk-modal c-sk-modal--fixed';
    $reactOverlay.appendChild($wrapper);

    // Close btn
    const $closeBtn = document.createElement('button');
    $closeBtn.className =
      'c-button-unstyled c-icon_button c-icon_button--light c-icon_button--size_medium c-sk-modal__close_button';
    $closeBtn.innerHTML = `<i class='c-icon c-icon--times' type='times' aria-hidden='true'></i>`;
    // Close the modal
    $closeBtn.addEventListener('keydown', ({ keyCode }) => {
      if (keyCode === 13) {
        requestAnimationFrame(() => {
          this.pluginsUI!.remove();
          delete this.pluginsUI;
        });
      }
    });
    $closeBtn.addEventListener('click', () => {
      document.body.classList.remove('ReactModal__Body--open');
      document.getElementsByClassName('p-client_container')[0].removeAttribute('aria-hidden');
      requestAnimationFrame(() => {
        this.pluginsUI!.remove();
        delete this.pluginsUI;
      });
    });

    // Header
    const $header = document.createElement('div');
    $header.className = 'c-sk-modal_header';
    $header.innerHTML = `
            <div data-qa='invite_modal_header' class='c-sk-modal_title_bar c-sk-modal_title_bar--pad_right'>
                <div class='c-sk-modal_title_bar__text'><h1>Slack Tweaks ${this.version}</h1></div>
            </div>`;

    // Finally the settings
    const $settings = this._createSettings();

    $wrapper.append($closeBtn);
    $wrapper.append($header);
    $wrapper.append($settings);

    // animatsia!
    requestAnimationFrame(() => ($wrapper.className += ' ReactModal__Content--after-open'));

    return $reactModal;
  },

  /**
   * Create the modal inner part
   */
  _createSettings() {
    // Contents
    const $settings = document.createElement('div');
    $settings.className = 'mtslack-settings c-sk-modal_content c-sk-modal_content--indicateBottom';

    // Wrapper
    const $settingsWrapper = document.createElement('div');
    $settingsWrapper.className = 'mtslack-settings_wrapper c-scrollbar c-scrollbar--inherit_size';
    $settingsWrapper.innerHTML = `
            <div data-qa='slack_kit_scrollbar' role='presentation' class='c-scrollbar__hider'>
                <div role='presentation' class='c-scrollbar__child' style='width: 492px;'>
                    <div class='c-sk-modal__content__inner'>
                        <div data-qa='invite_modal_form' class='c-sk-modal_content_section'></div>
                    </div>
                </div>
            </div>`;
    $settings.append($settingsWrapper);

    // Get the placeholder for content
    const $content = $settingsWrapper.querySelector('.c-sk-modal_content_section')!;

    // Plugins List
    const $pluginList = document.createElement('div');
    $pluginList.className = 'mtslack-settings_plugin-list c-virtual_list c-virtual_list--scrollbar c-scrollbar';
    $pluginList.innerHTML = `
            <div role='list' class='c-virtual_list c-virtual_list--scrollbar c-scrollbar'
                 style='width: 440px; height: 481px;'>
                <div data-qa='slack_kit_scrollbar' role='presentation' class='c-scrollbar__hider'>
                    <div role='presentation' class='c-scrollbar__child'>
                        <div data-qa='slack_kit_list' class='c-virtual_list__scroll_container c-plugins_list'
                             role='presentation'>

                        </div>
                    </div>
                </div>
            </div>`;
    $content.append($pluginList);

    // Placeholder for plugins
    const $pluginListInner = $pluginList.querySelector('.c-plugins_list')!;
    // Header
    const $pluginListHeader = document.createElement('div');
    $pluginListHeader.className = 'mtslack-settings_plugins-list__header c-virtual_list__item';
    $pluginListHeader.innerHTML = `
            <div class='p-channel_browser_section_header p-channel_browser_section_header--first'>Plugins List</div>`;
    $pluginList.append($pluginListHeader);

    // Now load the plugins
    this._addPlugins($pluginListInner);

    return $settings;
  },

  /**
   * Add plugins in the settings
   * @param $container
   * @private
   */
  _addPlugins($container: Element) {
    for (const [pluginName, plugin] of Object.entries(this.plugins)) {
      if (!plugin) {
        continue;
      }

      const $divWrapper = document.createElement('div');
      $divWrapper.className = 'mtslack-setting padding_bottom_75';

      // Toggle checkbox
      const $checkbox = this._createOptionCheckbox(plugin);
      $divWrapper.append($checkbox);

      // Explanation
      if (plugin.longDescription) {
        const $fullDescRow = document.createElement('span');
        $fullDescRow.className = 'mtslack-setting__desc p-admin_member_table__caption';
        $fullDescRow.innerText = plugin.longDescription;
        $divWrapper.append($fullDescRow);
      }

      if (plugin.extraContentId && plugin.extraContent) {
        const $extraContent = document.createElement('div');
        $extraContent.id = plugin.extraContentId;
        $extraContent.innerHTML = plugin.extraContent();

        if (plugin.extraContentOnClick) {
          for (const button of $extraContent.getElementsByTagName('button')) {
            button.addEventListener('click', plugin.extraContentOnClick.bind(plugin));
          }
        }

        $divWrapper.append($extraContent);
      }

      // Save the element to the plugin
      if (pluginName !== 'main') {
        plugin.$settingEl = $divWrapper;
      }

      $container.append($divWrapper);
    }
  },

  /**
   * Generate an option checkbox
   */
  _createOptionCheckbox(plugin: Plugin) {
    const $wrapper = document.createElement('div');

    // Label
    const $label = document.createElement('label');
    $label.className = 'mtslack_setting__label c-label c-label--inline c-label--pointer';
    $label.innerHTML = `<span class='c-label__text' data-qa-label-text='true'>${plugin.desc}</span>`;
    $label.htmlFor = `mtslack_setting_${plugin.name}`;
    $label.title = plugin.desc;
    $wrapper.append($label);

    // Checkbox
    const $cb = document.createElement('input');
    $cb.className = 'mtslack_setting__checkbox c-input_checkbox';
    $cb.type = 'checkbox';
    $cb.id = `mtslack_setting_${plugin.name}`;
    $cb.name = `mtslack_setting_${plugin.name}`;
    $cb.checked = plugin.enabled;
    $label.append($cb);

    // Listen to events
    $cb.addEventListener('change', (event) => {
      const enabled = !!(event.target as HTMLInputElement).checked;
      // this.setPluginState(name, enabled);
      plugin.enabled = enabled;

      // Execute plugin
      // this.executePlugin(name, enabled);
      plugin.callback(enabled);

      if (plugin.extraContentId) {
        const $extraContent = document.getElementById(plugin.extraContentId)!;
        for (const child of $extraContent.children) {
          if (plugin.enabled) {
            child.removeAttribute('disabled');
          } else {
            child.setAttribute('disabled', 'true');
          }
        }
      }
    });

    return $wrapper;
  },

  /**
   * Create a tooltip for a plugin in the toolbar
   * @param plugin
   * @returns {HTMLDivElement}
   * @private
   */
  _createTooltip(plugin: PluginBase) {
    // Modal
    const $reactModal = document.createElement('div');
    $reactModal.className = 'ReactModalPortal';

    // Overlay
    const $reactOverlay = document.createElement('div');
    $reactOverlay.className =
      'ReactModal__Overlay ReactModal__Overlay--after-open c-popover c-popover--no-pointer c-popover--z_menu c-popover--fade';
    $reactModal.appendChild($reactOverlay);

    // Contents
    const $wrapper = document.createElement('div');
    $wrapper.className =
      'mtslack_tooltip ReactModal__Content ReactModal__Content--after-open popover c-popover__content';
    $wrapper.style.position = 'absolute';

    const rect = plugin.$el.getBoundingClientRect();
    $wrapper.style.top = `${rect.y + plugin.$el.offsetHeight}px`;
    $wrapper.style.left = `${rect.x - plugin.$el.offsetWidth * 2}px`;
    $reactOverlay.appendChild($wrapper);

    // Header
    const $popover = document.createElement('div');
    $popover.innerHTML = `
            <div role='presentation'>
                <div id='slack-kit-tooltip' role='tooltip'
                     class='mtslack_tooltip__desc c-tooltip__tip c-tooltip__tip--bottom-right' data-qa='tooltip-tip'>
                    ${plugin.tooltipDesc}
                    <div class='mtslack_tooltip__shortcut c-tooltip__tip_shortcut'>Ctrl-Shift-${plugin.shortcut}</div>
                    <div class='mtslack_tooltip__arrow c-tooltip__tip__arrow' style='right: 18px;'></div>
                </div>
            </div>`;

    $wrapper.append($popover);

    // animatsia!
    requestAnimationFrame(() => ($wrapper.className += ' ReactModal__Content--after-open'));

    return $reactModal;
  },

  /**
   * Show the plugin tooltip
   * @param plugin
   * @private
   */
  _showPluginTooltip(plugin: PluginBase) {
    if (plugin.$tooltip) {
      return;
    }
    plugin.$tooltip = this._createTooltip(plugin);
    document.body.append(plugin.$tooltip);
  },

  /**
   * Hides the plugin tooltip
   * @param plugin
   * @private
   */
  _removePluginTooltip(plugin: PluginBase) {
    plugin.$tooltip?.remove();
    plugin.$tooltip = null;
  },

  /**
   * Create the plugin tooltip
   * @param plugin
   */
  addTooltip(plugin: PluginBase) {
    plugin.$el.addEventListener('mouseover', () => {
      this._showPluginTooltip(plugin);

      setTimeout(() => {
        this._removePluginTooltip(plugin);
      }, 50000);
    });

    plugin.$el.addEventListener('mouseout', () => this._removePluginTooltip(plugin));
  },

  /**
   * Fetches current workspace name
   * @returns {string}
   */
  getWorkspaceName() {
    let workspaceName = '';
    const $workspace = document.querySelector('.p-ia__sidebar_header__team_name_text');
    const $newWorkspace = document.querySelector('.p-ia4_home_header_menu__team_name');

    if ($workspace) {
      workspaceName = $workspace.textContent!;
    } else if ($newWorkspace) {
      workspaceName = $newWorkspace.textContent!;
    }
    return workspaceName;
  },

  /**
   * Load workspace settings from localStorage
   */
  loadSettings() {
    const workspaceName = this.getWorkspaceName();

    try {
      let savedSettings = localStorage.getItem(`${this.LOCAL_STORAGE}${workspaceName}`);
      if (!savedSettings) {
        savedSettings = localStorage.getItem(`${this.LOCAL_STORAGE}`);
      }
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);

        Object.entries(this.plugins).forEach(([key, plugin]) => {
          if (plugin.loadSettings && parsed[key]) {
            plugin.loadSettings(parsed[key]);
          }
        });
      }
    } catch {
      // do nothing
    }
  },

  /**
   * Save settings in localStorage
   */
  saveSettings() {
    const workspaceName = this.getWorkspaceName();

    const settings: Record<string, Settings> = {};
    settings.main = {
      pluginsEnabled: this.pluginsEnabled,
    };

    Object.entries(this.plugins).forEach(([key, plugin]) => {
      if (plugin.saveSettings) {
        settings[key] = plugin.saveSettings();
      }
    });

    if (!localStorage.getItem(this.LOCAL_STORAGE)) {
      localStorage.setItem(this.LOCAL_STORAGE, JSON.stringify(settings));
    }
    localStorage.setItem(`${this.LOCAL_STORAGE}${workspaceName}`, JSON.stringify(settings));
  },

  /**
   * Main
   */
  init() {
    this._initSettings();
    // this.loadSettings();
    // this.initPlugins();

    // Add a keybinding to reinit
    document.addEventListener('keydown', ({ keyCode, altKey, metaKey }) => {
      if (keyCode === 68 && (metaKey || altKey)) {
        this._initSettings();
      }
    });
  },

  /**
   * Launch the interval to add the tweaks button and toolbar
   * @private
   */
  _initSettings() {
    this.interval = setInterval(() => {
      if (document.getElementById('pluginsSection')) {
        // Already added
        return;
      }

      const getWorkspace = () =>
        document.querySelector('.p-workspace-layout') || document.querySelector('.p-client_workspace');

      this.clientLoaded = !!getWorkspace();

      if (this.clientLoaded) {
        this.$workspace = getWorkspace()!;
        this._insertPluginSection();
        this._insertTooltip();
        this.loadSettings();
        this.initPlugins();
        // clearInterval(this.interval);
      }
    }, 1000);
  },

  /**
   * Init plugins
   */
  initPlugins() {
    Object.values(this.plugins).forEach((plugin) => {
      plugin.init?.();
    });

    // When a plugin triggers a change, rebuild tooltip
    document.addEventListener('pluginOnChange', (e) => {
      const { plugin } = (e as CustomEvent<{ plugin: PluginBase }>).detail;
      this._removePluginTooltip(plugin);
      this._showPluginTooltip(plugin);
    });
  },
};
