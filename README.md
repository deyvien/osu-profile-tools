# osu! Profile Tools

A Tampermonkey userscript for osu! profiles. No API key required.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Allow Tampermonkey to run userscripts if prompted.
3. Open [osu! Profile Tools](https://raw.githubusercontent.com/deyvien/osu-profile-tools/main/osu-profile-tools.user.js) and click **Install** in Tampermonkey.

[Download .user.js](https://github.com/deyvien/osu-profile-tools/releases/latest/download/osu-profile-tools.user.js) · [Download ZIP](https://github.com/deyvien/osu-profile-tools/releases/latest/download/osu-profile-tools.zip)

## Features

### Best Performance Settings

On an osu!mania profile, click the sliders icon beside **Scores → Best Performance** to open the **Best Performance Settings** panel.

![Opening Best Performance Settings](images/opening-approach.gif)

- #### Default

  See all key counts in one list with full difficulty names.

- #### Side by side

  Compare scores by key count. Each column shows its own score count. Side by side and Filter by keys hide matching key-count prefixes in difficulty names.

  ![Best Performance split into 4K and 7K columns](images/side-by-side.png)

- #### Filter by keys

  Select a key count to view its scores at the default width. The Best Performance badge shows matching scores for that key count out of the full list.

  ![Switching between 4K and 7K scores](images/focus-keys.gif)

- #### Beatmap Images

  Turn on **Beatmap Images** to show the beatmapset cover beside each grade. Difficulties in the same set share a cover. New covers load once per second, left to right across each row. Saved covers appear immediately.

  ![Turning on Beatmap Images in Side by side](images/beatmaps.gif)

- #### Judgement Hover

  Turn on **Judgement Hover** and hover over a letter grade to see that score’s Perfect, Great, Good, OK, Meh and Miss counts.

  ![Six judgement counts above an S grade](images/judgement-hover.png)

- #### Song previews

  Click a cover to play or pause a preview in osu!’s player. Click another cover to switch songs. The floating player has rounded corners.

  ![Playing and pausing a song from its cover](images/preview.gif)

- #### Layout Editor (WYSIWYG)

  Turn **Layout Editor** off to hide its button and use the standard layout. Turn it back on to restore your saved arrangement.

  Drag a field in any score to rearrange all rows. Drop in a gap to insert a column or at the top or bottom to stack. Drop on the left or right edge of either row in a stack to add a neighbor.

  Drag the dotted grip to move a column. Click **×** to remove a field. Drag it back from **Unused boxes** to an edge or gap. Center drops swap two visible fields only.

  Use **Undo** or **Redo** while editing, then **Apply** to save or **Cancel** to discard.

  ![Rearranging a score row and removing the weighted fields](images/layout-editor.gif)

  **Date settings** — Hover over the Date box, click the sliders beside **×**, then turn off **Show “ago”** to shorten relative dates across all rows. Click **Apply** to save.

  ![Show “ago” enabled and disabled on the same scores](images/date-settings.png)

  **Title by Artist** — Hover over the title box and click the sliders beside **×**. Choose **Inline**, **Above title** or **Below title**. Uncheck **Show “by”** to display just the artist’s name. Click **Apply** to save. Shortened titles use the same settings on hover.

  ![Artist above and below the title on the same scores](images/title-by-artist.png)

- #### Dates and counts

  - **[Score Date](#score-date)** filters scores by how recently they were played and updates the total and per-key counts.
  - **Order by date** sorts scores oldest or newest first.
  - **[Custom dates](#date-formats)** lets you choose the order, padding and separator for score dates.

  ![Filtering scores with Date Parameters](images/focus-date.gif)

- #### Difficulty names

  Hover over a shortened difficulty name to read it in full.

  ![Full difficulty name on hover](images/difficulty.png)

- #### Saved preferences

  The script remembers your layout, key count, sort order, date format, Beatmap Images and Judgement Hover settings. The Score Date filter resets when you open another profile.

- #### Score Date

  In **Date Parameters**, enter one **unit**, **operator** and **amount**, in that order. Spaces are optional.

  | Part | Accepted values |
  | --- | --- |
  | Unit | `day` / `days`, `week` / `weeks`, `month` / `months`, `year` / `years` |
  | Operator | `<` newer than · `<=` at or newer than · `>` older than · `>=` at or older than |
  | Amount | A whole number greater than or equal to zero |

- #### Date formats

  | Part | Accepted values |
  | --- | --- |
  | Year · required | `YYYY` four digits · `YY` two digits |
  | Month · optional | `MM` zero-padded · `M` unpadded |
  | Day · requires month | `DD` zero-padded · `D` unpadded |
  | Separator | `/` slash · `-` hyphen · `.` period |

  Arrange the parts in any order. Use each at most once and keep the separator consistent.

### Cache Management

Click the sliders icon beside your avatar at the top right to see how many covers are saved in this browser and how much space the images use.

![Opening Cache Management beside the account avatar](images/cache.gif)

- **Export** saves the covers as an `.osucovers` file.
- **Import** merges a saved file into the browser’s image cache.
- **Clear cache** removes saved covers after confirmation.
