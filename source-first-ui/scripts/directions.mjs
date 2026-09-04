#!/usr/bin/env node
// directions.mjs - Phase 2: build three COMPLETE design directions, not a list
// of loose picks.
//
// The reason generated interfaces look assembled rather than designed is that
// each decision is made alone: a font, then separately an icon set, then
// separately a radius. Nothing agrees with anything. A designer does not work
// that way - they commit to a stance and every value falls out of it. Sharp
// corners want a hard shadow and a grotesque; soft corners want a soft shadow
// and a humanist. Mixing them is what "AI-made" looks like.
//
// So this script generates whole systems from archetypes, then constrains them:
//
//   * the BRIEF decides which archetypes are even eligible
//   * the FIELD NOTES force at least one direction to break the market baseline
//   * ROTATION MEMORY blocks whatever the last project used
//   * COMPETITOR FONTS are banned outright - if zameen.com runs Lato, we do not
//   * CONTRAST is fixed automatically, so no direction can be born inaccessible
//
//   directions.mjs make [--brief design/BRIEF.md] [--count 3] [--out design/directions.json]
//   directions.mjs archetypes                     the stances and what each is for
//   directions.mjs show <id> [--file ...]

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));
const FIELD = process.env.FIELD_STATE || resolve(join(HERE, "..", "state", "field"));
const PICKS = process.env.PICKS_STATE || resolve(join(HERE, "..", "state", "picks.json"));

function args(argv) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags[key] = true;
      else { flags[key] = next; i++; }
    } else rest.push(a);
  }
  return { flags, rest };
}

const str = (v, d = "") => (v === undefined || v === true ? d : String(v));

// ---------------------------------------------------------------- colour maths
// Contrast is a constraint, not a review step. A direction that cannot hit
// WCAG AA is repaired here rather than shipped and audited later.

const toRgb = (h) => {
  const s = String(h).replace("#", "");
  const v = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (r, g, b) => "#" + [r, g, b].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("");
const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
const luminance = (hex) => { const p = toRgb(hex); return 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]); };
const contrast = (a, b) => {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};
// Mix in linear light, not in sRGB - mixing sRGB directly is what produces the
// muddy grey midpoints that make generated palettes look dirty.
const mix = (a, b, t) => {
  const pa = toRgb(a), pb = toRgb(b);
  const f = (x, y) => Math.round(255 * Math.pow(lin(x) * (1 - t) + lin(y) * t, 1 / 2.4) * 1.055 - 0.055 * 255);
  const chan = (x, y) => {
    const v = lin(x) * (1 - t) + lin(y) * t;
    const s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
    return s * 255;
  };
  void f;
  return toHex(chan(pa[0], pb[0]), chan(pa[1], pb[1]), chan(pa[2], pb[2]));
};

function toHsl(hex) {
  const p = toRgb(hex).map((v) => v / 255);
  const mx = Math.max.apply(null, p), mn = Math.min.apply(null, p), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === p[0]) h = ((p[1] - p[2]) / d + (p[1] < p[2] ? 6 : 0));
    else if (mx === p[1]) h = (p[2] - p[0]) / d + 2;
    else h = (p[0] - p[1]) / d + 4;
    h *= 60;
  }
  const l = (mx + mn) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return [h, s, l];
}

function fromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const t = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return toHex((t[0] + m) * 255, (t[1] + m) * 255, (t[2] + m) * 255);
}

// Walk lightness until the pair clears AA. Hue and saturation are the brand;
// lightness is negotiable, so lightness is what moves.
function fixContrast(fg, bg, target) {
  if (contrast(fg, bg) >= target) return fg;
  const hsl = toHsl(fg);
  const bgLight = luminance(bg) > 0.4;
  for (let i = 1; i <= 40; i++) {
    const l = bgLight ? Math.max(0, hsl[2] - i * 0.02) : Math.min(1, hsl[2] + i * 0.02);
    const c = fromHsl(hsl[0], hsl[1], l);
    if (contrast(c, bg) >= target) return c;
  }
  return bgLight ? "#111111" : "#ffffff";
}

