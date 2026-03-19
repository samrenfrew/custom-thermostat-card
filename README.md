# Custom Thermostat Card

`custom:custom-thermostat` is a Home Assistant Lovelace card that mirrors
the built-in Thermostat card while adding:

- `show_title` option (default `true`)
- Center big-number formatting that hides trailing `.0` (or `,0`) while keeping
  fractional values like `.5`

## Installation (HACS custom repository)

1. In HACS, go to **Frontend**.
2. Open the menu (⋮) → **Custom repositories**.
3. Add this repository URL and category **Dashboard**.
4. Install **Custom Thermostat Card**.
5. Restart Home Assistant (or reload frontend resources if prompted).

HACS serves the card from:

`/hacsfiles/custom-thermostat-card/custom-thermostat-card.js`

## Lovelace usage

```yaml
type: custom:custom-thermostat
entity: climate.living_room
show_title: false
```

Optional:

```yaml
name: Living Room
show_current_as_primary: false
```

## Troubleshooting

**"Custom element not found: custom:custom-thermostat"**

- Ensure the card is added as a **resource**: **Settings → Dashboards → Resources** (or **Developer tools → Lovelace resources**). Add URL `/hacsfiles/custom-thermostat-card/custom-thermostat-card.js` as type **JavaScript Module**.
- Hard refresh the frontend (Ctrl+Shift+R or Cmd+Shift+R) or clear the browser cache so the script loads.
- After updating the card, add `?v=2` (or a new number) to the resource URL to force reload.

**"Invalid hex color" in console**

This comes from Home Assistant core (e.g. history graph), not this card. It can often be ignored; if it persists, try a different theme or report to the Home Assistant frontend repo.
