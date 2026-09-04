#!/usr/bin/env node
// brief.mjs - the interview, and the memory of its answers.
//
// Every later phase reads BRIEF.md. That is the whole point: the interview
// happens ONCE, is written down, and is never asked again. A model that
// re-asks "who is this for?" three phases in has already lost the user.
//
//   brief.mjs derive  [--dir .]                 what the repo already tells us
//   brief.mjs questions [--json]                the 8 questions, for AskUserQuestion
//   brief.mjs write   --project X [--answers answers.json] [--out design/BRIEF.md]
//   brief.mjs show    [design/BRIEF.md] [--json]
//   brief.mjs check   [design/BRIEF.md]         exit 1 when missing or incomplete
//
// Two halves, and the split is the whole design:
//
//   DERIVED  - stack, existing fonts, existing colours, logo colours, the real
//              field names on the main record. Asking a human for these is rude:
//              the answer is sitting in the repo. Derive, then let them correct.
//   ASKED    - eight questions only a human can answer. Audience, primary
//              action, trust signals, hard NOs. None of it is in any registry.
//
// Taste is NOT asked here. "Modern or classic?" produces a useless answer -
// everyone says modern and everyone means something different. Taste is settled
// in Phase 4 by looking at three rendered directions and pointing at one.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, resolve, dirname, extname, basename } from "node:path";
import { inflateSync } from "node:zlib";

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

// ---------------------------------------------------------------- frontmatter
// A deliberately small YAML subset: scalars, inline [a, b] lists, dashed lists,
// and one level of nesting. BRIEF.md is meant to be hand-edited, so the format
// stays boring on purpose. Anything fancier belongs in JSON, not here.

function parseScalar(raw) {
  const s = raw.trim();
  if (s === "") return "";
  if (s === "null" || s === "~") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^\[.*\]$/.test(s)) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((x) => parseScalar(x));
  }
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s.replace(/^["'](.*)["']$/, "$1");
}

function parseYaml(text) {
  const out = {};
  const lines = text.split(/\r?\n/);
  let key = null;    // top-level key awaiting an indented block
  let list = null;   // dashed list being collected
  let map = null;    // nested map being collected
  let subKey = null; // key inside `map` that is itself awaiting a list

  const flush = () => {
    // A block can be a list, a map, or a map whose last key owns a list. Getting
    // this wrong silently swallows `derived.logo_colors`, which is exactly the
    // brand fact the whole palette is seeded from - so it is handled explicitly.
    if (key && map) { if (subKey && list) map[subKey] = list; out[key] = map; }
    else if (key && list) out[key] = list;
    key = null; list = null; map = null; subKey = null;
  };

  for (const line of lines) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const indented = /^\s+/.test(line);

    if (!indented) {
      flush();
      const m = line.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
      if (!m) continue;
      if (m[2].trim() === "") key = m[1];
      else out[m[1]] = parseScalar(m[2]);
      continue;
    }

    if (!key) continue;
    const t = line.trim();
    if (t.startsWith("- ")) {
      list = list || [];
      list.push(parseScalar(t.slice(2)));
    } else {
      const m = t.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
      if (!m) continue;
      // A previous sub-key's list ends the moment the next sub-key appears.
      if (subKey && list) { map[subKey] = list; list = null; }
      map = map || {};
      if (m[2].trim() === "") subKey = m[1];
      else { map[m[1]] = parseScalar(m[2]); subKey = null; }
    }
  }
  flush();
  return out;
}

function toYaml(obj, indent = "") {
  const rows = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      if (!v.length) { rows.push(indent + k + ": []"); continue; }
      // URLs and sentences get a dashed list; short tokens stay inline so the
      // file reads like a note rather than a data dump. Nested arrays always
      // stay inline - a dashed list two levels deep is the shape that trips
      // every small YAML reader, including the one below.
      const long = indent === "" && v.some((x) => String(x).length > 24 || /[:,]/.test(String(x)));
      if (long) {
        rows.push(indent + k + ":");
        for (const item of v) rows.push(indent + "  - " + item);
      } else {
        rows.push(indent + k + ": [" + v.join(", ") + "]");
      }
    } else if (v && typeof v === "object") {
      rows.push(indent + k + ":");
      rows.push(toYaml(v, indent + "  "));
    } else {
      rows.push(indent + k + ": " + (v === null ? "null" : v));
    }
  }
  return rows.join("\n");
}

