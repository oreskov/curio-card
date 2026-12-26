# Menus

One button can hold a whole menu: every room in the house, the scenes for the evening, or the things only you need. It takes no more room than the button itself, and it opens in the same theme as the card.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="images/menu-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="images/menu-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="images/menu-light.avif"><source type="image/avif" srcset="images/menu-dark.avif"><source media="(prefers-color-scheme: light)" srcset="images/menu-light-still.jpg"><source srcset="images/menu-dark-still.jpg"><img src="images/menu-dark.avif" alt="A button opens a menu with eight rooms, two lamps are turned on, and another button opens a short list" width="100%"></picture>

Menus belong on the buttons of a [separator](separators.md#buttons-on-the-line) and of the [welcome](welcome.md#blocks).

## Your first menu

1. Open the separator or the welcome in the editor and go to its buttons.
2. Press **Button with a menu**, and give it a name and an icon.
3. Add buttons to it, just as you do on the card. The editor shows the menu while you build it.

A button you already have can become one too: choose **Opens a menu** under **When you tap**.

```yaml
type: custom:curio-card
mode: separator
theme: aurora
buttons:
  - name: Evening
    icon: mdi:sofa
    menu:
      - entity: scene.movie_night
        icon: mdi:movie-open
      - entity: scene.dinner
        icon: mdi:silverware
      - type: divider
      - name: Good night
        icon: mdi:weather-night
        tap_action:
          action: perform-action
          perform_action: script.good_night
```

## A page for each room

Each button in a menu can show up to two readings, such as the temperature and the humidity of the room. Here a tap goes to the page of the room, and the icon lights up when the lamps in there are on.

```yaml
type: custom:curio-card
mode: separator
theme: glass
buttons:
  - name: Rooms
    icon: mdi:floor-plan
    menu_layout: fields
    menu:
      - type: section
        label: Downstairs
      - name: Lounge
        icon: mdi:sofa
        entity: light.lounge
        values: [sensor.lounge_temperature, sensor.lounge_humidity]
        tap_action: { action: navigate, navigation_path: /home/lounge }
      - name: Kitchen
        icon: mdi:silverware-fork-knife
        entity: light.kitchen
        values: [sensor.kitchen_temperature, sensor.kitchen_humidity]
        tap_action: { action: navigate, navigation_path: /home/kitchen }
      - type: section
        label: Upstairs
      - name: Bedroom
        icon: mdi:bed
        entity: light.bedroom
        values: [sensor.bedroom_temperature, sensor.bedroom_humidity]
        tap_action: { action: navigate, navigation_path: /home/bedroom }
```

Leave out `tap_action`, and a tap turns the lamps on and off instead. The line at the bottom of a button shows how bright they are, or how loud a player plays.

A button that [shows or hides a card](show-and-hide.md) says **Shown** or **Hidden**. If the button already shows a state or a reading, a small light alone tells you the card is out. Choose **Hidden** under **The state** on the button, and it says nothing.

## A list or fields

With up to five buttons the menu is a **list**. From six, each button gets a **field** of its own, so you can see them all at once. You can also choose for yourself under **Layout of the menu**.

A **heading** gathers the buttons below it, and a heading without a text is a thin line. If nobody can see the buttons under a heading, the heading is not there either.

## In your theme

The menu is drawn by the theme, and so is the light in it.

![The same menu in Glass, Pulse, Instrument and Thermal](images/docs-menus.webp)

| Setting | What you choose |
|---|---|
| **The light in the menu** | How strong it is, or off |
| **When is the light there?** | It plays when the menu opens and then rests, or it goes on all the time |
| **Corners of the menu** | From completely straight to very round |
| **Lines on the rows** | Whether the buttons show how much is on |
| **Lights up when something in the menu is on** | So you can see it on the button without opening the menu |

## Who sees what

Every button in a menu can be for some people only. Under **See as**, the editor shows the menu the way that person gets it. If a person sees none of the buttons in the menu, the menu button is gone too.

```yaml
type: custom:curio-card
mode: separator
buttons:
  - name: House
    icon: mdi:home
    menu:
      - entity: light.garden
      - entity: lock.front_door
        not_for: [Guest]
      - name: Cameras
        icon: mdi:cctv
        for: [Anna, Mikkel]
        tap_action: { action: navigate, navigation_path: /home/cameras }
```

Read more in [For each person](for-each-person.md).

## Opening and closing

The menu opens under its button, and over it when there is too little room below. On a phone you can scroll inside a long menu.

It stays open while you turn things on and off, and closes when you go to a page or open something. Under **The menu closes** you can have it close after every tap, or only when you close it yourself.

On a keyboard you can use the arrow keys, or type the first letters of a name. Esc closes the menu.

Every key is in [All settings](all-settings.md#a-button-that-opens-a-menu).
