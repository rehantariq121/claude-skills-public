# Licences, in one line each

Not legal advice. This settles roughly ninety-five percent of the calls that
come up when picking a typeface, an icon set or a UI dependency for client work.
Anything not on this list, or anything a client's own legal team has an opinion
about, goes to them.

## Safe to ship in client work

| Licence | What it means in practice |
|---|---|
| **MIT** | Do anything. Keep the copyright line somewhere in the source. The default for icon sets and npm packages. |
| **Apache 2.0** | Like MIT, plus an explicit patent grant. Slightly safer for a company than MIT, never worse. |
| **SIL Open Font Licence (OFL) 1.1** | The standard font licence. Use it anywhere, embed it, subset it, self-host it. You may **not** sell the font file itself, and a modified version must keep the OFL. Almost every Google font. |
| **ISC / BSD-2 / BSD-3** | MIT with different wording. Fine. |
| **CC0 / Unlicense / Public domain** | No conditions at all. |
| **CC BY 4.0** | Fine, but you must credit the author somewhere visible - a colophon or an about page. Check the client will accept a credit line before choosing this. |
| **Fontshare Free Licence** | Free for commercial use, personal and client work included. Self-host the files; do not resell them. |

## Never ship in client work

| Licence | Why |
|---|---|
| **CC BY-NC** (any non-commercial) | A client site is commercial by definition. No exceptions, no matter how good the icons are. |
| **CC BY-ND** | No derivatives - you cannot recolour or resize the asset, which is what using it means. |
| **GPL / AGPL** on a shipped front-end library | The copyleft can reach your client's own code. AGPL reaches it even for a hosted service. Get legal sign-off or pick something else. |
| **"Free for personal use"** | Not a licence, a trap. Common on free font sites. |
| **Unknown / unstated** | Treat as "no". An unstated licence is not permission. |

## Special cases that catch people out

- **Brand fonts.** Google Sans, Product Sans, Inter Display's owner-specific
  cuts. They are on Google Fonts and they still belong to their owner. `fonts.mjs`
  flags these with `BRAND FONT`; never ship one.
- **Icon sets with a mixed licence.** Some Iconify collections are MIT for the
  code and something else for the artwork. When `icons.mjs families` prints
  `CHECK MANUALLY`, open the licence URL before shipping.
- **Font Awesome.** The free tier is a mix of CC BY 4.0 (icons), SIL OFL (fonts)
  and MIT (code). Legal to use, but attribution applies, and it is the single
  most obviously default icon choice in existence - `field.mjs` reports it as a
  template tell for a reason.
- **Self-hosting versus CDN.** OFL and the Fontshare licence both allow
  self-hosting, which is what a production site should do. A CDN link leaks
  visitor requests to a third party, which matters for a privacy policy.
- **Subsetting.** Allowed under OFL and Fontshare. Do it - a Latin+Arabic
  subset of a large family can be a tenth of the full download.

## What to write in DESIGN.md

State the licence by name for every shipped asset, plus the URL of the licence
page. `tokens.mjs` does this automatically. Two things it deliberately does not
claim:

- Google does not publish a per-family licence in its metadata feed, so the
  family's own licence page is cited rather than a licence being guessed.
- An Iconify collection's licence is read live from the Iconify API at freeze
  time, so it reflects what the set says today, not what it said when this
  file was written.