function readBrief(path) {
  const text = readFileSync(path, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(path + " has no YAML frontmatter - is it a BRIEF.md?");
  return { data: parseYaml(m[1]), body: m[2].trim(), path };
}

// ------------------------------------------------------------------- PNG read
// Logo colours are the one brand fact genuinely sitting on disk and never used.
// Reading them beats asking "what is your brand colour?", which gets answered
// with a colour that does not actually match the logo.

function pngPixels(buf) {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  let pos = 8, ihdr = null, plte = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    } else if (type === "PLTE") plte = data;
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  // Interlaced and 16-bit PNGs are rare for a logo and not worth the code.
  if (!ihdr || ihdr.depth !== 8 || ihdr.interlace !== 0) return null;
  const CH = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ihdr.color];
  if (!CH) return null;

  const raw = inflateSync(Buffer.concat(idat));
  const w = ihdr.w, h = ihdr.h, stride = w * CH;
  const out = Buffer.alloc(h * stride);

  // Each PNG row carries a filter byte; undo it or every colour comes out wrong.
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= CH ? cur[x - CH] : 0;
      const b = prev[x];
      const c = x >= CH ? prev[x - CH] : 0;
      let v = src[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 255;
    }
  }

  const px = [];
  for (let i = 0; i < w * h; i++) {
    const o = i * CH;
    let r, g, b, a = 255;
    if (ihdr.color === 3 && plte) { const p = out[o] * 3; r = plte[p]; g = plte[p + 1]; b = plte[p + 2]; }
    else if (ihdr.color === 0) { r = g = b = out[o]; }
    else if (ihdr.color === 4) { r = g = b = out[o]; a = out[o + 1]; }
    else { r = out[o]; g = out[o + 1]; b = out[o + 2]; if (CH === 4) a = out[o + 3]; }
    px.push([r, g, b, a]);
  }
  return px;
}

const hex = (r, g, b) => "#" + [r, g, b].map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0")).join("");

function logoColors(file) {
  const ext = extname(file).toLowerCase();
  if (ext === ".svg") {
    // An SVG logo carries its palette in plain text. No decoding needed.
    const text = readFileSync(file, "utf8");
    const found = new Map();
    for (const m of text.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
      let h = m[1].toLowerCase();
      if (h.length === 3) h = h.split("").map((c) => c + c).join("");
      found.set("#" + h, (found.get("#" + h) || 0) + 1);
    }
    return [...found.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]).slice(0, 6);
  }
  if (ext !== ".png") return [];
  const px = pngPixels(readFileSync(file));
  if (!px) return [];
  // Quantise hard. A logo has a handful of real colours plus thousands of
  // anti-aliasing shades; unquantised, the anti-aliasing wins the count.
  const bins = new Map();
  for (const p of px) {
    const r = p[0], g = p[1], b = p[2], a = p[3];
    if (a < 200) continue;                              // transparent edge
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (lum > 240 || lum < 18) continue;                // page white, pure black
    const key = [r, g, b].map((n) => Math.round(n / 24) * 24).join(",");
    bins.set(key, (bins.get(key) || 0) + 1);
  }
  return [...bins.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map((e) => { const p = e[0].split(",").map(Number); return hex(p[0], p[1], p[2]); });
}

// ------------------------------------------------------------------ repo scan

const SKIP = new Set(["node_modules", ".git", "vendor", "dist", "build", ".next", "storage", "coverage", "__pycache__", ".venv", "target"]);

function walk(dir, depth, acc) {
  if (depth > 5) return acc;
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, depth + 1, acc);
    else acc.push(p);
  }
  return acc;
}

function readIf(p) { try { return readFileSync(p, "utf8"); } catch { return ""; } }

const TEXTY = /\.(css|scss|sass|less|html|blade\.php|php|jsx?|tsx?|vue|svelte|json|cjs|mjs)$/;

function detectStack(dir, files) {
  const out = [];
  const pkgRaw = readIf(join(dir, "package.json"));
  if (pkgRaw) {
    let pkg = {};
    try { pkg = JSON.parse(pkgRaw); } catch { pkg = {}; }
    const deps = Object.assign({}, pkg.dependencies, pkg.devDependencies);
    const map = [["next", "next"], ["nuxt", "nuxt"], ["astro", "astro"], ["@sveltejs/kit", "sveltekit"],
      ["react", "react"], ["vue", "vue"], ["svelte", "svelte"], ["tailwindcss", "tailwind"],
      ["@remix-run/react", "remix"], ["bootstrap", "bootstrap"]];
    for (const pair of map) if (deps[pair[0]]) out.push(pair[1]);
  }
  if (existsSync(join(dir, "artisan"))) out.push("laravel");
  if (existsSync(join(dir, "manage.py"))) out.push("django");
  if (existsSync(join(dir, "Gemfile"))) out.push("rails");
  if (existsSync(join(dir, "go.mod"))) out.push("go");
  if (files.some((f) => f.endsWith(".blade.php"))) out.push("blade");
  if (files.some((f) => /wp-content/.test(f))) out.push("wordpress");
  return [...new Set(out)];
}

