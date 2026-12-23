# osu! Profile Tools

A Tampermonkey userscript for osu! profiles. No API key required.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Allow Tampermonkey to run userscripts if prompted.
3. Open [osu! Profile Tools](https://raw.githubusercontent.com/deyvien/osu-profile-tools/main/osu-profile-tools.user.js) and click **Install** in Tampermonkey.

[Download .user.js](https://github.com/deyvien/osu-profile-tools/releases/latest/download/osu-profile-tools.user.js) · [Download ZIP](https://github.com/deyvien/osu-profile-tools/releases/latest/download/osu-profile-tools.zip)

Upgrading from **Best Performance by Keys**? Disable the old script before installing this one. Your saved preferences carry over in the same browser.

## Features

### Best Performance Settings

On an osu!mania profile, click the sliders beside **Scores → Best Performance** to compare up to 200 best plays across all key counts.

#### Side by side

Compare key counts from lowest to highest. Each column shows its own score count.

![Best Performance split into 4K and 7K columns](images/side-by-side.png)

#### Filter by keys

Select a key count to see its scores at full width. Only key counts in the best plays list appear.

![The 4K filter selected with 7K available in the sidebar](images/filter-by-keys.png)

#### Dates and counts

- **[Score Date](#score-date)** filters scores by how recently they were played and updates the total and per-key counts.
- **Order by date** sorts scores oldest or newest first.
- **[Custom dates](#date-formats)** lets you choose the order, padding and separator for score dates.

![Score Date with 16 matching scores, 11 in 4K and 5 in 7K, sorted newest first](images/date-controls.png)

#### Difficulty names

Hover over a shortened difficulty name to read it in full.

![Full difficulty name on hover](images/difficulty.png)

#### Saved preferences

The script remembers your layout, key count, sort order and date format. The Score Date filter resets when you open another profile.

#### Score Date

Enter one **unit**, **operator** and **amount**, in that order. Spaces are optional.

| Part | Accepted values |
| --- | --- |
| Unit | `day` / `days`, `week` / `weeks`, `month` / `months`, `year` / `years` |
| Operator | `<` newer than · `<=` at or newer than · `>` older than · `>=` at or older than |
| Amount | A whole number greater than or equal to zero |

#### Date formats

| Part | Accepted values |
| --- | --- |
| Year · required | `YYYY` four digits · `YY` two digits |
| Month · optional | `MM` zero-padded · `M` unpadded |
| Day · requires month | `DD` zero-padded · `D` unpadded |
| Separator | `/` slash · `-` hyphen · `.` period |

Arrange the parts in any order. Use each at most once and keep the separator consistent.
