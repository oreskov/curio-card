# Appearance

The **Appearance** section controls how an item looks: shape and size, colours, icon and name, the information under the name, and the card around the items. Every setting here applies to the whole card. A few of them can be changed for one entity only (see [Entities](entities.md#override-card-settings)).

![Shapes and sizes](images/appearance-shapes.webp)

## Items

| Setting | Choices | What it does |
|---|---|---|
| **Shape** | Rounded, Square, Pill, Custom | The corners of the items. Pill is the default for chips and Rounded for the others |
| **Custom radius** | 0 to 50 px | The corner radius when Shape is Custom |
| **Size** | XS, S, M, L, XL | Scales the items and their text. M is the default |
| **Item background** | Filled, Outline only, Transparent | The background behind each item. List defaults to Transparent and the others to Filled |
| **Long text** | Scroll, Truncate with … | What happens to text that does not fit. Not available in chips, where text does not scroll |

## Colours

**Colours** decides where an item gets its colour from.

| Choice | What happens |
|---|---|
| **State based** | Active items (on, open, playing) are coloured and inactive ones are dimmed. This is the default |
| **Theme** | Every item uses the colour of the theme |
| **Fixed** | Every item uses **Fixed colour**. A single entity can have its own fixed colour as an override |

An active light uses the colour it shines in. Other active entities use the active colour of the theme for their domain, inactive ones the inactive colour of the theme, and unavailable ones the unavailable colour. An entity that is not found uses the warning colour. For colours that depend on a value, such as a battery below 20 %, use [Colour rules](colour-rules.md).

![State based, Theme and Fixed colours](images/appearance-colours.webp)

## Icon and name

| Setting | What it does |
|---|---|
| **Show icon** | Shows the icon on the item |
| **Icon size** | Automatic (follows the size of the item), S, M, L or XL. Only when the icon is shown |
| **Show name** | Shows the name on the item |
| **Hide the device name** | Removes the device's name from the start of the name. "Asus XT8 External IP" becomes "External IP". Only shown when the name is shown |

**Hide the device name** only removes the device's name when it stands first in the name, and only when something is left. A name that is the same as the device's is kept whole, and a name you have written yourself is not changed. It can be turned on for one entity, so it fits when only some of your entities carry the device name twice.

You can give a single entity its own name and icon under [Entities](entities.md#name-and-icon).

## Secondary information

The line under the name. The choices are grouped by type, and only the types in the card are listed (turn on **Show all types** to see the rest). You can choose several, and they are shown on one line separated by **·**. They always appear in the order of the table below, whatever order you pick them in. Each item only shows the ones it has. The default is State, except for chips, which show none.

| Choice | Shows |
|---|---|
| **State** | The state, in your language |
| **Brightness**, **Kelvin** | Light brightness, and colour temperature in Kelvin |
| **Cover: position**, **Cover: tilt** | How open a cover is, and its tilt |
| **Fan: speed** | The speed of a fan |
| **Climate: current → target**, **Climate: what it is doing now** | Temperatures, and heating, cooling, idle and so on |
| **Vacuum: suction power** | The suction power setting |
| **Battery** | The battery level, from the entity's `battery_level` attribute, or from the entity itself when it is a battery sensor |
| **Media player: artist and title**, **Media player: volume** | What is playing, and the volume |
| **Device's sensor: signal, power, energy, temperature, humidity** | A sensor that belongs to the same device as the entity |
| **Last changed** | How long ago the state changed, for example "5 minutes ago" |
| **Attribute** | An attribute of your choice. Fill in **Attribute name** |

Choose **None** for no secondary line.

**Big value** (tiles and grid) shows the first piece of secondary information large and in the colour of the item, for example `18 %` instead of a small line of text. The card splits a number from its unit (`18` large and `%` small and faint) only when the text is a number followed by a real unit, such as `%`, `°C` or `kWh`. Other text, for example an IP address like `192.168.50.143`, a time or a date, is shown whole in the large size. To place it in the middle of the item, use [Text alignment](layouts.md#text-alignment). It can be turned on or off for a single entity under **Customise per entity**, so one item can differ from the rest of the card.

![Big value on tiles](images/appearance-big-value.webp)

## Media players

Four settings for media players. They are off by default. Each can also be turned on for one player under **Customise per entity → Add override…**, and other entities ignore them.

| Setting | What it does |
|---|---|
| **Cover art instead of icon** | Shows the cover picture where the icon sits, at the size of the icon. If the player has no picture, or it cannot be loaded, the icon is shown. Needs **Show icon** |
| **Track title as main text** | The title of the track is shown instead of the player's name, with the artist on the line under it. A player that is off, or has no title, shows its name. **Big value** does not apply to the item while this is on |
| **Cover as background** | A faint, blurred copy of the cover behind the item: *Off*, *Low*, *Medium* or *High* |
| **Emphasise play/pause** (under **Buttons**) | The Play/pause button is larger and filled with the item's colour while the player is playing. The button has to be chosen under **Buttons → Controls** |

![Media players with cover art, title, a larger play/pause button and a blurred background](images/appearance-media-player.webp)

```yaml
type: custom:curio-card
layout: list
icon_size: l
show_switch: false
media_cover: true
media_title_as_name: true
media_play_emphasis: true
media_cover_bg: medium
secondary_info: []
controls:
  - media_prev
  - media_play_pause
  - media_next
  - media_mute
entities:
  - media_player.living_room
```

Some details:

- The picture is taken from the player's `entity_picture_local` first, which Home Assistant serves itself, and then from `entity_picture`. A direct `http://` address, for example to a Music Assistant server, is blocked by the browser when you open Home Assistant over https, and then the icon is shown. See [Troubleshooting](troubleshooting.md#media-players)
- The cover has the size of the icon, so use **Icon size** to make it larger. It is round like the icon, and has square corners with the *Square* shape
- With **Track title as main text** the artist always stands first on the secondary line. Choose *None* under **Secondary information** to show only the artist, or add other information after it. *Media player: artist and title* then shows only the artist, so the title is not shown twice
- A colour rule that rotates the icon (*Rotation (icon only)*) does not rotate the cover
- **Cover as background** only adds an image behind the item. The border, the colour and the size of the item stay as they are

## The card around the items

| Setting | What it does |
|---|---|
| **No card style** | Removes the card background, border and shadow, so the items float on the dashboard |
| **Card opacity** | 0 to 100 %. 100 is as the theme, 0 is fully transparent. The items are not affected |
| **Hide border** | Removes the border of the card, whatever the theme uses |
| **Hide shadow** | Removes the shadow, if the theme has one |
| **Card corners** | Theme, Square or Custom |
| **Card corner radius** | 0 to 50 px. Only with Custom |

When **No card style** is on, the other card settings are hidden, because there is no card left to change.

![Card with and without card style](images/appearance-card.webp)

## Switch

**Show switch** adds an on/off switch to entities that can be switched. It is available in List and Tiles and is on by default in List. A single entity can turn it on or off for itself.

## In YAML

```yaml
type: custom:curio-card
shape: pill
size: s
color_mode: theme
secondary_info:
  - state
  - last_changed
card_opacity: 40
hide_shadow: true
```