function detectFonts(files) {
  const found = new Set();
  for (const f of files.slice(0, 4000)) {
    if (!TEXTY.test(f)) continue;
    const t = readIf(f);
    if (!t) continue;
    for (const m of t.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'\s>]+)/g)) {
      for (const fam of m[1].matchAll(/family=([^&:]+)/g)) found.add(decodeURIComponent(fam[1]).replace(/\+/g, " "));
    }
    for (const m of t.matchAll(/font-family\s*:\s*([^;}\n]+)/g)) {
      const first = m[1].split(",")[0].trim().replace(/["']/g, "");
      if (first && !/^(inherit|initial|unset|var\(|\$)/.test(first) && first.length < 40) found.add(first);
    }
  }
  return [...found].slice(0, 8);
}

function detectColors(files) {
  const bins = new Map();
  for (const f of files.slice(0, 4000)) {
    if (!TEXTY.test(f)) continue;
    for (const m of readIf(f).matchAll(/#([0-9a-fA-F]{6})\b/g)) {
      const h = "#" + m[1].toLowerCase();
      if (/^#(f{6}|0{6}|e{6}|1{6})$/.test(h.slice(0))) continue;
      bins.set(h, (bins.get(h) || 0) + 1);
    }
  }
  return [...bins.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e[0]);
}

// The field names on the main record decide the card layout more than any taste
// question does. A card showing price, beds, baths and area is a different
// object from one showing title, author and date - and the difference is real,
// not stylistic.
function detectRecordFields(files) {
  const out = new Set();
  const schema = files.find((f) => f.endsWith("schema.prisma"));
  if (schema) {
    const t = readIf(schema);
    for (const m of t.matchAll(/model\s+\w+\s*\{([\s\S]*?)\}/g)) {
      for (const line of m[1].split("\n")) {
        const f = line.trim().match(/^(\w+)\s+\w/);
        if (f) out.add(f[1]);
      }
    }
  }
  for (const f of files) {
    if (!/migrations?[\\/].*\.(php|py|rb|sql|ts|js)$/.test(f)) continue;
    const t = readIf(f);
    for (const m of t.matchAll(/->\s*(?:string|integer|decimal|float|double|text|bigInteger|unsignedBigInteger|boolean|date|dateTime|json)\(\s*['"](\w+)['"]/g)) out.add(m[1]);
    for (const m of t.matchAll(/^\s*(\w+)\s*=\s*models\.\w+Field/gm)) out.add(m[1]);
    for (const m of t.matchAll(/^\s*[`"]?(\w+)[`"]?\s+(?:VARCHAR|INT|DECIMAL|TEXT|BIGINT|DATE)/gim)) out.add(m[1]);
  }
  const skip = /^(id|uuid|slug|created_?[Aa]t|updated_?[Aa]t|deleted_?[Aa]t|remember_token|password|email_verified_at|token|user_?id|foreign|index|timestamps)$/i;
  return [...out].filter((x) => !skip.test(x)).slice(0, 18);
}

function findLogos(files) {
  return files
    .filter((f) => /logo|brand|mark/i.test(basename(f)) && /\.(svg|png)$/i.test(f))
    .sort((a, b) => a.length - b.length)
    .slice(0, 4);
}

function derive(dir) {
  const files = walk(dir, 0, []);
  const logos = findLogos(files);
  let colors = [];
  let usedLogo = null;
  for (const l of logos) {
    try { colors = logoColors(l); } catch { colors = []; }
    if (colors.length) { usedLogo = l; break; }
  }
  const rel = (p) => (p ? p.split(/[\\/]/).slice(-3).join("/") : null);
  return {
    stack: detectStack(dir, files).join(" + ") || "unknown",
    existing_fonts: detectFonts(files),
    existing_colors: detectColors(files),
    logo_file: rel(usedLogo || logos[0]),
    logo_colors: colors,
    record_fields: detectRecordFields(files),
    file_count: files.length,
  };
}

// ----------------------------------------------------------------- the 8 asks
// Eight. Not twenty. A twenty-question interview gets abandoned halfway, and
// half-answers are worse than none. Every question has a default, so the whole
// thing can be skipped with one word and still produce a usable file.

const QUESTIONS = [
  {
    key: "audience",
    header: "Audience",
    q: "Who actually buys or uses this?",
    why: "An investor wants numbers first, a family wants photographs first. Same data, opposite layout.",
    options: ["End customer / family", "Business buyer / investor", "Internal staff / admin", "Developer / technical"],
    default: "End customer / family",
  },
  {
    key: "primary_action",
    header: "Main action",
    q: "What is the ONE thing a visitor should do?",
    why: "Decides what the biggest, loudest control on the page is.",
    options: ["Call or WhatsApp", "Fill a form / sign up", "Buy or pay", "Just browse and compare"],
    default: "Fill a form / sign up",
  },
  {
    key: "card_priority",
    header: "First thing",
    q: "On a listing card, what must the eye hit first?",
    why: "Image-led, number-led and name-led are three different card designs, not three skins.",
    options: ["Photo", "Price / number", "Location / category", "Person / seller name"],
    default: "Photo",
  },
  {
    key: "languages",
    header: "Language",
    q: "Which languages does the interface carry?",
    why: "A hard filter, not a preference. Adding Urdu or Arabic removes most of the typeface list immediately.",
    options: ["English only", "English + Urdu", "Mostly Urdu", "English + Arabic"],
    default: "English only",
  },
  {
    key: "trust_signals",
    header: "Trust",
    q: "In THIS market, what makes a stranger trust the site?",
    why: "Market knowledge. It is in no registry and no dataset - only you know it.",
    options: ["Real photos, not stock", "A named person + phone number", "Verified / official badge", "Scale: many listings, many clients"],
    multi: true,
    default: "Real photos, not stock",
  },
  {
    key: "locked",
    header: "Locked",
    q: "What is already decided and cannot change?",
    why: "Better known on day one than on day three.",
    options: ["Logo", "Brand colour", "Existing pages / layout", "Nothing is locked"],
    multi: true,
    default: "Nothing is locked",
  },
  {
    key: "references",
    header: "References",
    q: "Name sites you like - and, more useful, sites you hate.",
    why: "The hated ones carry more information than the liked ones. Both lists feed the field research.",
    options: ["I will paste URLs", "Find competitors for me", "No opinion - use the field research"],
    default: "Find competitors for me",
    freeform: true,
  },
  {
    key: "hard_no",
    header: "Hard no",
    q: "What must NOT appear? (the most valuable answer on this list)",
    why: "Every item becomes a hard filter in Phase 4. 'No gold gradients' kills a whole direction on sight.",
    options: ["No stock photography", "No gradients", "No carousels / sliders", "Nothing banned"],
    multi: true,
    default: "Nothing banned",
    freeform: true,
  },
];

// ---------------------------------------------------------------------- write

function briefMarkdown(d) {
  const lines = [];
  lines.push("# Brief - " + d.project);
  lines.push("");
  lines.push((d.audience || "Audience not stated") + ". Main action: " + (d.primary_action || "not stated") + ".");
  if (d.card_priority) lines.push("On a card, " + String(d.card_priority).toLowerCase() + " comes first.");
  if (d.languages) lines.push("Languages: " + d.languages + ".");
  if (d.trust_signals) lines.push("Trust comes from: " + [].concat(d.trust_signals).join(", ") + ".");
  if (d.hard_no && String(d.hard_no) !== "Nothing banned") lines.push("Must not appear: " + [].concat(d.hard_no).join(", ") + ".");
  lines.push("");
  lines.push("Every later phase reads this file. Edit it by hand when something changes;");
  lines.push("do not re-run the interview.");
  return "---\n" + toYaml(d) + "\n---\n\n" + lines.join("\n") + "\n";
}

// ------------------------------------------------------------------- dispatch

const parsed = args(process.argv.slice(2));
const flags = parsed.flags;
const rest = parsed.rest;
const cmd = rest[0];
const DEFAULT_PATH = "design/BRIEF.md";

try {
  if (cmd === "derive") {
    const dir = resolve(str(flags.dir, "."));
    const d = derive(dir);
    if (flags.json) { console.log(JSON.stringify(d, null, 2)); process.exit(0); }
    console.log("derived from " + dir + "  (" + d.file_count + " files scanned)\n");
    console.log("  stack          " + d.stack);
    console.log("  logo           " + (d.logo_file || "none found"));
    console.log("  logo colours   " + (d.logo_colors.join("  ") || "-"));
    console.log("  fonts in use   " + (d.existing_fonts.join(", ") || "-"));
    console.log("  colours in use " + (d.existing_colors.join("  ") || "-"));
    console.log("  record fields  " + (d.record_fields.join(", ") || "-"));
    console.log("\nConfirm or correct these, then ask the 8 questions (brief.mjs questions).");
  }

  else if (cmd === "questions") {
    if (flags.json) { console.log(JSON.stringify(QUESTIONS, null, 2)); process.exit(0); }
    console.log("Ask all eight in ONE batch, then never ask again.\n");
    QUESTIONS.forEach((q, i) => {
      console.log((i + 1) + ". " + q.q + (q.multi ? "   (pick any)" : ""));
      console.log("   " + q.options.join("  |  "));
      console.log("   why: " + q.why);
      console.log("   default: " + q.default + "\n");
    });
  }

  else if (cmd === "write") {
    const dir = resolve(str(flags.dir, "."));
    const out = resolve(str(flags.out, DEFAULT_PATH));
    let answers = {};
    if (flags.answers && flags.answers !== true) answers = JSON.parse(readFileSync(String(flags.answers), "utf8"));
    const derived = derive(dir);

    const assumptions = [];
    for (const q of QUESTIONS) {
      if (answers[q.key] === undefined || answers[q.key] === "") {
        answers[q.key] = q.default;
        assumptions.push(q.key + ' not answered, assumed "' + q.default + '"');
      }
    }
    if (!derived.logo_colors.length) assumptions.push("no logo colours found, palette comes from the field research instead");

    const data = Object.assign({
      project: str(flags.project, basename(dir)),
      date: new Date().toISOString().slice(0, 10),
      status: assumptions.length ? "assumed" : "confirmed",
    }, answers, { derived, assumptions });

    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, briefMarkdown(data), "utf8");
    console.log(out);
    if (assumptions.length) {
      console.error("\n" + assumptions.length + " assumption(s) recorded - say them in the reply:");
      for (const a of assumptions) console.error("  ! " + a);
    }
  }

  else if (cmd === "show") {
    const p = resolve(rest[1] || DEFAULT_PATH);
    const b = readBrief(p);
    if (flags.json) { console.log(JSON.stringify(b.data, null, 2)); process.exit(0); }
    console.log(toYaml(b.data));
  }

  else if (cmd === "check") {
    const p = resolve(rest[1] || DEFAULT_PATH);
    if (!existsSync(p)) {
      console.log("no brief at " + p + " - run brief.mjs questions, then brief.mjs write");
      process.exit(1);
    }
    const b = readBrief(p);
    const missing = QUESTIONS.filter((q) => b.data[q.key] === undefined).map((q) => q.key);
    const age = Math.round((Date.now() - new Date(b.data.date || 0).getTime()) / 86400000);
    console.log("brief for " + b.data.project + " - " + b.data.status + ", " + age + " days old");
    if (missing.length) { console.log("missing: " + missing.join(", ")); process.exit(1); }
    if ((b.data.assumptions || []).length) {
      console.log(b.data.assumptions.length + " assumption(s) still standing:");
      for (const a of b.data.assumptions) console.log("  ! " + a);
    }
    console.log("complete");
  }

  else {
    console.log([
      "brief.mjs - Phase 0: derive what the repo knows, ask the 8 things it cannot",
      "",
      "  brief.mjs derive    [--dir .] [--json]      stack, fonts, colours, logo, record fields",
      "  brief.mjs questions [--json]                the 8 questions (feed to AskUserQuestion)",
      "  brief.mjs write     --project X [--answers answers.json] [--dir .] [--out design/BRIEF.md]",
      "  brief.mjs show      [design/BRIEF.md] [--json]",
      "  brief.mjs check     [design/BRIEF.md]       exit 1 when missing or incomplete",
      "",
      "  answers.json is { audience: '...', primary_action: '...' } keyed by question key.",
      "  Anything absent falls back to the default and is written into `assumptions` -",
      "  the run never blocks on a missing answer.",
    ].join("\n"));
    process.exit(cmd ? 1 : 0);
  }
} catch (err) {
  console.error("error: " + err.message);
  process.exit(1);
}
