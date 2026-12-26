# Shanghai and Hong Kong trip planner

A single web page with a daily plan for 26 Dec 2026 – 4 Jan 2027. Thai and English, light and dark, phone first.

## Files
- `src/index.html`: the page: styles, trip data and code. **Edit this one.**
- `src/en.js`: English text. The key is the Thai text.
- `src/img/`: day photos (`overview.webp`, `day-MM-DD.webp`). `src/img/spots/`: place photos, 4:3, up to 640x480.
- `index.html`: **built file, do not edit.** GitHub Pages serves it. Also works as one file sent in a chat.

## Commands
```
npm install && npx playwright install chromium
npm run build   # src/ -> index.html
npm test        # run after every change
```

## Trip data (in src/index.html)
- `DAYS`: one object per day. `ev` rows are `[time, type, title, detail, map link]`. Times must not overlap.
  - `tips`: `[title, lines, part of an event title]`. With the third value the tip shows under that event; without it, in the side column.
  - `pic`: use another day's photo. 28 and 29 Dec were swapped, so each uses the other's file. `heroArt`: use a drawing.
  - The type decides the icon and colour (`KIND`). The title decides the picture: a photo (`PHOTO_RULES`, `PLACE_PHOTO` for the map) or, without one, a drawing (`ART_RULES`).
- To add a place photo: save it in `src/img/spots/`, then add a line to `PHOTO_RULES` and `PLACE_PHOTO`. Crop out people who can be recognised. Add the source to the footer.
- `HOTELS`: hotel cards. `PLACES`: map pins, `approx:true` draws a dashed pin. `SEQ`: pin order for each day. Change `SEQ` when a day's stops change.
- Key times on the overview are written by hand in `overviewView()`. Its pictures are `HIGHLIGHTS` and `DAY_THUMB`.

## Welcome screen
`tripWelcome()` in the first script of `src/index.html`, right after `<body>`: it must stay there, before the days and images, so it shows while they load. It has its own Thai and English text. It runs about 3 seconds on every visit, closes by itself, and any tap or key passes it. A link with a `#day` skips it.

## Language
- Write new text in Thai, then add the English to `src/en.js`. Text joined with " · " is translated part by part, so add each part.
- Dates, "Line 2/10", counts and similar patterns are handled by `RULES`.
- `npm test` fails and lists any Thai text with no English.
- English style: short, plain sentences for non-native readers. No idioms.
- Thai is the default. `?lang=en` opens the page in English. The choice is saved in the browser.

## Keep these working
- `history.pushState` stays inside try/catch: some file previews forbid it and the day buttons would stop.
- The build writes all days as plain HTML for viewers with scripts off.
- No text under 12px, tap targets about 44px, no sideways scroll at 360px.
- Driver card shows the Chinese name. Hotel names come from their booking pages; other places use their Amap search words.

## Not confirmed yet
- Map positions are approximate. Dashed pins need the exact branch.
- Whether Muva has a branch near Huaihai Road.
- Science Theater show times on 2 Jan.
- Photos come from the sites credited on each picture. Check reuse rights before making the repo public.
- The page lists the hotel for each night. Keep the repo private if that should not be public.
