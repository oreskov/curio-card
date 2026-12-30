# All settings

Every key you can write in YAML, with its default. You never need this page to use the card, since all of it is in the editor too.

- [The card](#the-card)
- [Welcome](#welcome)
- [Messages](#messages)
- [Separator](#separator)

`mode: welcome`, `mode: messages`, `mode: separator` and `mode: cards` make the card one of the other kinds. The last one has its keys in [Other cards](other-cards.md#the-keys). Without `mode` it is the ordinary card.

## The card

**Entity** tells whether the key also works on one entity in `entities` and on an entry in `customize`. *Only* means that it works there and not on the card.

### Theme and layout

| Key | Default | Entity | Description |
|---|---|---|---|
| `theme` | `glass` |  | `glass`, `aurora`, `pulse`, `instrument` or `thermal` |
| `scheme` | `auto` |  | `auto` follows Home Assistant’s light or dark theme, `dark` and `light` keep the card in one of them. Thermal is always dark |
| `layout` | `tiles` |  | `tiles`, `list`, `grid` or `chips` |
| `density` | `normal` |  | `compact`, `normal` or `airy` |
| `size` | `m` |  | `s`, `m` or `l`: the size of icons, text and numbers |
| `columns` | auto |  | Number of columns in tiles and grid |
| `item_width` | auto |  | The smallest width of an item in px, in tiles and grid when `columns` is not set |
| `wide_items` | `true` in tiles |  | Wider, roomier tiles and cells. In tiles the width also grows to fit all buttons on one row |
| `wide` | `false` | only | One entity takes two columns in tiles and grid |
| `align` | `stretch` |  | Where the items sit when they do not fill the width: `stretch`, `start`, `center` or `end` |
| `text_align` | `auto` | yes | Where the text sits in each item: `auto`, `left`, `center` or `right` |

### Title

| Key | Default | Entity | Description |
|---|---|---|---|
| `title` |  |  | The title of the card |
| `title_size` | `m` |  | `s`, `m` or `l` |
| `title_align` | `left` |  | `left`, `center` or `right` |
| `title_style` | `theme` |  | The look of the title: `theme`, or borrowed from `glass`, `aurora`, `pulse`, `instrument` or `thermal` |
| `title_color` | theme |  | A colour name such as `red` or `accent`, or any CSS colour |
| `title_accent` | `true` |  | The dot, star or bar in front of the title |
| `title_decoration` | `plain` |  | `line` draws a line under the title, `fill` a soft background behind it |
| `title_animation` | `none` |  | `pulse`, `blink` or `glow` |
| `title_animate_when` | `always` |  | `attention` moves the title only while something needs attention: a low battery, something open, a leak, an alarm, an error, or an item that a colour rule animates |
| `title_speed` | `normal` |  | `slow`, `normal` or `fast` |
| `show_summary` | `true` |  | The small bubble by the title, for example *3 of 8 on* |
| `summary_color` | theme |  | The colour of the summary: a name such as `red` or `accent`, or any CSS colour. It still turns red while something needs attention |
| `summary_text` | |  | Your own words in the summary. `{count}` is how many are on or active, `{total}` how many the card shows, for example `"{count} lights are on"` |
| `summary_text_one` | |  | The same when just one is on, for example `"{count} light is on"`. Left out, `summary_text` is used |
| `summary_size` | `auto` |  | `auto` follows the title’s size, and gets a little smaller where that keeps it on the title’s line. Or `s`, `m`, `l` or `xl` |
| `summary_tap` | `none` |  | `all_off`: a tap on the summary turns off what is on, after a second tap. A player without a power button is stopped or paused instead |
| `title_buttons` |  |  | Buttons on the title’s line, see [below](#a-button-in-title_buttons) |
| `title_buttons_pos` | `after` |  | `after` or `before` the summary, for the buttons without a `place` of their own |

### Entities and rules

| Key | Default | Entity | Description |
|---|---|---|---|
| `entities` |  |  | The entities you pick yourself: an id, or an object with `entity` and settings of its own. `{ type: section, label }` is a heading and `{ type: divider }` a line |
| `filter` |  |  | `include`, `exclude` and `only_if`, each a list of rules. See [Rules](rules.md) |
| `filter_show_all` | `false` |  | The card shows at most 100 of the entities it finds. `true` shows them all |
| `customize` |  |  | Settings for every entity that matches. See [Rules](rules.md#settings-for-the-entities-you-find) |
| `color_rules` |  | yes | A list of `{ conditions, color, animation, speed, affects }`. See [Colours](rules.md#colours) |
| `only_if` |  | only | On one entity: its own rules, instead of `filter.only_if` |
| `sort_by` | `name` for found entities |  | `name`, `state`, `last_changed` or `entity_id`. Leave it out to keep the order of the ones you picked |
| `sort_dir` | `asc` |  | `asc` or `desc` |
| `only_active` | `false` |  | Only what is on, open or needs attention |
| `hide_unavailable` | `false` |  | Leaves out entities that are unavailable |
| `hide_when_empty` | `false` |  | Hides the card when nothing matches |
| `empty_text` |  |  | The text when nothing matches. It is dressed like the title, a size smaller |
| `max_items` |  |  | The largest number of entities. The list is sorted first, so with `sort_by: state` and `sort_dir: desc` you get the highest |

### Groups

| Key | Default | Entity | Description |
|---|---|---|---|
| `group_by` | `none` |  | `area`, `floor`, `device`, `domain`, `device_class`, `state` or `custom` |
| `group_order` |  |  | Your order, per grouping: `group_order: { domain: [media_player, vacuum] }`. Areas, floors and devices go by id. Those not named come after by name, and *Other* last |
| `group_look` |  |  | Another name or icon, or `hidden: true`, per grouping and group: `group_look: { area: { kitchen: { name: Cooking } } }`. `~` is *Other*. Not for `custom` groups |
| `group_rules` |  |  | With `custom`: a list of `{ name, color, conditions }` |
| `group_rest_label` | Other |  | With `custom`: the name of the group with the rest |
| `group_rest_show` | `true` |  | With `custom`: `false` leaves out what fits no group |
| `group_count` | `true` |  | The number by each heading |
| `group_collapsible` | `true` |  | A tap on a heading folds the group |
| `group_closed` | `false` |  | The groups start folded |
| `group_size` | `m` |  | `s`, `m`, `l` or `xl` |
| `group_color` | text |  | One colour for the headings |
| `group_style` | `line` |  | `plain`, `line`, `fill`, or `quiet` and `clear` to draw them like a separator |
| `group_align` | `left` |  | `left`, `center` or `right` |
| `section_style` | `plain` |  | The headings and lines among `entities`: `plain`, or `quiet` and `clear` to draw them like a separator |
| `line_theme` | `theme` |  | Another theme for headings and lines drawn like a separator |
| `line_motion` | `none` |  | Their motion: `event` when something below changes, `active` while something below is on, or `always` |
| `line_motion_speed` | 100 |  | 25 to 250 % of the theme’s own pace |
| `line_motion_strength` | 100 |  | 20 to 100 % |

### Icon, text and value

| Key | Default | Entity | Description |
|---|---|---|---|
| `show_icon` | `true` | yes | The icon |
| `show_name` | `true` | yes | The name |
| `show_state` | `true` | yes | The line under the name. In chips: the value and the line beside the name |
| `show_value` | `true` | yes | The main value, such as 22.5° or On. `false` hides it and keeps the line, so a thermostat with `secondary_info: [climate_temps]` says only 22.5 → 21 °C. An entity that can’t be reached, and an alarm with news, still say so |
| `name` |  | only | On one entity: a name of its own |
| `icon` |  | only | On one entity: an icon of its own |
| `name_mode` | `full` | yes | `entity` takes the device’s name off the start, `device` shows only the device’s name, and `area` shows the name of the room. An entity without a room keeps its full name. A name you write yourself is kept |
| `secondary_info` | fits the type | yes | What the line under the name shows, in your order, see [below](#the-line-under-the-name). `none` for nothing |
| `secondary_attribute` |  | yes | The attribute shown by `attribute` |
| `secondary_entity` |  | yes | The entity shown by `entity` |
| `secondary_color` | theme | yes | The colour of that line: `item` for the item’s own colour, a name such as `red` or `accent`, or any CSS colour. An alarm with something to say keeps its own |
| `value_style` | `auto` | yes | How much the main value stands out. `auto` shows numbers large and words under the name, `hero` makes the value bigger and coloured, `quiet` keeps it on the line under the name |
| `value_color` | `auto` | yes | With `hero`: `auto`, `item`, `title`, `neutral` or any colour |
| `long_text` | `scroll` |  | Text that does not fit glides slowly back and forth. `truncate` lets it move under or wrap, and ends it in … if it is still too long |
| `icon_position` | `left` |  | List and chips: `left` or `right`. Tiles: `left`, `top` or `right`. Grid: `top_left`, `top_center` or `top_right` |
| `icon_size` | `auto` |  | `s`, `m`, `l` or `xl` |
| `icon_style` | `theme` |  | Instrument shows lamps, or real icons: `engrave`, `display` or `key` |
| `show_graph` | `true` | yes | Graphs behind numbers, in tiles and grid |
| `graph_hours` | 24 |  | The period of the graphs |
| `value_scale` | `true` | yes | Instrument: the scale and needle under a number, in tiles and grid. It gives way to a slider that is always open and shows the same number |
| `level_bar` | `true` | yes | The level bar of batteries |
| `indicator` | `none` | yes | A status marker: `dot`, `badge`, `ring`, `stripe` or `bubble` |
| `indicator_position` | `top_right` | yes | `top_left`, `top_right`, `bottom_left` or `bottom_right`, for dot, badge and bubble |
| `bubble_text` | `false` | yes | The bubble shows the state instead of a dot, in tiles and grid |
| `stripe_shape` | `auto` | yes | `curved` follows the corners, `straight` is a plain bar. `auto` is straight in lists |
| `stripe_gap` | 8 | yes | Space in px between the stripe and the text, in lists |
| `image_height` | `auto` | yes | Pictures and maps: `auto` (as tall as the picture, at most 460 px), `s`, `m` or `l` (120, 200 or 320 px) |
| `image_fit` | `fit` | yes | With a set height: `fit` shows the whole picture, `fill` fills the box and crops the edges |

### Colours and surfaces

| Key | Default | Entity | Description |
|---|---|---|---|
| `color_mode` | `entity` |  | `entity` (each entity’s own colour), `theme`, or `fixed` together with `color` |
| `color` |  | yes | The colour with `fixed`, or the colour of one entity |
| `card_background` | `theme` |  | `none` takes away background, border and shadow |
| `card_opacity` | 100 |  | Strength of the background, 0 to 100 |
| `card_radius` | theme |  | Corners of the card in px, 0 to 40. The items follow, up to 18 px, unless `item_radius` is set |
| `item_radius` | theme |  | Corners of tiles, cells and chips in px, 0 to 40 |
| `hide_border` | `false` |  | No border around the card |
| `hide_shadow` | `false` |  | No shadow under the card |
| `item_fill` | `true` |  | The theme’s surface behind each item |
| `item_border` | `true` |  | The thin border around each item |
| `item_glow` | `true` |  | The theme’s mark on a tile that is on: the glow in Glass and Aurora, the bar in Pulse |

### Buttons and controls

See [Buttons and controls](buttons.md) for what they do.

| Key | Default | Entity | Description |
|---|---|---|---|
| `show_controls` | `true` | yes | The automatic controls |
| `controls` | all | yes | Which of them are shown, see [below](#the-ids-of-the-controls) |
| `show_toggle` | `true` | yes | The on/off switch in the corner of tiles and at the end of rows |
| `sliders` | `tap` | yes | `tap` opens a slider when you tap its button, `always` keeps the sliders open |
| `slider_autoclose` | 8 |  | Seconds before an open slider closes by itself. 0 keeps it open |
| `slider_style` | `theme` |  | How the sliders look: `theme` is the card’s own theme, `glass`, `aurora`, `pulse`, `instrument` or `thermal` borrows another theme’s bar, and `bar` is a simple filled one |
| `select_style` | `pills` | yes | How choices open: `pills` unfold in the card, `menu` opens a list by the button, `auto` uses a menu from seven choices |
| `buttons` |  | yes | Your own buttons, see [below](#a-button-in-buttons) |
| `hide_buttons` | `false` | only | On one entity: no own buttons and none of the card’s |
| `button_names` | `auto` |  | `auto` shows names in tiles, `always` or `never` |
| `buttons_fit` | `smart` |  | When the buttons do not fit: `smart` shows only icons if that is enough. Otherwise buttons with places of their own keep them on two lines, with the rest under **···**, and other buttons wrap. `icons`, or `wrap` |
| `button_size` | `auto` |  | `s`, `m`, `l` or `xl` |
| `buttons_color` | `auto` | yes | The built-in buttons and your own without a colour: `auto`, `neutral`, `accent` or any colour |
| `buttons_align` | `auto` | yes | Tiles and grid: `auto` follows `text_align`, or `left`, `center`, `right`. `inline` puts them on the name’s row in tiles |
| `button_layout` |  |  | Where the buttons stand, per type: lines with the lanes `left`, `center` and `right`, each a list of button ids |
| `button_rows` |  | only | The same lines for one entity. Wins over `button_layout` |
| `button_look` |  | yes | Per type and button: `name`, `icon`, `show` (`both`, `icon` or `text`), `hidden`, `show_if` (rules, the button is shown while one of them matches), `for` and `not_for`. On one entity it is per button only |
| `buttons_order` |  | yes | The older way to order one line of buttons. `button_layout` takes its place the first time you move a button in the editor |
| `device_controls` | `false` | yes | Buttons and choices of the same device, at most four. On Music Assistant players also Autoplay and Crossfade |
| `device_numbers` |  | only | On one entity: numbers of the same device, as a list of entity ids |
| `device_switches` |  | only | On one entity: switches of the same device, as a list of entity ids. They are lit while on |
| `media_compact` | `false` | yes | Players: a small cover and every button on one line |
| `media_cover` | `calm` in tiles, `none` in list and grid | yes | Players: the colours of the cover behind the player: `none`, `calm` or `strong` |
| `media_time` | `auto` | yes | Players: `auto`, `show` or `hide` the time |
| `media_skip` | `auto` | yes | Films and series, on players that can jump in time: `auto`, `seconds`, `tracks` or `both`. See [Films, series and TV](media-players.md#films-series-and-tv) |

### Taps

All of them use Home Assistant’s own format. See [What a tap does](buttons.md#what-a-tap-does).

| Key | Default | Entity | Description |
|---|---|---|---|
| `tap_action` | fits the type | yes | A tap |
| `hold_action` | opens the details | yes | A long press |
| `double_tap_action` | nothing | yes | Two taps |
| `icon_tap_action` | as the item | yes | A tap on the icon |
| `icon_hold_action` | as the item | yes | A long press on the icon |
| `icon_double_tap_action` | as the item | yes | Two taps on the icon |

### People and visibility

| Key | Default | Entity | Description |
|---|---|---|---|
| `for` | everyone | yes | Only these see it, by name or user id |
| `not_for` |  | yes | Everyone but these see it |
| `looks` |  |  | What a person has of their own: `theme`, `scheme`, `color_mode`, `color` and `title`. See [For each person](for-each-person.md) |
| `reveal` |  |  | Lets a button show and hide the card: `name`, `within`, `start`, `turns` and `remember`. See [Show and hide cards](show-and-hide.md) |

#### The line under the name

`secondary_info` takes these, in the order you want: `state`, `area`, `last_changed`, `battery`, `brightness`, `kelvin`, `color`, `cover_position`, `cover_tilt`, `fan_speed`, `climate_temps`, `climate_action`, `vacuum_fan`, `media_title`, `media_volume`, `attribute` (with `secondary_attribute`), `entity` (with `secondary_entity`), and from the same device `dev_status`, `dev_signal`, `dev_power`, `dev_energy`, `dev_temperature` and `dev_humidity`.

Everything you choose is shown, also when the item already shows the same value beside it. Only the line the card makes by itself leaves out repeats. A light shines either in a shade of white or in a colour: with both `kelvin` and `color`, the line shows the one that fits right now.

#### The ids of the controls

| Type | Ids |
|---|---|
| Lights | `brightness`, `kelvin`, `color` |
| Covers | `cover_buttons`, `cover_position`, `cover_tilt` |
| Fans | `fan_speed`, `fan_buttons` |
| Players | `media_buttons`, `media_progress`, `media_volume`, `media_source` |
| Climate | `climate_target`, `climate_modes` |
| Vacuums | `vacuum_buttons`, `vacuum_fan`, `vacuum_rooms` |
| Alarms | `alarm_home`, `alarm_away`, `alarm_night`, `alarm_vacation`, `alarm_bypass` |
| Humidifiers | `humidity_target`, `humidity_modes` |
| Timers | `timer_buttons`, `timer_time` |
| Updates | `update_install`, `update_backup`, `update_skip` |
| Dates and times | `date_day`, `date_time` |
| Others | `lock`, `select`, `number_slider` |

In `button_layout`, `button_rows` and `button_look` you can also use `btn:0`, `btn:1` and so on for your own buttons, and `dev:` keys for the buttons of the device. `dev:switch:queue_autoplay` is that button on every device of the type, and `dev:` followed by an entity id is that button alone, which wins. The types are `light`, `toggle`, `cover`, `media`, `climate`, `number`, `lock`, `alarm`, `vacuum`, `fan`, `select`, `humidifier`, `timer`, `update` and `date`.

#### A button in `buttons`

| Key | Description |
|---|---|
| `name`, `icon`, `color` | How it looks |
| `entity` | An entity with choices. A tap unfolds them in the card |
| `tap_action`, `hold_action`, `double_tap_action` | What it does. `current` in the data is the item’s own entity |
| `show_if` | Rules. The button is shown while one of them matches |
| `for`, `not_for` | Who sees it |

#### A button in `title_buttons`

It takes the keys above, and these:

| Key | Default | Description |
|---|---|---|
| `type` | | `all_off` turns off the lights, switches, fans and players in the card that are on |
| `show` | `auto` | `auto`, `both`, `icon` or `text` |
| `when` | `always` | `on` shows it only while something in the card is on. This is the default for `all_off` |
| `confirm` | `false` | A second press within three seconds is needed. `true` is the default for `all_off` |
| `place` | | `left` (by the title), `before` or `after` the summary |

### Theme variables

`--curio-accent`, `--curio-accent2`, `--curio-radius`, `--curio-font` and `--curio-led` (Instrument) can be set from a Home Assistant theme.

## Welcome

See [Welcome](welcome.md) for how the parts work together.

| Key | Default | Description |
|---|---|---|
| `mode` | | `welcome` |
| `theme` | `glass` | As on the card |
| `scheme` | `auto` | As on the card |
| `size` | `normal` | `normal` or `compact` |
| `blocks` | see [Blocks](welcome.md#blocks) | The blocks, in order. Each is a name, or an object with `type` |
| `sky` | `day` | `day` follows the sun, `calm` has only day and night, `dawn`, `noon`, `dusk` and `night` never change, and `none` is the theme’s own background |
| `sky_motion` | `normal` | `normal`, `slow` or `none`: clouds, rain, snow, lightning and northern lights |
| `sky_weather` | `true` | The weather in the sky |
| `stars` | `true` | Stars at night |
| `house` | `true` | The house on the horizon |
| `weather` | the first one | The weather entity |
| `temperature` | from the weather | Your own thermometer outside |
| `lights` | all | The lights that count in the sentence and in the windows. Ids or patterns with `*` |
| `color` | the theme’s | The accent: the sun’s line, the weather’s icon and the digits of Instrument |
| `text_align` | `left` | `left`, `center` or `right` |
| `density` | `normal` | `compact`, `normal` or `airy` |
| `stacked` | `false` | Everything below each other, also where there is room side by side |
| `card_background`, `card_opacity`, `card_radius`, `hide_border`, `hide_shadow` | | As on the card |
| `screens` | | What is different on `phone`, `tablet` or `desktop`: `size`, `sky`, `sky_motion`, `sky_weather`, `stars`, `color`, `text_align`, `density`, `stacked`, and the look of the card |
| `sun_texts`, `pass_texts` | the card’s own | Your own words for `dawn`, `rising`, `noon`, `setting`, `dusk` and `midnight`: for the journey and the sentence, and for when the sun passes |
| `looks` | | What a person has of their own: `theme`, `scheme` and `color` |
| `for`, `not_for`, `reveal` | | As on the card |

### Every block

| Key | Default | Description |
|---|---|---|
| `type` | | `clock`, `greeting`, `sentence`, `alert`, `weather`, `people`, `buttons` or `sun` |
| `for`, `not_for` | everyone | Who sees it |
| `own` | | Other content for one person, by user id or name: `name`, `text`, `texts`, `people` and `topics` |
| `screens` | all | A list of `phone`, `tablet` and `desktop` |
| `size` | `m` | `s`, `m`, `l` or `xl` |
| `color` | | The colour of its text |
| `tap_action` | | What a tap does |

### Each kind of block

| Block | Key | Default | Description |
|---|---|---|---|
| `clock` | `time_format` | as in Home Assistant | `12` or `24` |
| | `seconds` | `false` | |
| | `weight` | the theme’s | `thin`, `normal` or `bold` |
| | `date` | `true` | |
| | `date_format` | `long` | `long`, `short`, `week` or `year` |
| | `inset` | at the edge | `middle` or `text`: where the clock stands beside the text |
| | `scale` | `true` | Instrument: the scale under the time |
| `greeting` | `name` | `user` | `user`, `home` for those who are home, or `text` |
| | `text`, `texts` | | Your own words, and for each part of the day: `morning`, `day`, `evening`, `night`. `{greeting}` and `{name}` can be used |
| | `people` | every person | Who counts as home |
| `sentence` | `topics` | weather, lights | See [below](#a-topic-in-the-sentence) |
| | `lines` | `false` | Each thing on a line of its own |
| `alert` | `alerts` | | See [below](#a-message) |
| | `spot`, `style` | `text`, `card` | Place and look for the messages that have none of their own |
| | `show_all` | `false` | All at once instead of one at a time |
| | `dismiss` | `true` | A message can be put aside with the cross |
| `weather` | `entity` | the card’s | Another weather entity |
| | `note` | `tomorrow` | `tomorrow`, `now`, `days` or `none` |
| | `wind`, `humidity` | `false` | |
| `people` | `people` | every person | Persons or other entities. As an object: `entity`, `person`, `name`, `picture` and `icon` |
| | `look` | `full` | `faces` shows only the pictures |
| | `only_home` | `false` | |
| | `where` | `true` | Where they are |
| `buttons` | `buttons` | | See [below](#a-button-on-a-separator-or-in-the-welcome) |
| | `place` | `ground` | `ground`, `text` or `side` |
| | `look` | `pill` | `pill`, `tile` or `icon` |
| | `align` | like the text | `left`, `center` or `right` |
| | `fill` | `false` | Buttons of equal width |
| | `state` | `false` | Shows the state |
| `sun` | `times` | `true` | Sunrise, sunset and how long there is to go |
| | `trees` | follows `house` | |
| | `journey` | `false` | A press takes the card through the next day and night |
| | `dots`, `play`, `events` | `true` | On the journey: dots on the line, travelling by itself, and small surprises |
| | `pace` | `normal` | `slow`, `normal` or `fast` |
| | `pass` | | `under` or `greeting`: says it when the sun passes a moment |
| | `pass_time` | 1 | For how many minutes |

### A topic in the sentence

| Key | For | Description |
|---|---|---|
| `type` | | `weather`, `rooms`, `lights`, `open`, `price`, `calendar`, `sun`, `story` or `text` |
| `place` | all | `clock`, `text`, `sun` or `ground`: a place of its own, outside the sentence |
| `look` | with `place` | `text`, `pill` (default), `tile` or `number` |
| `size`, `color`, `icon` | with `place` | How it looks. `icon: none` for no icon |
| `label` | with `place`, not with `look: text` | The name by the number. Without it the card uses the entity's own name, or a few words that fit the topic |
| `only_if` | all | Rules. It is told while one of them matches |
| `entity` | `price`, `calendar`, `story`, `text` | Where it comes from |
| `area` | `lights`, `open` | Only in this area |
| `entities` | `open`, `rooms` | Count only these |
| `tell` | `rooms` | `mean` (default), `each`, or `odd` for only those colder than `low` or warmer than `high` |
| `heating` | `rooms` | `false` says nothing about rooms that are heating |
| `without`, `also` | `rooms` | Thermometers taken out of the house, or counted although the card would leave them out |
| `low`, `high` | `price`, `rooms` | The limits. Without them the price is compared with today’s average: 15 % above is expensive for today, and 15 % below is cheap |
| `show` | `price` | `now` (default), `best`, `rest`, `max`, `min`, `tomorrow`, `tomorrow_max` or `tomorrow_min` |
| `amount` | `price` | `false` leaves the number out |
| `as_is` | `price` | `true` when the sensor’s own number is the price you chose in `show` |
| `moments` | `sun` | Only these: `dawn`, `rising`, `noon`, `setting`, `dusk`, `midnight` |
| `text` | `text` | Your own sentence |
| `tells` | `story` | A list of `{ when, text }`. `quiet: true` says nothing in that situation |
| `within` | `story` | For a moment in time: told when there are at most this many hours left. 24 is the default, and 0 always tells |

### A message

| Key | Default | Description |
|---|---|---|
| `rules` | | When it is shown |
| `text` | written by the card | `{name}`, `{state}` and `{time}` can be used |
| `sub` | how long it has lasted | The small line. Your own words, or `false` for none |
| `icon`, `color` | | How it looks |
| `level` | normal | `calm` or `urgent` |
| `place` | the block’s `spot` | `text`, `top`, `clock`, `sun` or `ground` |
| `look` | the block’s `style` | `card`, `fill`, `pill` or `line` |
| `join` | `false` | Several that match become one message. `{names}` and `{count}` can be used |
| `buttons` | | Buttons on the message |
| `tap_action` | opens the entity | What a press does |
| `for`, `not_for` | everyone | Who sees it |

## Messages

See [Messages](messages.md) for how it works.

| Key | Default | Description |
|---|---|---|
| `mode` | | `messages` |
| `messages` | | The messages. Each is the name of a [ready-made one](messages.md#the-ready-made-ones), or an object as below |
| `theme` | `glass` | As on the card |
| `scheme` | `auto` | As on the card |
| `look` | `card` | `card`, `bare` (without a card) or `small` |
| `when_ok` | no room | `say` keeps a quiet line when all is well |
| `ok_text` | written by the card | The words on that line |
| `color` | the theme’s | The accent |
| `card_opacity`, `card_radius`, `hide_border`, `hide_shadow` | | As on the card |
| `looks` | | What a person has of their own: `theme`, `scheme` and `color` |
| `for`, `not_for`, `reveal` | | As on the card |

### One message

| Key | Default | Description |
|---|---|---|
| `kind` | `own` | `lamp`, `open`, `garage`, `lock`, `battery`, `danger`, `machine`, `gone` or `own`. What you leave out below comes from the ready-made one |
| `rules` | by kind | When it is shown |
| `machine` | | For `machine`: the sensor that tells when it is done |
| `tone` | by kind | `info`, `good`, `warn` or `urgent` |
| `text` | written by the card | `{name}`, `{state}` and `{time}` can be used, and `{names}` and `{count}` when several are gathered |
| `sub` | how long it has lasted | The small line. Your own words, or `false` for none |
| `icon` | by kind | The icon |
| `solved` | written by the card | What it says when it is solved. `{name}` and `{state}` can be used. `false` for nothing |
| `wait` | `00:00:30` | How long it must have been so before it is shown, on top of any time in the rules. `00:01:00` for `lamp`, and `0` for `urgent` |
| `join` | by kind | Several that match become one message |
| `buttons` | by kind | [Buttons](#a-button-on-a-separator-or-in-the-welcome) on the message. An empty list takes the ready-made one away |
| `done_button` | by kind | The words on a button that says it is taken care of. `false` for none |
| `dismiss` | `true` | `false` takes the cross away |
| `tap_action` | opens the entity | What a press does |
| `for`, `not_for` | everyone | Who sees it |

## Separator

See [Separators](separators.md) for what they look like.

| Key | Default | Description |
|---|---|---|
| `mode` | | `separator` |
| `theme` | `glass` | As on the card |
| `scheme` | `auto` | As on the card |
| `style` | from what is filled in | `line`, `heading` or `meter` |
| `title`, `subtitle`, `icon` | | For `heading` and `meter` |
| `title_follow` | `false` | Takes the title and icon of the card its buttons show. See [A title that follows the card](separators.md#a-title-that-follows-the-card) |
| `title_size` | by theme | Size of the title in px |
| `align` | `left` | `left`, `center` or `right`: the title, or a line that does not fill the width |
| `long_text` | `scroll` | `truncate` ends a long title in … instead |
| `look` | `clear` | `quiet` or `clear`: where thickness and glow start from |
| `thickness` | by theme and `look` | 1 to 8 px |
| `length` | 100 | 20 to 100 % of the width |
| `ends` | `round` | `round`, `straight`, `fade` or `marks` |
| `glow` | 70, or 0 with `quiet` | 0 to 100 % |
| `color`, `color_end` | the theme’s | One colour, or two that blend |
| `space_top`, `space_bottom` | 6 | Space above and below in px |
| `tap_action` | none | What a tap does |
| `for`, `not_for`, `reveal` | | As on the card |
| `looks` | | What a person has of their own. Everything here except `buttons`, `for`, `not_for` and `reveal` |

### Meter

| Key | Default | Description |
|---|---|---|
| `source` | `number` | `number`, or `sun` for the sun’s way across the day |
| `level_entity` | | The number the line shows. Without it the line is full |
| `level_min`, `level_max` | 0, 100 | Where the line is empty and full. A `number` uses its own range |
| `values` | | Up to three: an entity id, `{ entity, icon }`, `{ count: light, area }` or `{ count: open, area }` |

### Motion

| Key | Default | Description |
|---|---|---|
| `motion` | `none` | `none`, `event`, `always` or `number` |
| `motion_entity` | | What `event` waits for, or the number that `number` follows. In a meter `number` can use `level_entity` |
| `motion_to` | any change | `event`: the state it has to change to |
| `motion_max` | 100 | `number`: where the pace is highest |
| `motion_speed` | 100 | 25 to 250 % of the theme’s own pace |
| `motion_strength` | 100 | 20 to 100 % |

### Buttons on the line

| Key | Default | Description |
|---|---|---|
| `buttons` | | See below |
| `buttons_place` | `center` | `left`, `center`, `right` or `spread`. Not in a meter |
| `buttons_look` | `both` | `both`, `icon` or `name`. Without room for the names the icons are shown, and then the last buttons go under **···** |
| `buttons_state` | `false` | The state after the name |
| `two_lines` | `false` | The title always has a line of its own above the buttons |
| `buttons_spill` | `true` | A button that is on colours the line around it |

### A button on a separator or in the welcome

| Key | Default | Description |
|---|---|---|
| `entity` | | Gives the button its name, icon and state, and a tap that fits it |
| `name`, `icon`, `color` | the entity’s | How it looks |
| `tap_action`, `hold_action`, `double_tap_action` | fits the entity | What it does. Hold opens the details of the entity |
| `confirm` | `false` | A second press within three seconds is needed |
| `show_if` | | Rules. The button is shown while one of them matches |
| `show`, `state` | like the others | `both`, `icon` or `text`, and `true` or `false`, for this button alone |
| `place` | like the others | `left`, `center` or `right`, for this button alone |
| `area` | | The room it stands for, when the line follows the card it shows |
| `menu` | | A list of buttons. The button then opens them as a menu. See below |
| `for`, `not_for` | everyone | Who sees it |

### A button that opens a menu

On a separator and in the welcome’s buttons. [Menus](menus.md) shows what you can do with them. These go beside `menu`:

| Key | Default | Description |
|---|---|---|
| `menu_layout` | by itself | `list` puts the buttons below each other, `fields` gives each its own field. By itself it is a list up to five buttons and fields from six |
| `menu_glow` | `60` | 0 to 100. How strong the theme’s light in the menu is, 0 is off |
| `menu_glow_when` | `open` | `open` plays the light when the menu opens, then it rests. `always` keeps it going |
| `menu_radius` | the theme’s | 0 to 40. How round the menu’s corners are, 0 is straight |
| `menu_lines` | `true` | `false` hides the level lines on the rows |
| `menu_lit` | `true` | `false` keeps the button from lighting up when something in the menu is on |
| `menu_close` | when it fits | `always` closes after every press, `never` only when you close it |

The buttons in the menu take the same keys as other buttons, except `menu`, `show` and `place`. These are only for them:

| Key | Default | Description |
|---|---|---|
| `values` | | Up to two entities whose readings are shown on the row. Two of the same kind, such as two thermostats, stand side by side |
| `state` | by itself | `false` hides the state, also **Shown** and **Hidden** on a button that shows a card. `true` keeps it beside the readings |
| `type: section` | | A heading, with its text in `label`. Without a text it is a thin line |

