# Troubleshooting

Find what you see, then read what usually causes it.

## The card does not show up

| What you see | What to do |
|---|---|
| **Custom element doesn’t exist: curio-card** | The file is not loaded. Reload without the cache: Ctrl+F5 in a browser, or Cmd+Shift+R on a Mac. If it is still there, look under **Settings → Dashboards → ⋮ → Resources** for a line with `curio-card.js` of the type *JavaScript module* |
| It works in the browser but not in the app | The app keeps the old file. Android: **Settings → Companion app → Troubleshooting → Reset frontend cache**. iPhone: **Settings → Companion app → Debugging → Clear web view cache** |
| The editor looks old after an update | The same as above |
| The card is gone, but only for one person | Look at **Who sees the card?** at the bottom of **Content**, and at Home Assistant’s own **Visibility**. Both have to fit |
| The card only shows while I edit | It can be [shown and hidden](show-and-hide.md) and starts hidden, or **Hide the card when empty** is on and nothing matches |

## The card is empty

| What you see | What to do |
|---|---|
| The rules find nothing | Look at the number under the rules. An unfinished condition is skipped. Two values of the same field in one rule never fit at the same time, so use *is one of* |
| Some entities are missing | Look at **Show only if**, **Show only active**, **Hide unavailable** and **Max items**. The card also stops at 100 found entities and says so |
| A number does not match | *is below* and *is above* need a number. `unavailable` and `unknown` never match |
| `on` does not match in YAML | Put it in quotes: `"on"` |
| A condition with a time takes too long | The time starts over when Home Assistant restarts |

## Colours and motion

| What you see | What to do |
|---|---|
| A colour rule does nothing | The first rule that matches decides, so another one may come before it. A rule for *only the indicator* needs a status indicator |
| Everything has the same colour | **Colours** is set to the theme’s or a fixed colour |
| Nothing moves | The device is set to reduce motion, and the card respects that |
| Numbers have no graph | Graphs are shown in tiles and grid, for numbers that Home Assistant keeps a history of |
| A cover or a picture turns into an icon | The picture could not be fetched. The card tries again by itself, and the picture comes back when it can |
| A long name moves back and forth | There is no room for all of it. Turn off **Scroll long text** to keep it still |
| The card stays dark in light mode | Thermal is always dark. For the others, look at **Light or dark** |

## Buttons and taps

| What you see | What to do |
|---|---|
| A control is missing | Only what the device can do is shown. Look at **Automatic controls**, and at **Buttons on the card** for one that is hidden |
| My own buttons are missing | Chips have no room for buttons. An entity with its own buttons does not get the card’s. A button with **Show the button only if** is hidden until it matches |
| A button only shows its icon | There was no room for the names. A long press shows the name, and **When there is no room** decides what happens |
| Some of my buttons are under **···** | There was no room for them, even as icons. Give the card more width or fewer buttons, or choose **New line** under **When there is no room** |
| A button acts on the wrong entity | An action without a target goes to the item’s own entity. Give it a target |
| A device’s own button does nothing | Try the same button on the device’s page in Home Assistant. If it fails there too, the card cannot help |
| A tap feels slow | The card waits a moment for a second tap when there is a double tap action. Set it to *Nothing* |
| A slider closes by itself | **Close the slider again after** decides when. Set `slider_autoclose: 0` to keep it open |

## Welcome

| What you see | What to do |
|---|---|
| No weather | Home Assistant has no weather entity, or another one should be chosen under **Weather and lamps** |
| The sun is missing or stands still | It needs `sun.sun`, which comes with Home Assistant’s Sun integration |
| The house is too warm or too cold on average | A thermometer may not belong to the house. Press it under **Rooms that count right now** to take it out |
| “Done” is not said about a machine | With a plug that measures watts, the card has to find the run in the history of the sensor |
| Part of the text is pushed under something else | Some places move under the greeting on small screens and in the compact size, so nothing overlaps |

## Still stuck?

[Open an issue](https://github.com/oreskov/curio-card/issues) and write your version of Home Assistant and of the card, which browser or app you use, and the YAML of the card. You find it under **Show code editor**. Remove names, addresses and anything else that is private first.
