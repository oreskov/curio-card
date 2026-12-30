# Messages

Messages that appear when something needs you, and go away by themselves when it is solved. When there is nothing to say, the card takes no room.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="images/messages-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="images/messages-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="images/messages-light.avif"><source type="image/avif" srcset="images/messages-dark.avif"><source media="(prefers-color-scheme: light)" srcset="images/messages-light-still.jpg"><source srcset="images/messages-dark-still.jpg"><img src="images/messages-dark.avif" alt="The garage door is open and is closed from the message. Then the washing machine is done, and a press says it is emptied" width="100%"></picture>

Pick **Messages** under **What do you want to show?** in the editor, or write:

```yaml
type: custom:curio-card
mode: messages
messages:
  - lamp
  - garage
  - danger
```

The most important message stands on top. When there is more than one, the rest unfold with a press. When something is solved, the card says so for a short moment, and then it glides away.

> [!NOTE]
> It is a message on the screen and not an alarm. Use a notification on your phone for what you must know when you are not looking at your dashboard.

## The ready-made ones

The card finds the entities by itself. Write the name alone to use a message as it is, or `kind` when you want to change something in it.

| Name | It tells when | It comes with |
|---|---|---|
| `lamp` | A light is unavailable, as when it is off at the wall switch | |
| `open` | A door or a window has been open for 10 minutes | Several become one message |
| `garage` | A garage or a gate has been open for 10 minutes | A button that closes it, with a second press to be sure |
| `lock` | A door has been unlocked for 10 minutes, or the lock is stuck | A button that locks it |
| `battery` | A battery is below 15 % | Several become one message |
| `danger` | There is water, smoke, gas or carbon monoxide | Shown at once, always on top |
| `machine` | The machine you choose is done | A button that says it is emptied |
| `gone` | Nothing on a device has answered for 10 minutes | One message for each device, not for each entity |
| `own` | Your own rules match | Your own words |

`machine` needs an entity: a sensor that tells the state of the machine, or a plug that measures watts. With watts, “done” is only said after the machine has really run.

```yaml
type: custom:curio-card
mode: messages
theme: aurora
messages:
  - lamp
  - kind: machine
    machine: sensor.washing_machine_power
  - kind: own
    tone: info
    text: The bin goes out tonight
    icon: mdi:trash-can-outline
    done_button: Done
    rules:
      - conditions:
          - { field: entity_id, operator: is, value: binary_sensor.bin_day }
          - { field: state, operator: is, value: "on" }
```

The rules are the same as everywhere else. Read more in [Rules](rules.md).

## What you can choose for each message

- **What kind of message.** *Info*, *Good*, *Warning* or *Important*. It decides the colour and the order. An important message is shown at once and has no cross
- **The words**, the small line under them, and the icon
- **When it is solved.** Your own words, or none. Something that didn’t answer must have answered for 20 seconds first, as it often comes back for a moment and is gone again
- **Buttons.** A button without an entity of its own acts on the one the message is about
- **A button that says it is taken care of.** For what a sensor can’t see, like an emptied washing machine
- **Wait before it shows.** Half a minute unless you choose something else, and a minute for a lamp. So a short dropout gives no message
- **Can be put aside.** A cross removes the message on that screen, until it happens again. There is a moment to undo it. Something that doesn’t answer has to be back for 20 seconds before it counts as happening again
- **What a press does.** It opens the details of the entity unless you choose something else
- **Who sees it.** See [For each person](for-each-person.md)

While you have a message open in the editor, the preview shows it, also when nothing is wrong. **See it get solved** plays the end of it.

## How it looks

**Card** is a card in the style of your theme. **No card** stands right on the dashboard. **Small** is a slim line that takes as little room as possible.

When all is well the card is gone, and the rest of the dashboard moves up. If you would rather have it say so, choose **Says so** under **When all is well**:

```yaml
type: custom:curio-card
mode: messages
look: small
when_ok: say
ok_text: All is quiet
messages: [open, lock, battery]
```

The welcome has messages too, under [What needs you now](welcome.md#what-needs-you-now). Use those when you want them inside the welcome, and this card anywhere else.

Every key is in [All settings](all-settings.md#messages).
