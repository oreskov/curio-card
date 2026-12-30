<h1 align="center">Curio Card</h1>

<p align="center">One Home Assistant card for the whole house. You choose what to see, the card finds the entities, and it can be different for each person who lives there.</p>

<picture><source media="(prefers-reduced-motion: reduce) and (max-width: 600px) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-light-still.jpg"><source media="(prefers-reduced-motion: reduce) and (max-width: 600px)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-dark-still.jpg"><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark-still.jpg"><source media="(max-width: 600px) and (prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-light.avif"><source media="(max-width: 600px)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-dark.avif"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark.avif"><source media="(max-width: 600px) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-light-still.jpg"><source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-dark-still.jpg"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark.avif" alt="A dashboard made only of Curio Cards, from morning to night. In the evening a menu with the rooms opens, and a lamp is turned on" width="100%"></picture>

Everything above is made with Curio Card: the welcome, the lines with buttons and menus, lights by room, music, heating and messages. You can also put [other cards](#other-cards) inside it.

<!-- ha-marketplace:exclude-start -->

## Get Curio Card

<p align="center"><a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=oreskov&repository=curio-card&category=plugin"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/install-dark.avif" alt="Add Curio Card to Home Assistant" width="560"></picture></a></p>

<p align="center">The button opens your own Home Assistant with Curio Card ready to install. It works with the Marketplace, and with HACS in versions before 2026.11.</p>

<picture><source media="(max-width: 600px) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/steps-phone-light.webp"><source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/steps-phone-dark.webp"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/steps-wide-light.webp"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/steps-wide-dark.webp" alt="1. Press the button, and your own Home Assistant opens and asks to add Curio Card. 2. Connect GitHub with a code the first time, then press the button again. 3. Install and reload, then edit a dashboard, add a card and search for Curio." width="100%"></picture>

> [!IMPORTANT]
> **Coming from version 1?** Version 2 comes as an update to the card you already have, and it looks new. Your rules, entities and buttons stay in your cards. **Copy your dashboard before you update**, in case you want to go back. Open each card once, press **Clean up** and choose a look. [See what changed](https://github.com/oreskov/curio-card/blob/main/docs/from-version-1.md). If you want version 1 back, choose **Install another version** in the menu of Curio Card in the Marketplace.

<details>
<summary>Install without the button</summary>

**Marketplace (Home Assistant 2026.11 or later)**

1. Open **Settings → Marketplace** and choose **Add from link**.
2. Enter `https://github.com/oreskov/curio-card` and choose **Add**. The first time, you are asked to connect GitHub with a code. It only reads public pages.
3. Open **Curio Card**, choose **Install**, and say yes when it offers to reload.

**HACS (before 2026.11)**

1. Open HACS, open the menu (⋮) and choose **Custom repositories**.
2. Enter the same address and choose the type **Dashboard**.
3. Download **Curio Card** and reload the page.

When you later update Home Assistant to 2026.11 or newer, the Marketplace takes over what HACS installed. You do not have to do anything.

</details>

<details>
<summary>Copy the file yourself</summary>

1. Copy `dist/curio-card.js` to `/config/www/`.
2. Open **Settings → Dashboards → ⋮ → Resources** and add `/local/curio-card.js` as a **JavaScript module**.
3. Reload the page. After an update, change the address to `/local/curio-card.js?v=2`, then `?v=3` and so on, so the browser fetches the new file.

</details>

<details>
<summary>The card does not show up</summary>

- In a browser, reload with Ctrl+F5, or Cmd+Shift+R on a Mac.
- In the Android app: **Settings → Companion app → Troubleshooting → Reset frontend cache**.
- In the iPhone app: **Settings → Companion app → Debugging → Clear web view cache**.
- If you keep your dashboard resources in YAML, add the line that the install window shows you.

More in [Troubleshooting](https://github.com/oreskov/curio-card/blob/main/docs/troubleshooting.md).

</details>

<!-- ha-marketplace:exclude-end -->

## The editor

Everything can be set in the editor, in English or Danish. Most choices show what they look like, and the card only stores what you change.

<img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/editor-tall.jpg" alt="The whole editor for a separator: seeing it as each person, style, theme, buttons, places and who sees it" width="100%">

### Recipes and rules

Choose a recipe to get a finished card you can adjust. The rules read like sentences: show all where *the type is lights* and *the state is on*. When a lamp is turned on, it appears on the card by itself.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build.avif" alt="Picking a recipe, a lamp that appears by itself, and a new theme" width="100%"></picture>

### See the card as another person

Tap a name under **See as** to see the card as that person gets it. In the example, the guest does not see the cameras, and Mikkel has his own theme.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as.avif" alt="The same line as Anna, a guest and Mikkel see it" width="100%"></picture>

### Place the buttons

Buttons can stand to the left, in the middle or to the right. Drag a button, or tap it and then the place. The card shows the change right away.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move.avif" alt="Two buttons are moved to new places" width="100%"></picture>

### Show and hide cards

A button can show or hide a card. With **Only one at a time**, cards such as lights, music and climate share the same place, and the line above can take the name of the card that is shown. A card can also belong to another one, such as a player that only comes out in its own room. [How to set it up](https://github.com/oreskov/curio-card/blob/main/docs/show-and-hide.md)

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide.avif" alt="Setting up a card that can be hidden, then switching between three cards" width="100%"></picture>

### Other cards

Home Assistant’s own cards and those you have installed can stand in a Curio frame. The frame itself is invisible. Its cards can stand side by side, be shown and hidden with a button, and be shown only to the people you choose. [How it works](https://github.com/oreskov/curio-card/blob/main/docs/other-cards.md)

<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/other-cards-light.webp"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/other-cards-dark.webp" alt="Curio buttons over Home Assistant’s own weather, shopping list and gauge" width="100%"></picture>

## Messages

**Messages** can stand anywhere on your dashboard, and takes no room as long as there is nothing to say. When the garage has been left open or the washing machine is done, a message appears with a button that solves it. It says when it is solved, and then it goes away. There are ready-made messages for water and smoke, doors, locks, batteries and lamps that don’t answer, and you can write your own. [More about messages](https://github.com/oreskov/curio-card/blob/main/docs/messages.md)

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/messages-dark.avif" alt="The garage door is open and is closed from the message. Then the washing machine is done, and a press says it is emptied" width="100%"></picture>

## Welcome

**Welcome** greets the person who is looking, tells what is going on at home, and draws the sun’s path across the sky. The windows of the house light up when your lamps are on. [More about the welcome](https://github.com/oreskov/curio-card/blob/main/docs/welcome.md)

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark.avif" alt="The welcome in the morning, at noon, in the evening and at night" width="100%"></picture>

### Weather

The sky shows the current weather: rain, snow, fog and thunder. Rain and snow follow the wind, and snow settles on the roof.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/weather-dark.avif" alt="The welcome in spring rain, summer thunder, autumn fog and winter snow" width="100%"></picture>

### Messages in the welcome

The welcome can show messages too, in the sky or beside the greeting. You choose where each one stands and how it looks, and you can give it a button.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark.avif" alt="A window is open, then two, and water under the sink is stopped with one tap" width="100%"></picture>

## Menus

A button can open a menu. In the example, **Rooms** shows every room with its temperature, humidity and the number of lamps that are on. A menu can be a short list or a field for each room, it follows your theme, and each person sees only the buttons that are for them. [How to make one](https://github.com/oreskov/curio-card/blob/main/docs/menus.md)

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark.avif" alt="A button opens a menu with eight rooms, two lamps are turned on, and another button opens a short list" width="100%"></picture>

## Five themes

**Glass**, **Aurora**, **Pulse**, **Instrument** and **Thermal**. Each theme has its own tiles, sliders, titles and separators, and its own way of drawing a meter, such as the one for your power use.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes.avif" alt="The same room in five themes" width="100%"></picture>

## Different for each person

The same card can have different content and a different theme for each person. Here Anna has Aurora and her music, and Mikkel has Thermal and the heating. [How it works](https://github.com/oreskov/curio-card/blob/main/docs/for-each-person.md)

<img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/people.jpg" alt="The same dashboard as Anna and Mikkel see it" width="100%">

## In daily use

- **Quick response.** A lamp lights up on the card as soon as you press it, and an opened slider has numbers you can press.
- **Move through a song.** Tap or drag the line to go to another place in the track. You can let a guest pause the music without letting them skip through it. [Media players](https://github.com/oreskov/curio-card/blob/main/docs/media-players.md)
- **Buttons on narrow cards.** Where there is little room, as on a phone, buttons show only their icons, and the last ones are gathered under **···**. [When there is no room](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md#when-there-is-no-room)
- **Turn everything off.** One tap turns off everything the card shows. A player that cannot be turned off is stopped instead. [Buttons and controls](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md#buttons-by-the-title)
- **Your own names.** Tap an entity the card has found to rename it, or let them all take the name of their room. [Rules](https://github.com/oreskov/curio-card/blob/main/docs/rules.md#settings-for-the-entities-you-find)
- **Another entity, same settings.** Press the entity’s id in the editor and choose another one. Everything you have set for it stays. [Change the entity](https://github.com/oreskov/curio-card/blob/main/docs/getting-started.md#change-the-entity)
- **Copy and paste buttons.** Copy or cut a button and paste it on another card. [Copy a button](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md#copy-a-button)

## Documentation

| Page | What it covers |
|---|---|
| [Getting started](https://github.com/oreskov/curio-card/blob/main/docs/getting-started.md) | Your first card and the editor |
| [Welcome](https://github.com/oreskov/curio-card/blob/main/docs/welcome.md) | Clock, greeting, sky, sentences and messages |
| [Messages](https://github.com/oreskov/curio-card/blob/main/docs/messages.md) | Messages that appear when something needs you |
| [Separators](https://github.com/oreskov/curio-card/blob/main/docs/separators.md) | Lines, headings and meters between cards |
| [Menus](https://github.com/oreskov/curio-card/blob/main/docs/menus.md) | A list or a field for each room, in one button |
| [For each person](https://github.com/oreskov/curio-card/blob/main/docs/for-each-person.md) | Who sees what, and own themes |
| [Rules](https://github.com/oreskov/curio-card/blob/main/docs/rules.md) | Finding entities, colours and groups |
| [Buttons and controls](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md) | Sliders, your own buttons, actions and alarm panels |
| [Media players](https://github.com/oreskov/curio-card/blob/main/docs/media-players.md) | The player, its buttons and grouped speakers |
| [Show and hide cards](https://github.com/oreskov/curio-card/blob/main/docs/show-and-hide.md) | Buttons that show and hide a card, also a card inside another |
| [Other cards](https://github.com/oreskov/curio-card/blob/main/docs/other-cards.md) | Home Assistant’s own cards and installed ones, in one frame |
| [All settings](https://github.com/oreskov/curio-card/blob/main/docs/all-settings.md) | Every key with its default |
| [From version 1](https://github.com/oreskov/curio-card/blob/main/docs/from-version-1.md) | What changed, and what things are called now |
| [Troubleshooting](https://github.com/oreskov/curio-card/blob/main/docs/troubleshooting.md) | When something is not as expected |

## Build it yourself

```bash
npm install
npm test
npm run build      # makes dist/curio-card.js
```

## License

MIT. See [LICENSE](https://github.com/oreskov/curio-card/blob/main/LICENSE).
