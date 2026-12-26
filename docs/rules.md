# Rules

Rules find entities for you, colour them, and sort them into groups. In the editor they read like sentences, for example: show all where *the type is light* and *the state is on*. Tap a word to change it.

## Finding entities

Choose **Find with rules** under **Which entities?**. The card finds the entities and keeps the list up to date while it is on the screen.

| In the editor | Key | What it does |
|---|---|---|
| **Show all where** | `filter.include` | Finds entities |
| **Except** | `filter.exclude` | Takes some of them out again |
| **Show only if** | `filter.only_if` | Limits everything on the card, also the entities you picked yourself. It never adds any |

Conditions in the same rule are joined with **and**. Rules in the same list are joined with **or**.

```yaml
type: custom:curio-card
title: Low batteries
layout: list
sort_by: state
filter:
  include:
    - conditions:
        - { field: device_class, operator: is, value: battery }
        - { field: state, operator: lt, value: "30" }
  exclude:
    - conditions:
        - { field: name, operator: contains, value: phone }
```

The card shows at most 100 of the entities it finds, to keep Home Assistant light. It tells you when there are more, and `filter_show_all: true` shows them all.

## Conditions

A condition has a `field`, an `operator` and a `value`.

| Field | What it looks at |
|---|---|
| `domain` | The type: `light`, `sensor`, `media_player` |
| `entity_id` | The id |
| `name` | The name in Home Assistant |
| `state` | The state: `on`, `playing`, `21.5` |
| `attribute` | An attribute. Its name goes in `attribute:` |
| `device_class` | `battery`, `window`, `temperature` and so on |
| `area`, `floor`, `label`, `device` | By name or id. An entity without an area of its own has the area of its device |

| Operator | In the editor |
|---|---|
| `is`, `is_not` | is, is not |
| `in`, `not_in` | is one of, is none of. Several values with commas between them |
| `contains`, `not_contains` | contains, does not contain |
| `starts_with` | starts with |
| `lt`, `lte` | is below, is at most |
| `gt`, `gte` | is above, is at least |

Good to know:

- Upper and lower case are the same.
- `*` stands for anything in `is`, `is_not`, `in` and `not_in`, for example `sensor.*_battery`.
- The state is the raw one: `on`, not *Turned on*. The editor can show both.
- Put `"on"` and `"off"` in quotes in YAML. Without them YAML reads them as true and false.
- An unfinished condition is skipped.
- **Copy the conditions** under a list takes all of them along to another list, on this card or another one. Where there are conditions already, they are put in with *or*.

### Only once it has lasted a while

`for` makes a condition true only when it has held that long. You can write `"00:10:00"`, `10 min`, `1 h 30 min`, a number of seconds or `{ minutes: 10 }`.

```yaml
type: custom:curio-card
title: Forgotten?
layout: chips
hide_when_empty: true
filter:
  include:
    - conditions:
        - { field: device_class, operator: in, value: "door, window" }
        - { field: state, operator: is, value: "on", for: "00:10:00" }
```

The time counts from the last change, and it starts over if Home Assistant restarts, as in Home Assistant’s own automations.

### Conditions about other entities

With `entity` the condition is measured on other entities than the one it is about. `match` says how many of them must fit: `any` (the default), `all` or `none`.

This shows a list of radio channels only while something is playing:

```yaml
type: custom:curio-card
entities:
  - input_select.radio_channel
filter:
  only_if:
    - conditions:
        - entity: media_player.*
          match: any
          field: state
          operator: in
          value: playing, paused, buffering
```

### Show only if, for one entity

An entity you picked yourself can have its own `only_if`. It is used instead of the card’s, and an empty list means that the entity is always shown.

```yaml
type: custom:curio-card
entities:
  - entity: vacuum.robot
    only_if: []
  - entity: sensor.robot_error
filter:
  only_if:
    - conditions:
        - { field: state, operator: not_in, value: "none, ok" }
```

## Colours

A colour rule changes the colour of an item, makes it move, or both. The first rule that matches decides.

```yaml
type: custom:curio-card
title: Batteries
layout: list
filter:
  include:
    - conditions:
        - { field: device_class, operator: is, value: battery }
color_rules:
  - conditions: [{ field: state, operator: lt, value: "15" }]
    color: red
    animation: pulse
  - conditions: [{ field: state, operator: lt, value: "30" }]
    color: orange
```

![Batteries with the low ones in red and orange](images/docs-batteries.webp)

| Key | Values |
|---|---|
| `color` | A colour name such as `red`, `accent` for the theme’s colour, or any CSS colour |
| `animation` | `pulse`, `blink`, `glow`, `spin` |
| `speed` | `slow`, `normal`, `fast` |
| `affects` | `all`, `icon`, or `indicator` for only the [status indicator](all-settings.md#icon-text-and-value) |

An entity can have its own `color_rules`. They are checked before the card’s. If the device is set to reduce motion, nothing moves.

## Groups

`group_by` splits the card into groups with a heading: `area`, `floor`, `device`, `domain` (the type), `device_class`, `state`, or groups of your own.

```yaml
type: custom:curio-card
title: Lights
group_by: area
group_order:
  area: [kitchen, living_room]
group_look:
  area:
    guest_bath: { name: Guests, icon: mdi:shower }
    garage: { hidden: true }
filter:
  include:
    - conditions:
        - { field: domain, operator: is, value: light }
```

With `group_look` a group gets another name or icon on this card only, or is hidden. Nothing in Home Assistant is renamed. The entities in a hidden group are not counted, and **Turn all off** does not touch them.

### Your own groups

An entity goes in the first group whose conditions all match, so put the narrow groups first.

```yaml
type: custom:curio-card
title: Needs attention
group_by: custom
group_rules:
  - name: Low battery
    color: red
    conditions:
      - { field: device_class, operator: is, value: battery }
      - { field: state, operator: lt, value: "15" }
  - name: Open
    color: orange
    conditions:
      - { field: device_class, operator: in, value: "door, window" }
      - { field: state, operator: is, value: "on" }
group_rest_show: false
filter:
  include:
    - conditions:
        - { field: device_class, operator: in, value: "battery, door, window" }
```

![Two groups of your own, low battery and open](images/docs-groups.webp)

`group_rest_show: false` leaves out what fits no group. Otherwise the rest gets a heading of its own, which you can name with `group_rest_label`.

## Settings for the entities you find

Under the rules, the editor lists what they find right now. Tap an entity to give just that one another name, icon or colour. **More settings** has the rest. **Names on the card** below the list changes all the names at once, for example to **Room's name**, also for entities that are found later.

**Customise several at once** gives the same settings to more than one. First choose who it is for, then what to change. **Pattern and conditions** has the same choices as the rules.

In YAML it is all in `customize`. Entries are used in order, so the last one wins, and the settings of an entity in `entities` win over them all.

```yaml
type: custom:curio-card
filter:
  include:
    - conditions:
        - { field: domain, operator: in, value: "media_player, sensor" }
customize:
  - entity: media_player.*_cast
    show_controls: false
    secondary_info: [area]
  - conditions:
      - { field: device_class, operator: is, value: battery }
    icon: mdi:battery-heart
```

It can hold every key with *yes* or *only* under **Entity** in [All settings](all-settings.md).
