# Separators

A separator is a line for the space between your cards. It can be just a line, a heading for a room, or a meter that shows a number. It has no background, reaches across the whole section and is only as tall as its line.

![A heading and a meter in each of the five themes](images/docs-separators.webp)

Pick **Separator** under **What do you want to show?** in the editor, or write:

```yaml
type: custom:curio-card
mode: separator
```

The editor keeps the card’s own settings while you try it, so you can switch back.

## Three styles

| Style | What it is |
|---|---|
| **Line** | Only the line |
| **Heading** | A title with the line beside it |
| **Meter** | A title, up to three values, and a line that shows a number or the day |

Without `style` the card chooses from what you have filled in.

```yaml
type: custom:curio-card
mode: separator
theme: glass
style: heading
title: Living room
subtitle: Ground floor
icon: mdi:sofa
```

## The line in each theme

| Theme | The line |
|---|---|
| **Glass** | A gleam that splits into colours |
| **Aurora** | A curtain of light |
| **Pulse** | A heartbeat in the middle. It steps aside when a button or a long title needs the space |
| **Instrument** | A scale with a needle |
| **Thermal** | Flames and embers |

**Quiet** and **Clear** set where thickness and glow start from. Then you can adjust both, together with length, ends, and one or two colours.

## A meter

The line of a meter follows a number. Lights, covers, fans and players count as percent.

```yaml
type: custom:curio-card
mode: separator
theme: thermal
style: meter
title: Living room
icon: mdi:sofa
values:
  - sensor.living_room_temperature
  - count: light
    area: living_room
level_entity: sensor.living_room_power
level_max: 500
```

`values` are shown on the right. Each is an entity, or a count of the lights that are on (`count: light`) or the doors and windows that are open (`count: open`), in one area or in the whole house.

With `source: sun` the line is the day from midnight to midnight, and the sun travels along it.

```yaml
type: custom:curio-card
mode: separator
theme: aurora
style: meter
source: sun
title: Today
```

## Motion

| Motion | What it does |
|---|---|
| **Still** | The line stands still. This is the default |
| **When something happens** | Lights up once when an entity changes, for example when a door opens |
| **All the time** | The theme’s own motion |
| **Follows a number** | The higher the number, the faster. Below zero it runs the other way, for example when solar panels send power out |

```yaml
type: custom:curio-card
mode: separator
theme: pulse
motion: event
motion_entity: binary_sensor.front_door
motion_to: "on"
```

Lines off the screen are paused. If the device is set to reduce motion, the lines stand still.

## Buttons on the line

A separator can carry buttons: lights, scenes, or actions of your own. They stand to the left, in the middle, to the right or spread out, and each can have a place of its own. A button that is on colours the line around it.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/move-still.jpg"><source type="image/avif" srcset="images/move.avif"><source srcset="images/move-still.jpg"><img src="images/move.avif" alt="Two buttons are moved to new places" width="100%"></picture>

```yaml
type: custom:curio-card
mode: separator
theme: aurora
ends: fade
motion: always
buttons:
  - entity: light.garden
  - name: Good night
    icon: mdi:weather-night
    confirm: true
    tap_action:
      action: perform-action
      perform_action: script.good_night
```

In a meter the buttons stand on the title’s line, so they do not cover what the line shows. With a title in the middle they stand on the line to the left or to the right of it.

When the buttons do not fit on one line, the last ones go under **···**.

A button can also open [a menu](menus.md) with more buttons, such as a page for each room with its temperature and humidity.

You can [copy a button](buttons.md#copy-a-button) from another card. A button can also [show or hide a card](show-and-hide.md), which makes a separator a fine row of tabs.

### A title that follows the card

When the buttons show and hide cards, the line can take the title and icon of the card that is out. Turn on **Follow the card shown** (`title_follow`). When no card is out, the line has its own title again.

Give each button a room with `area`, and the numbers on the line are read in that room.

```yaml
type: custom:curio-card
mode: separator
style: heading
title: Home
title_follow: true
two_lines: true
buttons:
  - name: Kitchen
    icon: mdi:silverware-fork-knife
    area: kitchen
    tap_action: { action: fire-dom-event, curio: { card: Kitchen } }
  - name: Living room
    icon: mdi:sofa
    area: living_room
    tap_action: { action: fire-dom-event, curio: { card: Living room } }
```

With `two_lines` the title always has a line of its own above the buttons. Without it, that only happens where there is no room for both.

## For each person

A separator can look different to each person. Theme and colours belong together: what you leave out is the theme’s own. Every other key you leave out follows the shared one, and `null` empties it.

```yaml
type: custom:curio-card
mode: separator
title: Living room
theme: glass
looks:
  Anna:
    theme: aurora
    title: Anna's corner
  Mikkel:
    theme: pulse
    color: green
    title: null
```

Read more in [For each person](for-each-person.md).

## Headings and lines inside a card

The headings and lines among the entities of a card, and the headings of groups, can be drawn in the same way. Set `section_style` or `group_style` to `quiet` or `clear`. They can have a theme and a motion of their own with `line_theme` and `line_motion`.

```yaml
type: custom:curio-card
title: Lights
group_by: area
group_style: clear
line_theme: aurora
line_motion: active
filter:
  include:
    - conditions:
        - { field: domain, operator: is, value: light }
```

Every key is in [All settings](all-settings.md#separator).
