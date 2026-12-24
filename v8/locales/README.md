# MANNA locales

The English string **is the translation key**. Every file maps
`"English text": "translated text"` — in `en/` the value equals the key.

## Layout

- `locales/locales.json` — the registry: available languages and their files.
- `locales/en/*.json` — the English source, grouped by domain:

| File | Covers |
|---|---|
| `boot.json` | boot loader, start menu, tribe blessings, icons/labels |
| `ui.json` | static text from `index.html` (menus, overlays, buttons, titles) |
| `citygate.json` | the city-gate intro: codex, petitions, ranks |
| `hud.json` | HUD labels, map cards, lore intros |
| `muster.json` | daily roles, camp needs, tribe tables |
| `trials.json` | cases before the elders, verdicts, complaints |
| `encounters.json` | foe camps, war councils, raids |
| `siege.json` | tactical battle engine text |
| `survival.json` | pause, settings, about, controls hints |
| `havens.json` | market, traders, goodwill |
| `gameplay.json` | vitals, vitals messages, world feedback |
| `world.json` | world engine messages (move, build, weather) |
| `save.json` | save/load messages |
| `overlays.json` | shared overlay chrome |
| `weekly.json` | weekly report bands |

- `locales/fragments/*.json` — **worksheet, not a locale**: strings that
  carry markup or string-concatenation splits. Each needs its call site
  refactored to `t('{name} approaches from the {dir}!')` placeholder form
  before it can be translated. Do not translate these in place.

## Runtime

`js/i18n.js` (loaded first) exposes the global `t(text, vars)`:

```js
t('Punished — order restored.');
t('{name} approaches from the {dir}!', { name: 'Amalek', dir: 'north' });
```

- Unknown strings fall back to the key itself (English), so adopting `t()`
  at call sites is progressive and never blanks the UI.
- `I18N.setLocale('pt')` switches language and re-applies static markup
  marked `data-i18n="English text"` (and `data-i18n-title`/`data-i18n-aria`).
- The chosen language is persisted in `localStorage` (`manna-locale`).

## Languages

- `en` — English (source).
- `es` — Español (values translated; keys stay English).
- `he` — עברית (Hebrew localization draft; right-to-left, locale code he). Runtime reads the same stable English keys, including court data and yearly narrative. Use the Settings language picker or `?lang=he`.
- Missing localized strings fall back to English. Direct Hebrew Scripture excerpts use the original Hebrew source, not a translation of the KJV.

## Adding a language

1. Copy `locales/en/` to `locales/<lang>/`.
2. Translate the **values** (keep keys as English).
3. Add the language to `locales/locales.json` with its file list.

## Regenerating the English catalog

After editing game text, refresh the extraction:

```sh
node scripts/extract-strings.mjs   # scans js sources -> /tmp/i18n-catalog.json
node scripts/curate-strings.mjs    # writes locales/en + locales/fragments
node scripts/scan-unwrapped.mjs    # audits: prose at UI sinks not yet inside t() (want: 0 pure-prose)
node scripts/wrap-sinks.mjs        # codemod: wraps say()/toast() literals + template quasi prose in t()
python3 - <<'EOF'                  # refresh ui.json from index.html
import re, html, json
src = open('index.html').read()
strings = set()
for raw in re.findall(r'>([^<>]+)<', src):
    t = html.unescape(raw).strip()
    if re.search(r'[A-Za-z]{2}', t) and not re.fullmatch(r'[\s\d.,:%+\-–—·|/()]+', t) and '{' not in t and '@' not in t:
        strings.add(t)
for attr in ('title', 'aria-label', 'placeholder'):
    for raw in re.findall(attr + r'="([^"]+)"', src):
        t = html.unescape(raw).strip()
        if re.search(r'[A-Za-z]{2}', t) and '{' not in t:
            strings.add(t)
out = {t: t for t in sorted(strings) if not re.match(r'^(YEAR|MANNA|SW|N|E|S|W|NE|SE|NW)$', t)}
json.dump(out, open('locales/en/ui.json','w'), indent=2, ensure_ascii=False)
open('locales/en/ui.json','a').write('\n')
EOF
```

The scripts never overwrite hand-edits of translated values in other
languages — they only regenerate `en/` and `fragments/`.

## Already-external text

Lore prose, tribe blessings and scripture references live in their own data
files — `js/lore/locations.json`, `js/lore/foes.json` and `js/tribes.json` —
and are translated directly in those files (or duplicated per language with
a locale switch, when needed).

## Campaign story events

- `locales/events/en.json` and `locales/events/es.json` hold all story titles,
  introductions, references, decisions, Scripture reveals and story panel UI.
- These catalogs use stable `story.<event-id>.<field>` keys (not English prose
  as keys), because narrative wording may change without changing saved IDs.
- `locales.json` explicitly registers each event catalog; the loader preloads
  English for fallback and fetches the selected language. Both files must have
  matching keys, tested by `tests/story-events.test.mjs`.
- Dates and numeric outcomes are defined in `js/game/00-story-data.js`; never
  duplicate them in locale files. Add choices in both languages when changing
  the gameplay registry.
- Do not put event prose inside `locales/fragments`. That folder remains the
  locale-independent extraction/refactoring worksheet described above.

Hebrew review: `examples/text-qa-he.html`. The Hebrew source files and yearly story catalogues are reviewable independently from English and Spanish.

Arabic (`ar`) is the fourth locale. See `ar/README.md` for source and review limitations; `examples/text-qa-ar.html` is the offline Arabic text reviewer.
