# Welcome

The welcome is a card for the top of your dashboard. It shows the time, greets the person who is looking, tells what is going on at home, and draws the sun’s way across the sky.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="images/day-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="images/day-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="images/day-light.avif"><source type="image/avif" srcset="images/day-dark.avif"><source media="(prefers-color-scheme: light)" srcset="images/day-light-still.jpg"><source srcset="images/day-dark-still.jpg"><img src="images/day-dark.avif" alt="The welcome in the morning, at noon, in the evening and at night" width="100%"></picture>

Pick **Welcome** under **What do you want to show?** in the editor, or write:

```yaml
type: custom:curio-card
mode: welcome
```

That is enough. The card finds your weather, your lights, your doors and windows, and the people in Home Assistant by itself.

## Blocks

The card is made of blocks. Drag them into the order you want, and tap one to open it. The eye hides a block for one person, and [Who sees it?](for-each-person.md) gives you every choice.

| Block | What it does |
|---|---|
| **Clock and date** | The time in 12 or 24 hours, with seconds if you want them, and the date in four forms |
| **Greeting** | Good morning, Hello, Good evening or Good night, to the person logged in or to those who are home. Or your own words, also for each part of the day |
| **The sentence** | Says in words how things are. [You choose what about](#the-sentence) |
| **What needs you now** | A message when something needs you, and nothing the rest of the time. [More below](#what-needs-you-now) |
| **Weather** | The temperature, and tomorrow or the next days beside it. Wind and humidity if you want them |
| **Who is home** | Pictures and names of the people in the house, and where they are |
| **Buttons** | Your lights, scenes and own actions, on the ground, with the text or beside it. A button can open [a menu](menus.md) with more |
| **The sun** | The sun’s way across the day and the moon’s at night. [More below](#the-sun) |

Without `blocks` you get clock, greeting, sentence, messages, people and the sun. With `blocks` you get the ones you name, in that order:

```yaml
type: custom:curio-card
mode: welcome
theme: aurora
blocks:
  - clock
  - greeting
  - type: sentence
    topics: [weather, lights, open]
  - type: buttons
    place: ground
    buttons:
      - entity: light.garden
      - entity: scene.movie_night
        icon: mdi:movie-open
  - sun
```

## The sentence

Each thing the sentence tells about is a **topic**.

| Topic | It says something like |
|---|---|
| `weather` | Outside it is 9° and sunny. |
| `rooms` | The house is 21.4° on average and heating 2 rooms right now. |
| `lights` | 3 lights are on. |
| `open` | All doors and windows are closed. |
| `price` | Electricity costs 1.84 kr/kWh and is expensive for today until 21. |
| `calendar` | Tomorrow at 9: Dentist. |
| `sun` | The sun’s next moment, in a small story that changes from day to day |
| `story` | What a sensor of yours has to tell. [See below](#sensors-that-tell) |
| `text` | Your own sentence, with `{state}` and `{name}` from an entity |

A topic is part of the sentence, or it can leave it and get **a place of its own**: by the clock, under the greeting, over the sun or on the ground. There it can be plain text, a pill, a tile or a big number, with a size and a colour.

```yaml
type: custom:curio-card
mode: welcome
blocks:
  - clock
  - greeting
  - type: sentence
    topics:
      - weather
      - type: lights
        area: living_room
      - type: price
        entity: sensor.electricity_price
        show: best          # the cheapest hour
        place: ground
        look: tile
      - type: text
        text: Remember the bins
        only_if:
          - conditions:
              - { entity: sensor.next_pickup, field: state, operator: is, value: tomorrow }
  - sun
```

![The price of the cheapest hour on a tile of its own](images/docs-welcome-price.webp)

**Tell it only when** (`only_if`) uses the same conditions as the rest of the card. See [Conditions](rules.md#conditions).

### Sensors that tell

A `story` turns the state of an entity into words. The editor has ready-made ones for a washing machine, a dishwasher, a car, a plant, the bins and a robot vacuum, and suggests one that fits the entity you choose.

You can also write the situations yourself. The card goes from the top and uses the first that fits.

```yaml
type: custom:curio-card
mode: welcome
blocks:
  - greeting
  - type: sentence
    topics:
      - type: story
        entity: sensor.washing_machine
        tells:
          - when:
              - conditions: [{ field: state, operator: in, value: "run, washing" }]
            text: The laundry is still spinning.
          - when:
              - conditions: [{ field: state, operator: is, value: finished }]
            text: The laundry is done. It has been waiting for {since}.
```

| In the text | Becomes |
|---|---|
| `{state}`, `{name}` | The state and the name of the entity |
| `{since}` | How long the state has lasted |
| `{in}` | The time until, for a sensor that holds a moment in time |
| `{sensor.wash_time}` | The state of any other entity |

A plug that measures watts can tell too. The card then uses the history of the sensor, so “done” is only said after the machine has really run.

## What needs you now

This block is empty until something matches. Then the message appears, and it goes away by itself when the thing is solved.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="images/message-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="images/message-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="images/message-light.avif"><source type="image/avif" srcset="images/message-dark.avif"><source media="(prefers-color-scheme: light)" srcset="images/message-light-still.jpg"><source srcset="images/message-dark-still.jpg"><img src="images/message-dark.avif" alt="A window is open, then two, and water under the sink is stopped with one tap" width="100%"></picture>

There are ready-made ones for something that has been open for 10 minutes, a battery below 15 %, water, smoke or gas, and a lock that has been open for 10 minutes. **My own rule** can be about anything.

For each message you can choose:

- **How important it is.** *Urgent* always comes first, is red and cannot be put aside. *Calm* comes last
- **Where it stands and how it looks.** Under the greeting, at the top of the card, by the clock, over the sun or on the ground, as a card, filled, a pill or without a frame
- **Buttons.** A button without an entity of its own acts on the one the message is about
- **Gather several in one message.** Three open windows become one message, and a press shows them one by one

```yaml
type: custom:curio-card
mode: welcome
blocks:
  - clock
  - greeting
  - type: alert
    alerts:
      - level: urgent
        rules:
          - conditions:
              - { field: device_class, operator: is, value: moisture }
              - { field: state, operator: is, value: "on" }
        text: Water at {name}
        buttons:
          - name: Close the water
            icon: mdi:water-off
            confirm: true
            tap_action:
              action: perform-action
              perform_action: valve.close_valve
              target: { entity_id: valve.main_water }
      - join: true
        rules:
          - conditions:
              - { field: device_class, operator: in, value: "door, window" }
              - { field: state, operator: is, value: "on", for: "00:10:00" }
  - people
  - sun
```

Would you rather have the messages somewhere else on the dashboard? Then there is [a card just for them](messages.md).

## The sun

The sun follows its real way across the day, and the windows of the house light up when your lamps do. The sky has the weather from outside: clouds, fog, rain, sleet, snow, hail and thunder. Rain and snow lean with the wind when your weather says where it comes from.

<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="images/weather-light-still.jpg"><source media="(prefers-reduced-motion: reduce)" srcset="images/weather-dark-still.jpg"><source media="(prefers-color-scheme: light)" type="image/avif" srcset="images/weather-light.avif"><source type="image/avif" srcset="images/weather-dark.avif"><source media="(prefers-color-scheme: light)" srcset="images/weather-light-still.jpg"><source srcset="images/weather-dark-still.jpg"><img src="images/weather-dark.avif" alt="The welcome in spring rain, summer thunder, autumn fog and winter snow" width="100%"></picture>

- **The sun’s journey** (`journey: true`): press the sky, and the card travels through the next day and night and tells on the way
- **Tells when the sun passes a moment** (`pass`): at dawn, sunrise, noon, sunset, dusk and midnight the card says a few words, and then all is as before

You can write your own words for both, under **Write your own words**. Put `|` between several sentences, and they take turns from day to day.

```yaml
type: custom:curio-card
mode: welcome
sun_texts:
  setting: "{in} the sun goes down.|{in} it is time to light the candles."
blocks:
  - clock
  - type: sentence
    topics: [sun]
  - type: sun
    journey: true
    pass: under
```

## Phone, tablet and computer

**Sky and look are for** gives one kind of screen a look of its own. A block can also be shown on some screens only.

```yaml
type: custom:curio-card
mode: welcome
screens:
  phone:
    size: compact
blocks:
  - clock
  - greeting
  - type: weather
    screens: [tablet, desktop]
  - sun
```

It is the screen that counts, not the width of the card.

## For each person

A block can be for some people only, and a block can have other content for one person. The theme can be somebody’s own as well.

```yaml
type: custom:curio-card
mode: welcome
theme: glass
looks:
  Anna: { theme: aurora }
blocks:
  - clock
  - greeting
  - type: sentence
    topics: [weather, lights]
    own:
      Mikkel:
        topics: [weather, rooms]
  - type: people
    not_for: [Guest]
  - sun
```

Read more in [For each person](for-each-person.md).

> [!NOTE]
> What is hidden is gone from the screen, but it can still be found in the dashboard’s configuration. So never write codes in the card.

Every key is in [All settings](all-settings.md#welcome).
