# osu!mania — Best Performance by Keys

Compare up to 200 best plays on an osu!mania profile by key count and date.

[View the site](https://deyvien.github.io/osu-mania-best-by-keys/) · [Install the userscript](https://deyvien.github.io/osu-mania-best-by-keys/osu-mania-best-by-keys.user.js) · [Download ZIP](https://github.com/deyvien/osu-mania-best-by-keys/releases/latest/download/osu-mania-best-by-keys.zip)

### Getting started

Install [Tampermonkey for Firefox](https://www.tampermonkey.net/), open the userscript link and choose **Install**. Alternatively, import the ZIP under **Tampermonkey → Dashboard → Utilities**. Reload the profile and click the sliders beside **Scores → Best Performance**.

### Features

| Control | What it does |
| --- | --- |
| Side by side | Groups scores by key count, lowest to highest, with a count per group. |
| Filter by keys | Shows one key count at full width. Buttons reflect the key counts in the profile's best plays. |
| Age filter | Try `days<30` for the last 30 days or `years>1` for plays older than a year. Use days, weeks, months or years with `<`, `>`, `<=` or `>=`. Clear with ×. |
| Match counts | Shows matching scores out of the full list and updates each key count. |
| Order by date | Choose oldest first, newest first or the original PP order. |
| Custom date format | Replace relative dates with `YYYY/MM/DD`, `M/YY`, `DD-MM-YYYY` or another format. Hover for the exact timestamp. |
| Names and menus | Hover over shortened titles or difficulties to read them in full. Score links, three-dot menus and **Show more** remain available. |
| Preferences | Remembers the layout, key count, order and date settings locally. The sidebar starts closed and the age filter resets on a new profile. |

**Date formats** support `YYYY` or `YY`, optional `MM` or `M`, and optional `DD` or `D` in any order. Include a year, include a month when using a day, and use the same separator throughout (`/`, `-` or `.`).

The script reads scores directly from osu! and requires no API key. The 200-score limit applies across all key counts combined. To update, install the latest version over your current copy.
