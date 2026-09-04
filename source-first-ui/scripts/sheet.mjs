#!/usr/bin/env node
// sheet.mjs - build a contact sheet so the candidates can actually be LOOKED AT.
//
// This is the load-bearing script of the whole skill. Searching a registry
// returns names; a name is not a decision. A designer puts the candidates side
// by side, at the real size, on the real background, and rejects most of them
// by eye. That is the step a model skips, and skipping it is exactly why
// generated interfaces look picked-from-a-list.
//
// The output is one self-contained HTML file. Open it in the browser pane and
// SCREENSHOT it - the screenshot is the input to the judgement, not the JSON.
//
//   sheet.mjs <spec.json> [--out sheet.html]
//
// Spec shapes are documented in references/spec-format.md. Every candidate is
// numbered so the verdict can name it ("#3 rejected: stroke too heavy at 20px").
//
// Two rules are baked into the rendering because they are the ones most often
// got wrong by eye-less picking:
//   1. Icons are shown at REAL interface sizes (16/20/24px), not blown up.
//      A glyph that reads at 96px can turn to mush at 16px.
//   2. Everything is shown on BOTH the light and dark ground when the spec
//      gives both, because a set that works on one often fails on the other.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";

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

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Iconify returns a full <svg> with its own width/height. Strip those so CSS
// can size it, and force currentColor so it inherits the ground it sits on.
function normalizeSvg(svg) {
  return String(svg)
    .replace(/\s(width|height)="[^"]*"/g, "")
    .replace(/<svg /, '<svg fill="currentColor" ')
    .replace(/fill="fill"/g, 'fill="currentColor"');
}

const SIZES = [16, 20, 24];

function iconsSection(spec, ground) {
  const { bg, fg, accent, muted } = ground;
  const cands = spec.candidates || [];
  const keys = [...new Set(cands.flatMap((c) => Object.keys(c.icons || {})))];

  const rows = cands.map((c, i) => {
    const n = i + 1;
    const iconAt = (key, px) => {
      const svg = (c.icons || {})[key];
      return svg
        ? `<span class="ic" style="width:${px}px;height:${px}px">${normalizeSvg(svg)}</span>`
        : `<span class="ic missing" style="width:${px}px;height:${px}px" title="no icon for ${esc(key)}">?</span>`;
    };

    // Size ladder: the same glyph at the three sizes a real interface uses.
    const ladder = SIZES.map(
      (px) => `<div class="cell"><div class="sz">${px}px</div><div class="row">${keys.map((k) => iconAt(k, px)).join("")}</div></div>`
    ).join("");

    // Real contexts, because an icon is never seen alone.
    const first = keys[0];
    const btn = `<button class="btn">${iconAt(first, 18)}<span>Get started</span></button>`;
    const ghost = `<button class="btn ghost">${iconAt(keys[1] || first, 18)}<span>Browse</span></button>`;
    const nav = `<nav class="nav">${keys.slice(0, 5).map((k) => `<span class="navitem">${iconAt(k, 20)}<em>${esc(k)}</em></span>`).join("")}</nav>`;
    const inline = `<p class="inline">Body copy at the real reading size ${iconAt(first, 16)} with the icon set inline, so its weight can be judged against the text it sits beside.</p>`;

    return `
      <section class="cand">
        <header class="chead"><span class="badge">#${n}</span><h3>${esc(c.label || `candidate ${n}`)}</h3>
          ${c.meta ? `<span class="meta">${esc(c.meta)}</span>` : ""}
        </header>
        ${c.resolved ? `<div class="resolved">resolved: ${esc(c.resolved)}</div>` : ""}
        <div class="ladder">${ladder}</div>
        <div class="ctx">${btn}${ghost}</div>
        <div class="ctx">${nav}</div>
        ${inline}
      </section>`;
  }).join("");

  return `<div class="ground" style="--bg:${esc(bg)};--fg:${esc(fg)};--accent:${esc(accent)};--muted:${esc(muted)}">
    <div class="gname">${esc(ground.name)}  ·  bg ${esc(bg)}  ·  fg ${esc(fg)}</div>
    <div class="keys">glyphs shown: ${keys.map(esc).join(", ")}</div>
    ${rows}
  </div>`;
}

