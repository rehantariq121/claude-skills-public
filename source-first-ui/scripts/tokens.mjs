#!/usr/bin/env node
// tokens.mjs - Phase 5: freeze the winning direction so the build cannot drift.
//
// This is the step that makes the whole pipeline worth running. Without it, the
// decision lives in a chat message and page 9 ends up looking nothing like page
// 1, because by then the model is deciding a radius again from scratch. With
// it, there is one file of values and the build phase is not allowed to
// improvise: every later page reads tokens.css and DESIGN.md.
//
//   tokens.mjs freeze --pick 2 [--file design/directions.json]
//                     [--why "..."] [--rejected "1: reason"]... [--out design/]
//   tokens.mjs css    --pick 2                  print the CSS only
//
// It also writes the decision into the cross-session memory, so the NEXT
// project is blocked from reaching for the same answer.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));

function args(argv) {
  const flags = {};
  const multi = { rejected: [] };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      const val = next === undefined || next.startsWith("--") ? true : next;
      if (val !== true) i++;
      if (key === "rejected") multi.rejected.push(String(val));
      else flags[key] = val;
    } else rest.push(a);
  }
  return { flags, multi, rest };
}

const str = (v, d = "") => (v === undefined || v === true ? d : String(v));

// Licence facts, stated plainly rather than guessed. Google does not publish a
// per-family licence in the metadata feed, so the family page is cited instead
// of a licence being invented for it.
function licenceOf(font) {
  if (!font) return null;
  if (font.source === "fontshare") {
    return { name: "Fontshare Free Licence", note: "free for commercial use, self-host the files", url: "https://www.fontshare.com/licence" };
  }
  return { name: "SIL Open Font Licence 1.1 or Apache 2.0", note: "free for commercial use - confirm which on the family page", url: "https://fonts.google.com/specimen/" + encodeURIComponent(font.family).replace(/%20/g, "+") + "/license" };
}

async function iconLicence(prefix) {
  try {
    const res = await fetch("https://api.iconify.design/collections", { headers: { "user-agent": "source-first-ui" } });
    const all = await res.json();
    const c = all[prefix] || {};
    const lic = (c.license || {}).title || "unknown";
    return { name: lic, set: c.name || prefix, total: c.total || null, url: (c.license || {}).url || "" };
  } catch {
    return { name: "unknown - check before shipping", set: prefix, total: null, url: "" };
  }
}

// ------------------------------------------------------------------------ CSS
// One flat token layer plus a dark block. No framework, no build step - it is
// meant to be dropped into any stack, including a Blade template.

