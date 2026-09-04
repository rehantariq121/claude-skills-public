#!/usr/bin/env node
// libcheck.mjs - is this package real, alive, and safe to depend on?
//
// Two public endpoints, no key, no auth:
//   https://registry.npmjs.org/<pkg>                     metadata
//   https://api.npmjs.org/downloads/point/last-week/<pkg> usage
//
// This is the step that kills the single most common failure in generated
// frontend code: a confidently imported package that does not exist, was
// renamed two years ago, or was deprecated in favour of something else. A
// human checks the npm page before adding a dependency. This does the same
// check for every candidate at once so they can be compared side by side.
//
//   libcheck.mjs <pkg>...            [--json] [--stale-months 18] [--min-downloads 1000]
//
// Exit code is 1 if ANY package fails a hard check (missing or deprecated),
// so it can gate a build step.

const REGISTRY = "https://registry.npmjs.org";
const DOWNLOADS = "https://api.npmjs.org/downloads/point/last-week";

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

function monthsSince(iso) {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  return (Date.now() - then) / (1000 * 60 * 60 * 24 * 30.44);
}

async function inspect(name, opts) {
  const encoded = name.startsWith("@") ? name.replace("/", "%2f") : encodeURIComponent(name);
  const out = { name, exists: false, problems: [], notes: [] };

  const metaRes = await fetch(`${REGISTRY}/${encoded}`, { headers: { "user-agent": "source-first-ui" } });
  if (metaRes.status === 404) {
    out.problems.push("DOES NOT EXIST on npm - this name was invented, do not import it");
    return out;
  }
  if (!metaRes.ok) {
    out.problems.push(`registry returned ${metaRes.status} ${metaRes.statusText}`);
    return out;
  }

  const meta = await metaRes.json();
  out.exists = true;

  const latestTag = (meta["dist-tags"] || {}).latest;
  const latest = (meta.versions || {})[latestTag] || {};
  const times = meta.time || {};
  const lastPublish = times[latestTag] || times.modified || null;

  out.version = latestTag || null;
  out.lastPublish = lastPublish;
  out.ageMonths = monthsSince(lastPublish);
  out.license = latest.license || meta.license || null;
  out.description = meta.description || null;
  out.repository = (latest.repository && latest.repository.url) || (meta.repository && meta.repository.url) || null;
  out.deprecated = latest.deprecated || null;
  out.hasTypes = Boolean(latest.types || latest.typings);
  out.peerDependencies = latest.peerDependencies || {};
  out.dependencyCount = Object.keys(latest.dependencies || {}).length;

  try {
    const dlRes = await fetch(`${DOWNLOADS}/${encoded}`, { headers: { "user-agent": "source-first-ui" } });
    if (dlRes.ok) out.weeklyDownloads = (await dlRes.json()).downloads ?? null;
  } catch {
    out.weeklyDownloads = null;
  }

  if (out.deprecated) out.problems.push(`DEPRECATED: ${String(out.deprecated).slice(0, 160)}`);

  const staleAfter = Number(opts.staleMonths || 18);
  if (out.ageMonths !== null && out.ageMonths > staleAfter) {
    out.notes.push(`stale - last published ${out.ageMonths.toFixed(0)} months ago (limit ${staleAfter})`);
  }

  const minDl = Number(opts.minDownloads || 1000);
  if (out.weeklyDownloads !== null && out.weeklyDownloads < minDl) {
    out.notes.push(`low usage - ${out.weeklyDownloads} downloads/week (floor ${minDl}), few eyes on its bugs`);
  }

  if (!out.license) out.notes.push("no licence field - check the repository before shipping");
  else if (/nc\b|non.?commercial|proprietary|unlicensed/i.test(out.license)) {
    out.problems.push(`licence "${out.license}" is not safe for client work`);
  }

  if (!out.hasTypes) out.notes.push("ships no TypeScript types (may still have an @types package)");

  return out;
}

const { flags, rest } = args(process.argv.slice(2));

if (!rest.length) {
  console.log([
    "libcheck.mjs - verify a dependency is real, alive and safe",
    "",
    "  libcheck.mjs <pkg>... [--json] [--stale-months 18] [--min-downloads 1000]",
    "",
    "  exits 1 if any package is missing, deprecated, or badly licensed",
  ].join("\n"));
  process.exit(1);
}

const opts = { staleMonths: flags["stale-months"], minDownloads: flags["min-downloads"] };
const results = [];
for (const name of rest) {
  try {
    results.push(await inspect(name, opts));
  } catch (err) {
    results.push({ name, exists: false, problems: [`lookup failed: ${err.message}`], notes: [] });
  }
}

if (flags.json) {
  console.log(JSON.stringify(results, null, 2));
} else {
  for (const r of results) {
    const verdict = r.problems.length ? "REJECT" : r.notes.length ? "CAUTION" : "OK";
    console.log(`${r.name}  ->  ${verdict}`);
    if (r.exists) {
      const dl = r.weeklyDownloads !== null && r.weeklyDownloads !== undefined
        ? r.weeklyDownloads.toLocaleString("en-US") + "/week"
        : "downloads unknown";
      console.log(`  v${r.version}   published ${(r.lastPublish || "").slice(0, 10)}   ${dl}`);
      console.log(`  licence ${r.license || "?"}   types: ${r.hasTypes ? "yes" : "no"}   deps: ${r.dependencyCount}`);
      if (r.description) console.log(`  ${r.description.slice(0, 100)}`);
    }
    for (const p of r.problems) console.log(`  XX ${p}`);
    for (const n of r.notes) console.log(`  !! ${n}`);
    console.log("");
  }
}

process.exit(results.some((r) => r.problems.length) ? 1 : 0);
