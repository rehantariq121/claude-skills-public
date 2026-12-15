# Claude Code Skills

Seven skills I wrote for [Claude Code](https://claude.com/claude-code). Each one exists because a
workflow kept going wrong the same way, and the fix was worth writing down once instead of
re-explaining every session.

They are plain Markdown with YAML frontmatter — no build step, no dependencies beyond what each
skill states.

## Install

Copy the folders you want into your skills directory:

```bash
git clone https://github.com/rehantariq121/claude-skills-public.git
cp -r claude-skills-public/source-first-ui ~/.claude/skills/
```

Claude Code picks up a skill by the `name:` field in its `SKILL.md`. Restart the session, then
invoke it — either by name (`/source-first-ui`) or by describing the task and letting the
description match.

---

## The skills

### `source-first-ui` — research the market before designing anything

The problem: an interface designed from scratch looks like every other AI-generated interface,
because the model has no reference except its own averages. This skill makes the research happen
first, then freezes the result so the build phase cannot quietly drift away from it.

Six phases:

| Phase | What happens |
|---|---|
| 0 | Derive what the repo already knows, then ask the eight things only a human can answer |
| 1 | Read the real market — reverse-engineer actual type scale, radius, shadow and palette off competitor sites |
| 2 | Build three complete design systems, not three loose colour picks |
| 3 | Render all three as real pages and screenshot them — never skipped |
| 4 | Make the call |
| 5 | Freeze the winner into `design/tokens.css` and `design/DESIGN.md` |
| 6 | Hand over |

Ships 11 Node scripts: `field.mjs` (scrapes a live site's real design values), `directions.mjs`,
`tokens.mjs`, `fonts.mjs`, `icons.mjs`, `libcheck.mjs`, `serve.mjs`, `sheet.mjs`, `suite.mjs`,
`brief.mjs`, `picks.mjs`. Reference docs cover font licences, market profiles and the spec format.

The point of Phase 5 is that without a frozen token file, the build phase re-decides colour and
spacing on every file it touches, and the result is forty slightly different greys.

---

### `graphify` — turn any folder into a queryable knowledge graph

Points at a folder — code, documents, papers, images, video — and builds a persistent knowledge
graph out of it. Three outputs: an interactive HTML graph, GraphRAG-ready JSON, and a
`GRAPH_REPORT.md` written in plain language.

How it works:

- **Step 1** finds the right Python interpreter across `uv tool`, `pipx`, venv and system installs, then caches the path so later runs skip the hunt
- **Step 2** detects file types; video and audio get transcribed to documents first
- **Step 3** extracts entities and relationships in two passes: an AST pass for code (structural, exact) and a semantic pass for prose. Code deliberately skips the semantic pass — the AST already covers it, and sending it through makes subagents re-read every source file
- **Step 4** builds the graph, runs community detection, identifies "god nodes" (the hubs everything routes through), and generates the outputs

Supports GitHub URLs, multi-path merges, and incremental `graphify update` runs that relativise
paths against the same base as the full build so the two never drift.

Reference docs: `query.md`, `update.md`, `exports.md`, `extraction-spec.md`, `hooks.md`,
`add-watch.md`, `transcribe.md`, `github-and-merge.md`.

---

### `9am-architecture` — give every fact and workflow an explicit owner

Architecture design for multi-application platforms — the kind with an admin panel, a customer
app, a partner portal, an API and background workers all in the same system.

The rule it enforces: design the *smallest* architecture in which every business capability,
every mutable fact, every contract and every operational workflow has exactly one owner. Most
architecture problems are ownership problems wearing a technical costume.

Default flow:

0. **Inspect before interviewing** — read the existing code first, do not ask what the repo can answer
1. Establish requirements and shared language
2. Design capability and ownership architecture
3. Design modules and contracts
4. Prepare the implementation handoff
5. Verify independently

Six reference documents carry the detail: `requirements-and-domain.md`,
`architecture-and-ownership.md`, `modules-and-contracts.md`, `implementation-handoff.md`,
`verification-and-operations.md`, and a `full-architecture-standard.md`.

Handles the modular-monolith versus services decision, and refactoring an architecture that
already exists. Not for visual styling.

---

### `route` — Claude Code manages, Codex builds

Two models, split by what each is actually good at. Claude Code interviews, plans and reviews.
Codex implements and fixes. The loop runs until Claude Code approves the result.

1. **Interview the user** — scope it before any code exists
2. **Create the plan**
3. **Run adversarial plan review** — attack the plan before Codex acts on it
4. **Delegate implementation to Codex**
5. **Review Codex's implementation** — the reviewer never trusts the builder's self-report
6. **Send defects back to Codex** — loop back to 5
7. **Report the final result**

Step 5 is the whole reason this exists. A model that reports its own work as passing is not a
test gate. The manager runs the verification itself, in a clean tree.

On-demand only — it does not trigger on its own.

---

### `triage` — issues and external PRs through a state machine

Moves an issue or an outside pull request through defined triage roles: categorise, verify, grill
the reporter if information is missing, then write a brief an agent can actually act on.

- Shows what needs attention across the queue
- Triages one specific issue or PR on demand
- Quick state override for when the machine has it wrong
- A needs-info template so "please provide more detail" is not written from scratch every time
- Triage notes persist, so a session resumed tomorrow does not restart the analysis

Ships `AGENT-BRIEF.md` (the output format) and `OUT-OF-SCOPE.md` (what triage refuses, written
down so the refusal is consistent).

Manual invocation only.

---

### `prototype` — build several real versions and flip between them

Describe a UI piece and get multiple genuinely different versions, rendered behind a visual picker
so you can flip through them live and promote the one that feels right.

Six phases: scope, recon, choose directions, build the picker harness, verify and hand off,
promote on selection.

"Genuinely different" is the hard rule. Three variants of the same layout with different button
radii is not three directions — it is one direction rendered three times. The recon phase exists
to make the directions diverge before any of them get built.

Includes a mandatory content and asset sourcing section: real content, real assets, no invented
copy and no stock-photo placeholders.

`PICKER.md` documents the harness. Explicit invocation only.

---

### `amar-protocol` — production pipeline for a sci-fi series

The narrowest skill here, and the reason the rest exist. It is the production pipeline for *The
Amar Protocol*, a three-season Pakistani sci-fi techno-thriller about an AI named SAYA.

It carries:

- The series bible and episode map
- SAYA's locked visual design — locked because a character who looks slightly different in every
  generated image is not a character
- A theme test every scene has to pass before it gets written
- The scene and dialogue format
- The exact image-generation call that renders this show's look, with face references passed for
  continuity
- The grade

A useful demonstration of the general principle: the more specific a skill is about *this* piece
of work, the less re-explaining every session costs.

---

## Notes

Some skills reference companions that are not in this repository (`grill-with-docs`,
`domain-modeling`, `codebase-design`, `implement`, `code-review`, `design-taste-frontend`). Those
are third-party or generated skills from other collections — they are not mine to redistribute.
Where a companion is missing, the skill states its fallback.

`source-first-ui` also ships a `state/` directory when it runs — cached competitor design data
from real projects. That is runtime output, not part of the skill, so it is not committed here.

## Licence

MIT. See [LICENSE](LICENSE).

---

## Web development skills (third-party, MIT)

The `web-dev/` folder holds web development skills I use every day but did **not** write. They
are redistributed under their MIT licenses, with each upstream `LICENSE` and a `NOTICE.md` saying
which files I changed.

| Folder | Upstream | Skills |
|---|---|---|
| `web-dev/jeffallan/` | [Jeffallan/claude-skills](https://github.com/Jeffallan/claude-skills) | angular-architect, api-designer, django-expert, fastapi-expert, fullstack-guardian, graphql-architect, javascript-pro, laravel-specialist, nestjs-expert, nextjs-developer, php-pro, playwright-expert, rails-expert, react-expert, shopify-expert, typescript-pro, vue-expert, vue-expert-js, websocket-engineer, wordpress-pro |
| `web-dev/greensock/` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | gsap-core, gsap-frameworks, gsap-performance, gsap-plugins, gsap-react, gsap-scrolltrigger, gsap-timeline, gsap-utils |

Eleven of the Jeffallan skills carry extra rules I added by hand; the `NOTICE.md` lists them. For
the original versions, install from upstream.

```bash
cp -r claude-skills-public/web-dev/jeffallan/react-expert ~/.claude/skills/
```
