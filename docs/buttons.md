# Buttons and controls

Every type of entity gets the controls it can use by itself. You can take some away, move them, add your own, and decide what a tap does.

## The automatic controls

| Type | Controls |
|---|---|
| Lights | Brightness, colour temperature and colour |
| Covers and valves | Up, stop and down, position, tilt |
| Fans | Speed, swing and direction |
| Climate | Target, or a heating and a cooling target, mode, preset and fan. Quick presses on − and + are sent as one change |
| Water heaters | Target |
| Humidifiers and dehumidifiers | Target humidity and mode |
| Timers | See [below](#timers) |
| Updates | See [below](#updates) |
| Dates and times | The date and the time, one day or five minutes at a time, or typed in |
| Vacuums and lawn mowers | Start, dock and find, suction, cleaning by room |
| Locks | Lock and unlock. A locked lock asks for a second press |
| Choices and numbers | The list of choices, or a slider |
| Players | See [Media players](media-players.md) |
| Alarm panels | See [below](#alarm-panels) |

Only what the device can do is shown. `show_controls: false` takes all of them away, and `controls` names the ones you want.

```yaml
type: custom:curio-card
entities:
  - entity: light.living_room
    controls: [brightness]
  - cover.living_room
```

`controls` only limits the types it names. A card with `controls: [brightness]` shows only brightness on lights, while covers keep all of theirs. The ids are in [All settings](all-settings.md#buttons-and-controls).

**Sliders** open when you tap their button, so you do not hit them while scrolling. `sliders: always` keeps them open.

A slider you open has round numbers under it, such as 25, 50 and 75 % or 3000 and 4000 K. Tap a number to set exactly that value. Colour sliders have none, and neither do sliders that are always open.

They look like the card’s theme. **Slider style** under **Taps and buttons** borrows the bar of another theme, or gives you a simple filled one:

```yaml
type: custom:curio-card
theme: glass
slider_style: bar
entities:
  - light.kitchen
```

![The same light with the slider of each theme, and the simple bar](images/docs-sliders.webp)

## Your own buttons

`buttons` on the card gives every item the same buttons. An entity can have its own `buttons` instead, or `hide_buttons: true`.

```yaml
type: custom:curio-card
entities:
  - entity: media_player.living_room
    buttons:
      - icon: mdi:radio
        name: Morning radio
        color: accent
        tap_action:
          action: perform-action
          perform_action: script.play_channel
          data:
            player: current
            channel: morning
      - entity: input_select.sound_mode
        show_if:
          - conditions:
              - { field: state, operator: is_not, value: "off" }
```

- An action without a target is sent to the item’s own entity, when the action accepts a target.
- `current` in the data becomes the item’s own entity, so the same button works on every item.
- A button with an `entity` that has choices unfolds them right in the card.
- `show_if` shows the button only while a rule matches. See [Conditions](rules.md#conditions).

### Copy a button

Press the clipboard on a button in the editor, and choose **Paste here** where you want it: on this card, on another one, by the title, on a [separator](separators.md), in [Welcome](welcome.md) or on a message. The arrow on a row puts it in right under that one. The scissors move the button instead of copying it. It keeps who can see it. If something cannot come along, the editor says so before you paste.

### When there is no room

On a phone or in a narrow column the buttons fit themselves in. First they show only their icons. If that is not enough, the ones you placed to the left and right stay in their corners, the ones in the middle get the line below, and the last of them go under **···**. Holding, pressing twice and confirming work the same in there. Play, pause and the like are never put away.

Choose **When there is no room** yourself if you would rather have icons only or a new line.

## Buttons by the title

`title_buttons` puts buttons on the title’s line. `type: all_off` turns off everything the card shows that is on. A player that can’t be turned off is stopped, or paused if it can’t stop either. What can’t be turned off in any way is left as it is.

```yaml
type: custom:curio-card
title: Lights
title_buttons:
  - type: all_off
  - icon: mdi:movie-open
    name: Movie
    tap_action:
      action: perform-action
      perform_action: scene.turn_on
      target: { entity_id: scene.movie_night }
filter:
  include:
    - conditions:
        - { field: domain, operator: is, value: light }
```

![Turn all off and a button of your own by the title](images/docs-title-buttons.webp)

**Turn all off** asks for a second press. You can turn that off with `confirm: false`.

## Move, rename and hide

Under **Buttons on the card** in the editor you see every button as it stands. Each line has a left, a middle and a right lane. Drag a button to another lane, or tap it to move it, rename it, give it an icon, choose what it shows, when it is shown, or hide it. You choose whether it goes for this entity only or for all of its type. When you change it for all, it also goes for the buttons that come from each device. The editor tells you when an entity has a choice of its own, and you can let it follow the rest.

In YAML it is `button_layout` and `button_look` for a type, and `button_rows` and `button_look` on one entity:

```yaml
type: custom:curio-card
entities:
  - vacuum.robot
button_layout:
  vacuum:
    - left: [vacuum_buttons]
      right: [vacuum_fan]
button_look:
  vacuum:
    vacuum_fan: { name: Suction }
    vacuum_locate: { hidden: true }
```

With **Show only if** a button is only there while a rule matches. The rules are the same as on your own buttons, and in YAML the key is `show_if`. The rule is about the entity the button belongs to, unless you name another one. When the button goes, the others close up.

## Buttons from the same device

Many devices bring more than one entity. These settings show the others as buttons on the item.

| In the editor | Key | What it shows |
|---|---|---|
| **The device’s own buttons and choices** | `device_controls: true` | Buttons and choices of the same device, at most four |
| **The device’s numbers** | `device_numbers` on an entity | Numbers you choose, such as bass or a delay, with their value |
| **The device’s switches** | `device_switches` on an entity | Switches you choose, such as night sound or a child lock. They are lit while on |

```yaml
type: custom:curio-card
entities:
  - entity: media_player.living_room
    device_controls: true
    device_numbers: [number.living_room_bass]
    device_switches: [switch.living_room_night_sound]
```

They can be moved, renamed and hidden like the other buttons.

## What a tap does

Left empty, a tap does what fits the type: lights, switches and fans turn on and off, players and timers start and pause, scenes run, buttons are pressed, choices unfold, and everything else opens its details. Hold opens the details, and a double tap does nothing until you choose something. Set a gesture to *Nothing* (`action: none`) and it does nothing. When all of them are, the card no longer looks or feels like something to press, while its buttons and sliders still work.

The keys are `tap_action`, `hold_action` and `double_tap_action`, and the same three for the icon alone: `icon_tap_action`, `icon_hold_action` and `icon_double_tap_action`. An icon without an action does what the item does. All of them work on the card and on one entity.

They use Home Assistant’s own format:

```yaml
type: custom:curio-card
entities:
  - entity: light.living_room
    hold_action:
      action: navigate
      navigation_path: /lovelace/living-room
```

A button can also [show or hide another card](show-and-hide.md).

## Timers

A timer counts down on the card. It has start and pause, stop, and one minute more while it runs. **Other time** starts it with another time than its own, and a timer without a time of its own asks first.

- **A tap on the item** starts or pauses it, also in the grid and in chips. Hold opens the details.
- **Stop is not done.** Home Assistant only tells automations that a timer is done when it has run out, not when it is stopped.

```yaml
type: custom:curio-card
entities:
  - entity: timer.laundry
    controls: [timer_buttons]
```

## Updates

An update shows the version you have and the new one, and how far it is while it installs. An update that does not tell how far it is gets a moving line.

- **Install** asks for a second press within three seconds.
- **Back up first** is on where the update can make a backup. A press turns it off.
- **Skip** passes over this version. You can undo it.
- Only administrators can install and skip in Home Assistant, so nobody else gets the buttons.
- In a list there is only Install, and in the grid and in chips only the state.

## Alarm panels

An alarm gets a button for each mode it supports, and one wide **Disarm** button while it is on. In a list there is one button. In the grid and in chips a tap opens the same panel.

![An alarm panel with Home, Away and Night](images/docs-alarm.webp)

- **With a code** a keypad opens. If a default code is set on the entity in Home Assistant, the card does not ask.
- **Without a code** you press twice within three seconds.
- **The code is never stored**, neither in the card nor in YAML. It is shown as dots and forgotten when the panel closes, or after 30 seconds without a press.
- **The countdown** needs an alarm that tells how long the delay is, for example Alarmo. Other alarms get a moving line without a number.
- **Open doors and windows** that stop the alarm from arming are named, when the alarm reports them.

```yaml
type: custom:curio-card
entities:
  - entity: alarm_control_panel.home
    controls: [alarm_home, alarm_away]
```

Disarm cannot be hidden, so the alarm can always be turned off on the card.