const chroma = (hex) => { const p = toRgb(hex); return Math.max.apply(null, p) - Math.min.apply(null, p); };

// ---------------------------------------------------------------- archetypes
// Eight stances. Each is internally coherent by construction - the radius, the
// shadow, the border weight, the type category and the icon feel are chosen
// together because that is what makes a system read as one thing.

const ARCHETYPES = [
  {
    id: "swiss-utility",
    stance: "Precise and unfussy. Nothing decorative survives; the grid does the work.",
    radius: 2, radiusName: "2px", shadow: "none", border: 1, density: "tight",
    space: 4, scale: 1.2, baseSize: 15, headingWeight: 600, tracking: "-0.01em",
    typeDisplay: { category: "Sans Serif", classification: "grotesque" },
    typeText: { category: "Sans Serif", classification: "grotesque" },
    icons: ["tabler", "carbon", "radix-icons", "lucide"],
    accentHue: null, groundMode: "light", chromaTarget: 0.55,
    goodFor: ["Business buyer / investor", "Internal staff / admin", "Developer / technical"],
    goodForCard: ["Price / number", "Location / category"],
  },
  {
    id: "warm-editorial",
    stance: "Reads like a printed page. Serif headline, ruled lines, generous air, no boxes.",
    radius: 0, radiusName: "0", shadow: "none", border: 1, density: "airy",
    space: 8, scale: 1.333, baseSize: 17, headingWeight: 500, tracking: "-0.02em",
    typeDisplay: { category: "Serif" },
    typeText: { category: "Sans Serif", classification: "humanist" },
    icons: ["ph", "iconoir", "lucide", "solar"],
    accentHue: null, groundMode: "paper", chromaTarget: 0.4,
    goodFor: ["End customer / family"],
    goodForCard: ["Photo", "Person / seller name"],
  },
  {
    id: "civic-solid",
    stance: "Sturdy and official. High legibility, strong colour blocking, nothing clever.",
    radius: 6, radiusName: "6px", shadow: "tight", border: 1, density: "normal",
    space: 4, scale: 1.25, baseSize: 16, headingWeight: 700, tracking: "-0.015em",
    typeDisplay: { category: "Sans Serif", classification: "humanist" },
    typeText: { category: "Sans Serif", classification: "humanist" },
    icons: ["ph", "material-symbols", "tabler", "mingcute"],
    accentHue: null, groundMode: "light", chromaTarget: 0.6,
    goodFor: ["End customer / family", "Internal staff / admin"],
    goodForCard: ["Photo", "Location / category"],
  },
  {
    id: "quiet-premium",
    stance: "Expensive by restraint. Almost no colour, small type, enormous white space.",
    radius: 4, radiusName: "4px", shadow: "none", border: 1, density: "airy",
    space: 8, scale: 1.25, baseSize: 15, headingWeight: 400, tracking: "-0.025em",
    typeDisplay: { category: "Serif" },
    typeText: { category: "Sans Serif", classification: "grotesque" },
    icons: ["iconoir", "ph", "lucide", "radix-icons"],
    accentHue: null, groundMode: "paper", chromaTarget: 0.25,
    goodFor: ["End customer / family", "Business buyer / investor"],
    goodForCard: ["Photo", "Person / seller name"],
  },
  {
    id: "dense-data",
    stance: "Built for scanning fifty rows. Tabular numerals, tight rows, borders not shadows.",
    radius: 3, radiusName: "3px", shadow: "none", border: 1, density: "tight",
    space: 4, scale: 1.2, baseSize: 14, headingWeight: 600, tracking: "0",
    typeDisplay: { category: "Sans Serif", classification: "grotesque" },
    typeText: { category: "Sans Serif", classification: "grotesque" },
    icons: ["tabler", "carbon", "lucide", "radix-icons"],
    accentHue: null, groundMode: "light", chromaTarget: 0.5,
    goodFor: ["Business buyer / investor", "Internal staff / admin", "Developer / technical"],
    goodForCard: ["Price / number"],
  },
  {
    id: "sharp-brutal",
    stance: "Loud and confident. Zero radius, hard offset shadow, heavy type, big blocks.",
    radius: 0, radiusName: "0", shadow: "hard", border: 2, density: "normal",
    space: 4, scale: 1.414, baseSize: 16, headingWeight: 800, tracking: "-0.03em",
    typeDisplay: { category: "Sans Serif", classification: "grotesque" },
    typeText: { category: "Sans Serif", classification: "grotesque" },
    icons: ["tabler", "mingcute", "ph", "carbon"],
    accentHue: null, groundMode: "light", chromaTarget: 0.85,
    goodFor: ["End customer / family", "Developer / technical"],
    goodForCard: ["Price / number", "Photo"],
  },
  {
    id: "night-tech",
    stance: "Dark ground first. The content glows; the chrome disappears.",
    radius: 8, radiusName: "8px", shadow: "soft", border: 1, density: "normal",
    space: 4, scale: 1.25, baseSize: 15, headingWeight: 600, tracking: "-0.02em",
    typeDisplay: { category: "Sans Serif", classification: "grotesque" },
    typeText: { category: "Sans Serif", classification: "grotesque" },
    icons: ["ph", "tabler", "solar", "lucide"],
    accentHue: null, groundMode: "dark", chromaTarget: 0.7,
    goodFor: ["Developer / technical", "Business buyer / investor"],
    goodForCard: ["Price / number", "Location / category"],
  },
  {
    id: "soft-consumer",
    stance: "Friendly and rounded. This is what almost every generated site already looks like.",
    radius: 14, radiusName: "14px", shadow: "soft", border: 0, density: "normal",
    space: 4, scale: 1.25, baseSize: 16, headingWeight: 600, tracking: "-0.02em",
    typeDisplay: { category: "Sans Serif", classification: "geometric" },
    typeText: { category: "Sans Serif", classification: "geometric" },
    icons: ["ph", "solar", "mingcute", "lucide"],
    accentHue: null, groundMode: "light", chromaTarget: 0.65,
    goodFor: ["End customer / family"],
    goodForCard: ["Photo"],
    warn: "This is the default look of generated interfaces. Only ship it if the field notes show the market is NOT already doing it.",
  },
];

