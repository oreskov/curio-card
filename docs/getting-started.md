# Getting started

This page takes you through your first card, shows how the editor is put together, and explains a few habits the card has that are good to know.

Not installed yet? See [Get Curio Card](https://github.com/oreskov/curio-card#get-curio-card).

## Your first card

1. Edit your dashboard and choose **Add card**.
2. Search for **Curio** and pick **Curio Card**.
3. Choose a recipe under **What do you want to show?**, for example **Lights that are on**.

That is a complete card. Turn on a lamp and it appears, turn it off and it goes away. Everything else is a choice you can make later, or never.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/build-still.jpg"><source type="image/avif" srcset="images/build.avif"><source srcset="images/build-still.jpg"><img src="images/build.avif" alt="Picking a recipe, a lamp that appears by itself, and a new theme" width="100%"></picture>

The same card in YAML:

```yaml
type: custom:curio-card
filter:
  include:
    - conditions:
        - field: domain
          operator: is
          value: light
        - field: state
          operator: is
          value: "on"
```

## The recipes

| Group | Recipes |
|---|---|
| Things to control | Lights that are on, Lights by room, Media players, Thermostats, Blinds and gates, Vacuums, Scenes |
| Things to watch | Low batteries, Open doors and windows, Needs attention, Who is home, Motion, Not responding, Updates |
| Numbers | Room temperatures, Power and energy, Humidity |
| For the dashboard | [Welcome](welcome.md), [Messages](messages.md), [Separator](separators.md), [Other cards](other-cards.md) |

**Build my own** starts from scratch. A recipe sets what the card shows and keeps the look you have chosen. Changes to entities the new recipe can never show, and your own words in the summary, are removed together with the old content. If it replaced something you wanted to keep, press **Undo** right after.

## The editor

The editor has four steps.

| Step | What you find there |
|---|---|
| **Content** | The recipe, the entities or the [rules](rules.md) that find them, and who sees the card |
| **Look** | Theme, layout, title, icons and text, colours, groups, and the card itself |
| **Taps and buttons** | What a tap does, the sliders and buttons, and [your own buttons](buttons.md) |
| **Advanced** | Sorting, hiding and limits |

At the top, **See as** shows the card the way another person gets it. Read more in [For each person](for-each-person.md).

### Pick entities, or let the card find them

Under **Which entities?** you choose between two ways, and you can use both on the same card.

- **Pick myself**: you choose the entities, their order, and headings and dividers between them
- **Find with rules**: the card finds the entities and keeps the list up to date. See [Rules](rules.md)

The ones you picked yourself come first, and those the rules find come after them.

```yaml
type: custom:curio-card
title: Living room
entities:
  - type: section
    label: Light
  - light.living_room
  - entity: light.floor_lamp
    name: Reading lamp
    icon: mdi:floor-lamp
  - type: divider
  - sensor.living_room_temperature
```

![A card with two lamps under a heading, and a temperature below a line](images/docs-entities.webp)

### Settings for one entity

The slider button beside an entity opens **Own settings**. There it can get its own name, icon, colour, buttons, colour rules and more. With **Copy to other entities** you give the same settings to others in one go.

Entities found by rules can have settings of their own too. The editor lists what the rules find right now, and you tap one to give it another name, icon or colour. **Names on the card** changes all the names at once, for example to the name of the room. See [Settings for the entities you find](rules.md#settings-for-the-entities-you-find).

### Change the entity

The entity’s id stands under its name. Press it, search, and choose another entity. This is handy when you have copied a card and only the player or the lamp should be another one.

- Everything you have set for the entity stays: icon, colour, buttons, rules, place, and a name you have written. Without a name of your own, the card uses the new entity’s name.
- Buttons and other settings on the same card that point at the old entity follow along. The [rules](rules.md) that find entities are not changed.
- Buttons from the entity’s device are changed to the same ones on the new device. Those the new device doesn’t have are removed.
- **Undo** under the entity puts it all back.

## Themes and layouts

There are five themes, **Glass**, **Aurora**, **Pulse**, **Instrument** and **Thermal**, and four layouts.

| Layout | Good for |
|---|---|
| **Tiles** | Things you control. There is room for sliders and buttons |
| **List** | Many things, one line each |
| **Grid** | Numbers, scenes and other things that should be large |
| **Chips** | A short overview that takes little room |

The themes follow Home Assistant between light and dark. **Light or dark** keeps the card in one of them. Thermal is always dark.

## Only what you change is saved

The card stores only what differs from the defaults, so your YAML stays short. If you set something back to its default, the line disappears again.

**Changed from default** at the top of the editor lists what you have changed. You can put one setting back, or all of them.

## Language

The card and the editor follow the language in Home Assistant. Danish is used when Home Assistant is set to Danish, and English for every other language.

## Next

- [Welcome](welcome.md): a card that greets you and tells what is going on
- [Separators](separators.md): lines and headings between your cards
- [Messages](messages.md): messages that appear when something needs you
- [Menus](menus.md): a button that opens a list or a field for each room
- [Other cards](other-cards.md): Home Assistant’s own cards and those you have installed, in one frame
- [Buttons and controls](buttons.md): sliders, your own buttons and what a tap does
- [All settings](all-settings.md): every key with its default
