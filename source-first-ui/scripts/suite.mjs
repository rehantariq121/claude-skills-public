#!/usr/bin/env node
// suite.mjs - Phase 3: render whole systems, not swatches.
//
// A contact sheet of icons proves an icon works. It proves nothing about
// whether the SYSTEM works, because a system is only visible when every part is
// present at once: the headline against the body, the price against the card,
// the button against the ground, the icon against the label, on the light and
// the dark, on the phone and the desktop.
//
// So this renders each direction as a small but complete page, using the
// project's own content, and numbers them. The screenshot of this file is the
// input to the decision - not the JSON, not the font names.
//
//   suite.mjs [--file design/directions.json] [--brief design/BRIEF.md]
//             [--out design/suite.html]
//             [--headline "..."] [--price "Rs 4,250,000"] [--kind "3 bed house"]
//
// Then: serve.mjs the directory, open it in the browser pane, and screenshot.
// Remember the browser pane does not follow scroll - resize the viewport tall
// instead (1000x1800) so the section you want is inside the frame.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));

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
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Iconify ships width/height on the svg element; strip them so CSS can size the
// glyph, and force currentColor so it takes the ground it is placed on.
const cleanSvg = (s) => String(s || "")
  .replace(/\s(width|height)="[^"]*"/g, "")
  .replace(/<svg /, '<svg fill="currentColor" aria-hidden="true" ');

// The eight glyphs every listing interface actually needs. Kept small on
// purpose: eight resolved correctly beats forty resolved approximately.
const GLYPHS = ["home", "search", "location", "phone", "heart", "user", "check", "chevron"];

