# The Drinker — product outline

Working title · Initial concept · October 27, 2026

## Concept

A bartender’s handbook for discovering, learning, and making mixed drinks. A searchable card collection puts the recipe and method within reach without a long article. “Bartender” or “cocktail companion” describes this alcohol focus more precisely than “barista,” while keeping the approachable handbook spirit.

## Audience and jobs

- Home bartender: find an appealing drink and make it confidently.
- Learner: understand ingredients, techniques, glassware, and balanced recipes.
- Host: find drinks using bottles and mixers already on hand.

## First experience

Open the collection → filter by base spirit or search an ingredient → open a drink → check quantities and method → save it for next time.

## PoC scope (implemented)

- Twelve classic cocktail cards with original CSS drink illustrations.
- Base filters: gin, whiskey, tequila, rum, vodka, aperitif.
- Search by drink name, spirit, or ingredient; combine with other filters.
- Recipe dialog with quantities, glassware, technique, and instructions.
- Ounce/milliliter display (approximate 30 ml per oz).
- Saved favorites stored in this browser, with a saved collection view.
- Ingredient checklist: exact ingredient matching, including listed garnishes. Ice and water assumed; no substitutions inferred.
- Responsive layout and keyboard-operable controls.

## Content model

**Drink:** stable ID, name, aliases, base category, description, ingredients, method, instructions, glassware, garnish, tags, serving size, source, editorial status.

**Ingredient:** stable ID, display name, category, aliases, optional status, approved substitutes, alcohol status.

**Recipe ingredient:** ingredient ID, numeric quantity, unit, preparation note, optional flag.

**User collection:** saved drink IDs, pantry ingredient IDs, measurement preference. Browser-local initially; accounts and sync can follow.

## MVP after the PoC

1. Validate the concept and working name; decide between home-bar learning and professional quick reference.
2. Curate and source 30–50 recipes. Review ratios, garnish requirements, ingredient names, and recipe variants before treating the collection as authoritative.
3. Move seed data into a structured content file with a schema. Add ingredient pages and a short technique glossary.
4. Improve pantry matching: optional garnishes, approved substitutions, and “missing one ingredient” results.
5. Add sorting, flavor/technique filters, persistent unit settings, recipe sharing, and tested mobile accessibility.
6. Evaluate installable/offline support. Add a backend only when shared collections, editing, or sync require it.

## Later possibilities

Zero-proof drinks, batching and serving calculators, personal recipe notes, bottle inventory, guided learning, and user-created recipes. Exclude shopping, purchasing, and nutrition/ABV estimates from the initial release.

## Design direction

Warm paper, forest-green ink, orange accents, editorial serif titles, and simple glass illustrations. Prioritize recipe readability and fast scanning. Keep decorative imagery separate from recipe instructions.

## Validation and open decisions

- Can a first-time visitor find and open a useful recipe in under 30 seconds?
- Does pantry matching explain why a recipe is excluded?
- Are measurements and methods readable while preparing a drink on a phone?
- Choose recipe sourcing and attribution policy, preferred measurement precision, and treatment of optional garnishes.
- Decide whether “base spirit” should support multiple bases and finer whiskey/rum categories.

## Recipe integration — implemented October 27, 2026

The collection now imports recipes and photos automatically from TheCocktailDB through a local server endpoint. A bounded list of classic names and spirit searches seeds discovery; this does not import the entire provider database. Cards, ingredient checklists, and spirit filters are generated from the resulting recipes. Source links appear in recipe details and the footer. Original illustrations remain as missing/failed-image fallbacks.

The server caches recipes for 24 hours, retains stale recipes during upstream failures, and avoids duplicate simultaneous refreshes. Browser caching makes the last download available before the next request. Original favorite IDs survive replacement of same-named starter recipes. Unit preference now persists. Mixed-spirit drinks can match multiple filters. Automated checks cover normalization, supported measurement conversions, deduplication, caching, and offline recovery.

## PoC limitations

Imported recipes still benefit from editorial review. Twelve hand-authored starter recipes remain as an initial offline fallback. No accounts, general substitution engine, or hosted deployment. Favorites, notes, recipe versions, and bar inventory are device/browser-local and may be lost if browser data is cleared. Fonts and photos need network access unless already browser-cached. Alias and family matching uses a conservative maintained list; it does not infer arbitrary substitutions. Descriptive measures remain in their original units. API subscriptions, attribution, and image rights need review before production release.

## My bar and mixing — implemented October 27, 2026

- Persistent searchable ingredient inventory with selected chips and a stocked/ready summary.
- Independent filters for all recipes, can make now, and missing exactly one required ingredient.
- Alias normalization, one-way spirit-family matching, missing ingredient labels, and recipe explanations for family matches.
- Persistent optional-garnish policy; required juices remain required. Ice and plain water assumed.
- Large mixing view with ingredient and source-instruction checklists, progress, reset, units, and serving adjustment.
- Safe scaling of supported quantities; unsupported descriptive measures shown per serving. No volume inventory or equipment-capacity inference.
- Automated checks for matching direction, aliases, garnish handling, missing counts, sentence splitting, and scaling precision, alongside the existing import/cache checks.

## Personal handbook — implemented October 27, 2026

- Auto-saved notes per drink, visible in recipe details and mixing mode.
- Multiple named personal versions with editable ingredients/amounts, glassware, method, and preparation instructions.
- A preferred version used by default across collection cards, search, spirit classification, pantry availability, and mixing.
- Original source recipe always selectable; preference can be restored to the original without deleting personal versions.
- Version validation, explicit save/cancel, editor close protection, and delete/undo within the open recipe.
- Notes and versions persist independently of imported recipe snapshots. No account or cross-device sync yet.

## Desktop app — implemented December 9, 2026

- Packaged as an Electron app; the local Node server is gone. The interface is served from a
  private `app://drinker` origin, so saved data stays stable across builds.
- Users bring their own TheCocktailDB API key. It is verified, encrypted with the OS credential
  store, and only used by the main process. Without a key, only the starter recipes show and
  recipe photos are blocked.
- Fixes: no repeated provider requests after a partial import (one-hour retry window), the open
  recipe survives a refresh that drops it, the saved count matches visible drinks, a vanished
  spirit filter resets, the catalog no longer fills browser storage, flavored liqueurs no
  longer count as base spirits, and clearing the shelf can be undone.
