# The Drinker

A desktop cocktail handbook. Browse classic recipes, filter by what's on your shelf, scale a
recipe for a crowd, mix step by step, and keep your own versions and notes.

Built with plain HTML, CSS and JavaScript inside [Electron](https://www.electronjs.org/). No
front-end framework and no build step.

See [PRODUCT_OUTLINE.md](PRODUCT_OUTLINE.md) for product direction and history.

## Download

The Drinker is available for **Windows** (64-bit). Download `The-Drinker-Setup-<version>.exe`
from the [latest release](https://github.com/ratte-source/the-drinker/releases/latest) and run
it. Nothing else needs to be installed.

The installer isn't code-signed yet, so Windows SmartScreen may say "Windows protected your
PC". Choose **More info**, then **Run anyway**. After installing, add your own TheCocktailDB
API key in **Settings** (see below).

From 0.5.0 on, the app updates itself (see [Updates](#updates)). Version 0.4.0 has no updater,
so install 0.5.0 over it once by hand; your data is kept.

## Building from source

Requires Node.js 20 or newer.

```powershell
npm install
npm start
```

| Command          | What it does                                           |
| ---------------- | ------------------------------------------------------ |
| `npm start`      | Run the app in development                             |
| `npm test`       | Run the unit tests                                     |
| `npm run check`  | Check formatting (Prettier) and JavaScript syntax      |
| `npm run format` | Format everything with Prettier                        |
| `npm run pack`   | Build an unpacked Windows app in `dist/` (quick check) |
| `npm run dist`   | Build the Windows installer in `dist/`                 |

### Releasing a new version

1. Update `"version"` in `package.json` (for example `0.5.0`) and commit it.
2. Tag that commit and push the tag:
   ```powershell
   git tag v0.5.0
   git push origin v0.5.0
   ```
3. The [Release workflow](.github/workflows/release.yml) checks that the tag matches
   `package.json`, runs the checks and tests, builds the installer on Windows, and attaches it
   to a **draft** release.
4. Open the draft under **Releases** on GitHub, review the notes, and choose **Publish**.

Installed copies find the new version through `latest.yml`, which the workflow attaches with the
installer. Drafts are invisible to them until published.

The app icon lives in `build/` (`icon.png` source, `icon.ico` with sizes from 16 to 256 px).

## Your TheCocktailDB API key

Recipes and photos come from [TheCocktailDB](https://www.thecocktaildb.com/). The Drinker does
not ship with a key: each user enters their own.

1. Get a key from [TheCocktailDB's API page](https://www.thecocktaildb.com/api.php).
2. In the app, choose **Settings** in the header (or **Add API key** under the search bar).
3. Paste the key and choose **Save and import**.

The app checks the key with one request, saves it, and imports the collection straight away.
No restart is needed.

- **Without a key** you get the twelve built-in starter recipes with their drawn illustrations.
  No requests go to TheCocktailDB, and recipe photos are blocked.
- **The key is stored** in the app's user-data folder, encrypted with your OS's credential
  protection (Electron `safeStorage`: DPAPI on Windows, Keychain on macOS, libsecret on Linux).
  If the OS has no encryption available, the settings dialog says the key is stored as plain
  text.
- **The page never sees the key.** It goes to the main process, which is the only part that
  talks to TheCocktailDB.
- **Removing the key** hides imported recipes and photos again. Your favorites, notes and
  versions for those drinks are kept and come back when you add a key.

**Which key?** TheCocktailDB's free test key `1` is meant for development and personal or
educational use, and returns up to 25 recipes per first letter (about 450 recipes in all). A
[premium key](https://www.thecocktaildb.com/api.php) returns the whole collection; nothing else
changes in the app. TheCocktailDB's terms ask that apps released publicly on an app store use a
paid key, and that they be credited as the source.

The Drinker deliberately doesn't ship TheCocktailDB's recipes or photos inside the installer:
each user downloads them with their own key, then keeps them offline.

## How recipes are imported

The main process searches TheCocktailDB by every first letter and digit, plus a few classics by
name (see `queries` in `electron/catalog-service.cjs`), removes duplicates by provider ID, and
saves the result in the user-data folder (`cocktails.json`). It refreshes weekly, or now with
**Settings → Update recipes now**.

- If the provider is unreachable, the last saved collection is shown and marked as such.
- If some searches fail, the app keeps the results it has and waits an hour before trying
  again automatically. **Reconnect** retries immediately.
- Imported recipes replace same-named starter recipes and keep their favorite IDs.
- Spirit categories show which spirits are present, not a curated "primary base". Flavored
  liqueurs such as sloe gin or apricot brandy don't count as the base spirit.

## Features

The app has four sections, switched from the tab bar at the top: **Drinks**, **My bar**, **My
creations** and **Party**.

**Drinks.** Opens on **What are we making?**: a search box, then rows of drinks you can make
from your shelf right now (**Ready tonight**), drinks one ingredient away (with what's missing),
and **Your favorites** (saved, or rated 4 stars or more), best-rated first. **See all** jumps to
the full list with that filter on. With an empty shelf, it points you to My bar. While you
search, the rows step aside for the results.

Below that is the full recipe collection. Search by name, spirit or ingredient, and switch
between **Discover**, **Saved** and **Mine** (your own drinks). **Filters** opens a sidebar beside
the results with sort, availability, spirit and measures; the button shows how many filters are
on, and the sidebar remembers whether you left it open. In a narrow window it slides over the
page instead (Escape or a tap outside closes it). With items on
your shelf, filter by **Ready to mix** or **One ingredient away**. **Skip optional garnishes**
ignores ingredients explicitly marked as garnish/optional, plus citrus peels, twists, slices
and wedges.

**Pages.** Drinks are shown 20 to a page, with page links and **Per page** (20, 50, 100 or
All) below the cards. Your choice is remembered. Changing the search, filters or sort goes back
to page 1; saving or rating a drink keeps your place. **Surprise me** picks from every match, not
just the page on screen.

**Sort** by **Best for your bar** (drinks you can make first, then the fewest missing), **Name**,
**Your ratings** or **Most made**. Sorting is worked out on your computer from your shelf and
tasting log; TheCocktailDB's free key has no popularity data.

**Duplicates.** When the collection has two recipes with the same name ("Vodka Tonic" and "Vodka
And Tonic"), only the one with more detail is shown. A drink you've saved, noted, versioned,
planned or built on is never hidden. The link next to the result count shows or hides them.

**Close swaps.** With **Allow close swaps** on (the default), a near substitute on your shelf
counts: Cointreau, Grand Marnier or dry curaçao for triple sec, prosecco or cava for champagne,
a lime for lime juice, sugar for simple syrup, and so on. Cards say "with a swap", recipes say
which swap to use, and the advisor and party list account for them. Swaps only go one way where
it matters: a lime stands in for lime juice, not the other way round.

**Bottle details.** Select any item on your shelf to note how full it is, when you opened it,
the bottle size and what you paid. Bottles at ¼ or less are flagged **low**, and things that
spoil once open (vermouth and other aromatised wine, wine, juice, cream, syrups) are flagged
**check** after their usual keeping time, with a tip. With prices, recipes show **About $2.92 a
serving from your bottles**, and the party list shows a total.

**My bar.** Your shelf, grouped into spirits, liqueurs & wine, bitters, mixers & juices, fresh &
garnish, and other. Counts at the top show what you can make now and what's one ingredient
away; select one to see those drinks. **Add to your bar** opens a sidebar on the left, the same
way **Filters** does in Drinks, to search for ingredients or browse the most-used ones; it starts
open while your shelf is empty.
A conservative alias list treats names like light/white rum and sugar/simple syrup as the
same. Specific bottles satisfy general ones (bourbon counts as whiskey) but not the reverse.
Ice and water are always assumed. **Clear shelf** can be undone until you next change the
shelf.

**What to buy next.** Below your shelf, bottles and ingredients are ranked by how many new drinks
each would let you make, with the drinks listed, plus pairs that unlock drinks together
(Campari + sweet vermouth). A specific bottle counts for its family, so white rum also unlocks
drinks that need just "rum". **Got it** puts it on your shelf.

**Your own bar items.** If an ingredient isn't listed, choose **Add your own item** (or the
link that appears when a search finds nothing). Give it an optional **Counts as**, so
"Rittenhouse" counting as rye whiskey satisfies recipes that call for rye whiskey or whiskey.
An item with a counts-as rule goes on that ingredient's shelf unless you pick one.

**My creations.** Everything you've made, in one place:

- **My drinks**: cocktails you create from scratch (**New drink**), or from any recipe with
  **Start a new drink from this**. They appear in Drinks like any other recipe, with notes,
  favorites, bar matching, scaling and mixing mode. A drink started from a recipe links back to
  it, and the original's card and recipe link to every drink you based on it.
- **My versions**: your adjusted versions of catalog recipes (see below), each linking to its
  original.
- **My bar items**: the items you added, with edit and remove.
- **Tasting log**: every drink you've logged, newest first.
- **You might like**: drinks you haven't made that share spirits, method and ingredients with
  the ones you rated 4 or 5 stars (and little with the ones you rated low), each with the drink
  it reminded the app of.

**Tasting log.** **Made it** in any recipe (or **Log it and rate it** when you finish the mixing
checklist) records the date, an optional 1–5 star rating and a note. Cards show **★ 4.5 · made
3×**, and the log feeds the **Your ratings** and **Most made** sorts.

**Photos of your drinks.** On your own drinks, **Add photo** picks an image from your computer.
It is shrunk to 1000 px and kept in the app's data folder, and replaces the drawn glass on the
card and recipe.

**Party.** Add drinks from the planner's search or with **Add to party** on any recipe, set the
guests and drinks each, and adjust servings (or **Split evenly**). The plan, shopping list and
batching are stacked full width, and the shopping list flows into more columns as it grows. The
planner gives you:

- **A shopping list** that adds up every ingredient across the drinks, grouped by shelf, marks
  what's already on your shelf, and estimates 750 ml bottles for spirits and liqueurs.
  Unmeasured amounts ("to taste", "top up") are listed as needed; ranges count as their
  midpoint.
- **Batching instructions** per drink: stirred drinks get 20% water so the batch pours straight
  from the fridge, shaken drinks are batched without ice and shaken to order (or diluted 25% to
  skip the shaker), and anything carbonated is added per glass, never batched.
- **PDFs**: **Save menu as PDF** for guests, and a shopping list with checkboxes plus the batch
  sheet for you.

**Offline.** Imported recipes are always saved on your computer. Photos are saved as you view
them; **Settings → Download all photos** saves the rest (about 17 MB for the free collection) so
everything works without internet.

**Scaling and units.** Choose ½ to 12 servings and oz or ml in the recipe or mixing view.
Simple measures (oz, fl oz, ml, cl, tsp, tbsp, cups, including fractions) convert and scale.
Counts like dashes and leaves scale without changing units. Ranges and descriptive measures
stay per serving. Conversions use 30 ml/oz, 5 ml/tsp, 15 ml/tbsp and 240 ml/cup.

**Mixing mode.** **Let's make it** opens large ingredient and step checklists with progress.
Steps are the source instructions split into sentences, not rewritten. The screen stays on
while you mix (untick **Keep screen on** to stop that). **Bar-side mode** shrinks the window to
a narrow panel at the edge of the screen that can **Stay on top** of other windows; leaving
mixing puts the window back.

**Recipes.** A recipe opens with what you need to make it: whether your bar has it, the
**Let's make it**, **Add to party** and **Made it** buttons, then the ingredients and steps.
**Make it yours** (versions, new drinks, photos) and your tasting log and notes follow. Once you
have a version of a drink, a **Recipe** picker under the title switches between it and the
original.

**Personal notes and versions.** Every drink has auto-saved notes. **Make it my own** copies
the recipe into an editor for ingredients, amounts, glassware, method and instructions. A
version marked preferred drives the cards, search, spirit filters, bar matching and mixing
mode. The original recipe is always one click away and never changes.

**Look and feel.** Two themes, switched from the header: **Neon** (cool blue-black with a mint
accent) and **Speakeasy** (a light latte background, espresso text, a caramel accent, serif headings and
sharp corners). **Glow on/off** turns the ambient animation on or off in either theme. Sections
and pages fade in as you switch. Animations stay off when the OS asks for reduced motion. The
window reopens at the size and position you left it, maximized or not. Press **/** to jump to
search.

## Where your data lives

| Data                                                                | Location                                       |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| API key                                                             | `api-key.json` in the app's user-data folder   |
| Imported recipe cache                                               | `cocktails.json` in the app's user-data folder |
| Saved recipe photos                                                 | `photos\` in the app's user-data folder        |
| Photos of your own drinks                                           | `creations\` in the app's user-data folder     |
| Update preference                                                   | `preferences.json` in the user-data folder     |
| Window size and position                                            | `window-state.json` in the user-data folder    |
| Automatic backup folder and schedule                                | `auto-backup.json` in the user-data folder     |
| Favorites, bar, notes, versions, creations, party plan, preferences | The app window's local storage                 |
| Tasting log, bottle details                                         | The app window's local storage                 |

The user-data folder is `%APPDATA%\The Drinker` on Windows,
`~/Library/Application Support/The Drinker` on macOS, and `~/.config/The Drinker` on Linux.
Nothing you write is sent anywhere. There's no account or sync.

## Updates

Installed copies check GitHub Releases for a new version when they start and every six hours.
An update downloads in the background and installs when you quit, or straight away with
**Restart to update** in the header. Turn automatic checks off, or check now, in **Settings →
Updates**. Checking sends GitHub an ordinary download request; nothing about you or your data is
sent. Development runs (`npm start`) never update.

## Backup and restore

In **Settings → Your data**:

- **Save a backup…** writes your favorites, bar, notes, recipe versions, your own drinks and bar
  items, party plan, tasting log, bottle details and preferences (including your theme) to a
  JSON file you choose.
  Backups never include your API key or the recipe cache. Photos of your own drinks aren't
  included either.
- **Automatic backups** save the same file daily or weekly to a folder you choose (a synced
  folder works well), and keep the newest 10. Only files the app named
  (`The Drinker auto-backup ….json`) are ever removed. **Back up now** saves one straight away.
- **Restore from a backup…** shows what the file contains, then replaces your current data
  once you confirm. **Undo last restore** brings back what you had before.

Restore also accepts a copy of the old browser version's data. To make one, open the old
version in your browser, open the developer console (F12), run
`copy(JSON.stringify(localStorage))`, paste the result into a text file saved as `.json`, and
restore that file.

Restored data is checked before it is saved: unknown fields and invalid entries are dropped.

## Project layout

```text
electron/
  main.cjs             Window (and its remembered size), app:// file serving, IPC, network guard
  preload.cjs          The window.drinker bridge exposed to the page
  catalog-service.cjs  TheCocktailDB import, caching and retry throttling
  key-store.cjs        Encrypted API key storage
  photo-cache.cjs      Recipe photos saved on disk for offline use
  updater.cjs          Automatic updates from GitHub Releases
  auto-backup.cjs      Scheduled backups to a chosen folder, keeping the newest 10
scripts/
  check-syntax.cjs     Syntax-checks every page script and Electron file (npm run check)
src/
  index.html, style.css           Page structure and styles
  Page scripts share one scope and load in the order index.html lists them:
  starters.js          Built-in starter recipes
  core.js              Shared state, storage helpers, sorting and duplicate hiding
  side-panels.js       Collapsible sidebars that become drawers in narrow windows
  theme.js             Applies the saved theme before the page draws; the theme switch
  catalog-load.js      Loading recipes from the main process
  collection.js        Drinks view: cards, filters, search, sort, paging
  home-view.js         The top of Drinks: ready tonight, one away, favorites
  recipe.js            Recipe dialog content
  editors.js           Version and drink editors, notes, photos of your drinks
  mixing.js            Mixing mode, scaling, bar-side mode
  settings.js          Settings: API key, backup and restore, automatic backups
  bar-view.js          My bar view and bottle details
  journal-view.js      Tasting log and suggestions
  creations-view.js    My creations view
  party-view.js        Party planner view and PDFs
  offline.js           Settings: offline recipes and photos
  updates.js           Settings: updates, and the Restart to update button
  boot.js              Section navigation and startup (loaded last)
  catalog.js           Recipe normalization, spirit classification, measure scaling
  bar.js               Ingredient aliases, availability matching, what to buy next
  personal.js          Notes and personal-version model
  custom.js            Your own drinks and bar items
  party.js             Party plan, shopping list and batching math
  journal.js           Tasting log validation, stats and suggestions
  bottles.js           Bottle details, keeping times and cost per drink
  backup.js            Backup file format, validation and restore
test/                  node:test unit tests
```

## Security notes

- The page runs sandboxed with context isolation and no Node access. It talks to the app only
  through the functions in `preload.cjs`.
- A Content-Security-Policy allows scripts and images only from the app itself. Photos are
  fetched by the main process, only from TheCocktailDB's image paths, and served from disk.
- Updates come only from this repository's GitHub Releases, over HTTPS, and are checked against
  the SHA-512 hash in `latest.yml`. Builds are not code-signed yet.
- External links open in your default browser; the window can't navigate away from the app.

## License

[MIT](LICENSE). Recipes and photos belong to TheCocktailDB and its contributors and are not
covered by this license.
