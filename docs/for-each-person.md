# For each person

One card can suit everybody in the house. Each person can have a theme and a title of their own, and you choose who sees each group, entity and button.

![The same dashboard as Anna and Mikkel see it](images/people.jpg)

You do not have to do anything. A card is the same for everyone until you say otherwise.

## See as

At the top of the editor is **See as**. Tap a name, and the preview shows what that person gets.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/see-as-still.jpg"><source type="image/avif" srcset="images/see-as.avif"><source srcset="images/see-as-still.jpg"><img src="images/see-as.avif" alt="The same line as Anna, a guest and Mikkel see it" width="100%"></picture>

An administrator can choose among all users. Others see themselves and those who are set up as persons in Home Assistant.

## Who sees it?

You find **Who sees it?** on each thing you can limit: everyone, only some, or everyone except some. In YAML it is `for` or `not_for`, with a list of names or user ids. Names and ids can be mixed. The editor writes the id, so it still fits if somebody changes their name.

Open an entity, one of your own buttons, a menu or a message, and the choice is right at the top. For the whole card it is at the bottom of **Content**.

| Where | What it limits |
|---|---|
| The card | The whole card, also a welcome or a separator |
| An entity | Only that one |
| A heading | The heading and everything under it, down to the next heading |
| A group | The group and everything in it |
| A customisation (`customize`) | The entities it matches |
| A button or a control | Only that button |
| A block or a message in the welcome | Only that block or message |

When several of them are about the same entity, all of them must say yes.

```yaml
type: custom:curio-card
title: Home
group_by: area
filter:
  include:
    - conditions:
        - { field: domain, operator: in, value: "light, media_player" }
group_look:
  area:
    office: { not_for: [Mikkel] }
button_look:
  media:
    media_next: { not_for: [Guest] }
```

What a person does not see is not counted in the summary, and **Turn all off** does not turn it off for them.

A card that is not for somebody takes no room on their screen. While the dashboard is being edited it is shown dimmed. If you also use Home Assistant’s own **Visibility**, both have to fit.

## Give a wall tablet its own user

The card knows people by their Home Assistant user, not by their device. Two devices with the same user see the same, apart from what a [welcome](welcome.md#phone-tablet-and-computer) shows on a phone, a tablet or a computer.

So make a user for the tablet on the wall, for example *Hallway Tablet*, and sign in with it there. Then you can choose it under **See as** and **Who sees it?**, and the tablet can have its own messages, buttons, theme and cards.

## A look of their own

`looks` gives a person their own version of the shared settings.

```yaml
type: custom:curio-card
title: Home
theme: glass
looks:
  Anna:
    theme: aurora
    title: Anna's home
  Mikkel:
    theme: thermal
entities:
  - light.living_room
  - media_player.living_room
```

| Card | What can be a person’s own |
|---|---|
| Ordinary card | `theme`, `scheme`, `color_mode`, `color`, `title` |
| Separator | Everything except the list of buttons, which is shared. Each button has its own **Who sees it?** |
| Messages | `theme`, `scheme` and `color`. Each message has its own **Who sees it?** |
| Welcome | `theme`, `scheme` and `color`. Greeting, sentence and people can have [other content](welcome.md#for-each-person) for one person |

Theme and colours belong together: what you leave out is the theme’s own, not the shared one. A title you leave out is the shared one, and `title: null` means no title.

## Single buttons in a group

Previous, play and next on a player are one control, but you can choose for each of them. In the editor you tap the control under **Who sees the controls?** or under **Buttons on the card**, and choose under **The buttons one by one**. It is the same choice in both places. The choice for the whole control goes first: who doesn’t get the control gets none of its buttons. The editor tells you when it is the control or one entity’s own choice that decides.

In YAML the keys are:

| Type | Keys |
|---|---|
| Player | `media_prev`, `media_play`, `media_next`, `media_seek` for moving in time, and `media_group` for the button that groups speakers |
| Cover | `cover_open`, `cover_stop`, `cover_close` |
| Fan | `fan_swing`, `fan_direction` |
| Vacuum | `vacuum_start`, `vacuum_dock`, `vacuum_locate`, `vacuum_map` |
| Timer | `timer_play`, `timer_stop`, `timer_add` |
| Climate | `climate_modes:hvac`, `climate_modes:preset`, `climate_modes:fanm` |

`media_seek` is dragging the timeline and jumping 10 seconds. Without it, moving in time follows previous and next. Here a guest can pause and change songs, but not move in the song:

```yaml
type: custom:curio-card
entities:
  - media_player.living_room
button_look:
  media:
    media_seek: { not_for: [Guest] }
```

## This is not a lock

It makes the card calm to look at. Whoever may use Home Assistant can still find the entity elsewhere in it, and what is hidden can be read in the dashboard’s configuration.
