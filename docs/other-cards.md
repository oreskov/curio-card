# Other cards

Gather other cards in one Curio card: Home Assistant’s own, the ones you have installed, and Curio’s. The frame around them can’t be seen, so the cards look as they always do.

<picture><source media="(prefers-color-scheme: light)" srcset="images/other-cards-light.webp"><img src="images/other-cards-dark.webp" alt="Curio buttons over Home Assistant’s own weather, shopping list and gauge" width="100%"></picture>

It gives them three things from Curio Card:

- **They come and go together.** One button shows them all or puts them away. See [Show and hide cards](show-and-hide.md)
- **Each person sees their own.** Choose who sees each card, or the whole frame. See [For each person](for-each-person.md)
- **Full or half width.** Two halves stand beside each other and become equally tall

## Set it up

1. Pick **Other cards** under **What do you want to show?**
2. Choose **Add a card** and find it by name. Your installed cards come first, then Home Assistant’s own.
3. Tap a card in the list to edit it. It opens in its own editor, and the frame waits around it.

A card you have copied from the dashboard can be pasted from the same list. A card without an editor is shown as code.

```yaml
type: custom:curio-card
mode: cards
reveal:
  name: Today
cards:
  - card:
      type: weather-forecast
      entity: weather.home
      forecast_type: daily
  - half: true
    card:
      type: todo-list
      entity: todo.shopping_list
  - half: true
    for: [Anna]
    card:
      type: gauge
      entity: sensor.power
```

## The keys

| Key | Default | Description |
|---|---|---|
| `mode` | | `cards` |
| `cards` | | The cards, in order. Each has the keys below |
| `for`, `not_for`, `reveal` | | For the whole frame, as on every other Curio card |

**On each card**, beside `card` and not inside it:

| Key | Default | Description |
|---|---|---|
| `card` | | The card, just as you would write it on the dashboard |
| `half` | `false` | Half as wide as the frame |
| `for`, `not_for` | everyone | Who sees it |

## Good to know

- A card can keep its own **Visibility** from Home Assistant. When nothing in the frame is shown, the frame takes no room, and a button that shows it goes away too.
- While the frame is put away, its cards are off the page. A camera does not run behind your back.
- The frame has no theme or title. Put a [separator](separators.md) above it if you want a heading.
- `for` decides what is shown on the screen. It is not a lock, so use Home Assistant’s own users and dashboards for what must be kept private.
