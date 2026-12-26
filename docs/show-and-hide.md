# Show and hide cards

A button can bring a Curio card out and put it away again. That way lights, music and climate can share one place on the dashboard.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/show-hide-still.jpg"><source type="image/avif" srcset="images/show-hide.avif"><source srcset="images/show-hide-still.jpg"><img src="images/show-hide.avif" alt="Setting up a card that can be hidden, then switching between three cards" width="100%"></picture>

## Set it up

1. Open the card that should be hidden, find **Show and hide the card**, and turn on **Can be shown and hidden**.
2. Give it a name, for example *Music*.
3. Choose whether it is shown or hidden **when the page opens**.
4. On a button, choose the tap **Show or hide a card**, and pick the name.

It works on every kind of Curio card, and the button can sit on a card, a separator or a welcome.

```yaml
type: custom:curio-card
title: Music
reveal:
  name: Music
  start: hidden
  turns: true
entities:
  - media_player.living_room
```

```yaml
type: custom:curio-card
mode: separator
buttons:
  - name: Music
    icon: mdi:music
    tap_action:
      action: fire-dom-event
      curio:
        card: Music
```

The button is lit while its card is out. In a [menu](menus.md), also the “···” a narrow card makes by itself, it says **Shown** with a small light, or **Hidden**.

## The choices

**On the card**, under `reveal`:

| Key | Default | Description |
|---|---|---|
| `name` | | The name a button finds the card by. Cards with the same name are shown and hidden together |
| `start` | `shown` | `shown` or `hidden`: how it is when the page opens |
| `turns` | `false` | **Only one at a time.** The cards with this on take turns, so when one comes out, the others go away |
| `remember` | `false` | The last choice is kept in this browser |

**On the button**, under `curio`:

| Key | Default | Description |
|---|---|---|
| `card` | | The name of the card |
| `do` | switches | `show` or `hide`, when a press should only do one of them |
| `page` | | The path of another page. The press opens it, and the card is out |

## Good to know

- If one of the cards that take turns is shown when the page opens, there is always one out. Pressing its button again leaves it there.
- What is out belongs to the browser you pressed in. Others in the house do not see it change.
- The button is Home Assistant’s own `fire-dom-event`, so other cards that support it can show and hide a Curio card too.
- A button is not shown to somebody who may not see its card. See [For each person](for-each-person.md).
- A card that is hidden because it is empty takes its button along. Turn on **Hide the card when it is empty** (`hide_when_empty`) on the card, and the button is only there while the card has something to show, for example while a light is on. When several cards share the name, the button stays as long as one of them has something.
- The same goes for a card that Home Assistant’s own **Visibility** hides.
- While you edit the dashboard, hidden cards can be seen, and so can their buttons.
