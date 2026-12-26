<h1 align="center">Curio Card</h1>

<p align="center">One Home Assistant card for everything in the house. You say what you want to see, it finds the entities by itself, and it fits each person who lives there.</p>

<picture><source media="(prefers-reduced-motion: reduce) and (max-width: 600px) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-light-still.jpg"><source media="(prefers-reduced-motion: reduce) and (max-width: 600px)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-dark-still.jpg"><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark-still.jpg"><source media="(max-width: 600px) and (prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-light.avif"><source media="(max-width: 600px)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-dark.avif"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark.avif"><source media="(max-width: 600px) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-light-still.jpg"><source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-phone-dark-still.jpg"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/home-wide-dark.avif" alt="A dashboard made only of Curio Cards, from morning to night. In the evening a menu with the rooms opens, and a lamp is turned on" width="100%"></picture>

Every part above is Curio Card. It can be a welcome, a line with buttons and menus, lights by room, music, heating, or the things you want to keep an eye on. No other cards are needed.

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

## An editor you will enjoy

Everything is set here, in English or Danish. You see each choice before you make it, and the card only stores what you change.

<img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/editor-tall.jpg" alt="The whole editor for a separator: seeing it as each person, style, theme, buttons, places and who sees it" width="100%">

### Start with a recipe

Pick a recipe and the card is there. The rules read like sentences: show all where *the type is lights* and *the state is on*. Turn on a lamp and it appears by itself.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/build.avif" alt="Picking a recipe, a lamp that appears by itself, and a new theme" width="100%"></picture>

### See it as anyone

Tap a name under **See as**, and the card shows what that person gets. The guest does not see the cameras, and Mikkel has a theme of his own.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/see-as.avif" alt="The same line as Anna, a guest and Mikkel see it" width="100%"></picture>

### Put the buttons where you want them

Left, middle or right. Drag a button, or tap it and then the place, and see it land on the card at once.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/move.avif" alt="Two buttons are moved to new places" width="100%"></picture>

### One place, many cards

Let a button show or hide a card. Turn on **Only one at a time**, and lights, music and climate share the same spot. [How to set it up](https://github.com/oreskov/curio-card/blob/main/docs/show-and-hide.md)

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/show-hide.avif" alt="Setting up a card that can be hidden, then switching between three cards" width="100%"></picture>

## A home that says hello

Pick **Welcome** and the card greets whoever is looking, tells what is going on at home, and draws the sun’s way across the sky. The windows light up when your lamps do. [More about the welcome](https://github.com/oreskov/curio-card/blob/main/docs/welcome.md)

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/day-dark.avif" alt="The welcome in the morning, at noon, in the evening and at night" width="100%"></picture>

### It tells you what matters

A window left open, a battery running low, water where it should not be. The message comes when it happens and goes away by itself. Choose where it stands and how it looks, and give it a button, so the problem is one tap from being solved.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/message-dark.avif" alt="A window is open, then two, and water under the sink is stopped with one tap" width="100%"></picture>

## A whole menu in one button

Tap **Rooms**, and there they all are, with the temperature, the humidity and the lamps that are on. A menu can be a short list or a field for each room, and it is drawn in your theme. Each person sees only the buttons that are for them. [How to make one](https://github.com/oreskov/curio-card/blob/main/docs/menus.md)

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-light.avif"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark.avif"><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-light-still.jpg"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/menu-dark.avif" alt="A button opens a menu with eight rooms, two lamps are turned on, and another button opens a short list" width="100%"></picture>

## Five themes

**Glass**, **Aurora**, **Pulse**, **Instrument** and **Thermal**. Each one shapes everything: tiles, sliders, titles and the separators between your cards. Even the line that shows how much power you use is drawn in a way of its own.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes-still.jpg"><source type="image/avif" srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes.avif"><source srcset="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes-still.jpg"><img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/themes.avif" alt="The same room in five themes" width="100%"></picture>

## One card, everyone’s own

Anna likes Aurora and wants her music. Mikkel runs Thermal and keeps an eye on the heating. It is the same setup, and each of them sees their own. [How it works](https://github.com/oreskov/curio-card/blob/main/docs/for-each-person.md)

<img src="https://raw.githubusercontent.com/oreskov/curio-card/main/docs/images/people.jpg" alt="The same dashboard as Anna and Mikkel see it" width="100%">

## Made for every day

- **Drag through a song.** Tap or drag the line to jump to another place in the track. You can let a guest pause the music without letting them skip through it. [Media players](https://github.com/oreskov/curio-card/blob/main/docs/media-players.md)
- **Room for every button.** Where it gets narrow, as on a phone, the names give way to icons, and the last buttons gather under **···**. [When there is no room](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md#when-there-is-no-room)
- **Turn everything off.** One tap turns off everything the card shows. A player that cannot be turned off is stopped instead. [Buttons and controls](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md#buttons-by-the-title)
- **Your own names.** Tap an entity the card has found and call it what you like, or let them all take the name of their room. [Rules](https://github.com/oreskov/curio-card/blob/main/docs/rules.md#settings-for-the-entities-you-find)
- **Make a button once.** Copy it, or cut it, and paste it on another card. [Copy a button](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md#copy-a-button)

## Documentation

| Page | What it covers |
|---|---|
| [Getting started](https://github.com/oreskov/curio-card/blob/main/docs/getting-started.md) | Your first card and the editor |
| [Welcome](https://github.com/oreskov/curio-card/blob/main/docs/welcome.md) | Clock, greeting, sky, sentences and messages |
| [Separators](https://github.com/oreskov/curio-card/blob/main/docs/separators.md) | Lines, headings and meters between cards |
| [Menus](https://github.com/oreskov/curio-card/blob/main/docs/menus.md) | A list or a field for each room, in one button |
| [For each person](https://github.com/oreskov/curio-card/blob/main/docs/for-each-person.md) | Who sees what, and own themes |
| [Rules](https://github.com/oreskov/curio-card/blob/main/docs/rules.md) | Finding entities, colours and groups |
| [Buttons and controls](https://github.com/oreskov/curio-card/blob/main/docs/buttons.md) | Sliders, your own buttons, actions and alarm panels |
| [Media players](https://github.com/oreskov/curio-card/blob/main/docs/media-players.md) | The player, its buttons and grouped speakers |
| [Show and hide cards](https://github.com/oreskov/curio-card/blob/main/docs/show-and-hide.md) | Buttons that bring a card out and put it away |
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
