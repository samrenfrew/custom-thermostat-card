import { LitElement, css, html, nothing } from "lit";

type Domain = "climate" | "water_heater";

interface ThermostatLikeConfig {
  type: string;
  entity: string;
  name?: string;
  theme?: string;
  features?: unknown[];
  show_current_as_primary?: boolean;
}

interface CustomThermostatCardConfig extends ThermostatLikeConfig {
  show_title?: boolean;
}

interface HassEntity {
  entity_id: string;
}

interface HomeAssistant {
  states: Record<string, HassEntity | undefined>;
  localize: (key: string) => string;
}

interface LovelaceCard extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
  getCardSize?(): number;
  getGridOptions?(): Record<string, number>;
}

interface CardHelpers {
  createCardElement(
    config: Record<string, unknown>
  ): LovelaceCard | Promise<LovelaceCard>;
}

interface WindowWithHelpers extends Window {
  loadCardHelpers?: () => Promise<CardHelpers>;
  customCards?: Array<Record<string, string>>;
}

const DEFAULT_SHOW_TITLE = true;
const CARD_TYPE = "custom:custom-thermostat";

const INNER_CARD_STYLES = `
  ha-card {
    width: 100% !important;
    margin: 0 auto;
    background: none;
  }
  .more-info {
    display: none;
  }
`;

const STATE_CONTROL_STYLES = `
  :host {
    max-width: 200px !important;
  }
  .info {
    gap: 0 !important;
  }
  .md ha-big-number {
    font-size: 74px !important;
  }
`;

const fireEvent = (
  node: HTMLElement,
  type: string,
  detail?: Record<string, unknown>
) => {
  node.dispatchEvent(
    new CustomEvent(type, {
      detail,
      bubbles: true,
      composed: true,
    })
  );
};

class CustomThermostatCard extends LitElement {
  public static properties = {
    hass: { attribute: false },
    _config: { state: true },
  };

  public static async getConfigElement(): Promise<HTMLElement> {
    return document.createElement("custom-thermostat-editor");
  }

  public static getStubConfig(
    hass: HomeAssistant,
    entities: string[]
  ): CustomThermostatCardConfig {
    const entity =
      entities.find((candidate) =>
        ["climate.", "water_heater."].some((prefix) =>
          candidate.startsWith(prefix)
        )
      ) ||
      Object.keys(hass.states).find((candidate) =>
        ["climate.", "water_heater."].some((prefix) =>
          candidate.startsWith(prefix)
        )
      ) ||
      "";

    return {
      type: CARD_TYPE,
      entity,
      show_title: DEFAULT_SHOW_TITLE,
    };
  }

  public hass?: HomeAssistant;
  private _config?: CustomThermostatCardConfig;
  private _innerCard?: LovelaceCard;
  private _patchTimer?: number;
  private _patchFrame?: number;

  public setConfig(config: CustomThermostatCardConfig): void {
    if (!config?.entity) {
      throw new Error("You must define an entity");
    }

    const [domain] = config.entity.split(".") as [Domain | string];
    if (!["climate", "water_heater"].includes(domain)) {
      throw new Error(
        "Entity must be from the climate or water_heater domain"
      );
    }

    this._config = {
      ...config,
      show_title: config.show_title ?? DEFAULT_SHOW_TITLE,
    };

    void this._createOrUpdateInnerCard();
  }

  public getCardSize(): number {
    return this._innerCard?.getCardSize?.() ?? 7;
  }

  public getGridOptions(): Record<string, number> {
    return (
      this._innerCard?.getGridOptions?.() ?? {
        columns: 12,
        rows: 5,
        min_columns: 6,
        min_rows: 2,
      }
    );
  }

  protected render() {
    if (!this._innerCard) {
      return nothing;
    }

    if (this.hass) {
      this._innerCard.hass = this.hass;
    }

    return html`${this._innerCard}`;
  }