// -------------------------------------------------------------------- sources

const GOOGLE_META = "https://fonts.google.com/metadata/fonts";

// Fontshare is the single highest-value escape from the Google Fonts pool: free
// for commercial use, real foundry faces, and none of them are the six families
// every generated site already uses. Curated rather than fetched because the
// list is small, stable, and each entry needs a category we can reason about.
const FONTSHARE = [
  { family: "Satoshi", category: "Sans Serif", classifications: ["grotesque"], weights: [300, 400, 500, 700, 900] },
  { family: "General Sans", category: "Sans Serif", classifications: ["grotesque"], weights: [300, 400, 500, 600, 700] },
  { family: "Switzer", category: "Sans Serif", classifications: ["grotesque"], weights: [300, 400, 500, 600, 700, 800] },
  { family: "Cabinet Grotesk", category: "Sans Serif", classifications: ["grotesque"], weights: [400, 500, 700, 800, 900] },
  { family: "Clash Display", category: "Display", classifications: ["grotesque"], weights: [400, 500, 600, 700] },
  { family: "Chillax", category: "Sans Serif", classifications: ["geometric"], weights: [300, 400, 500, 600] },
  { family: "Supreme", category: "Sans Serif", classifications: ["grotesque"], weights: [300, 400, 500, 700, 800] },
  { family: "Ranade", category: "Sans Serif", classifications: ["humanist"], weights: [300, 400, 500, 700] },
  { family: "Synonym", category: "Sans Serif", classifications: ["humanist"], weights: [300, 400, 500, 600, 700] },
  { family: "Author", category: "Serif", classifications: ["transitional"], weights: [400, 500, 600, 700] },
  { family: "Sentient", category: "Serif", classifications: ["oldstyle"], weights: [300, 400, 500, 700] },
  { family: "Gambetta", category: "Serif", classifications: ["oldstyle"], weights: [400, 500, 600, 700] },
  { family: "Zodiak", category: "Serif", classifications: ["didone"], weights: [300, 400, 500, 700, 800] },
  { family: "Bespoke Serif", category: "Serif", classifications: ["transitional"], weights: [300, 400, 500, 700, 800] },
  { family: "Boska", category: "Serif", classifications: ["didone"], weights: [300, 400, 500, 700, 900] },
  { family: "Erode", category: "Serif", classifications: ["humanist"], weights: [300, 400, 500, 600, 700] },
  { family: "Panchang", category: "Display", classifications: ["geometric"], weights: [400, 500, 600, 700, 800] },
  { family: "Nippo", category: "Display", classifications: ["grotesque"], weights: [300, 400, 500, 600, 700] },
];