function buildCss(d, data) {
  const t = d.tokens;
  const ty = t.type || {};
  const q = (f) => (f ? "'" + f + "', " : "");
  const displayStack = q(t["font-display"]) + "Georgia, 'Times New Roman', serif";
  const textStack = q(t["font-text"]) + "system-ui, -apple-system, 'Segoe UI', sans-serif";
  const scriptStack = t["font-script"] ? q(t["font-script"]) + "system-ui, sans-serif" : null;

  const lines = [];
  lines.push("/* " + data.project + " design tokens");
  lines.push("   Direction #" + d.n + " - " + d.id + ": " + d.stance);
  lines.push("   Frozen " + new Date().toISOString().slice(0, 10) + " by source-first-ui.");
  lines.push("");
  lines.push("   These values are the design decision. Do not improvise new colours,");
  lines.push("   radii or type sizes in a component - if something is missing here, add");
  lines.push("   it here first, then use it. That rule is the only thing keeping page 9");
  lines.push("   looking like page 1. */");
  lines.push("");
  lines.push(":root {");
  lines.push("  /* colour */");
  for (const k of ["ground", "surface", "ink", "muted", "line", "accent", "accent-ink", "positive", "negative"]) {
    if (t[k]) lines.push("  --" + k + ": " + t[k] + ";");
  }
  lines.push("");
  lines.push("  /* type */");
  lines.push("  --font-display: " + displayStack + ";");
  lines.push("  --font-text: " + textStack + ";");
  if (scriptStack) lines.push("  --font-script: " + scriptStack + ";   /* " + (d.fonts.script ? d.fonts.script.covers : "second script") + " */");
  for (const k of Object.keys(ty)) lines.push("  --fs-" + k + ": " + ty[k] + "px;");
  lines.push("  --heading-weight: " + t["heading-weight"] + ";");
  lines.push("  --body-weight: " + t["body-weight"] + ";");
  lines.push("  --tracking: " + t.tracking + ";");
  lines.push("  --line-height: " + t["line-height"] + ";");
  lines.push("");
  lines.push("  /* shape */");
  lines.push("  --radius-sm: " + t["radius-sm"] + ";");
  lines.push("  --radius: " + t.radius + ";");
  lines.push("  --radius-lg: " + t["radius-lg"] + ";");
  lines.push("  --border: " + t.border + ";");
  lines.push("  --shadow: " + t.shadow + ";");
  lines.push("");
  lines.push("  /* rhythm - every gap and pad is a multiple of --space */");
  lines.push("  --space: " + t.space + ";");
  for (const n of [1, 2, 3, 4, 6, 8, 12]) lines.push("  --space-" + n + ": calc(var(--space) * " + n + ");");
  lines.push("");
  lines.push("  /* motion */");
  lines.push("  --motion-fast: " + t["motion-fast"] + ";");
  lines.push("  --motion-base: " + t["motion-base"] + ";");
  lines.push("  --motion-ease: " + t["motion-ease"] + ";");
  lines.push("}");
  lines.push("");

  // The dark counterpart is generated, not left to the build phase to invent.
  const isDark = /^#0|^#1/.test(String(t.ground));
  lines.push("/* The other ground. Only the colours move; shape, type and rhythm do not. */");
  lines.push("@media (prefers-color-scheme: " + (isDark ? "light" : "dark") + ") {");
  lines.push("  :root:not([data-theme]) {");
  if (isDark) {
    lines.push("    --ground: #ffffff; --surface: #f6f6f7; --ink: #131316; --muted: #5b5b63; --line: #e2e2e6;");
  } else {
    lines.push("    --ground: #0e0e11; --surface: #17171b; --ink: #f0efec; --muted: #9a9aa2; --line: #2a2a31;");
  }
  lines.push("  }");
  lines.push("}");
  lines.push("");
  lines.push("body {");
  lines.push("  background: var(--ground);");
  lines.push("  color: var(--ink);");
  lines.push("  font-family: var(--font-text);");
  lines.push("  font-size: var(--fs-base);");
  lines.push("  line-height: var(--line-height);");
  lines.push("}");
  lines.push("");
  lines.push("h1, h2, h3 {");
  lines.push("  font-family: var(--font-display);");
  lines.push("  font-weight: var(--heading-weight);");
  lines.push("  letter-spacing: var(--tracking);");
  lines.push("  line-height: 1.1;");
  lines.push("}");
  lines.push("h1 { font-size: var(--fs-3xl); }");
  lines.push("h2 { font-size: var(--fs-2xl); }");
  lines.push("h3 { font-size: var(--fs-xl); }");
  lines.push("");
  lines.push("/* Prices, counts and any column of figures. Tabular numerals stop the");
  lines.push("   digits jumping sideways between rows. */");
  lines.push(".numeric { font-variant-numeric: tabular-nums; }");
  if (scriptStack) {
    lines.push("");
    lines.push("[dir='rtl'], .script { font-family: var(--font-script); }");
  }
  lines.push("");
  lines.push("@media (prefers-reduced-motion: reduce) {");
  lines.push("  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }");
  lines.push("}");
  return lines.join("\n") + "\n";
}

// ----------------------------------------------------------------- DESIGN.md

