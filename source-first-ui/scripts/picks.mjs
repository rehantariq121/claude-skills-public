#!/usr/bin/env node
// picks.mjs - cross-session memory for what was chosen, and what was thrown out.
//
// A designer does not restart from zero on every project. They remember that
// the last three sites all used the same icon family and deliberately reach for
// something else. A model has no memory between sessions, so this file is the
// memory.
//
// It records the REJECTS as well as the pick, because the reason a candidate
// lost is the more reusable fact: "Solar reads too soft at 16px" stays true on
// the next project.
//
//   picks.mjs record --project my-project --kind icons --pick ph
//                    --why "sharpest at 16px, duotone available"
//                    --rejected "solar: soft at 16px" --rejected "mdi: overused"
//   picks.mjs last   [--kind icons] [--project X]
//   picks.mjs check  --kind icons --pick ph        exit 1 if it repeats the last pick
//   picks.mjs rejects [--kind icons]               every reason recorded so far
//
// kinds in use: icons, font-display, font-text, palette, component-lib, motion
//
// Fonts and palettes ALSO have design-taste-frontend/scripts/rotation.sh, which
// predates this file and is what that skill checks. Record there too when that
// skill is driving; this one covers the kinds rotation.sh does not know about.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const STATE = process.env.PICKS_STATE || resolve(join(HERE, "..", "state", "picks.json"));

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
      if (key === "rejected") multi.rejected.push(val);
      else flags[key] = val;
    } else rest.push(a);
  }
  return { flags, multi, rest };
}

function load() {
  if (!existsSync(STATE)) return [];
  try { return JSON.parse(readFileSync(STATE, "utf8")); } catch { return []; }
}

function save(rows) {
  mkdirSync(dirname(STATE), { recursive: true });
  writeFileSync(STATE, JSON.stringify(rows, null, 2), "utf8");
}

const { flags, multi, rest } = args(process.argv.slice(2));
const cmd = rest[0];
const rows = load();

if (cmd === "record") {
  if (!flags.kind || !flags.pick) {
    console.error("usage: picks.mjs record --project X --kind icons --pick ph --why '...' [--rejected 'name: reason']...");
    process.exit(1);
  }
  const entry = {
    date: new Date().toISOString().slice(0, 10),
    project: flags.project || "(unnamed)",
    kind: String(flags.kind),
    pick: String(flags.pick),
    why: flags.why === true || flags.why === undefined ? "" : String(flags.why),
    rejected: multi.rejected.map(String),
  };
  rows.push(entry);
  save(rows);
  console.log(`recorded ${entry.kind} = ${entry.pick} for ${entry.project} (${entry.rejected.length} rejects kept)`);
}

else if (cmd === "last") {
  let r = rows;
  if (flags.kind) r = r.filter((x) => x.kind === flags.kind);
  if (flags.project) r = r.filter((x) => x.project === flags.project);
  if (!r.length) { console.log("no history yet" + (flags.kind ? ` for kind '${flags.kind}'` : "")); process.exit(0); }
  const e = r[r.length - 1];
  console.log(`last ${e.kind}: ${e.pick}`);
  console.log(`  project ${e.project}   ${e.date}`);
  if (e.why) console.log(`  why     ${e.why}`);
  for (const x of e.rejected) console.log(`  reject  ${x}`);
}

else if (cmd === "check") {
  if (!flags.kind || !flags.pick) {
    console.error("usage: picks.mjs check --kind icons --pick ph");
    process.exit(2);
  }
  const r = rows.filter((x) => x.kind === flags.kind);
  if (!r.length) { console.log(`no previous ${flags.kind} pick - '${flags.pick}' is fine`); process.exit(0); }
  const last = r[r.length - 1];
  if (last.pick === String(flags.pick)) {
    console.log(`REPEAT: ${flags.kind} '${flags.pick}' is the same as the last project (${last.project}, ${last.date}).`);
    console.log("Pick something else, or state in the reply why repeating it is right for this brief.");
    process.exit(1);
  }
  console.log(`ok - last ${flags.kind} was '${last.pick}' (${last.project}), '${flags.pick}' is different`);
}

else if (cmd === "rejects") {
  let r = rows;
  if (flags.kind) r = r.filter((x) => x.kind === flags.kind);
  const all = r.flatMap((x) => x.rejected.map((s) => ({ s, kind: x.kind, project: x.project })));
  if (!all.length) { console.log("no rejects recorded yet"); process.exit(0); }
  console.log("reasons candidates lost before - reuse them, do not rediscover them\n");
  for (const a of all) console.log(`  [${a.kind}] ${a.s}   (${a.project})`);
}

else {
  console.log([
    "picks.mjs - remember what was chosen and what was rejected, across sessions",
    "",
    "  picks.mjs record --project X --kind icons --pick ph --why '...' [--rejected 'name: reason']...",
    "  picks.mjs last    [--kind icons] [--project X]",
    "  picks.mjs check   --kind icons --pick ph      exit 1 when it repeats the last pick",
    "  picks.mjs rejects [--kind icons]",
    "",
    "  kinds: icons, font-display, font-text, palette, component-lib, motion",
    `  state: ${STATE}`,
  ].join("\n"));
  process.exit(cmd ? 1 : 0);
}