const fontshareSlug = (f) => f.toLowerCase().replace(/\s+/g, "-");

async function googleFonts() {
  try {
    const res = await fetch(GOOGLE_META, { headers: { "user-agent": "source-first-ui" } });
    if (!res.ok) throw new Error(res.status + "");
    const text = (await res.text()).replace(/^\)\]\}[^\n]*\n/, "");
    const meta = JSON.parse(text);
    return (meta.familyMetadataList || []).map((f) => {
      const w = new Set();
      for (const k of Object.keys(f.fonts || {})) { const m = k.match(/^(\d+)/); if (m) w.add(Number(m[1])); }
      return {
        family: f.family,
        source: "google",
        category: f.category,
        classifications: f.classifications || [],
        popularity: f.popularity == null ? 9999 : f.popularity,
        subsets: (f.subsets || []).filter((s) => s !== "menu"),
        weights: [...w].sort((a, b) => a - b),
        brand: f.isBrandFont === true,
      };
    });
  } catch (e) {
    process.stderr.write("! Google Fonts metadata unreachable (" + e.message + ") - Fontshare only\n");
    return [];
  }
}

// ------------------------------------------------------------------ selection

const SCRIPT_SUBSET = { urdu: "arabic", arabic: "arabic", hindi: "devanagari", bengali: "bengali", chinese: "chinese-simplified" };

function neededSubsets(languages) {
  const l = String(languages || "").toLowerCase();
  const out = new Set(["latin"]);
  for (const k of Object.keys(SCRIPT_SUBSET)) if (l.includes(k)) out.add(SCRIPT_SUBSET[k]);
  return [...out];
}

// A monospace face as body copy is the single most obvious "nobody looked at
// this" tell. Google's own category is unreliable here (Cascadia Mono is filed
// as a sans), so the name is checked too.
const isMono = (f) => f.category === "Monospace" || /\bmono|code|console|terminal|courier/i.test(f.family);

// Faces whose design centre is a non-Latin script. They are correct for the
// Urdu or Arabic half of a bilingual interface and wrong for the English
// headline - setting English in Lateef is the typographic version of a wrong
// icon: technically a font, visibly not the right one.
const isScriptFirst = (f) => {
  const s = f.subsets || [];
  const nonLatin = s.filter((x) => !/^latin/.test(x) && x !== "menu");
  return nonLatin.length > 0 && /arabic|hebrew|devanagari|thai|bengali|tamil/.test(nonLatin.join(" ")) && s.length <= 4;
};

