import type { PluginBase } from './base.ts';
import { showModal } from './modal.ts';
import { watchPreferences } from './prefsTab.ts';

declare const __VERSION__: string;

export type Settings = Record<string, unknown>;

export const slackPluginsAPI = {
  LOCAL_STORAGE: 'slack_plugins',
  version: __VERSION__,
  // Loaded plugins
  plugins: {} as Record<string, PluginBase>,

  interval: undefined as ReturnType<typeof setInterval> | undefined,
  clientLoaded: false,
  $workspace: undefined as Element | undefined,
  $tooltipText: undefined as Element | null | undefined,
  $tooltipContainer: undefined as HTMLDivElement | undefined,

  _insertTooltip() {
    const $tooltipContainer = document.createElement('div');

    $tooltipContainer.style.cssText = 'display: none;';
    $tooltipContainer.className = 'mtslack-tooltip';
    /// language=HTML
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
    /// language=HTML
    $fabButton.innerHTML = `<button class='p-fab c-icon c-icon--bolt-filled'></button>`;
    $fabButton.addEventListener('mouseover', () => {
      this.$tooltipContainer!.style.display = 'block';
    });
    $fabButton.addEventListener('mouseout', () => {
      this.$tooltipContainer!.style.display = 'none';
    });
    $fabButton.addEventListener('click', () => {
      this.$tooltipContainer!.style.display = 'none';
      showModal(`Slack Tweaks ${this.version}`, Object.values(this.plugins), () => this.saveSettings());
    });

    // Add on the top
    this.$workspace!.append($fabButton);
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

      if (!savedSettings) return;

      const parsed = JSON.parse(savedSettings);

      Object.entries(this.plugins).forEach(([key, plugin]) => {
        if (parsed[key]) {
          plugin.loadSettings(parsed[key]);
        }
      });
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

    Object.entries(this.plugins).forEach(([key, plugin]) => {
      settings[key] = plugin.saveSettings();
    });

    // The fallback must stay current: the workspace name is not always on screen when settings are loaded
    localStorage.setItem(this.LOCAL_STORAGE, JSON.stringify(settings));
    localStorage.setItem(`${this.LOCAL_STORAGE}${workspaceName}`, JSON.stringify(settings));
  },

  /**
   * Main
   */
  init() {
    this._initSettings();
    watchPreferences(
      () => Object.values(this.plugins),
      () => this.saveSettings()
    );
  },

  /**
   * Launch the interval to add the tweaks button
   * @private
   */
  _initSettings() {
    this.interval = setInterval(() => {
      if (document.getElementById('pluginsSection')) {
        // Already added
        return;
      }

      const getWorkspace = () => {
        return document.querySelector('.p-workspace-layout') || document.querySelector('.p-client_workspace');
      };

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
      plugin.init();
    });
  },
};
