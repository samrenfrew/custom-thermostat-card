# Custom Thermostat Card

`custom:custom-thermostat-card` is a Home Assistant Lovelace card that mirrors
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
type: custom:custom-thermostat-card
entity: climate.living_room
show_title: false
```

Optional:

```yaml
name: Living Room
show_current_as_primary: false
```