function pickFont(pool, want, ctx) {
  const banned = ctx.banned;
  // Latin is chosen on Latin merit alone. A second, script-matched companion is
  // picked separately - that is how a bilingual interface is actually set.
  const need = ctx.scriptRole ? ctx.subsets : ["latin"];
  const scored = pool
    .filter((f) => !f.brand)
    .filter((f) => !banned.has(f.family.toLowerCase()))
    .filter((f) => (f.weights || []).length >= 3)
    .filter((f) => !isMono(f))
    .filter((f) => (ctx.scriptRole ? true : !isScriptFirst(f)))
    .filter((f) => {
      if (f.source !== "google") return need.length === 1;   // Fontshare is Latin-only
      return need.every((s) => (f.subsets || []).includes(s));
    })
    .filter((f) => !want.category || f.category === want.category ||
      (want.category === "Sans Serif" && f.category === "Display" && ctx.allowDisplay))
    .map((f) => {
      let s = 0;
      if (want.classification && !(f.classifications || []).includes(want.classification)) s += 30;
      // The anti-slop lever: a top-25 Google family is what every generated site
      // already ships. Push it far down rather than banning it outright, so it
      // can still win when nothing else clears the script requirement.
      if (f.source === "google" && f.popularity <= 25) s += 500;
      else if (f.source === "google" && f.popularity <= 60) s += 120;
      if (f.source === "fontshare") s -= 40;                  // deliberately favoured
      s += Math.random() * 12;                                // break ties differently each run
      return { f, s };
    })
    .sort((a, b) => a.s - b.s);
  return scored.length ? scored[0].f : null;
}

// ---------------------------------------------------------------- token build

function scaleSteps(base, ratio) {
  const up = [];
  let v = base;
  for (let i = 0; i < 5; i++) { v = v * ratio; up.push(Math.round(v)); }
  return { xs: Math.round(base / ratio), sm: Math.round(base / Math.pow(ratio, 0.5)), base, lg: up[0], xl: up[1], "2xl": up[2], "3xl": up[3], "4xl": up[4] };
}

const SHADOWS = {
  none: "none",
  tight: "0 1px 2px rgb(0 0 0 / 0.08)",
  soft: "0 2px 8px rgb(0 0 0 / 0.08), 0 1px 2px rgb(0 0 0 / 0.04)",
  hard: "3px 3px 0 var(--ink)",
  floating: "0 12px 32px rgb(0 0 0 / 0.14)",
};

function buildPalette(arch, accentSeed) {
  const dark = arch.groundMode === "dark";
  const paper = arch.groundMode === "paper";

  let hue, sat;
  if (accentSeed) { const h = toHsl(accentSeed); hue = h[0]; sat = Math.max(h[1], 0.35); }
  else { hue = Math.round(Math.random() * 360); sat = 0.55; }
  sat = Math.min(0.92, sat * (0.6 + arch.chromaTarget * 0.7));

  const ground = dark ? fromHsl(hue, 0.10, 0.07) : paper ? fromHsl(hue, 0.14, 0.965) : "#ffffff";
  const surface = dark ? fromHsl(hue, 0.09, 0.11) : paper ? fromHsl(hue, 0.10, 0.99) : fromHsl(hue, 0.10, 0.975);
  let ink = dark ? fromHsl(hue, 0.06, 0.94) : fromHsl(hue, 0.28, 0.12);
  let accent = fromHsl(hue, sat, dark ? 0.62 : 0.42);

  ink = fixContrast(ink, ground, 12);
  accent = fixContrast(accent, ground, 4.5);
  const muted = fixContrast(mix(ink, ground, 0.42), ground, 4.5);
  const line = mix(ink, ground, dark ? 0.82 : 0.86);
  // The label that sits ON the accent - white and black are both wrong roughly
  // half the time, so it is measured rather than assumed.
  const onAccent = contrast("#ffffff", accent) >= contrast("#111111", accent) ? "#ffffff" : "#111111";

  return {
    ground, surface, ink, muted, line, accent, "accent-ink": onAccent,
    positive: fixContrast(fromHsl(150, 0.5, dark ? 0.55 : 0.32), ground, 4.5),
    negative: fixContrast(fromHsl(8, 0.62, dark ? 0.6 : 0.45), ground, 4.5),
  };
}

