#!/usr/bin/env node
// icons.mjs - live icon discovery against the public Iconify API.
//
// The Iconify HTTP API needs no key and no MCP server, so this script is the
// primary path. An `iconify` MCP server, when one is connected, is a faster
// shortcut for search only; the SVG fetch below is still what feeds the
// contact sheet, because the sheet needs real markup, not icon names.
//
//   icons.mjs search <query> [--limit N] [--sets ph,lucide] [--json]
//   icons.mjs sets [query]
//   icons.mjs svg <prefix:name>... [--size 48]
//   icons.mjs families <query> [--limit N]
//
// `families` is the one that matters for the pick: it groups the hits by icon
// set and reports each set's licence, so one family can be chosen for the whole
// project instead of a bag of mismatched glyphs.

const API = "https://api.iconify.design";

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

async function getJSON(url) {
  const res = await fetch(url, { headers: { "user-agent": "source-first-ui" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url, { headers: { "user-agent": "source-first-ui" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
}

// Iconify's search returns a flat icon list plus a `collections` map holding
// each set's title, author and licence. Both halves are needed: the names to
// render, the licence to reject anything that is not free for commercial use.
async function search(query, { limit = 64, sets } = {}) {
  const url = new URL(`${API}/search`);
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(Math.min(Number(limit) || 64, 999)));
  if (sets) url.searchParams.set("prefixes", sets);
  return getJSON(url.toString());
}

function groupByFamily(data) {
  const out = new Map();
  for (const id of data.icons || []) {
    const prefix = id.split(":")[0];
    if (!out.has(prefix)) out.set(prefix, []);
    out.get(prefix).push(id);
  }
  const collections = data.collections || {};
  return [...out.entries()]
    .map(([prefix, icons]) => {
      const c = collections[prefix] || {};
      const lic = c.license || {};
      return {
        prefix,
        name: c.name || prefix,
        author: (c.author && c.author.name) || "unknown",
        license: lic.title || "unknown",
        licenseUrl: lic.url || "",
        total: c.total || null,
        height: c.height || null,
        palette: c.palette === true,
        matches: icons.length,
        icons,
      };
    })
    .sort((a, b) => b.matches - a.matches);
}

// Anything outside this list is not automatically safe to ship in a client
// project. The check is advisory - it flags, it does not silently drop.
const PERMISSIVE = /apache|mit|cc0|cc\s*by(?!.*nc)|ofl|open font|isc|bsd|unlicense|public domain/i;

function licenseVerdict(license) {
  if (!license || license === "unknown") return "UNKNOWN - check before shipping";
  if (/nc\b|non.?commercial/i.test(license)) return "NON-COMMERCIAL - reject for client work";
  if (PERMISSIVE.test(license)) return "ok for commercial use";
  return "CHECK MANUALLY";
}

// Icon families disagree about names for the same idea: "home" is `house` in
// Phosphor, `home` in Tabler; "search" is `magnifying-glass` in Phosphor,
// `search` in Lucide. Comparing families on a raw keyword silently drops the
// family that used the other word - which reads as "that set is missing icons"
// when the truth is the search term was wrong. A designer browsing the set
// would never make that mistake. This table is that knowledge.
const SYNONYMS = {
  home: ["house", "home-2"],
  // Solar ships the magnifier misspelled as "magnifer"; that is not a typo here.
  search: ["magnifying-glass", "magnifer", "magnifier", "zoom", "find"],
  user: ["person", "account", "profile", "avatar", "user-circle"],
  users: ["people", "group", "team", "persons"],
  heart: ["favorite", "favourite", "like", "bookmark-heart"],
  cart: ["shopping-cart", "basket", "shopping-bag", "bag"],
  settings: ["gear", "cog", "sliders", "preferences", "tune"],
  menu: ["hamburger", "list", "bars", "dots-three"],
  close: ["x", "xmark", "times", "cross"],
  check: ["tick", "checkmark", "check-circle"],
  calendar: ["date", "event", "calendar-blank"],
  phone: ["call", "telephone", "phone-call"],
  mail: ["email", "envelope", "envelope-simple"],
  location: ["map-pin", "pin", "marker", "place", "map-marker"],
  filter: ["funnel", "sliders-horizontal", "filter-list"],
  share: ["share-network", "share-nodes", "share-2"],
  bell: ["notification", "alarm", "ring"],
  bed: ["bed-double", "hotel", "bedroom"],
  bath: ["bathtub", "shower", "bathroom", "toilet"],
  area: ["ruler", "square-foot", "resize", "arrows-out"],
  car: ["garage", "parking", "vehicle"],
  chevron: ["caret", "arrow", "angle"],
  download: ["arrow-down-tray", "save", "download-simple"],
  upload: ["arrow-up-tray", "upload-simple"],
  edit: ["pencil", "pen", "pencil-simple"],
  trash: ["delete", "bin", "trash-can", "garbage"],
  star: ["rating", "star-fill"],
  eye: ["view", "visible", "preview", "watch"],
  lock: ["secure", "padlock", "lock-closed"],
  document: ["file", "file-text", "page", "doc"],
};

// A glyph has a different name in every family. Searching inside one prefix,
// falling back through the synonyms, and taking the closest hit is the same
// thing a designer does scrolling that family's own page.
async function resolveGlyph(prefix, glyph) {
  const want = glyph.toLowerCase();
  const terms = [want, ...(SYNONYMS[want] || [])];
  let hits = [];
  let matched = want;
  for (const term of terms) {
    const data = await search(term, { limit: 120, sets: prefix });
    hits = (data.icons || []).filter((id) => id.startsWith(prefix + ":"));
    if (hits.length) { matched = term; break; }
  }
  if (!hits.length) return null;
  // Scoring exists because the first API hit is regularly the wrong glyph.
  // Searching Solar for "search" returns `card-search-bold` ahead of the plain
  // magnifier: a card with a magnifier on it, which at 16px reads as a grey
  // rectangle. Anything carrying extra words BEFORE the term is a compound of
  // a different object (card-search, car-search, file-search, map-search) and
  // is never what was asked for, so it is pushed far down.
  const score = (id) => {
    const name = id.slice(prefix.length + 1).toLowerCase();
    if (name === matched) return 0;
    let s = name.length - matched.length;
    if (!name.startsWith(matched)) s += 200;               // compound of another object
    if (/(fill|bold|solid|duotone|-bulk)$/.test(name)) s += 40;  // weight variant
    if (/(broken|twotone|two-tone)$/.test(name)) s += 30;
    if (/(outline|linear|light|thin|regular)$/.test(name)) s += 8;
    return s;
  };
  const best = hits.slice().sort((a, b) => score(a) - score(b))[0];
  // If every hit was a compound, the search word is wrong for this family -
  // fall through to the remaining synonyms rather than shipping a wrong glyph.
  if (score(best) >= 200) {
    for (const term of terms.slice(terms.indexOf(matched) + 1)) {
      const data = await search(term, { limit: 120, sets: prefix });
      const alt = (data.icons || []).filter((id) => id.startsWith(prefix + ":") && id.slice(prefix.length + 1).toLowerCase().startsWith(term));
      if (alt.length) {
        matched = term;
        return alt.slice().sort((a, b) => score(a) - score(b))[0];
      }
    }
  }
  return best;
}

async function svg(id, size) {
  const [prefix, ...nameParts] = id.split(":");
  const name = nameParts.join(":");
  if (!prefix || !name) throw new Error(`bad icon id "${id}", expected prefix:name`);
  const url = new URL(`${API}/${prefix}/${name}.svg`);
  if (size) url.searchParams.set("height", String(size));
  return getText(url.toString());
}

const { flags, rest } = args(process.argv.slice(2));
const cmd = rest[0];

try {
  if (cmd === "search") {
    const q = rest[1];
    if (!q) throw new Error("usage: icons.mjs search <query>");
    const data = await search(q, { limit: flags.limit, sets: flags.sets });
    if (flags.json) { console.log(JSON.stringify(data, null, 2)); process.exit(0); }
    console.log(`${(data.icons || []).length} icons for "${q}" (total ${data.total ?? "?"})`);
    for (const id of data.icons || []) console.log(`  ${id}`);
  }

  else if (cmd === "families") {
    const q = rest[1];
    if (!q) throw new Error("usage: icons.mjs families <query>");
    const data = await search(q, { limit: flags.limit || 120, sets: flags.sets });
    const fams = groupByFamily(data);
    if (flags.json) { console.log(JSON.stringify(fams, null, 2)); process.exit(0); }
    console.log(`icon families carrying "${q}" - pick ONE for the whole project\n`);
    for (const f of fams) {
      console.log(`${f.prefix}  (${f.name})`);
      console.log(`  by ${f.author}`);
      console.log(`  licence  ${f.license}  ->  ${licenseVerdict(f.license)}`);
      console.log(`  set size ${f.total ?? "?"} icons, grid ${f.height ?? "?"}px, multicolour: ${f.palette}`);
      console.log(`  matches  ${f.icons.slice(0, 6).join(", ")}`);
      console.log("");
    }
  }

  else if (cmd === "sets") {
    const all = await getJSON(`${API}/collections`);
    const q = (rest[1] || "").toLowerCase();
    const rows = Object.entries(all)
      .filter(([prefix, c]) => !q || prefix.includes(q) || (c.name || "").toLowerCase().includes(q))
      .map(([prefix, c]) => ({ prefix, name: c.name, total: c.total, license: (c.license || {}).title }));
    console.log(JSON.stringify(rows, null, 2));
  }

  // Same resolution the sheet uses, but emitting JSON so another script can
  // render real glyphs. suite.mjs calls this rather than re-implementing the
  // synonym table and the compound-name scoring, which is where wrong-but-
  // plausible glyphs come from.
  else if (cmd === "resolve") {
    const prefix = rest[1];
    const glyphs = String(flags.glyphs || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!prefix || !glyphs.length) throw new Error("usage: icons.mjs resolve <prefix> --glyphs home,search,user");
    const out = { prefix, icons: {}, resolved: {}, missing: [] };
    for (const g of glyphs) {
      const id = await resolveGlyph(prefix, g);
      if (!id) { out.missing.push(g); continue; }
      out.resolved[g] = id;
      out.icons[g] = await svg(id, flags.size || 48);
    }
    console.log(JSON.stringify(out));
  }

  else if (cmd === "svg") {
    const ids = rest.slice(1);
    if (!ids.length) throw new Error("usage: icons.mjs svg <prefix:name>...");
    const out = {};
    for (const id of ids) out[id] = await svg(id, flags.size);
    console.log(JSON.stringify(out, null, 2));
  }

  // The whole point of the skill in one command: resolve the same glyph set in
  // several families, fetch real SVG, and write a contact sheet to LOOK at.
  else if (cmd === "sheet") {
    const families = String(flags.families || "").split(",").map((s) => s.trim()).filter(Boolean);
    const glyphs = String(flags.glyphs || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!families.length || !glyphs.length) {
      throw new Error("usage: icons.mjs sheet --families ph,solar,tabler --glyphs home,search,user");
    }

    const collections = await getJSON(`${API}/collections`);
    const candidates = [];
    for (const prefix of families) {
      const c = collections[prefix] || {};
      const icons = {};
      const missing = [];
      const resolved = [];
      for (const g of glyphs) {
        const id = await resolveGlyph(prefix, g);
        if (!id) { missing.push(g); continue; }
        icons[g] = await svg(id, 64);
        resolved.push(id);
      }
      const lic = (c.license || {}).title || "unknown";
      candidates.push({
        label: `${prefix}  (${c.name || prefix})`,
        meta: `${lic} - ${licenseVerdict(lic)}  |  ${c.total ?? "?"} icons  |  ${c.height ?? "?"}px grid` +
              (missing.length ? `  |  MISSING: ${missing.join(", ")}` : ""),
        // The exact ids are printed on the sheet so a wrong auto-resolved glyph
        // is visible in writing as well as by eye. Both catches matter: the eye
        // sees a shape that is off, the id says which icon it actually was.
        resolved: resolved.join("  "),
        icons,
      });
      process.stderr.write(`resolved ${prefix} (${Object.keys(icons).length}/${glyphs.length})\n`);
    }

    const spec = {
      mode: "icons",
      title: flags.title === undefined || flags.title === true ? `Icon family - ${glyphs.join(", ")}` : String(flags.title),
      note: "Numbered candidates, same glyphs, real interface sizes, both grounds. Name the number you pick and say why each other lost.",
      bg: flags.bg && flags.bg !== true ? String(flags.bg) : undefined,
      fg: flags.fg && flags.fg !== true ? String(flags.fg) : undefined,
      accent: flags.accent && flags.accent !== true ? String(flags.accent) : undefined,
      candidates,
    };

    const dir = flags.out && flags.out !== true ? String(flags.out) : ".";
    const specPath = `${dir.replace(/[\\/]+$/, "")}/icon-sheet.spec.json`;
    const htmlPath = `${dir.replace(/[\\/]+$/, "")}/icon-sheet.html`;
    const { writeFileSync } = await import("node:fs");
    writeFileSync(specPath, JSON.stringify(spec, null, 2), "utf8");
    const { execFileSync } = await import("node:child_process");
    const here = new URL(".", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
    execFileSync(process.execPath, [`${here}sheet.mjs`, specPath, "--out", htmlPath], { stdio: "inherit" });
  }

  else {
    console.log(`icons.mjs - live icon discovery (Iconify, no key needed)

  icons.mjs families <query> [--limit N] [--json]   group hits by icon set + licence  <- start here
  icons.mjs search   <query> [--limit N] [--sets a,b] [--json]
  icons.mjs sets     [query]                        list every icon set
  icons.mjs svg      <prefix:name>... [--size 48]   raw SVG, feeds the contact sheet
  icons.mjs sheet    --families ph,solar,tabler --glyphs home,search,user
                     [--out DIR] [--bg #0d0d0f] [--fg #ecead7] [--accent #d4a94e]
                     resolve the same glyphs in each family and write a contact
                     sheet to open and SCREENSHOT  <- this is the decision step
`);
    process.exit(cmd ? 1 : 0);
  }
} catch (err) {
  console.error(`error: ${err.message}`);
  process.exit(1);
}
