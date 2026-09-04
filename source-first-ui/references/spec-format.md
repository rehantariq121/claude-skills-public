# sheet.mjs spec format

`sheet.mjs <spec.json> [--out sheet.html]` renders one of three modes. In every
mode each candidate gets a number badge, and every candidate is rendered once
per ground so a set that only survives on dark is caught.

## Shared top-level fields

| Field | Meaning |
|---|---|
| `mode` | `icons`, `fonts` or `raw` |
| `title` | shown at the top of the sheet |
| `note` | one line under the title |
| `bg` / `fg` / `accent` / `muted` | override the default dark ground |
| `grounds` | full control: an array of `{name, bg, fg, accent, muted}`. When absent, a dark ground and a light ground are both rendered. |
| `candidates` | the array being compared |

## mode: icons

```json
{
  "mode": "icons",
  "title": "Property portal nav icons",
  "bg": "#0e1116", "fg": "#e6e8ea", "accent": "#3d8f5f",
  "candidates": [
    {
      "label": "ph  (Phosphor)",
      "meta": "MIT - ok for commercial use | 9072 icons | 24px grid",
      "resolved": "ph:house  ph:magnifying-glass  ph:heart  ph:user",
      "icons": { "home": "<svg …>", "search": "<svg …>" }
    }
  ]
}
```

`icons` maps a role name to raw SVG markup. Width and height attributes are
stripped and `fill="currentColor"` is forced, so the glyph inherits the ground.

Each candidate renders as: the same glyph set at 16px, 20px and 24px; a filled
button and a ghost button; a five-item nav row; and one line of body copy with
the icon set inline. Those are the four places an icon is actually seen.

`resolved` is printed verbatim in monospace. Always fill it in - it is how a
wrongly auto-resolved glyph gets caught in writing as well as by eye.

Build this automatically with `icons.mjs sheet` rather than by hand.

## mode: fonts

```json
{
  "mode": "fonts",
  "headline": "the project's real headline, not a pangram",
  "body": "the project's real body copy, long enough to wrap twice",
  "numbers": "Rs 4,250,000  ·  3 bed  ·  2 bath  ·  1,850 sq ft",
  "eyebrow": "",
  "candidates": [
    {
      "family": "Crimson Pro",
      "headlineWeight": 700,
      "bodyWeight": 400,
      "fallback": "Georgia, serif",
      "meta": "Serif, variable | popularity #61 | 8 weights"
    }
  ]
}
```

The families are loaded from `fonts.googleapis.com` with only the two weights
named, so the sheet stays fast. Use the project's real copy - a pangram hides
exactly the problems worth finding, such as a headline that runs to three lines
or numerals that turn out to be old-style on a page whose main content is price.

Build this automatically with `fonts.mjs sheet`.

## mode: raw

```json
{
  "mode": "raw",
  "candidates": [
    { "label": "Card A - registry block", "meta": "@shadcn/card", "html": "<div>…</div>" }
  ]
}
```

For anything the other two modes do not cover: candidate components pulled from
a registry, two layout options, three button treatments. The `html` is injected
as-is inside the ground, so it inherits `--bg`, `--fg`, `--accent` and `--muted`.
