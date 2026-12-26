# From version 1

Version 2 has the same name and the same type, `custom:curio-card`, so your cards are still there after the update. Your rules, filters, entities and buttons stay where they are, and you do not have to move anything by hand. What changes is the look: version 2 is drawn in a new way, and the button **Clean up** translates your old settings to the new ones.

If you want version 1 back, choose **Install another version** in the menu of Curio Card in the Marketplace. Cards you have not saved in version 2 look as they did before. For the others, put back the copy of your dashboard, because version 1 does not know the new names.

## What to do

Take a copy of your dashboard first, for example by copying its text from the raw configuration editor. Then update and reload the page. After that it is the same short visit for each card:

1. **Open the card in the editor.** If it holds settings from version 1 that need a hand, a box at the top says how many.
2. **Press Show what.** You see what each old setting becomes, and the few that version 2 does not have.
3. **Press Clean up.** If you change your mind, press **Undo** right after, and the card is back exactly as it was.
4. **Choose a theme and a look** under **Look**, and save.

<p align="center"><img src="images/docs-clean-up.webp" alt="The Clean up box at the top of the editor, with a list of what each old setting becomes" width="600"></p>

If there is no box, the card has nothing to clean up. Clean up leaves your filters and the conditions in your rules alone. The look can change a little, because corners, spacing and colours you chose in version 1 start to work again. The box says so when that is the case.

Sometimes the editor asks instead, because it cannot know what you meant. An empty list, `controls: []`, meant no buttons in version 1 and means every button in version 2, so you choose **No buttons** or **All buttons**. It also asks about a colour rule that only colours an indicator the card does not show.

One thing Clean up cannot see: a card without a `controls` line showed no buttons in version 1, and in version 2 it shows them all. If you do not want them, turn them off under **Taps and buttons**.

Would you rather start fresh? Then add a new card and pick a recipe. That is a choice, not something you have to do.

## What stays as it was

These work as they did, in the same card: `entities` with headings and dividers, `filter` with all its rules, `color_rules`, `group_by`, `group_rules`, `only_if`, `only_active`, `hide_unavailable`, `hide_when_empty`, `max_items`, your own `buttons`, `device_controls`, `indicator` and the tap actions. What else has a new name is listed under [New names](#new-names).

## What behaves differently

| In version 1 | In version 2 |
|---|---|
| No controls until you chose them | Every entity gets the controls it can use. `show_controls: false` takes them away |
| `controls: []` meant none | An empty list means all. The editor asks what you want |
| A tap turned things on and off | A tap does what fits the type. Players play and pause, scenes run, and a sensor opens its details |
| A tap on the icon opened the details | The icon does what the item does, until you give it an action with `icon_tap_action` |
| `sort_by` sorted only what the filter found | `sort_by` sorts the entities you picked as well. Leave it out to keep your own order |
| Colours, shapes and sizes were set one by one | The theme takes care of them, and you adjust what you want |

## New names

You do not have to remember these. **Clean up** changes them for you, and the list is here for those who write YAML.

| Version 1 | Version 2 |
|---|---|
| `card_plain: true` | `card_background: none` |
| `card_corners: square` | `card_radius: 0` |
| `background: outlined` | `item_fill: false` |
| `background: transparent` | `item_fill: false` and `item_border: false` |
| `shape`, `radius` | `item_radius`: 4 for square, 40 for pill, or your own number |
| `gap` | `density`: a small gap becomes `compact`, a large one `airy` |
| `size: xs` or `xl` | `size: s` or `l` |
| `title_size: xl` | `title_size: l` |
| `title_style: line` or `fill` | `title_decoration` |
| `color_mode: static` | `color_mode: fixed` |
| `big_value: true` | `value_style: hero` |
| `name_hide_device: true` | `name_mode: entity` |
| `show_switch` | `show_toggle` |
| `button_color` | `buttons_color` |
| `buttons_position: left` or `right` | `buttons_align` |
| `controls_autoclose` | `slider_autoclose` |
| `sort_manual: true` | `sort_by: name`, if you had not chosen a `sort_by` |
| `indicator: corner_badge` | `indicator: badge` |
| `animation: pulse_size` in a colour rule | `animation: pulse` |
| Names of single controls, such as `media_play_pause` | The group they are now part of, such as `media_buttons` |

Settings that did nothing in the layout you use are removed instead, so they do not suddenly change the card.

## What version 2 does by itself

**Clean up** removes these, because you no longer have to ask for them:

| Version 1 | In version 2 |
|---|---|
| `media_cover`, `media_cover_bg`, `media_title_as_name` | The player shows its cover and the title |
| `indicator: state_label` | The state stands on each item |

## What is gone

These have nothing like them in version 2, and **Clean up** removes them:

| Version 1 | Instead |
|---|---|
| `media_play_emphasis`, `button_press_feedback` | The theme decides how the buttons look |
| `empty_size`, `empty_color` and the other `empty_` settings, except `empty_text` | The text is dressed like the title |
| `shape` and `background` in a list | The theme draws the rows |
| `align: space-between` | `align` with `stretch`, `start`, `center` or `end` |
| `buttons_position: above`, `device_controls_order: values` | Drag the buttons into place in the editor |
| `data_source` | The card finds its own entities, see [Rules](rules.md) |

## What is new

- [Five themes](getting-started.md#themes-and-layouts), in light and dark
- [Welcome](welcome.md) and [separators](separators.md), in the same card
- [Menus](menus.md) that open from a button
- [A look for each person](for-each-person.md), and who sees what
- [Cards that show and hide](show-and-hide.md)
- Recipes, rules as sentences, and buttons you can drag, in a new [editor](getting-started.md#the-editor)
- Graphs, [alarm panels](buttons.md#alarm-panels) and [grouped speakers](media-players.md#group-speakers)
- [Copy, cut and paste](buttons.md#copy-a-button) of buttons, also between cards