function buildDoc(d, data, icons, rejected, why, brief) {
  const L = [];
  const fd = d.fonts.display, ft = d.fonts.text, fs = d.fonts.script;
  L.push("# Design decision - " + data.project);
  L.push("");
  L.push("Frozen " + new Date().toISOString().slice(0, 10) + ". This document and `tokens.css` are the design.");
  L.push("Anything built after this date uses these values and no others.");
  L.push("");
  L.push("## The pick: #" + d.n + " - " + d.id);
  L.push("");
  L.push("> " + d.stance);
  L.push("");
  L.push(why ? why : "_No reason recorded. Add one - the reason is what makes this reusable._");
  L.push("");
  if (d.breaksBaseline && data.baseline) {
    const shadowPhrase = (s) => (s === "none" ? "no shadow" : "a " + s + " shadow");
    L.push("It breaks the market baseline on purpose: the field research found " + data.baseline.radius +
      " corners and " + shadowPhrase(data.baseline.shadow) + " on the sites already in this market, and this direction uses " +
      d.tokens.radius + " with " + shadowPhrase(d.tokens["shadow-name"]) + ".");
    L.push("");
  }

  L.push("## Exact identifiers");
  L.push("");
  L.push("| role | identifier | source | licence |");
  L.push("|---|---|---|---|");
  const lf = (f) => { const l = licenceOf(f); return l ? l.name : "-"; };
  if (fd) L.push("| display type | `" + fd.family + "` | " + fd.source + " | " + lf(fd) + " |");
  if (ft) L.push("| text type | `" + ft.family + "` | " + ft.source + " | " + lf(ft) + " |");
  if (fs) L.push("| " + fs.covers + " script | `" + fs.family + "` | " + fs.source + " | " + lf(fs) + " |");
  L.push("| icons | `" + d.icons + "` (" + icons.set + ") | Iconify | " + icons.name + " |");
  L.push("");
  const dl = licenceOf(fd), tl = licenceOf(ft);
  if (dl) L.push("- " + (fd ? fd.family : "") + ": " + dl.note + " - " + dl.url);
  if (tl && ft && (!fd || ft.family !== fd.family)) L.push("- " + ft.family + ": " + tl.note + " - " + tl.url);
  L.push("- Icons: use them as `" + d.icons + ":<name>` through Iconify, or copy the SVG. Alternates if a glyph is missing: " +
    (d.iconAlternates && d.iconAlternates.length ? d.iconAlternates.map((x) => "`" + x + "`").join(", ") : "none recorded") + ".");
  L.push("");

  L.push("## What lost, and why");
  L.push("");
  if (rejected.length) for (const r of rejected) L.push("- " + r);
  else {
    for (const o of data.directions.filter((x) => x.n !== d.n)) {
      L.push("- **#" + o.n + " " + o.id + "** - " + o.stance + " _(no reason recorded)_");
    }
  }
  L.push("");

  L.push("## Hard constraints that produced this");
  L.push("");
  if (data.banned_fonts && data.banned_fonts.length) {
    L.push("- **Banned typefaces** (competitors already run them): " + data.banned_fonts.join(", ") + ".");
  }
  if (data.accent_seed) L.push("- **Accent seeded from the logo**: " + data.accent_seed + " - the brand colour was not reinvented.");
  if (data.scripts && data.scripts.length > 1) L.push("- **Scripts**: " + data.scripts.join(", ") + " - the Latin face and the " + data.scripts.filter((s) => s !== "latin").join("/") + " face are chosen separately, on purpose.");
  if (brief && brief.hard_no && String(brief.hard_no) !== "Nothing banned") L.push("- **Must not appear**: " + brief.hard_no + ".");
  L.push("- **Contrast**: every pair below was repaired to WCAG AA before this file was written.");
  L.push("");
  L.push("| pair | ratio | AA needs |");
  L.push("|---|---|---|");
  for (const k of Object.keys(d.contrast)) {
    const need = /muted|accent on/.test(k) ? "4.5" : k.includes("on accent") ? "4.5" : "4.5";
    L.push("| " + k + " | " + d.contrast[k] + " | " + need + " |");
  }
  L.push("");

  L.push("## Rules for everything built from here");
  L.push("");
  L.push("1. Import `tokens.css` once. Never hard-code a colour, radius, shadow or type size in a component.");
  L.push("2. Need a value that is not in the file? Add it to `tokens.css` first, then use it.");
  L.push("3. Icons come from `" + d.icons + "` only. A glyph missing from that set is a reason to draw one in the same weight, not to import a second family.");
  L.push("4. Every gap and pad is a multiple of `--space` (" + d.tokens.space + ").");
  L.push("5. Prices and any column of figures get `.numeric`.");
  L.push("");
  L.push("## Not looked at");
  L.push("");
  L.push("- Paid foundries (Adobe Fonts, Commercial Type, Klim). Only Google Fonts and Fontshare were searched.");
  L.push("- Whether this converts. That is an A/B test, not a design review.");
  return L.join("\n") + "\n";
}

