# osu! Profile Tools

Compare up to 200 best plays across all key counts on an osu!mania profile. No API key required.

**[Install userscript](https://raw.githubusercontent.com/deyvien/osu-profile-tools/main/osu-profile-tools.user.js)** · [Download .user.js](https://github.com/deyvien/osu-profile-tools/releases/latest/download/osu-profile-tools.user.js) · [Download ZIP](https://github.com/deyvien/osu-profile-tools/releases/latest/download/osu-profile-tools.zip)

Install [Tampermonkey for Firefox](https://www.tampermonkey.net/), then open the userscript link or import the ZIP under **Dashboard → Utilities**. Reload the profile and click the sliders beside **Scores → Best Performance**.

Upgrading from **Best Performance by Keys**? Disable the old script before installing this one. Your saved preferences carry over in the same browser.

## Features

### Side by side

Compare key counts from lowest to highest. Each column shows its own score count.

![Best Performance split into 4K and 7K columns](images/side-by-side.png)

### Filter by keys

Select a key count to see its scores at full width. Only key counts in the best plays list appear.

![The 4K filter selected with 7K available in the sidebar](images/filter-by-keys.png)

### Dates and counts

- **[Filter by age](#age-filter)** shows the matching total and the count for each key group. Clear with ×.
- **Order by date** sorts oldest first or newest first. Default restores PP order.
- **[Custom dates](#date-formats)** switches between relative time and your preferred date format.

![Date controls with 16 matching scores, 11 in 4K and 5 in 7K, sorted newest first](images/date-controls.png)

### Hover details

| Song title | Difficulty | Exact timestamp |
| --- | --- | --- |
| ![Full song title](images/title.png) | ![Full difficulty name](images/difficulty.png) | ![Date, time and UTC offset](images/timestamp.png) |

Score links, three-dot menus and **Show more** stay available. Your browser remembers the layout, key count, order and date settings. The panel starts closed and the age filter resets on a new profile.

## Reference

### Age filter

Enter one **unit**, **operator** and **amount**, in that order. Spaces are optional.

| Part | Accepted values |
| --- | --- |
| Unit | `day` / `days`, `week` / `weeks`, `month` / `months`, `year` / `years` |
| Operator | `<` newer than · `<=` at or newer than · `>` older than · `>=` at or older than |
| Amount | A whole number greater than or equal to zero |

### Date formats

| Part | Accepted values |
| --- | --- |
| Year · required | `YYYY` four digits · `YY` two digits |
| Month · optional | `MM` zero-padded · `M` unpadded |
| Day · requires month | `DD` zero-padded · `D` unpadded |
| Separator | `/` slash · `-` hyphen · `.` period |

Arrange the parts in any order. Use each at most once and keep the separator consistent.