function buildDirection(arch, ctx, n) {
  const display = pickFont(ctx.pool, arch.typeDisplay, Object.assign({}, ctx, { allowDisplay: true }));
  const text = pickFont(ctx.pool, arch.typeText, Object.assign({}, ctx, { allowDisplay: false, banned: new Set([...ctx.banned, display ? display.family.toLowerCase() : ""]) }));
  // Second script gets its own face. Google's Noto and IBM Plex families cover
  // Urdu and Arabic properly; forcing the Latin face to do both jobs produces
  // an interface where half the page is set in a fallback.
  const secondScript = ctx.subsets.filter((s) => s !== "latin")[0] || null;
  const script = secondScript
    ? pickFont(ctx.pool, { category: arch.typeText.category }, Object.assign({}, ctx, { scriptRole: true, allowDisplay: false }))
    : null;
  const palette = buildPalette(arch, ctx.accentSeed);
  const type = scaleSteps(arch.baseSize, arch.scale);
  const icons = arch.icons.filter((i) => !ctx.bannedIcons.has(i));

  return {
    n,
    id: arch.id,
    stance: arch.stance,
    warn: arch.warn || null,
    breaksBaseline: ctx.baseline
      ? (String(arch.radiusName) !== String(ctx.baseline.radius) || arch.shadow !== ctx.baseline.shadow)
      : true,
    fonts: {
      display: display ? { family: display.family, source: display.source, weights: display.weights } : null,
      text: text ? { family: text.family, source: text.source, weights: text.weights } : null,
      script: script ? { family: script.family, source: script.source, weights: script.weights, covers: secondScript } : null,
    },
    icons: icons[0] || arch.icons[0],
    iconAlternates: icons.slice(1, 3),
    tokens: {
      radius: arch.radius + "px",
      "radius-sm": Math.max(0, Math.round(arch.radius / 2)) + "px",
      "radius-lg": (arch.radius === 0 ? 0 : Math.round(arch.radius * 1.6)) + "px",
      shadow: SHADOWS[arch.shadow],
      "shadow-name": arch.shadow,
      border: arch.border + "px",
      space: arch.space + "px",
      density: arch.density,
      "font-display": display ? display.family : "system-ui",
      "font-text": text ? text.family : "system-ui",
      "font-script": script ? script.family : null,
      "heading-weight": arch.headingWeight,
      "body-weight": 400,
      tracking: arch.tracking,
      "line-height": arch.density === "airy" ? 1.7 : arch.density === "tight" ? 1.45 : 1.6,
      type,
      "motion-fast": "120ms",
      "motion-base": arch.density === "airy" ? "260ms" : "180ms",
      "motion-ease": arch.shadow === "hard" ? "cubic-bezier(.2,0,0,1)" : "cubic-bezier(.22,1,.36,1)",
      ...palette,
    },
    contrast: {
      "ink on ground": Math.round(contrast(palette.ink, palette.ground) * 10) / 10,
      "muted on ground": Math.round(contrast(palette.muted, palette.ground) * 10) / 10,
      "accent on ground": Math.round(contrast(palette.accent, palette.ground) * 10) / 10,
      "accent-ink on accent": Math.round(contrast(palette["accent-ink"], palette.accent) * 10) / 10,
    },
  };
}

// ---------------------------------------------------------------- constraints

// The brief is read by shelling out to brief.mjs rather than by parsing it a
// second time here. Two parsers for one format is how the palette quietly lost
// the brand colour the first time this ran.
function readBriefData(p) {
  if (!existsSync(p)) return {};
  const out = execFileSync(process.execPath, [join(HERE, "brief.mjs"), "show", p, "--json"], { encoding: "utf8" });
  return JSON.parse(out);
}