  protected updated(): void {
    if (this.hass && this._innerCard) {
      this._innerCard.hass = this.hass;
    }
    this._queuePatch();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._patchTimer) {
      window.clearTimeout(this._patchTimer);
      this._patchTimer = undefined;
    }
    if (this._patchFrame) {
      window.cancelAnimationFrame(this._patchFrame);
      this._patchFrame = undefined;
    }
  }

  private async _createOrUpdateInnerCard(): Promise<void> {
    if (!this._config) {
      return;
    }

    const cardConfig = this._buildInnerConfig(this._config);

    if (!this._innerCard) {
      const helperLoader = (window as WindowWithHelpers).loadCardHelpers;
      if (!helperLoader) {
        throw new Error("Home Assistant card helpers are unavailable");
      }

      const helpers = await helperLoader();
      this._innerCard = await Promise.resolve(
        helpers.createCardElement(cardConfig)
      );

      this._innerCard.addEventListener("ll-rebuild", (event) => {
        event.stopPropagation();
        this._innerCard = undefined;
        void this._createOrUpdateInnerCard();
      });
    } else {
      this._innerCard.setConfig(cardConfig);
    }

    if (this.hass) {
      this._innerCard.hass = this.hass;
    }

    this.requestUpdate();
    this._queuePatch();
  }

  private _buildInnerConfig(
    config: CustomThermostatCardConfig
  ): Record<string, unknown> {
    const { show_title, ...passthroughConfig } = config;
    const innerConfig: Record<string, unknown> = {
      ...passthroughConfig,
      type: "thermostat",
    };

    if (show_title === false) {
      innerConfig.name = "";
    }

    return innerConfig;
  }

  private _queuePatch(): void {
    if (this._patchTimer) {
      window.clearTimeout(this._patchTimer);
    }
    this._patchTimer = window.setTimeout(() => this._applyVisualPatches(), 0);

    if (this._patchFrame) {
      window.cancelAnimationFrame(this._patchFrame);
    }
    this._patchFrame = window.requestAnimationFrame(() =>
      this._applyVisualPatches()
    );
  }

  private _injectStyles(root: ShadowRoot, css: string, id: string): void {
    let style = root.getElementById(id) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement("style");
      style.id = id;
      root.appendChild(style);
    }
    style.textContent = css;
  }

  private _applyVisualPatches(): void {
    if (!this._innerCard?.shadowRoot) {
      return;
    }

    const innerRoot = this._innerCard.shadowRoot;
    this._injectStyles(innerRoot, INNER_CARD_STYLES, "custom-thermostat-styles");

    const showTitle = this._config?.show_title ?? DEFAULT_SHOW_TITLE;
    const titleElement = innerRoot.querySelector<HTMLElement>(".title");
    if (titleElement) {
      titleElement.style.display = showTitle ? "" : "none";
    }

    const controls = innerRoot.querySelectorAll<HTMLElement>(
      "ha-state-control-climate-temperature, ha-state-control-water_heater-temperature"
    );

    controls.forEach((control) => {
      const controlRoot = control.shadowRoot;
      if (!controlRoot) {
        return;
      }

      this._injectStyles(
        controlRoot,
        STATE_CONTROL_STYLES,
        "custom-thermostat-control"
      );

      const bigNumbers = controlRoot.querySelectorAll<HTMLElement>(
        "ha-big-number"
      );

      bigNumbers.forEach((bigNumber) => {
        const bigNumberRoot = bigNumber.shadowRoot;
        if (!bigNumberRoot) {
          return;
        }

        const decimal = bigNumberRoot.querySelector<HTMLElement>(".decimal");
        if (!decimal) {
          return;
        }

        const numericValue = Number(
          (bigNumber as unknown as { value?: unknown }).value
        );
        const hasFraction =
          Number.isFinite(numericValue) &&
          Math.abs(numericValue - Math.trunc(numericValue)) > 1e-6;

        if (hasFraction) {
          decimal.style.opacity = "";
          decimal.style.visibility = "";
        } else {
          decimal.style.opacity = "0";
          decimal.style.visibility = "hidden";
        }
      });
    });
  }

  public static styles = css`
    :host {
      display: block;
      height: 100%;
    }
  `;
}

class CustomThermostatCardEditor extends LitElement {
  public static properties = {
    hass: { attribute: false },
    _config: { state: true },
  };

  public hass?: HomeAssistant;
  private _config?: CustomThermostatCardConfig;

  public setConfig(config: CustomThermostatCardConfig): void {
    this._config = {
      ...config,
      show_title: config.show_title ?? DEFAULT_SHOW_TITLE,
    };
  }

  protected render() {
    if (!this.hass || !this._config) {
      return nothing;
    }

    const schema = [
      {
        name: "entity",
        required: true,
        selector: {
          entity: {
            domain: ["climate", "water_heater"],
          },
        },
      },
      {
        name: "name",
        selector: {
          text: {},
        },
      },
      {
        name: "show_title",
        selector: {
          boolean: {},
        },
      },
      {
        name: "show_current_as_primary",
        selector: {
          boolean: {},
        },
      },
    ];

    return html`
      <ha-form
        .hass=${this.hass}
        .data=${this._config}
        .schema=${schema}
        .computeLabel=${this._computeLabel}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  private _computeLabel = (schema: { name: string }): string => {
    switch (schema.name) {
      case "entity":
        return "Entity";
      case "name":
        return "Name (optional)";
      case "show_title":
        return "Show title";
      case "show_current_as_primary":
        return "Show current temperature as primary";
      default:
        return schema.name;
    }
  };

  private _valueChanged(event: CustomEvent<{ value: CustomThermostatCardConfig }>) {
    event.stopPropagation();
    const value = event.detail.value;
    this._config = {
      ...this._config,
      ...value,
    };
    fireEvent(this, "config-changed", {
      config: this._config,
    });
  }

  public static styles = css`
    :host {
      display: block;
      padding: 8px 0 0;
    }
  `;
}

if (!customElements.get("custom-thermostat")) {
  customElements.define("custom-thermostat", CustomThermostatCard);
}
if (!customElements.get("custom-thermostat-editor")) {
  customElements.define(
    "custom-thermostat-editor",
    CustomThermostatCardEditor
  );
}

const cards = (window as WindowWithHelpers).customCards || [];
if (!cards.some((card) => card.type === CARD_TYPE)) {
  cards.push({
    type: CARD_TYPE,
    name: "Custom Thermostat Card",
    description:
      "Wraps the built-in thermostat card with optional title and clean integer center values.",
  });
}
(window as WindowWithHelpers).customCards = cards;

declare global {
  interface HTMLElementTagNameMap {
    "custom-thermostat": CustomThermostatCard;
    "custom-thermostat-editor": CustomThermostatCardEditor;
  }
}
