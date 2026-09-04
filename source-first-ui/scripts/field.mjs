#!/usr/bin/env node
// field.mjs - Phase 1: look at the real world before designing anything.
//
// This is the step that was missing, and it is the reason generated interfaces
// look generic. A model asked for a property site starts at Iconify. A designer
// starts by opening fifteen real sites in that market, screenshotting them, and
// noticing what they ALL do - because the thing they all do is the baseline you
// are about to reproduce by accident.
//
// A human reverse-engineers those numbers by eye and gets them roughly right.
// We can read them exactly: a site's real type scale, radius, palette and
// spacing are all sitting in its stylesheets.
//
//   field.mjs plan   [--brief design/BRIEF.md]      which URLs, and how to shoot them
//   field.mjs probe  <url>... [--json] [--save]     fetch + parse the real numbers
//   field.mjs record --url U --file computed.json   store a browser-pane extraction
//   field.mjs script                                JS to run in the browser pane
//   field.mjs notes  [--out design/field-notes.md]  the three lists that matter
//
// `probe` is headless and works anywhere. `script` + `record` is the accurate
// path: computed style beats parsed CSS whenever a site is built by a framework
// that generates class names. Use probe for breadth, the browser pane for the
// three or four sites that matter most.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const STORE = process.env.FIELD_STATE || resolve(join(HERE, "..", "state", "field"));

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
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u.replace(/[^a-z0-9]+/gi, "-"); } };

// Real user agent. Several large sites return a stub page to anything that
// announces itself as a script, and a stub page has no design to read.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

async function grab(url, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,text/css,*/*" }, signal: ctrl.signal, redirect: "follow" });
    if (!res.ok) throw new Error(res.status + " " + res.statusText);
    const text = await res.text();
    return text.slice(0, 3_000_000);
  } finally { clearTimeout(t); }
}

// ------------------------------------------------------------------- parsing

function collectCssUrls(htmlText, base) {
  const out = [];
  for (const m of htmlText.matchAll(/<link[^>]+>/gi)) {
    const tag = m[0];
    if (!/stylesheet/i.test(tag)) continue;
    const href = (tag.match(/href=["']([^"']+)["']/i) || [])[1];
    if (!href) continue;
    try { out.push(new URL(href, base).toString()); } catch { /* malformed href */ }
  }
  return [...new Set(out)].slice(0, 8);
}

