# osu!mania — Best Performance by Keys

Compare up to 200 best plays across all key counts on an osu!mania profile. The script reads scores directly from osu! and requires no API key.

**[Install userscript](https://raw.githubusercontent.com/deyvien/osu-mania-best-by-keys/main/osu-mania-best-by-keys.user.js)** · [Download .user.js](https://github.com/deyvien/osu-mania-best-by-keys/releases/latest/download/osu-mania-best-by-keys.user.js) · [Download ZIP](https://github.com/deyvien/osu-mania-best-by-keys/releases/latest/download/osu-mania-best-by-keys.zip)

Install [Tampermonkey for Firefox](https://www.tampermonkey.net/), then open the userscript link or import the ZIP under **Dashboard → Utilities**. Reload the profile and click the sliders beside **Scores → Best Performance**. To update, install the latest version over your current copy.

## Features

| Control | What it does |
| --- | --- |
| Side by side | Groups scores into columns from lowest to highest key count. |
| Filter by keys | Shows one key count at full width. Buttons reflect the key counts in the profile’s best plays. |
| [Filter by age](#filter-by-age) | Keeps plays newer or older than a cutoff. Clear with ×. |
| Match counts | Shows matches out of the total and updates the count for each key group. |
| Order by date | Ascending puts the oldest scores first. Descending puts the newest first. Default restores PP order. |
| [Custom dates](#custom-dates) | Switches between relative time and a date format you choose. Hover for the exact timestamp. |
| Names and menus | Hover over shortened titles or difficulties to read them in full. Score links, three-dot menus and **Show more** remain available. |
| Preferences | Saves the layout, key count, order and date settings locally. The sidebar starts closed and the age filter resets on a new profile. |

## Filter by age

Enter one **unit**, **operator** and **amount**, in that order. Spaces are optional.

| Part | Accepted values |
| --- | --- |
| Unit | `day` / `days`, `week` / `weeks`, `month` / `months`, `year` / `years` |
| Operator | `<` newer than · `<=` at or newer than · `>` older than · `>=` at or older than |
| Amount | A whole number greater than or equal to zero |

## Custom dates

| Part | Accepted values |
| --- | --- |
| Year · required | `YYYY` four digits · `YY` two digits |
| Month · optional | `MM` zero-padded · `M` unpadded |
| Day · requires month | `DD` zero-padded · `D` unpadded |
| Separator | `/` slash · `-` hyphen · `.` period |

Arrange the parts in any order. Use each at most once and keep the separator consistent.