function fieldRows() {
  if (!existsSync(FIELD)) return [];
  return readdirSync(FIELD).filter((f) => f.endsWith(".json"))
    .map((f) => { try { return JSON.parse(readFileSync(join(FIELD, f), "utf8")); } catch { return null; } })
    .filter(Boolean);
}

function modeOf(values) {
  const m = new Map();
  for (const v of values) if (v) m.set(v, (m.get(v) || 0) + 1);
  const s = [...m.entries()].sort((a, b) => b[1] - a[1]);
  return s.length ? s[0][0] : null;
}

function lastPicks() {
  if (!existsSync(PICKS)) return [];
  try { return JSON.parse(readFileSync(PICKS, "utf8")); } catch { return []; }
}

// -------------------------------------------------------------------- dispatch

const parsed = args(process.argv.slice(2));
const flags = parsed.flags;
const rest = parsed.rest;
const cmd = rest[0] || "make";

try {
  if (cmd === "archetypes") {
    for (const a of ARCHETYPES) {
      console.log(a.id);
      console.log("  " + a.stance);
      console.log("  radius " + a.radiusName + ", shadow " + a.shadow + ", " + a.density + ", " + a.groundMode + " ground");
      console.log("  suits: " + a.goodFor.join(", "));
      if (a.warn) console.log("  !! " + a.warn);
      console.log("");
    }
  }

  else if (cmd === "show") {
    const file = resolve(str(flags.file, "design/directions.json"));
    const all = JSON.parse(readFileSync(file, "utf8"));
    const d = all.directions.find((x) => x.id === rest[1] || String(x.n) === String(rest[1]));
    if (!d) throw new Error("no direction '" + rest[1] + "' in " + file);
    console.log(JSON.stringify(d, null, 2));
  }

  else if (cmd === "make") {
    const brief = readBriefData(resolve(str(flags.brief, "design/BRIEF.md")));
    const count = Number(str(flags.count, "3"));
    const rows = fieldRows();

    const baseline = rows.length ? {
      radius: modeOf(rows.map((r) => r.radius_dominant)),
      shadow: modeOf(rows.map((r) => r.shadow_dominant)),
      fonts: rows.flatMap((r) => r.fonts || []),
    } : null;

    // A competitor's typeface is the one face guaranteed to make the site look
    // like a copy. Ban every family the field research actually found.
    const banned = new Set();
    if (baseline) for (const f of baseline.fonts) banned.add(String(f).toLowerCase().replace(/^__/, "").replace(/_.*$/, "").trim());
    for (const f of [].concat(brief.derived && brief.derived.existing_fonts || [])) banned.add(String(f).toLowerCase());

    const history = lastPicks();
    const lastDirection = [...history].reverse().find((h) => h.kind === "direction");
    const bannedIcons = new Set(history.filter((h) => h.kind === "icons").slice(-2).map((h) => h.pick));

    // Accent seed: the logo colour with actual chroma, if there is one. A brand
    // that already has a colour does not get a new one invented for it.
    const logoColors = [].concat((brief.derived && brief.derived.logo_colors) || []);
    const accentSeed = logoColors.filter((c) => /^#[0-9a-f]{6}$/i.test(c)).sort((a, b) => chroma(b) - chroma(a))[0] || null;

    const google = await googleFonts();
    const pool = google.concat(FONTSHARE.map((f) => Object.assign({ source: "fontshare", popularity: 9999, subsets: ["latin"] }, f)));
    const subsets = neededSubsets(brief.languages);

    // Eligibility from the brief, then a deliberate spread: never three near
    // neighbours, and never the generic archetype unless the market is not
    // already sitting on it.
    let eligible = ARCHETYPES.filter((a) => {
      if (lastDirection && a.id === lastDirection.pick) return false;
      if (brief.audience && a.goodFor.length && !a.goodFor.includes(String(brief.audience))) return false;
      return true;
    });
    if (eligible.length < count) eligible = ARCHETYPES.filter((a) => !(lastDirection && a.id === lastDirection.pick));

    const cardWant = String(brief.card_priority || "");
    eligible = eligible.slice().sort((a, b) => {
      const sa = (a.goodForCard || []).includes(cardWant) ? 0 : 1;
      const sb = (b.goodForCard || []).includes(cardWant) ? 0 : 1;
      return sa - sb;
    });

    // Force at least one direction that breaks the market baseline. Without
    // this the three candidates can all sit inside the generic zone and the
    // whole exercise proves nothing.
    const chosen = [];
    for (const a of eligible) {
      if (chosen.length >= count) break;
      if (chosen.some((c) => c.radiusName === a.radiusName && c.shadow === a.shadow)) continue;
      chosen.push(a);
    }
    if (baseline) {
      const breaker = eligible.find((a) => String(a.radiusName) !== String(baseline.radius) && a.shadow !== baseline.shadow);
      if (breaker && !chosen.some((c) => c.id === breaker.id)) chosen[chosen.length - 1] = breaker;
    }

    const ctx = { pool, subsets, banned, bannedIcons, accentSeed, baseline };
    const directions = chosen.slice(0, count).map((a, i) => buildDirection(a, ctx, i + 1));

    const out = resolve(str(flags.out, "design/directions.json"));
    const payload = {
      project: brief.project || "unnamed",
      date: new Date().toISOString().slice(0, 10),
      baseline,
      banned_fonts: [...banned].filter(Boolean),
      accent_seed: accentSeed,
      scripts: subsets,
      directions,
    };
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(payload, null, 2), "utf8");
    console.log(out);

    console.error("");
    if (baseline) console.error("market baseline: radius " + baseline.radius + ", shadow " + baseline.shadow + " (from " + rows.length + " sites)");
    if (banned.size) console.error("banned (competitors already use): " + [...banned].filter(Boolean).join(", "));
    console.error("");
    for (const d of directions) {
      console.error("#" + d.n + "  " + d.id + (d.breaksBaseline ? "   [breaks the market baseline]" : ""));
      console.error("    " + d.stance);
      console.error("    " + (d.fonts.display ? d.fonts.display.family + " (" + d.fonts.display.source + ")" : "?") +
        " + " + (d.fonts.text ? d.fonts.text.family + " (" + d.fonts.text.source + ")" : "?") +
        "   icons " + d.icons + "   radius " + d.tokens.radius + "   shadow " + d.tokens["shadow-name"]);
      console.error("    accent " + d.tokens.accent + " on " + d.tokens.ground + "   contrast " + d.contrast["ink on ground"] + " / " + d.contrast["accent on ground"]);
      if (d.warn) console.error("    !! " + d.warn);
    }
    console.error("\nNow render them: node suite.mjs --file " + out);
  }

  else {
    console.log([
      "directions.mjs - Phase 2: three COMPLETE systems, not three loose picks",
      "",
      "  directions.mjs make [--brief design/BRIEF.md] [--count 3] [--out design/directions.json]",
      "  directions.mjs archetypes            the eight stances and what each suits",
      "  directions.mjs show <id|n> [--file design/directions.json]",
      "",
      "  Constraints applied automatically:",
      "    brief        decides which archetypes are eligible at all",
      "    field notes  force one direction to break the market baseline",
      "    rotation     blocks the archetype and icon sets the last project used",
      "    competitors  their typefaces are banned outright",
      "    contrast     every pair is repaired to WCAG AA before it is written",
    ].join("\n"));
    process.exit(rest[0] ? 1 : 0);
  }
} catch (err) {
  console.error("error: " + err.message);
  process.exit(1);
}
