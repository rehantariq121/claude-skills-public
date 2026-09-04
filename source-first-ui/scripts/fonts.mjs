#!/usr/bin/env node
// fonts.mjs - live typeface discovery against Google Fonts metadata.
//
// Uses https://fonts.google.com/metadata/fonts, which is public and needs no
// API key (the developers.googleapis.com webfonts endpoint does, so it is not
// used here). The metadata carries the facts a static font list cannot: the
// real current popularity rank, typographic classification, axis support, and
// which language subsets and scripts the family actually ships.
//
//   fonts.mjs find [query] [--category serif] [--subset arabic] [--variable]
//                  [--classification geometric] [--min-weights 4]
//                  [--skip-top 25] [--sort popularity|trending|name]
//                  [--limit 20] [--json]
//   fonts.mjs show <Family Name>
//   fonts.mjs pair <Display Family>      candidate text faces for a display face
//   fonts.mjs subsets | classifications
//
// --skip-top is the anti-slop lever, and it is the reason this script exists.
// The Google popularity ranking puts Roboto, Open Sans, Inter, Montserrat,
// Poppins and Lato at the very top; those are exactly the faces every generated
// site already uses. Skipping the top N is what a designer does by instinct and
// what a model, left alone, never does.

const META = "https://fonts.google.com/metadata/fonts";

// Fontshare is the single highest-value escape from the Google pool: real
// foundry faces, free for commercial use, and none of them are the six families
// every generated site already ships. Curated rather than fetched because the
// list is small and stable, and each entry needs a classification we can filter
// on. `--source` selects between the two libraries; the default is both.
const FONTSHARE = [
  ["Satoshi", "Sans Serif", "grotesque", [300, 400, 500, 700, 900]],
  ["General Sans", "Sans Serif", "grotesque", [300, 400, 500, 600, 700]],
  ["Switzer", "Sans Serif", "grotesque", [300, 400, 500, 600, 700, 800]],
  ["Cabinet Grotesk", "Sans Serif", "grotesque", [400, 500, 700, 800, 900]],
  ["Clash Display", "Display", "grotesque", [400, 500, 600, 700]],
  ["Chillax", "Sans Serif", "geometric", [300, 400, 500, 600]],
  ["Supreme", "Sans Serif", "grotesque", [300, 400, 500, 700, 800]],
  ["Ranade", "Sans Serif", "humanist", [300, 400, 500, 700]],
  ["Synonym", "Sans Serif", "humanist", [300, 400, 500, 600, 700]],
  ["Author", "Serif", "transitional", [400, 500, 600, 700]],
  ["Sentient", "Serif", "oldstyle", [300, 400, 500, 700]],
  ["Gambetta", "Serif", "oldstyle", [400, 500, 600, 700]],
  ["Zodiak", "Serif", "didone", [300, 400, 500, 700, 800]],
  ["Bespoke Serif", "Serif", "transitional", [300, 400, 500, 700, 800]],
  ["Boska", "Serif", "didone", [300, 400, 500, 700, 900]],
  ["Erode", "Serif", "humanist", [300, 400, 500, 600, 700]],
  ["Panchang", "Display", "geometric", [400, 500, 600, 700, 800]],
  ["Nippo", "Display", "grotesque", [300, 400, 500, 600, 700]],
].map((f) => ({
  family: f[0], source: "fontshare", category: f[1], classifications: [f[2]],
  stroke: null, popularity: null, trending: null, variable: true, axes: ["wght"],
  weights: f[3], weightCount: f[3].length, subsets: ["latin"], primaryScript: "Latin",
  designers: ["Indian Type Foundry"], isBrandFont: false, isOpenSource: true, added: null,
}));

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

