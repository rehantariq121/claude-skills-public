# Market profiles

The one thing in this skill that cannot be fetched, measured or derived.

A registry can tell you that a typeface has five weights. It cannot tell you
that a gold gradient reads as "scam" to a Lahore property buyer while the same
gradient reads as "premium" to a Dubai one. That knowledge sits in one place -
the person who knows the market - and it is lost at the end of every session
unless it is written here.

**Write a profile once, and every future project in that market reads it.**

Phase 2 uses these as hard filters, the same way `hard_no` from the brief is a
hard filter. Phase 4 checks the chosen direction against them before it is
frozen.

---

## How to add one

Copy the block, fill it in, keep it short. Guesses are worse than gaps - leave a
line out rather than inventing it. Mark anything uncertain with `(unverified)`
so the next run knows not to lean on it.

```markdown
## <market name>

- **Trust comes from**:
- **Distrust comes from**:
- **Colour meaning**:
- **Script and language**:
- **Device reality**:
- **Money format**:
- **What everyone already does**:  (from field notes - the thing to break)
- **Non-obvious**:
```

---

## Pakistan - residential property

Written 2026-09-03 from field research on zameen.com, graana.com and ilaan.com,
plus the project brief. Everything not measured is marked.

- **Trust comes from**: real photographs of the actual unit, not renders; a
  named agent with a visible phone number; a WhatsApp button rather than a
  contact form; society and phase named exactly ("DHA Phase 6", "Bahria Town").
- **Distrust comes from**: stock photography; a form that asks for details
  before showing a price; prices given as "on request"; renders presented as
  photos.
- **Colour meaning**: green reads as established and safe - and is therefore
  crowded, zameen.com owns `#33a137`. Red is used by graana (`#e85451`) and
  ilaan (`#fb003a`). *(unverified)* gold gradients read as low-trust rather than
  premium in this market.
- **Script and language**: English and Urdu together, Urdu right-to-left. The
  Latin face and the Urdu face must be chosen separately - zameen.com pairs Lato
  with NotoNashkh for exactly this reason. Setting English in an Arabic-script
  face is the typographic equivalent of a wrong icon.
- **Device reality**: mobile-first is not a nice-to-have. Design the phone view
  first and let the desktop follow.
- **Money format**: `Rs 4,250,000` - full figure, comma separated, no
  abbreviation. Area in marla and kanal, not square feet. A monthly equivalent
  next to the total helps ("or Rs 42,000 / month").
- **What everyone already does**: 6-8px corner radius, hard shadows, a geometric
  or humanist sans (Lato, Poppins, Open Sans), a green or red accent, a carousel
  on the home page. All three sites measured have no consistent radius language
  at all - between 11 and 29 different radii each.
- **Non-obvious**: the price is the headline, not the property name. On a card,
  the number has to win the eye before the photograph does, even when the brief
  says photo-first.

---

## United States - residential property (realtor.com tier)

Written 2026-09-03 from measuring realtor.com live. Recorded because Pakistani and
Gulf portals now name it as the craft bar, so it gets copied from memory - usually
wrongly.

- **Trust comes from**: a named agent tied to a licence number; the listing status
  said plainly; photograph count on the card.
- **Distrust comes from**: a price with no date beside it; a listing that cannot say
  when it was last touched.
- **Colour meaning**: one saturated brand colour used *once* per screen reads
  confident. realtor.com puts `#D92228` on exactly two backgrounds in the whole
  first screen - the logo and the Search button - and everything else is neutral.
- **The neutrals are WARM, and this is the thing everyone gets wrong.**
  `#1A1816 / #2C2925 / #3F3B36 / #726A60` - red channel above green above blue at
  every step. Copying the layout with a cool blue-grey ramp reproduces none of the
  feeling.
- **Shape**: exactly two roles. Pill (32-48px) for anything you press or type into,
  16px for anything holding content. Nothing in between, ever.
- **Depth**: no resting shadow anywhere. Zero box-shadows across 400 elements on the
  homepage. Only genuinely floating things get light, and then it is 4px with no
  spread.
- **Type**: one family for everything, with a hard jump - 48px/700 at -0.035em
  against 14px body, almost nothing between. Timid mid sizes are what makes a
  portal look generic.
- **The move worth stealing**: the hero carries ONE natural-language search field
  instead of a four-to-eight-field filter row, and that field goes sticky at the top
  for the rest of the page.
- **Non-obvious**: their 14px body does not travel. It suits a US desktop audience
  and fails an older buyer on a phone. Take the scale jump, not the floor.

---

## Add the next one here

No other market has been profiled. When a project starts in one, fill in the
template above before Phase 2 rather than after - a profile written afterwards
just describes what was already built.