function resolveIcons(prefix) {
  try {
    const out = execFileSync(process.execPath, [join(HERE, "icons.mjs"), "resolve", prefix, "--glyphs", GLYPHS.join(","), "--size", "48"], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    return JSON.parse(out);
  } catch (e) {
    process.stderr.write("! icons for " + prefix + " unavailable (" + e.message.split("\n")[0] + ")\n");
    return { prefix, icons: {}, resolved: {}, missing: GLYPHS };
  }
}

// ------------------------------------------------------------------ font links
// Google and Fontshare are loaded differently, and a direction routinely mixes
// the two. Both links are emitted; a family that fails to load falls back to
// the system stack and is visibly wrong in the render, which is the point.

function fontLinks(directions) {
  const google = new Set();
  const fontshare = new Set();
  for (const d of directions) {
    for (const role of ["display", "text", "script"]) {
      const f = d.fonts[role];
      if (!f) continue;
      const weights = [...new Set([400, 500, d.tokens["heading-weight"] || 700])]
        .filter((w) => !f.weights || !f.weights.length || f.weights.includes(w));
      const list = weights.length ? weights : [400, 700];
      if (f.source === "fontshare") fontshare.add(f.family.toLowerCase().replace(/\s+/g, "-"));
      else google.add(encodeURIComponent(f.family).replace(/%20/g, "+") + ":wght@" + list.sort((a, b) => a - b).join(";"));
    }
  }
  const out = [];
  if (google.size) {
    out.push('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
    out.push('<link href="https://fonts.googleapis.com/css2?' + [...google].map((f) => "family=" + f).join("&") + '&display=swap" rel="stylesheet">');
  }
  if (fontshare.size) {
    // Fontshare serves every weight of a family behind one query parameter.
    out.push('<link href="https://api.fontshare.com/v2/css?' + [...fontshare].map((s) => "f[]=" + s + "@400,500,700,300,600").join("&") + '&display=swap" rel="stylesheet">');
  }
  return out.join("\n");
}

// -------------------------------------------------------------------- content
// Real content or the render lies. A card holding "Lorem ipsum" and "$99" tells
// you nothing about whether the type scale survives a four-word Urdu label and
// a nine-digit rupee figure.

function contentFor(brief, flags) {
  const fields = (brief.derived && brief.derived.record_fields) || [];
  const property = /price|bed|bath|marla|kanal|society|plot/i.test(fields.join(" ")) || /propert|zameen|estate|house/i.test(String(brief.project || ""));
  return {
    project: brief.project || "Project",
    nav: property ? ["Buy", "Rent", "New projects", "Agents"] : ["Browse", "Categories", "Pricing", "About"],
    eyebrow: property ? "DHA Phase 6, Lahore" : "Featured",
    headline: str(flags.headline, property ? "Find a home you can actually afford in Lahore" : "The thing this product does, said plainly"),
    body: str(flags.body, "Body copy at the size it will really be read at, long enough to run past a single line and show how the face behaves when a paragraph has somewhere to go."),
    price: str(flags.price, property ? "Rs 4,250,000" : "Rs 12,500"),
    priceNote: property ? "or Rs 42,000 / month" : "per month, billed yearly",
    kind: str(flags.kind, property ? "3 bed · 2 bath · 5 marla" : "Standard plan"),
    place: property ? "Bahria Town, Lahore" : "Available now",
    seller: property ? "Imran Ali · Verified agent" : "Support team",
    action: /whatsapp|call/i.test(String(brief.primary_action || "")) ? "WhatsApp now" : /buy|pay/i.test(String(brief.primary_action || "")) ? "Buy now" : "Get started",
    second: property ? "Save" : "Compare",
    urdu: /urdu|arabic/i.test(String(brief.languages || "")) ? "آسان پراپرٹی — گھر خریدنا اب آسان" : null,
    fields: fields.slice(0, 4),
  };
}

// ---------------------------------------------------------------------- render

function cssVars(d) {
  const t = d.tokens;
  const rows = [];
  for (const k of Object.keys(t)) {
    const v = t[k];
    if (v === null || typeof v === "object") continue;
    rows.push("--" + k + ": " + v + ";");
  }
  const ty = t.type || {};
  for (const k of Object.keys(ty)) rows.push("--fs-" + k + ": " + ty[k] + "px;");
  const stack = (fam, fallback) => (fam ? "'" + fam + "', " + fallback : fallback);
  rows.push("--stack-display: " + stack(t["font-display"], "Georgia, serif") + ";");
  rows.push("--stack-text: " + stack(t["font-text"], "system-ui, sans-serif") + ";");
  rows.push("--stack-script: " + stack(t["font-script"], "system-ui, sans-serif") + ";");
  return rows.join(" ");
}

// The dark counterpart of a light direction. A design that was never checked on
// the other ground is a design that breaks the first time someone flips the
// system theme - so the flip is generated, not hoped for.
function darkTokens(d) {
  const t = Object.assign({}, d.tokens);
  const isDark = /^#0|^#1/.test(String(t.ground));
  if (isDark) { t.ground = "#ffffff"; t.surface = "#f6f6f7"; t.ink = "#131316"; t.muted = "#5b5b63"; t.line = "#e2e2e6"; }
  else { t.ground = "#0e0e11"; t.surface = "#17171b"; t.ink = "#f0efec"; t.muted = "#9a9aa2"; t.line = "#2a2a31"; }
  return Object.assign({}, d, { tokens: t });
}

function icon(icons, name, px) {
  const svg = icons.icons[name];
  if (!svg) return '<span class="ic" style="width:' + px + 'px;height:' + px + 'px"></span>';
  return '<span class="ic" style="width:' + px + 'px;height:' + px + 'px">' + cleanSvg(svg) + "</span>";
}

function miniPage(d, icons, c, mobile) {
  const i = (n, px) => icon(icons, n, px);
  const fieldChips = (c.fields.length ? c.fields : ["beds", "baths", "area"])
    .map((f) => '<span class="chip">' + i("check", 13) + esc(String(f).replace(/_/g, " ")) + "</span>").join("");

  return '<div class="page' + (mobile ? " mobile" : "") + '">' +
    '<div class="bar">' +
      '<span class="brand">' + i("home", 18) + "<b>" + esc(c.project) + "</b></span>" +
      '<nav class="nav">' + c.nav.map((n) => "<a>" + esc(n) + "</a>").join("") + "</nav>" +
      '<span class="barbtn">' + i("phone", 15) + esc(c.action) + "</span>" +
    "</div>" +

    '<div class="hero">' +
      '<div class="eyebrow">' + i("location", 12) + esc(c.eyebrow) + "</div>" +
      "<h1>" + esc(c.headline) + "</h1>" +
      '<p class="lede">' + esc(c.body) + "</p>" +
      (c.urdu ? '<p class="urdu" dir="rtl">' + esc(c.urdu) + "</p>" : "") +
      '<div class="acts"><button class="btn">' + i("phone", 16) + esc(c.action) + "</button>" +
      '<button class="btn ghost">' + i("heart", 16) + esc(c.second) + "</button></div>" +
      '<div class="field">' + i("search", 16) + '<input placeholder="Search by area, society or plot number" readonly>' +
      '<span class="fieldbtn">' + i("chevron", 15) + "</span></div>" +
    "</div>" +

    '<div class="cards">' +
      [0, 1].map((k) => '<article class="card">' +
        '<div class="thumb">' + i("home", 28) + '<span class="tag">' + (k ? "New" : "Verified") + "</span></div>" +
        '<div class="cbody">' +
          '<div class="price">' + esc(c.price) + '<em>' + esc(c.priceNote) + "</em></div>" +
          '<div class="ctitle">' + esc(c.kind) + "</div>" +
          '<div class="cplace">' + i("location", 13) + esc(c.place) + "</div>" +
          '<div class="chips">' + fieldChips + "</div>" +
          '<div class="agent">' + i("user", 14) + esc(c.seller) + "</div>" +
        "</div></article>").join("") +
    "</div>" +

    '<div class="scale">' +
      '<div class="s4xl">Aa</div><div class="s2xl">Heading two</div>' +
      '<div class="sbase">Body text at the real reading size</div>' +
      '<div class="ssm">Caption and form label</div>' +
      '<div class="nums">0123456789 · ' + esc(c.price) + "</div>" +
    "</div>" +

    '<div class="swatches">' +
      ["ground", "surface", "ink", "muted", "line", "accent", "positive", "negative"]
        .map((k) => '<span class="sw"><i style="background:var(--' + k + ')"></i>' + k + "</span>").join("") +
    "</div>" +
  "</div>";
}

const CSS = `
* { box-sizing: border-box; }
body { margin: 0; background: #101013; color: #e8e8ea; font: 14px/1.55 ui-sans-serif, system-ui, sans-serif; }
.wrap { max-width: 1180px; margin: 0 auto; padding: 26px 18px 80px; }
h1.top { font-size: 21px; margin: 0 0 4px; font-weight: 650; }
.sub { color: #8d8d97; font-size: 13px; margin: 0 0 8px; }
.how { color: #b9b9c2; font-size: 13px; background: #1b1b21; border: 1px solid #2b2b33; border-radius: 8px; padding: 12px 14px; margin: 0 0 26px; }
.how b { color: #fff; }

.dir { margin-bottom: 34px; border: 1px solid #2b2b33; border-radius: 14px; overflow: hidden; background: #141418; }
.dhead { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; padding: 14px 16px; border-bottom: 1px solid #2b2b33; }
.num { background: #f0efec; color: #101013; font-weight: 800; font-size: 13px; border-radius: 999px; padding: 3px 11px; }
.dname { font-size: 15px; font-weight: 650; }
.dstance { color: #9a9aa4; font-size: 13px; flex: 1 1 300px; }
.flag { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; border: 1px solid currentColor; border-radius: 4px; padding: 2px 7px; }
.flag.break { color: #6ee7a8; }
.flag.generic { color: #f0b657; }
.specs { display: flex; gap: 16px; flex-wrap: wrap; padding: 9px 16px; border-bottom: 1px solid #2b2b33; font: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color: #8d8d97; }
.specs b { color: #d5d5da; font-weight: 500; }
/* Stacked, not side by side. Two columns squeezed the desktop render down to
   phone width, which made every direction look like the same narrow layout -
   a render that lies is worse than no render. */
.grounds { display: block; }
.gcol { padding: 0; border-bottom: 1px solid #2b2b33; }
.gcol:last-child { border-bottom: 0; }
.glabel { font: 10px/1 ui-monospace, monospace; letter-spacing: .12em; text-transform: uppercase; color: #7d7d88; padding: 9px 14px; border-bottom: 1px solid #2b2b33; }

/* everything below runs inside a direction's own token scope */
.page { background: var(--ground); color: var(--ink); font-family: var(--stack-text); font-size: var(--fs-base); line-height: var(--line-height); padding: 18px; }
.page.mobile { max-width: 380px; margin: 0 auto; }
.bar { display: flex; align-items: center; gap: 14px; padding-bottom: 14px; border-bottom: var(--border) solid var(--line); margin-bottom: 20px; }
.brand { display: inline-flex; align-items: center; gap: 7px; font-family: var(--stack-display); font-weight: var(--heading-weight); font-size: var(--fs-lg); letter-spacing: var(--tracking); }
.nav { display: flex; gap: 18px; flex: 1; font-size: var(--fs-sm); color: var(--muted); }
.nav a, .brand, .barbtn { white-space: nowrap; }
.page.mobile .nav { display: none; }
.barbtn { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-sm); font-weight: 600; color: var(--accent); }
.eyebrow { display: inline-flex; align-items: center; gap: 5px; font-size: var(--fs-xs); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin-bottom: 10px; }
.page h1 { font-family: var(--stack-display); font-weight: var(--heading-weight); font-size: var(--fs-3xl); line-height: 1.08; letter-spacing: var(--tracking); margin: 0 0 12px; max-width: 18ch; }
.page.mobile h1 { font-size: var(--fs-2xl); }
.lede { font-size: var(--fs-base); color: var(--muted); max-width: 54ch; margin: 0 0 12px; }
.urdu { font-family: var(--stack-script); font-size: var(--fs-lg); margin: 0 0 14px; }
.acts { display: flex; gap: 9px; flex-wrap: wrap; margin-bottom: 16px; }
.btn { display: inline-flex; align-items: center; gap: 7px; font: inherit; font-size: var(--fs-sm); font-weight: 600; background: var(--accent); color: var(--accent-ink); border: var(--border) solid var(--accent); border-radius: var(--radius); padding: 10px 16px; box-shadow: var(--shadow); cursor: default; }
.btn.ghost { background: transparent; color: var(--ink); border-color: var(--line); box-shadow: none; }
.field { display: flex; align-items: center; gap: 9px; border: var(--border) solid var(--line); border-radius: var(--radius); padding: 10px 12px; background: var(--surface); margin-bottom: 22px; }
.field input { flex: 1; border: 0; background: transparent; font: inherit; font-size: var(--fs-sm); color: var(--ink); outline: none; }
.field input::placeholder { color: var(--muted); }
.fieldbtn { display: inline-flex; color: var(--muted); }
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--space) * 4); margin-bottom: 22px; }
.page.mobile .cards { grid-template-columns: 1fr; }
.card { border: var(--border) solid var(--line); border-radius: var(--radius-lg); background: var(--surface); box-shadow: var(--shadow); overflow: hidden; }
.thumb { position: relative; height: 92px; background: color-mix(in srgb, var(--accent) 12%, var(--surface)); display: flex; align-items: center; justify-content: center; color: var(--accent); }
.tag { position: absolute; top: 8px; left: 8px; font-size: var(--fs-xs); font-weight: 600; background: var(--accent); color: var(--accent-ink); border-radius: var(--radius-sm); padding: 2px 7px; }
.cbody { padding: calc(var(--space) * 3); }
.price { font-family: var(--stack-display); font-size: var(--fs-xl); font-weight: var(--heading-weight); letter-spacing: var(--tracking); font-variant-numeric: tabular-nums; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.price em { font-family: var(--stack-text); font-style: normal; font-size: var(--fs-xs); font-weight: 400; color: var(--muted); }
.ctitle { font-size: var(--fs-sm); margin-top: 2px; }
.cplace { display: flex; align-items: center; gap: 5px; font-size: var(--fs-xs); color: var(--muted); margin-top: 6px; }
.chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.chip { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-xs); border: var(--border) solid var(--line); border-radius: var(--radius-sm); padding: 3px 7px; color: var(--muted); }
.agent { display: flex; align-items: center; gap: 6px; font-size: var(--fs-xs); color: var(--muted); margin-top: 11px; padding-top: 9px; border-top: var(--border) solid var(--line); }
.scale { border-top: var(--border) solid var(--line); padding-top: 14px; margin-bottom: 14px; }
.s4xl { font-family: var(--stack-display); font-size: var(--fs-4xl); font-weight: var(--heading-weight); line-height: 1; letter-spacing: var(--tracking); }
.s2xl { font-family: var(--stack-display); font-size: var(--fs-2xl); font-weight: var(--heading-weight); letter-spacing: var(--tracking); margin-top: 4px; }
.sbase { font-size: var(--fs-base); margin-top: 6px; }
.ssm { font-size: var(--fs-sm); color: var(--muted); }
.nums { font-size: var(--fs-lg); font-variant-numeric: tabular-nums; margin-top: 6px; }
.swatches { display: flex; gap: 10px; flex-wrap: wrap; font-size: var(--fs-xs); color: var(--muted); }
.sw { display: inline-flex; align-items: center; gap: 5px; }
.sw i { width: 15px; height: 15px; border-radius: var(--radius-sm); border: 1px solid var(--line); display: inline-block; }
.ic { display: inline-flex; align-items: center; justify-content: center; flex: none; }
.ic svg { width: 100%; height: 100%; display: block; }
@media (max-width: 900px) { .grounds { grid-template-columns: 1fr; } .gcol { border-right: 0; border-bottom: 1px solid #2b2b33; } }
`;

// -------------------------------------------------------------------- dispatch

const parsed = args(process.argv.slice(2));
const flags = parsed.flags;

try {
  const file = resolve(str(flags.file, "design/directions.json"));
  if (!existsSync(file)) throw new Error("no directions at " + file + " - run directions.mjs make first");
  const data = JSON.parse(readFileSync(file, "utf8"));

  const briefPath = resolve(str(flags.brief, join(dirname(file), "BRIEF.md")));
  let brief = {};
  if (existsSync(briefPath)) {
    try { brief = JSON.parse(execFileSync(process.execPath, [join(HERE, "brief.mjs"), "show", briefPath, "--json"], { encoding: "utf8" })); } catch { brief = {}; }
  }
  const c = contentFor(brief, flags);

  const iconSets = {};
  for (const d of data.directions) {
    if (!iconSets[d.icons]) {
      process.stderr.write("resolving icons: " + d.icons + "\n");
      iconSets[d.icons] = resolveIcons(d.icons);
    }
  }

  const sections = data.directions.map((d) => {
    const icons = iconSets[d.icons];
    const dark = darkTokens(d);
    const missing = (icons.missing || []).length;
    const flagsHtml = [
      d.breaksBaseline ? '<span class="flag break">breaks the market baseline</span>' : '<span class="flag generic">sits on the market baseline</span>',
      d.warn ? '<span class="flag generic">generic risk</span>' : "",
    ].join("");

    return '<section class="dir">' +
      '<div class="dhead"><span class="num">#' + d.n + '</span><span class="dname">' + esc(d.id) + "</span>" +
      '<span class="dstance">' + esc(d.stance) + "</span>" + flagsHtml + "</div>" +
      '<div class="specs">' +
        "<span>type <b>" + esc(d.tokens["font-display"]) + " / " + esc(d.tokens["font-text"]) +
          (d.fonts.script ? " / " + esc(d.fonts.script.family) + " (" + esc(d.fonts.script.covers) + ")" : "") + "</b></span>" +
        "<span>icons <b>" + esc(d.icons) + (missing ? " (" + missing + " missing)" : "") + "</b></span>" +
        "<span>radius <b>" + esc(d.tokens.radius) + "</b></span>" +
        "<span>shadow <b>" + esc(d.tokens["shadow-name"]) + "</b></span>" +
        "<span>density <b>" + esc(d.tokens.density) + "</b></span>" +
        "<span>contrast ink <b>" + esc(d.contrast["ink on ground"]) + "</b> · accent <b>" + esc(d.contrast["accent on ground"]) +
          "</b> · on-accent <b>" + esc(d.contrast["accent-ink on accent"]) + "</b></span>" +
      "</div>" +
      '<div class="grounds">' +
        '<div class="gcol"><div class="glabel">as designed · desktop</div><div style="' + cssVars(d) + '">' + miniPage(d, icons, c, false) + "</div></div>" +
        '<div class="gcol"><div class="glabel">flipped ground · mobile 380px</div><div style="' + cssVars(dark) + '">' + miniPage(dark, icons, c, true) + "</div></div>" +
      "</div>" +
    "</section>";
  });

  const html = "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\">" +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    "<title>Design directions - " + esc(data.project) + "</title>\n" +
    fontLinks(data.directions) + "\n<style>" + CSS + "</style></head><body><div class=\"wrap\">" +
    '<h1 class="top">Design directions - ' + esc(data.project) + "</h1>" +
    '<p class="sub">' + data.directions.length + " complete systems, the project's own content, both grounds, desktop and phone." +
      (data.baseline ? "  Market baseline: radius " + esc(data.baseline.radius) + ", shadow " + esc(data.baseline.shadow) + "." : "") + "</p>" +
    '<div class="how">Judge by eye, then <b>name the number</b> and say why each other one lost. ' +
      "Reasons that count are the ones only visible here: does the price still dominate the card, " +
      "does the headline fit in two lines, does the icon weight match the text beside it, " +
      "does it survive the flipped ground." +
      (data.banned_fonts && data.banned_fonts.length ? "<br>Banned because competitors already use them: <b>" + esc(data.banned_fonts.join(", ")) + "</b>." : "") +
      "</div>" +
    sections.join("\n") +
    "</div></body></html>";

  const out = resolve(str(flags.out, join(dirname(file), "suite.html")));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, "utf8");
  console.log(out);
  console.error("\nNow LOOK at it:");
  console.error("  node " + join(HERE, "serve.mjs") + " " + dirname(out) + " --port 4321");
  console.error("  browser pane -> http://localhost:4321/" + out.split(/[\\/]/).pop());
  console.error("  resize_window 1000x1800 (the pane does not follow scroll), then screenshot");
} catch (err) {
  console.error("error: " + err.message);
  process.exit(1);
}