async function metadata() {
  const res = await fetch(META, { headers: { "user-agent": "source-first-ui" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} from Google Fonts metadata`);
  let text = await res.text();
  // Google sometimes prefixes JSON payloads with an XSSI guard; strip it.
  text = text.replace(/^\)\]\}[^\n]*\n/, "");
  return JSON.parse(text);
}

// The metadata spells categories "Sans Serif", "Display", "Serif",
// "Handwriting", "Monospace". Accept whatever the caller types.
function normCategory(s) {
  return String(s).toLowerCase().replace(/[\s_-]+/g, "");
}

function weightsOf(f) {
  const w = new Set();
  for (const key of Object.keys(f.fonts || {})) {
    const m = key.match(/^(\d+)/);
    if (m) w.add(Number(m[1]));
  }
  return [...w].sort((a, b) => a - b);
}

function describe(f) {
  const w = weightsOf(f);
  return {
    family: f.family,
    category: f.category,
    classifications: f.classifications || [],
    stroke: f.stroke || null,
    popularity: f.popularity ?? null,
    trending: f.trending ?? null,
    variable: Array.isArray(f.axes) && f.axes.length > 0,
    axes: (f.axes || []).map((a) => `${a.tag} ${a.min}-${a.max}`),
    weights: w,
    weightCount: w.length,
    subsets: (f.subsets || []).filter((s) => s !== "menu"),
    primaryScript: f.primaryScript || null,
    designers: f.designers || [],
    isBrandFont: f.isBrandFont === true,
    isOpenSource: f.isOpenSource !== false,
    added: f.dateAdded || null,
  };
}

// A brand font belongs to its owner. Shipping Google Sans in a client project
// is a licensing problem, not a taste problem, so it is called out loudly.
function warnings(r) {
  const out = [];
  if (r.isBrandFont) out.push("BRAND FONT - belongs to its owner, do not ship in a client project");
  if (!r.isOpenSource) out.push("NOT OPEN SOURCE - verify licence before shipping");
  if (r.popularity !== null && r.popularity <= 25) out.push("TOP-" + r.popularity + " OVERUSED - every generated site already uses this");
  if (r.weightCount === 1) out.push("single weight - no hierarchy available without faking it");
  return out;
}

function line(r) {
  const rows = [];
  const trend = r.trending !== null && r.trending !== undefined ? ", trending #" + r.trending : "";
  const where = r.source === "fontshare" ? "  [Fontshare - outside the Google pool]"
    : "  [popularity #" + (r.popularity ?? "?") + trend + "]";
  rows.push(r.family + where);
  rows.push("  " + r.category + (r.variable ? ", variable" : ", static") + "  weights: " + (r.weights.join(" ") || "?"));
  const shape = [...r.classifications, r.stroke].filter(Boolean).join(", ");
  if (shape) rows.push("  " + shape);
  if (r.axes.length) rows.push("  axes: " + r.axes.join(", "));
  rows.push("  subsets: " + (r.subsets.slice(0, 8).join(", ") || "?"));
  for (const w of warnings(r)) rows.push("  !! " + w);
  return rows.join("\n");
}

const { flags, rest } = args(process.argv.slice(2));
const cmd = rest[0] || "find";

try {
  const source = String(flags.source || "both").toLowerCase();
  let list = [];
  if (source !== "fontshare") {
    const meta = await metadata();
    list = (meta.familyMetadataList || []).map(describe).map((f) => Object.assign(f, { source: "google" }));
  }
  if (source !== "google") list = list.concat(FONTSHARE);

  if (cmd === "subsets") {
    const all = new Set();
    for (const f of list) for (const s of f.subsets) all.add(s);
    console.log([...all].sort().join("\n"));
  }

  else if (cmd === "classifications") {
    const all = new Set();
    for (const f of list) for (const c of f.classifications) all.add(c);
    console.log([...all].sort().join("\n"));
  }

  else if (cmd === "show") {
    const name = rest.slice(1).join(" ").toLowerCase();
    if (!name) throw new Error("usage: fonts.mjs show <Family Name>");
    const hit = list.find((f) => f.family.toLowerCase() === name);
    if (!hit) throw new Error("no Google font named " + rest.slice(1).join(" "));
    console.log(JSON.stringify({ ...hit, warnings: warnings(hit) }, null, 2));
  }

  // A text face for a given display face: same script coverage, plenty of
  // weights, and deliberately not another display face.
  else if (cmd === "pair") {
    const name = rest.slice(1).join(" ").toLowerCase();
    if (!name) throw new Error("usage: fonts.mjs pair <Display Family>");
    const display = list.find((f) => f.family.toLowerCase() === name);
    if (!display) throw new Error("no Google font named " + rest.slice(1).join(" "));
    const need = new Set(display.subsets);
    const rows = list
      .filter((f) => f.family !== display.family)
      .filter((f) => !f.isBrandFont && f.isOpenSource)
      .filter((f) => f.weightCount >= 4)
      .filter((f) => f.category !== "Display" && f.category !== "Handwriting")
      .filter((f) => [...need].every((s) => f.subsets.includes(s)))
      .filter((f) => (f.popularity ?? 9999) > Number(flags["skip-top"] ?? 25))
      .sort((a, b) => (a.popularity ?? 9999) - (b.popularity ?? 9999))
      .slice(0, Number(flags.limit || 8));
    console.log("text faces to pair with " + display.family + " (" + display.category + ", subsets " + display.subsets.join(", ") + ")\n");
    for (const r of rows) console.log(line(r) + "\n");
  }

  else if (cmd === "find") {
    const q = (rest[1] || "").toLowerCase();
    const skipTop = Number(flags["skip-top"] || 0);
    const minWeights = Number(flags["min-weights"] || 0);
    const limit = Number(flags.limit || 20);
    const sort = String(flags.sort || "popularity");

    let rows = list
      .filter((f) => !skipTop || (f.popularity ?? 9999) > skipTop)
      .filter((f) => !q || f.family.toLowerCase().includes(q))
      .filter((f) => !flags.category || normCategory(f.category) === normCategory(flags.category))
      .filter((f) => !flags.classification || f.classifications.some((c) => normCategory(c) === normCategory(flags.classification)))
      .filter((f) => !flags.subset || f.subsets.includes(String(flags.subset)))
      .filter((f) => !flags.variable || f.variable)
      .filter((f) => !flags["open-source"] || f.isOpenSource)
      .filter((f) => f.weightCount >= minWeights);

    // Fontshare families have no popularity rank, and sorting them to the
    // bottom would hide them behind twenty Google faces - which is exactly the
    // outcome this script exists to prevent. They sort first on purpose.
    const rank = (f) => (f.source === "fontshare" ? -1 : (f.popularity ?? 9999));
    if (sort === "trending") rows.sort((a, b) => (a.trending ?? 9999) - (b.trending ?? 9999));
    else if (sort === "name") rows.sort((a, b) => a.family.localeCompare(b.family));
    else rows.sort((a, b) => rank(a) - rank(b));

    rows = rows.slice(0, limit);

    if (flags.json) { console.log(JSON.stringify(rows, null, 2)); process.exit(0); }
    if (!rows.length) { console.log("no family matched those filters - loosen one and retry"); process.exit(0); }

    console.log(rows.length + " families of " + list.length + ", sorted by " + sort + "\n");
    for (const r of rows) console.log(line(r) + "\n");
  }

  // Same idea as icons.mjs sheet: a font is not chosen from a name and a
  // popularity number. It is chosen by setting the project's real headline in
  // it and looking at the result.
  else if (cmd === "sheet") {
    const families = String(flags.families || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!families.length) throw new Error("usage: fonts.mjs sheet --families Fraunces,Newsreader --headline '...'");

    const candidates = families.map((name) => {
      const f = list.find((x) => x.family.toLowerCase() === name.toLowerCase());
      if (!f) throw new Error("no Google font named " + name);
      const w = f.weights.length ? f.weights : [400, 700];
      const body = w.includes(400) ? 400 : w[0];
      const head = w.includes(700) ? 700 : w[w.length - 1];
      const warn = warnings(f);
      return {
        family: f.family,
        source: f.source || "google",
        headlineWeight: head,
        bodyWeight: body,
        fallback: f.category === "Serif" ? "Georgia, serif" : f.category === "Monospace" ? "ui-monospace, monospace" : "system-ui, sans-serif",
        meta: f.category + (f.variable ? ", variable" : ", static") +
              "  |  popularity #" + (f.popularity ?? "?") +
              "  |  " + f.weightCount + " weights" +
              (warn.length ? "  |  " + warn.join(" | ") : ""),
      };
    });

    const spec = {
      mode: "fonts",
      title: flags.title === undefined || flags.title === true ? "Typeface candidates" : String(flags.title),
      note: "Numbered candidates, the real copy, the real sizes, both grounds. Name the number and say why each other lost.",
      headline: flags.headline && flags.headline !== true ? String(flags.headline) : undefined,
      body: flags.body && flags.body !== true ? String(flags.body) : undefined,
      eyebrow: flags.eyebrow && flags.eyebrow !== true ? String(flags.eyebrow) : "",
      numbers: flags.numbers && flags.numbers !== true ? String(flags.numbers) : undefined,
      bg: flags.bg && flags.bg !== true ? String(flags.bg) : undefined,
      fg: flags.fg && flags.fg !== true ? String(flags.fg) : undefined,
      accent: flags.accent && flags.accent !== true ? String(flags.accent) : undefined,
      candidates,
    };

    const dir = (flags.out && flags.out !== true ? String(flags.out) : ".").replace(/[\\/]+$/, "");
    const specPath = dir + "/font-sheet.spec.json";
    const htmlPath = dir + "/font-sheet.html";
    const { writeFileSync } = await import("node:fs");
    writeFileSync(specPath, JSON.stringify(spec, null, 2), "utf8");
    const { execFileSync } = await import("node:child_process");
    const here = new URL(".", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
    execFileSync(process.execPath, [here + "sheet.mjs", specPath, "--out", htmlPath], { stdio: "inherit" });
  }

  else {
    console.log([
      "fonts.mjs - live Google Fonts discovery (no API key needed)",
      "",
      '  fonts.mjs find [query] [--category "sans serif"|serif|display|monospace|handwriting]',
      "                 [--classification geometric|humanist|grotesque|...]",
      "                 [--subset arabic|latin-ext|devanagari|...] [--variable]",
      "                 [--min-weights 4] [--skip-top 25]",
      "                 [--sort popularity|trending|name] [--limit 20] [--json]",
      "  fonts.mjs show  <Family Name>",
      "  fonts.mjs pair  <Display Family> [--skip-top 25] [--limit 8]",
      "  fonts.mjs subsets | classifications",
    ].join("\n"));
    process.exit(1);
  }
} catch (err) {
  console.error("error: " + err.message);
  process.exit(1);
}
