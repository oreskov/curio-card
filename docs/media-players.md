# Media players

A player shows its cover, the title and artist, where in the song it is, the volume, and the buttons it supports. The theme draws the whole player, and the text stays readable on any cover.

![A player with its cover, the song, the volume and three buttons from the device](images/docs-player.webp)

```yaml
type: custom:curio-card
theme: aurora
entities:
  - media_player.living_room
```

The recipe **Media players** shows every player that is playing or paused, and only while it is.

## Large or compact

In tiles a player is large. `media_compact: true` gives a small cover, a thin line for the time, and every button on one line when there is room.

```yaml
type: custom:curio-card
entities:
  - entity: media_player.kitchen
    media_compact: true
    media_time: show
```

![The compact player](images/docs-player-compact.webp)

`media_time` decides whether the time is written: `auto` writes it on the large player only, `show` on both, and `hide` keeps just the line. A player without a length, such as radio, shows no time.

Tap or drag the line to jump to another place in the track, or use the left and right arrow keys. It works for music and films, on players that let Home Assistant jump in time. On other players the line only shows how far it is. You can choose [who may move it](for-each-person.md#single-buttons-in-a-group). A person who may not still sees how far the song is, and has no buttons that jump 10 seconds. If you choose nothing, the line follows previous and next: a person who doesn’t get one of them can’t move the line either.

## Films, series and TV

The card can tell films, series and TV from music, so there is nothing to turn on. Music keeps its own look.

- A series shows its own name first, then the season, the episode and the episode’s title.
- The picture keeps its shape. A poster stands up, and a wide picture fills the top of the large player, or its left side where there is room.
- Two buttons jump 10 seconds back and forward. The card writes when the film ends.
- A button shows the app or source that is open, and changes it.
- A TV that only takes volume up and down gets a minus and a plus instead of a slider.

What you see depends on what the player tells Home Assistant. Some TVs only say which app is open, and then the card shows the app.

`media_skip` chooses the buttons beside play on players that can jump in time:

| Value | What you get |
|---|---|
| `auto` | 10 seconds back and forward. A series on the large player also has previous and next |
| `seconds` | 10 seconds back and forward |
| `tracks` | Previous and next |
| `both` | All four, also on the compact player and in lists |

```yaml
type: custom:curio-card
entities:
  - entity: media_player.living_room
    media_skip: both
```

Players that can’t jump in time, and TV channels, keep previous and next.

## Choose the buttons

| Id | What it is |
|---|---|
| `media_buttons` | Previous, play or pause, and next |
| `media_progress` | The line that shows where in the song it is |
| `media_volume` | The volume |
| `media_source` | The app or source, for films, series and TV in tiles |

```yaml
type: custom:curio-card
entities:
  - entity: media_player.kitchen
    controls: [media_buttons, media_volume]
```

You can [move, rename and hide](buttons.md#move-rename-and-hide) them, and choose [who gets each button](for-each-person.md#single-buttons-in-a-group).

## Group speakers

A player that can be grouped has a button that opens a list of the other speakers. Tick the ones that should play along. The list holds players of the same kind, since Home Assistant can only group those.

The button is there in tiles, list and grid. In a list you can place it before playback, by the volume or last, and in a grid first or last. It can be hidden, or shown only to some, like the other buttons. In YAML it is `media_group` under `button_look`, with `place` as `start`, `beside` or `end`:

```yaml
type: custom:curio-card
layout: list
entities:
  - media_player.living_room
  - media_player.kitchen
button_look:
  media:
    media_group: { place: end, not_for: [Guest] }
```

## More from the device

`device_controls: true` shows the buttons and choices that belong to the same device, for example a favourite button.

On players from **Music Assistant** it also shows **Autoplay** and **Crossfade**, which are lit while they are on.

Other switches and numbers of the device are chosen one by one:

```yaml
type: custom:curio-card
entities:
  - entity: media_player.living_room
    device_controls: true
    device_switches: [switch.living_room_night_sound]
    device_numbers: [number.living_room_bass]
```

See [Buttons from the same device](buttons.md#buttons-from-the-same-device).

## The cover as background

The colours of the cover can fill the space behind the player. **Cover as background** (`media_cover`) is `none`, `calm` or `strong`, on the card or on one player. Tiles are calm from the start, and in a list or a grid you turn it on yourself. It works for music, films and TV.

## Colours

The built-in buttons follow the item’s colour. With `buttons_color` they are `neutral`, `accent` for the theme’s colour, or a colour you choose, on the card or on one player.