// -------------------------------------------------------------------- dispatch

const parsed = args(process.argv.slice(2));
const flags = parsed.flags;
const multi = parsed.multi;
const cmd = parsed.rest[0] || "freeze";

try {
  const file = resolve(str(flags.file, "design/directions.json"));
  if (!existsSync(file)) throw new Error("no directions at " + file + " - run directions.mjs make first");
  const data = JSON.parse(readFileSync(file, "utf8"));

  const wanted = str(flags.pick);
  if (!wanted) throw new Error("which one won? pass --pick <number>  (e.g. --pick 2)");
  const d = data.directions.find((x) => String(x.n) === wanted || x.id === wanted);
  if (!d) throw new Error("no direction '" + wanted + "' in " + file);

  if (cmd === "css") {
    console.log(buildCss(d, data));
    process.exit(0);
  }

  const outDir = resolve(str(flags.out, dirname(file)));
  const icons = await iconLicence(d.icons);

  let brief = {};
  const briefPath = join(outDir, "BRIEF.md");
  if (existsSync(briefPath)) {
    try { brief = JSON.parse(execFileSync(process.execPath, [join(HERE, "brief.mjs"), "show", briefPath, "--json"], { encoding: "utf8" })); } catch { brief = {}; }
  }

  mkdirSync(outDir, { recursive: true });
  const cssPath = join(outDir, "tokens.css");
  const docPath = join(outDir, "DESIGN.md");
  writeFileSync(cssPath, buildCss(d, data), "utf8");
  writeFileSync(docPath, buildDoc(d, data, icons, multi.rejected, str(flags.why), brief), "utf8");

  // Cross-session memory. Recording the REJECTS matters more than recording the
  // pick: "Solar reads soft at 16px" is still true on the next project.
  const rec = (kind, pick, why) => {
    if (!pick) return;
    const a = [join(HERE, "picks.mjs"), "record", "--project", data.project, "--kind", kind, "--pick", String(pick)];
    if (why) a.push("--why", why);
    for (const r of multi.rejected) a.push("--rejected", r);
    try { execFileSync(process.execPath, a, { stdio: "ignore" }); } catch { /* memory is best-effort */ }
  };
  rec("direction", d.id, str(flags.why));
  rec("icons", d.icons, "");
  if (d.fonts.display) rec("font-display", d.fonts.display.family, "");
  if (d.fonts.text) rec("font-text", d.fonts.text.family, "");

  console.log(cssPath);
  console.log(docPath);
  console.error("");
  console.error("frozen: #" + d.n + " " + d.id);
  console.error("  type    " + (d.fonts.display ? d.fonts.display.family : "?") + " / " + (d.fonts.text ? d.fonts.text.family : "?") +
    (d.fonts.script ? " / " + d.fonts.script.family + " (" + d.fonts.script.covers + ")" : ""));
  console.error("  icons   " + d.icons + "  -  " + icons.name);
  console.error("  shape   radius " + d.tokens.radius + ", shadow " + d.tokens["shadow-name"] + ", space " + d.tokens.space);
  console.error("  recorded in the cross-session memory - the next project cannot repeat it");
  if (!str(flags.why)) console.error("\n! no --why recorded. The reason is the part that stays useful; add it.");
} catch (err) {
  console.error("error: " + err.message);
  process.exit(1);
}