function fontsSection(spec, ground) {
  const { bg, fg, accent, muted } = ground;
  const headline = spec.headline || "The quick brown fox jumps over the lazy dog";
  const body = spec.body || "Body copy set at the size it will actually be read at, long enough to show how the face behaves across a real line and into a second line of text.";
  const eyebrow = spec.eyebrow || "";
  const numbers = spec.numbers || "0123456789  ·  Rs 4,250,000  ·  12.5%";

  const rows = (spec.candidates || []).map((c, i) => {
    const n = i + 1;
    const fam = c.family;
    const stack = `'${fam}', ${c.fallback || "system-ui, sans-serif"}`;
    const hw = c.headlineWeight || 700;
    const bw = c.bodyWeight || 400;
    return `
      <section class="cand">
        <header class="chead"><span class="badge">#${n}</span><h3>${esc(fam)}</h3>
          ${c.meta ? `<span class="meta">${esc(c.meta)}</span>` : ""}
        </header>
        <div style="font-family:${esc(stack)}">
          ${eyebrow ? `<div class="eyebrow" style="font-weight:${bw}">${esc(eyebrow)}</div>` : ""}
          <h2 class="spec-h" style="font-weight:${hw}">${esc(headline)}</h2>
          <p class="spec-b" style="font-weight:${bw}">${esc(body)}</p>
          <p class="spec-n" style="font-weight:${bw}">${esc(numbers)}</p>
          <p class="spec-s" style="font-weight:${bw}">Small print, captions and form labels at 13px</p>
        </div>
      </section>`;
  }).join("");

  return `<div class="ground" style="--bg:${esc(bg)};--fg:${esc(fg)};--accent:${esc(accent)};--muted:${esc(muted)}">
    <div class="gname">${esc(ground.name)}  ·  bg ${esc(bg)}  ·  fg ${esc(fg)}</div>
    ${rows}
  </div>`;
}

function rawSection(spec, ground) {
  const rows = (spec.candidates || []).map((c, i) => `
      <section class="cand">
        <header class="chead"><span class="badge">#${i + 1}</span><h3>${esc(c.label || `candidate ${i + 1}`)}</h3>
          ${c.meta ? `<span class="meta">${esc(c.meta)}</span>` : ""}
        </header>
        <div class="raw">${c.html || ""}</div>
      </section>`).join("");
  return `<div class="ground" style="--bg:${esc(ground.bg)};--fg:${esc(ground.fg)};--accent:${esc(ground.accent)};--muted:${esc(ground.muted)}">
    <div class="gname">${esc(ground.name)}</div>${rows}</div>`;
}

const CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #17171a; color: #eee; font: 14px/1.5 ui-sans-serif, system-ui, sans-serif; }
  .sheet { max-width: 1100px; margin: 0 auto; padding: 28px 20px 60px; }
  .title { font-size: 20px; font-weight: 650; margin: 0 0 4px; }
  .sub { color: #8b8b93; margin: 0 0 24px; font-size: 13px; }
  .ground { background: var(--bg); color: var(--fg); border-radius: 14px; padding: 22px; margin-bottom: 22px; border: 1px solid rgba(128,128,128,.25); }
  .gname { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin-bottom: 4px; }
  .keys { font-size: 12px; color: var(--muted); margin-bottom: 18px; }
  .cand { padding: 16px 0; border-top: 1px solid rgba(128,128,128,.22); }
  .cand:first-of-type { border-top: 0; }
  .chead { display: flex; align-items: baseline; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
  .badge { background: var(--accent); color: var(--bg); font-weight: 700; font-size: 12px; padding: 2px 9px; border-radius: 999px; }
  .chead h3 { margin: 0; font-size: 15px; font-weight: 650; }
  .meta { font-size: 12px; color: var(--muted); }
  .resolved { font: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted); margin: -6px 0 12px; word-break: break-all; }
  .ladder { display: flex; gap: 30px; flex-wrap: wrap; margin-bottom: 16px; }
  .cell .sz { font-size: 10px; color: var(--muted); margin-bottom: 6px; }
  .row { display: flex; gap: 12px; align-items: center; }
  .ic { display: inline-flex; align-items: center; justify-content: center; flex: none; }
  .ic svg { width: 100%; height: 100%; display: block; }
  .ic.missing { border: 1px dashed var(--muted); color: var(--muted); font-size: 10px; border-radius: 3px; }
  .ctx { margin-bottom: 12px; display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
  .btn { display: inline-flex; align-items: center; gap: 8px; background: var(--accent); color: var(--bg); border: 0; border-radius: 8px; padding: 10px 16px; font: inherit; font-weight: 600; font-size: 14px; cursor: default; }
  .btn.ghost { background: transparent; color: var(--fg); border: 1px solid rgba(128,128,128,.45); }
  .nav { display: flex; gap: 22px; align-items: center; flex-wrap: wrap; }
  .navitem { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; }
  .navitem em { font-style: normal; color: var(--muted); }
  .inline { font-size: 15px; line-height: 1.65; max-width: 62ch; color: var(--fg); opacity: .92; }
  .inline .ic { vertical-align: -2px; margin: 0 2px; }
  .eyebrow { font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); margin-bottom: 10px; }
  .spec-h { font-size: 44px; line-height: 1.08; letter-spacing: -.02em; margin: 0 0 14px; max-width: 20ch; }
  .spec-b { font-size: 16px; line-height: 1.65; max-width: 62ch; margin: 0 0 12px; opacity: .9; }
  .spec-n { font-size: 18px; margin: 0 0 8px; opacity: .8; font-variant-numeric: tabular-nums; }
  .spec-s { font-size: 13px; margin: 0; color: var(--muted); }
  .raw { }
`;

// A candidate list routinely mixes the two libraries. Google and Fontshare load
// through different endpoints, so both links are emitted; a family that fails
// to load falls back to the system stack and looks visibly wrong in the render,
// which is the correct failure mode for a sheet whose job is being looked at.
function fontLinks(spec) {
  if (spec.mode !== "fonts") return "";
  const google = [];
  const fontshare = [];
  for (const c of spec.candidates || []) {
    if (c.source === "fontshare") {
      fontshare.push("f[]=" + c.family.toLowerCase().replace(/\s+/g, "-") + "@300,400,500,600,700");
      continue;
    }
    const weights = [...new Set([c.bodyWeight || 400, c.headlineWeight || 700])].sort((a, b) => a - b);
    google.push(`family=${encodeURIComponent(c.family).replace(/%20/g, "+")}:wght@${weights.join(";")}`);
  }
  const out = [];
  if (google.length) {
    out.push('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
    out.push(`<link href="https://fonts.googleapis.com/css2?${google.join("&")}&display=swap" rel="stylesheet">`);
  }
  if (fontshare.length) out.push(`<link href="https://api.fontshare.com/v2/css?${fontshare.join("&")}&display=swap" rel="stylesheet">`);
  return out.join("\n");
}

const { flags, rest } = args(process.argv.slice(2));
if (!rest[0]) {
  console.log([
    "sheet.mjs - render candidates so they can be looked at, not just listed",
    "",
    "  sheet.mjs <spec.json> [--out sheet.html]",
    "",
    "  modes: icons | fonts | raw     (see references/spec-format.md)",
    "  then open the file in the browser pane and SCREENSHOT it",
  ].join("\n"));
  process.exit(1);
}

const specPath = resolve(rest[0]);
const spec = JSON.parse(readFileSync(specPath, "utf8"));

// Default to showing both grounds - a set that survives only one is not chosen.
const grounds = spec.grounds && spec.grounds.length
  ? spec.grounds
  : [
      { name: "dark", bg: spec.bg || "#0d0d0f", fg: spec.fg || "#ecead7", accent: spec.accent || "#d4a94e", muted: spec.muted || "#8a8a92" },
      { name: "light", bg: "#faf9f7", fg: "#17171a", accent: spec.accent || "#8a6a1e", muted: "#75757e" },
    ];

const render = spec.mode === "fonts" ? fontsSection : spec.mode === "raw" ? rawSection : iconsSection;
const body = grounds.map((g) => render(spec, g)).join("\n");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(spec.title || "contact sheet")}</title>
${fontLinks(spec)}
<style>${CSS}</style></head>
<body><div class="sheet">
<h1 class="title">${esc(spec.title || "contact sheet")}</h1>
<p class="sub">${esc(spec.note || "Numbered candidates. Judge by eye, name the number, say why the rest were rejected.")}</p>
${body}
</div></body></html>`;

const out = flags.out ? resolve(String(flags.out)) : join(dirname(specPath), "sheet.html");
writeFileSync(out, html, "utf8");
console.log(out);