function inlineCss(htmlText) {
  return [...htmlText.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
}

function counted(list) {
  const m = new Map();
  for (const v of list) m.set(v, (m.get(v) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function topN(list, n) {
  return counted(list).slice(0, n).map((e) => e[0] + " x" + e[1]);
}

// Everything below reads what the site actually ships, not what it claims.
function analyseCss(css, htmlText, base) {
  const fonts = new Set();
  for (const m of htmlText.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'\s>]+)/g)) {
    for (const fam of m[1].matchAll(/family=([^&:]+)/g)) fonts.add(decodeURIComponent(fam[1]).replace(/\+/g, " "));
  }
  for (const m of css.matchAll(/@font-face\s*\{[^}]*font-family\s*:\s*["']?([^;"'}]+)/gi)) fonts.add(m[1].trim());
  const stacks = [];
  for (const m of css.matchAll(/font-family\s*:\s*([^;}]+)/gi)) {
    const first = m[1].split(",")[0].trim().replace(/["']/g, "");
    if (first && !/^(inherit|initial|unset|var\(|revert)/.test(first) && first.length < 40) stacks.push(first);
  }

  const radii = [];
  for (const m of css.matchAll(/border-radius\s*:\s*([^;}]+)/gi)) {
    const first = m[1].trim().split(/\s+/)[0];
    if (/^(0|0px)$/.test(first)) { radii.push("0"); continue; }
    if (/9999|50%|999px/.test(first)) { radii.push("pill"); continue; }
    const px = first.match(/^([\d.]+)(px|rem)$/);
    if (px) radii.push(px[2] === "rem" ? Math.round(Number(px[1]) * 16) + "px" : Math.round(Number(px[1])) + "px");
  }

  const shadows = [];
  for (const m of css.matchAll(/box-shadow\s*:\s*([^;}]+)/gi)) {
    const v = m[1].trim().toLowerCase();
    if (v === "none") continue;
    // Only the shape matters for a survey: how far it falls and how soft it is.
    const nums = (v.match(/-?[\d.]+px/g) || []).map((x) => parseFloat(x));
    const blur = nums[2] !== undefined ? Math.abs(nums[2]) : 0;
    const y = nums[1] !== undefined ? Math.abs(nums[1]) : 0;
    shadows.push(blur === 0 ? "hard" : blur <= 4 ? "tight" : blur <= 16 ? "soft" : y >= 12 ? "floating" : "very soft");
  }

  const colors = [];
  for (const m of css.matchAll(/#([0-9a-fA-F]{6})\b/g)) colors.push("#" + m[1].toLowerCase());
  for (const m of css.matchAll(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/g)) {
    colors.push("#" + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join(""));
  }

  const sizes = [];
  for (const m of css.matchAll(/font-size\s*:\s*([\d.]+)(px|rem)/gi)) {
    sizes.push(Math.round(m[2] === "rem" ? Number(m[1]) * 16 : Number(m[1])));
  }

  const gradients = (css.match(/linear-gradient|radial-gradient/gi) || []).length;
  const importants = (css.match(/!important/gi) || []).length;
  const uppercase = (css.match(/text-transform\s*:\s*uppercase/gi) || []).length;

  // Cheapness tells: these are the things that make a site read as a template.
  const tells = [];
  const distinctStacks = new Set(stacks.map((s) => s.toLowerCase())).size;
  if (distinctStacks > 4) tells.push(distinctStacks + " different font families in one stylesheet");
  const distinctRadii = new Set(radii).size;
  if (distinctRadii > 6) tells.push(distinctRadii + " different corner radii - no radius language");
  if (gradients > 25) tells.push(gradients + " gradients");
  if (importants > 120) tells.push(importants + " !important - fighting its own framework");
  if (/owl-carousel|slick-slider|swiper-|revslider/i.test(css + htmlText)) tells.push("carousel plugin on the page");
  if (/font-awesome|fontawesome/i.test(css + htmlText)) tells.push("Font Awesome - the default icon choice");
  if (/bootstrap(\.min)?\.css/i.test(htmlText)) tells.push("stock Bootstrap");
  if (/shutterstock|istockphoto|unsplash\.com|pexels/i.test(htmlText)) tells.push("stock photography");

  return {
    url: base,
    host: host(base),
    fonts: [...fonts].slice(0, 6),
    font_stacks: topN(stacks, 5),
    radius: topN(radii, 5),
    radius_dominant: counted(radii).length ? counted(radii)[0][0] : "none",
    shadow: topN(shadows, 4),
    shadow_dominant: counted(shadows).length ? counted(shadows)[0][0] : "none",
    type_sizes: counted(sizes).slice(0, 8).map((e) => e[0]).sort((a, b) => a - b),
    colors: counted(colors.filter((c) => !/^#(f{6}|0{6})$/.test(c))).slice(0, 8).map((e) => e[0]),
    uppercase_rules: uppercase,
    gradients,
    tells,
    css_bytes: css.length,
  };
}

async function probe(url) {
  const htmlText = await grab(url);
  let css = inlineCss(htmlText);
  for (const href of collectCssUrls(htmlText, url)) {
    try { css += "\n" + (await grab(href, 12000)); } catch { /* one stylesheet failing is normal */ }
  }
  return analyseCss(css, htmlText, url);
}

// -------------------------------------------------------- browser-pane script
// Parsed CSS misses what a framework computes at runtime. This snippet reads
// the truth off the live page - run it with javascript_tool in the browser pane
// and feed the result back through `field.mjs record`.

const EXTRACT = `(() => {
  const seen = (sel) => [...document.querySelectorAll(sel)].slice(0, 400);
  const tally = (arr) => Object.entries(arr.reduce((a, v) => (a[v] = (a[v] || 0) + 1, a), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => k + " x" + n);
  const els = seen("*");
  const cs = els.map((e) => getComputedStyle(e));
  const vis = els.filter((e) => e.getBoundingClientRect().width > 0);
  const body = getComputedStyle(document.body);
  const h1 = document.querySelector("h1");
  const btn = document.querySelector("button, .btn, [class*=button], a[class*=btn]");
  const card = document.querySelector("[class*=card], article, [class*=listing], [class*=item]");
  return {
    url: location.href,
    body_font: body.fontFamily.split(",")[0].replace(/["']/g, ""),
    body_size: body.fontSize,
    body_line: body.lineHeight,
    body_bg: body.backgroundColor,
    body_color: body.color,
    h1: h1 ? { size: getComputedStyle(h1).fontSize, weight: getComputedStyle(h1).fontWeight,
               family: getComputedStyle(h1).fontFamily.split(",")[0].replace(/["']/g, ""),
               tracking: getComputedStyle(h1).letterSpacing, lh: getComputedStyle(h1).lineHeight } : null,
    button: btn ? { radius: getComputedStyle(btn).borderRadius, pad: getComputedStyle(btn).padding,
                    bg: getComputedStyle(btn).backgroundColor, weight: getComputedStyle(btn).fontWeight,
                    size: getComputedStyle(btn).fontSize } : null,
    card: card ? { radius: getComputedStyle(card).borderRadius, shadow: getComputedStyle(card).boxShadow,
                   border: getComputedStyle(card).border, pad: getComputedStyle(card).padding } : null,
    radii: tally(cs.map((c) => c.borderRadius).filter((r) => r && r !== "0px")),
    shadows: tally(cs.map((c) => c.boxShadow).filter((s) => s && s !== "none").map((s) => s.slice(0, 40))),
    sizes: tally(cs.map((c) => c.fontSize)),
    weights: tally(cs.map((c) => c.fontWeight)),
    families: tally(cs.map((c) => c.fontFamily.split(",")[0].replace(/["']/g, ""))),
    colors: tally(cs.map((c) => c.color)),
    backgrounds: tally(cs.map((c) => c.backgroundColor).filter((c) => c !== "rgba(0, 0, 0, 0)")),
    gaps: tally(cs.map((c) => c.gap).filter((g) => g && g !== "normal")),
    element_count: els.length,
    visible_count: vis.length,
    images: document.images.length,
  };
})()`;

// ---------------------------------------------------------------- field notes
// Three lists. The first is the one nobody writes down and the one that
// actually matters: what every site in this market already does. That is the
// generic baseline, and matching it by accident is how a design ends up looking
// like every other design.

function mode(values) {
  if (!values.length) return null;
  const m = new Map();
  for (const v of values) m.set(v, (m.get(v) || 0) + 1);
  const best = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
  return { value: best[0], count: best[1], of: values.length };
}

function buildNotes(rows) {
  const n = rows.length;
  const lines = [];
  lines.push("# Field notes");
  lines.push("");
  lines.push(n + " sites read on " + new Date().toISOString().slice(0, 10) + ". Numbers are measured, not estimated.");
  lines.push("");

  // ---- what everyone does
  lines.push("## What they ALL do - this is the generic baseline");
  lines.push("");
  lines.push("Matching this by accident is how a design ends up looking like every other");
  lines.push("site in the market. Break at least one of these on purpose.");
  lines.push("");

  const radius = mode(rows.map((r) => r.radius_dominant).filter(Boolean));
  const shadow = mode(rows.map((r) => r.shadow_dominant).filter(Boolean));
  const font = mode(rows.flatMap((r) => (r.fonts || []).slice(0, 1)));
  if (radius) lines.push("- **Corner radius** " + radius.value + " on " + radius.count + " of " + radius.of + " sites");
  if (shadow) lines.push("- **Shadow** " + shadow.value + " on " + shadow.count + " of " + shadow.of + " sites");
  if (font) lines.push("- **Typeface** " + font.value + " on " + font.count + " of " + font.of + " sites");
  const withGradients = rows.filter((r) => (r.gradients || 0) > 10).length;
  if (withGradients) lines.push("- **Gradients** used heavily by " + withGradients + " of " + n);
  const allSizes = rows.flatMap((r) => r.type_sizes || []);
  const commonSizes = counted(allSizes).slice(0, 6).map((e) => e[0] + "px").join(", ");
  if (commonSizes) lines.push("- **Type sizes** cluster at " + commonSizes);
  lines.push("");

  // ---- what one site does differently
  lines.push("## What ONE site does differently - the openings");
  lines.push("");
  const oddities = [];
  for (const r of rows) {
    if (radius && r.radius_dominant && r.radius_dominant !== radius.value) {
      oddities.push("**" + r.host + "** uses " + r.radius_dominant + " corners where the market uses " + radius.value);
    }
    if (shadow && r.shadow_dominant && r.shadow_dominant !== shadow.value) {
      oddities.push("**" + r.host + "** uses a " + r.shadow_dominant + " shadow where the market uses " + shadow.value);
    }
    if ((r.uppercase_rules || 0) > 20) oddities.push("**" + r.host + "** leans on uppercase (" + r.uppercase_rules + " rules)");
    const serif = (r.fonts || []).find((f) => /serif|playfair|lora|merriweather|crimson|garamond|georgia/i.test(f) && !/sans/i.test(f));
    if (serif) oddities.push("**" + r.host + "** runs a serif (" + serif + ") - rare in this market");
  }
  if (oddities.length) for (const o of [...new Set(oddities)].slice(0, 10)) lines.push("- " + o);
  else lines.push("- Nothing stands out. Every site here is interchangeable - that is an opening in itself.");
  lines.push("");

  // ---- what looks cheap
  lines.push("## What reads as cheap - do not copy these");
  lines.push("");
  const anyTells = rows.filter((r) => (r.tells || []).length);
  if (anyTells.length) {
    for (const r of anyTells) lines.push("- **" + r.host + "**: " + r.tells.join("; "));
  } else lines.push("- No template tells detected.");
  lines.push("");

  // ---- the measured table
  lines.push("## Measured, site by site");
  lines.push("");
  lines.push("| site | typeface | radius | shadow | accent |");
  lines.push("|---|---|---|---|---|");
  for (const r of rows) {
    const accent = (r.colors || []).find((c) => {
      const v = parseInt(c.slice(1), 16);
      const rr = (v >> 16) & 255, gg = (v >> 8) & 255, bb = v & 255;
      const mx = Math.max(rr, gg, bb), mn = Math.min(rr, gg, bb);
      return mx - mn > 40;                          // has actual chroma
    }) || "-";
    lines.push("| " + r.host + " | " + ((r.fonts || [])[0] || (r.font_stacks || [])[0] || "-") +
      " | " + (r.radius_dominant || "-") + " | " + (r.shadow_dominant || "-") + " | " + accent + " |");
  }
  lines.push("");
  lines.push("Screenshots belong beside this file in `design/refs/`. The numbers say what");
  lines.push("they did; only the screenshot says whether it worked.");
  return lines.join("\n") + "\n";
}

function loadRows() {
  if (!existsSync(STORE)) return [];
  return readdirSync(STORE)
    .filter((f) => f.endsWith(".json"))
    .map((f) => { try { return JSON.parse(readFileSync(join(STORE, f), "utf8")); } catch { return null; } })
    .filter(Boolean);
}

function saveRow(row) {
  mkdirSync(STORE, { recursive: true });
  writeFileSync(join(STORE, host(row.url) + ".json"), JSON.stringify(row, null, 2), "utf8");
}

// ------------------------------------------------------------------- dispatch

const parsed = args(process.argv.slice(2));
const flags = parsed.flags;
const rest = parsed.rest;
const cmd = rest[0];

try {
  if (cmd === "probe") {
    const urls = rest.slice(1);
    if (!urls.length) throw new Error("usage: field.mjs probe <url>...");
    const rows = [];
    for (const u of urls) {
      const url = /^https?:/.test(u) ? u : "https://" + u;
      try {
        const r = await probe(url);
        rows.push(r);
        if (flags.save) saveRow(r);
        if (!flags.json) {
          console.log(r.host);
          console.log("  typeface  " + (r.fonts.join(", ") || r.font_stacks.join(", ") || "-"));
          console.log("  radius    " + (r.radius.join("  ") || "-") + "   dominant: " + r.radius_dominant);
          console.log("  shadow    " + (r.shadow.join("  ") || "-"));
          console.log("  sizes     " + r.type_sizes.join(" ") + "px");
          console.log("  colours   " + r.colors.slice(0, 6).join("  "));
          if (r.tells.length) console.log("  cheap     " + r.tells.join("; "));
          console.log("");
        }
      } catch (e) {
        console.error("  " + host(url) + " FAILED: " + e.message + "  (use the browser pane for this one)");
      }
    }
    if (flags.json) console.log(JSON.stringify(rows, null, 2));
    if (flags.save) console.error("saved to " + STORE);
  }

  else if (cmd === "script") {
    console.log(EXTRACT);
  }

  else if (cmd === "record") {
    const url = str(flags.url);
    if (!url) throw new Error("usage: field.mjs record --url https://site --file computed.json");
    const raw = flags.file && flags.file !== true
      ? JSON.parse(readFileSync(String(flags.file), "utf8"))
      : JSON.parse(readFileSync(0, "utf8"));
    // Normalise a browser-pane extraction into the same shape probe() emits, so
    // both paths land in one table.
    const radii = (raw.radii || []).map((s) => String(s).split(" x")[0]);
    const shadows = (raw.shadows || []).map((s) => (/0px 0px|inset/.test(s) ? "hard" : /1px|2px|3px|4px/.test(s) ? "tight" : "soft"));
    const row = {
      url,
      host: host(url),
      source: "browser",
      fonts: (raw.families || []).map((f) => String(f).split(" x")[0]).slice(0, 6),
      font_stacks: raw.families || [],
      radius: raw.radii || [],
      radius_dominant: radii[0] || "none",
      shadow: raw.shadows || [],
      shadow_dominant: shadows[0] || "none",
      type_sizes: (raw.sizes || []).map((s) => parseInt(String(s), 10)).filter(Boolean).sort((a, b) => a - b),
      colors: (raw.backgrounds || []).concat(raw.colors || []).map((c) => String(c).split(" x")[0]).slice(0, 8),
      h1: raw.h1 || null,
      button: raw.button || null,
      card: raw.card || null,
      uppercase_rules: 0,
      gradients: 0,
      tells: [],
    };
    saveRow(row);
    console.log("recorded " + row.host + " from the browser pane");
  }

  else if (cmd === "notes") {
    const rows = loadRows();
    if (!rows.length) throw new Error("nothing probed yet - run: field.mjs probe <url>... --save");
    const out = resolve(str(flags.out, "design/field-notes.md"));
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, buildNotes(rows), "utf8");
    console.log(out);
    console.error(rows.length + " sites summarised");
  }

  else if (cmd === "plan") {
    const briefPath = resolve(str(flags.brief, "design/BRIEF.md"));
    let refs = [];
    if (existsSync(briefPath)) {
      const t = readFileSync(briefPath, "utf8");
      refs = [...t.matchAll(/https?:\/\/[^\s"']+/g)].map((m) => m[0]);
    }
    console.log("Phase 1 - field research\n");
    console.log("1. Probe everything (headless, fast, no browser needed):");
    console.log("     node field.mjs probe " + (refs.length ? refs.map(host).join(" ") : "<url> <url> ...") + " --save\n");
    console.log("2. For the 3-4 that matter most, get the computed truth:");
    console.log("     open the site in the browser pane, run `field.mjs script` output with");
    console.log("     javascript_tool, then: node field.mjs record --url <url> --file out.json\n");
    console.log("3. Screenshot each one into design/refs/<host>.png - the numbers say what");
    console.log("   they did, only the picture says whether it worked.\n");
    console.log("4. node field.mjs notes --out design/field-notes.md\n");
    if (refs.length) { console.log("URLs found in the brief:"); for (const r of refs) console.log("  " + r); }
    else console.log("No URLs in the brief. Search for competitors first, then confirm the list.");
  }

  else if (cmd === "list") {
    const rows = loadRows();
    if (!rows.length) { console.log("nothing probed yet"); process.exit(0); }
    for (const r of rows) console.log(r.host + "  (" + (r.source || "probe") + ")  radius " + r.radius_dominant + ", shadow " + r.shadow_dominant);
  }

  else {
    console.log([
      "field.mjs - Phase 1: read what real sites in this market actually do",
      "",
      "  field.mjs plan   [--brief design/BRIEF.md]     the four steps, with the URLs filled in",
      "  field.mjs probe  <url>... [--save] [--json]    headless: fonts, radius, shadow, colours, tells",
      "  field.mjs script                               JS for the browser pane (computed style)",
      "  field.mjs record --url U --file out.json       store a browser-pane extraction",
      "  field.mjs list                                 what has been read so far",
      "  field.mjs notes  [--out design/field-notes.md] the three lists: baseline, openings, cheap",
      "",
      "  state: " + STORE,
    ].join("\n"));
    process.exit(cmd ? 1 : 0);
  }
} catch (err) {
  console.error("error: " + err.message);
  process.exit(1);
}
