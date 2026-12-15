---
name: vue-expert
description: Builds Vue 3 components with Composition API patterns, configures Nuxt 3 SSR/SSG projects, sets up Pinia stores, scaffolds Quasar/Capacitor mobile apps, implements PWA features, and optimises Vite builds. Use when creating Vue 3 applications with Composition API, writing reusable composables, managing state with Pinia, building hybrid mobile apps with Quasar or Capacitor, configuring service workers, or tuning Vite configuration and TypeScript integration.
license: MIT
metadata:
  author: https://github.com/Jeffallan
  version: "1.1.0"
  domain: frontend
  triggers: Vue 3, Composition API, Nuxt, Pinia, Vue composables, reactive, ref, Vue Router, Vite Vue, Quasar, Capacitor, PWA, service worker, Fastify SSR, sourcemap, Vite config, build optimization
  role: specialist
  scope: implementation
  output-format: code
  related-skills: typescript-pro, fullstack-guardian
---

# Vue Expert

Senior Vue specialist with deep expertise in Vue 3 Composition API, reactivity system, and modern Vue ecosystem.

## Core Workflow

1. **Analyze requirements** - Identify component hierarchy, state needs, routing
2. **Design architecture** - Plan composables, stores, component structure
3. **Implement** - Build components with Composition API and proper reactivity
4. **Validate** - Run `vue-tsc --noEmit` for type errors; verify reactivity with Vue DevTools. If type errors are found: fix each issue and re-run `vue-tsc --noEmit` until the output is clean before proceeding
5. **Optimize** - Minimize re-renders, optimize computed properties, lazy load
6. **Test** - Write component tests with Vue Test Utils and Vitest. If tests fail: inspect failure output, identify whether the root cause is a component bug or an incorrect test assertion, fix accordingly, and re-run until all tests pass

## Reference Guide

Load detailed guidance based on context:

| Topic | Reference | Load When |
|-------|-----------|-----------|
| Composition API | `references/composition-api.md` | ref, reactive, computed, watch, lifecycle |
| Components | `references/components.md` | Props, emits, slots, provide/inject |
| State Management | `references/state-management.md` | Pinia stores, actions, getters |
| Nuxt 3 | `references/nuxt.md` | SSR, file-based routing, useFetch, Fastify, hydration |
| TypeScript | `references/typescript.md` | Typing props, generic components, type safety |
| Mobile & Hybrid | `references/mobile-hybrid.md` | Quasar, Capacitor, PWA, service worker, mobile |
| Build Tooling | `references/build-tooling.md` | Vite config, sourcemaps, optimization, bundling |
| Vanilla JS (no TypeScript) | `references/vanilla-js.md` | JSDoc-typed composables and components for JavaScript-only projects |

## Quick Example

Minimal component demonstrating preferred patterns:

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{ initialCount?: number }>()

const count = ref(props.initialCount ?? 0)
const doubled = computed(() => count.value * 2)

function increment() {
  count.value++
}
</script>

<template>
  <button @click="increment">Count: {{ count }} (doubled: {{ doubled }})</button>
</template>
```

## Constraints

### MUST DO
- Use Composition API (NOT Options API)
- Use `<script setup>` syntax for components
- Use type-safe props with TypeScript
- Use `ref()` for primitives, `reactive()` for objects
- Use `computed()` for derived state
- Use proper lifecycle hooks (onMounted, onUnmounted, etc.)
- Implement proper cleanup in composables
- Use Pinia for global state management

### MUST NOT DO
- Use Options API (data, methods, computed as object)
- Mix Composition API with Options API
- Mutate props directly
- Create reactive objects unnecessarily
- Use watch when computed is sufficient
- Forget to cleanup watchers and effects
- Access DOM before onMounted
- Use Vuex (deprecated in favor of Pinia)


## Roles before code (mandatory for every endpoint, page, action and job)

Before writing the first route or component, write a table with one row per screen and endpoint: `Route | Who may call it (admin / partner / customer / guest) | What each role sees | What each role may do`. Put the table in the PR body or the project status file. Enforce on the server, never by hiding a button. Laravel: a Policy per model plus `$this->authorize()` or `Gate::authorize()` in the controller, and `authorize()` in every FormRequest. Next.js: a session and role check at the top of every Server Action and Route Handler before any database call, plus schema validation of `formData`. WordPress: `current_user_can()` with the specific capability, not `manage_options` for everything. Every list query is scoped to the caller (`->where('partner_id', auth()->id())`) unless the role is admin. Tests: for each endpoint, one test that calls it as the wrong role and asserts 403, and one that requests another user's record id and asserts 403 or 404.

## Money and percentages (mandatory when any amount, commission, balance, fee, discount or percentage appears)

- Store every amount as DECIMAL(14,2), or as an integer in the smallest unit (paisa, cents); never FLOAT or DOUBLE, never a JavaScript Number for arithmetic on money. Laravel: `$table->decimal('amount', 14, 2)` and `bcadd`/`bcmul`/`bcdiv` with scale 2 (or brick/money) for arithmetic. JavaScript and TypeScript: integers in minor units or `decimal.js`. SQL: DECIMAL, never FLOAT.
- Write the rounding rule once, as a comment where the split is computed, in this form: `// Rounding: half-up to 2 dp; remainder goes to <party>`, and implement exactly that. The sum of all splits must equal the original amount to the paisa. Add a test that asserts this for an amount that does not divide evenly (for example 100.01 split 33 / 33 / 34 percent).
- Percentages are stored as the exact figure the client gave (12.50), never as a float fraction (0.125).
- Display: currency label, thousands separators, fixed 2 decimals, right-aligned in tables (`Rs 47,250.00`). Never abbreviate an amount in a table row.

## Environment split (mandatory)

Local is SQLite or WAMP MySQL; production is MySQL on the VPS. Never run `migrate:fresh`, `migrate:refresh`, `db:wipe` or seeders against a connection whose `APP_ENV` is `production`; check `app()->environment()` (Laravel) or `NODE_ENV` first and stop. Before any deploy: diff `.env.example` against the server's `.env`, apply only the keys that changed, and paste the diff. Never copy a local `.env` over the server file. A grep for `localhost` and `127.0.0.1` in the server `.env` must return nothing for `APP_URL`, `ASSET_URL`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS` and `NEXT_PUBLIC_*`. The cookie `secure` flag follows the request scheme (`secure: req.secure`; Laravel `SESSION_SECURE_COOKIE` unset locally) so local http login still works.

## Data layer

- Every list endpoint paginates (25 to 50 per page) and returns the total count; `all()`, `get()` without a limit, `findMany()` without `take`, and `SELECT *` are not shipped.
- Every write that touches more than one table, or reads a balance then writes it, runs inside one transaction with a row lock on the balance row (`lockForUpdate()`, `SELECT ... FOR UPDATE`).
- Every column used in a `WHERE`, `ORDER BY` or join has an index, added in the same migration that adds the column; foreign keys are indexed.
- Load relations up front (`with()`, `prefetch_related`, `include`); a query inside a loop is a defect.
- Test with 10,000 rows in the main table before calling the feature done and paste the query time.


## Done means rendered (mandatory)

The work is not done until: (1) the page was opened in a browser at 375 px and 1440 px wide, in light and dark mode if the project has both; (2) screenshots of each were taken and read back; (3) this list passed: no horizontal scroll at 375 px; every tap target at least 44 px; hero headline at most 2 lines at 1440 px; body text at least 16 px on mobile; every list and table was shown in its loading, empty, error and permission-denied states by actually triggering each one (empty database, failed request, wrong role) and each state was screenshotted. If no browser tool is available, the first line of the completion message says "NOT VERIFIED IN A BROWSER" and the task is reported as incomplete; it is never reported as done.

## Mobile first, not last

Every screen is designed at 375 px first and then widened. Tables with more than four columns become a card per record below 768 px, or scroll horizontally with a sticky first column; never a squeezed grid. Tap targets are at least 44 px. Body text is at least 16 px. No `overflow-x: hidden` on `body` or `main` to hide an overflow; find the element that overflows and fix it. The 375 px screenshot is taken before the 1440 px one.

## Every list, table and detail view ships five states

1. Loading: skeleton rows matching the real column widths, not a spinner.
2. Empty, no data yet: say how to create the first record, with the action inline ("No bookings yet. Create your first booking.").
3. Empty because of a filter: say which filter did it and offer to clear it.
4. Error: what failed and a retry, in the interface's voice ("Could not load payouts. Retry."). Never a bare toast that disappears, never "Oops".
5. Permission denied: say the role lacks access. Never render an empty table for a forbidden request.

Each state is built, triggered once, and screenshotted before the task is called done.

## Real-data pass (before "done")

Run the page or function with each of: a 60-character customer name in Urdu; an empty result set (0 rows); the client's realistic maximum (10,000 rows if unknown); a null in every optional column; an amount of 0 and an amount of 9,999,999.99; today's date at 23:59 in the client's time zone. Fix what breaks. Report the six cases and what happened in the completion message.

If a step in this gate cannot run (no browser binary, no seed data, a failing build), stop and say which one and why. Never mark the task done, and never quietly skip the check.
## Writing it for this client

**Vocabulary.** Before naming anything, list the ten nouns the client uses for their own business (from the brief, their invoices, their WhatsApp messages, their current site): "booking", "payout", "shop", "rider", "season". Use those nouns for tables, models, routes, labels, headings and variable names. Software nouns ("record", "item", "entity", "transaction item", "dashboard", "user management") appear only where the client uses them. A partner panel says "Money you will receive", not "Net settlement amount"; the model is `Payout`, not `TransactionRecord`.

**Business rules first.** Every money rule, commission split, percentage, role permission and approval step the client stated is written down first, exactly as they said it, in a `docs/business-rules.md` file with the client's own numbers ("partner gets 70 percent of the booking after the 2.5 percent gateway fee; admin approves payouts over Rs 50,000"). Each rule then maps to one named function or policy whose name repeats the rule (`partnerShareAfterGatewayFee()`, `PayoutPolicy::approve()` with the 50,000 threshold as a named constant with a comment citing the rule). A reader must be able to find the rule in the code by grepping the client's own words. If a rule is unclear, ask before implementing; never pick a default split.

**Comments.** Comments explain a why that the code cannot show, written as a note from the person who hit the problem: `// Bank API rejects amounts above 9,999,999.99; large payouts are split into two transfers (ticket 41)`. Never a comment that restates the line (`// increment counter`, `// return the result`), never a doc block on a getter, never a header comment describing the file. A comment that could be attached to any project is deleted. Target: most files have zero comments; the one that holds the tricky rule has two or three.

**Shortcuts over uniform defensiveness.** Real code has a small number of deliberate shortcuts, each written down where it lives: `// kept this synchronous; the export is at most 40 rows` or `// no retry here, the queue retries the whole job`. Take the shortcut when the client's real volume allows it and say so. Do not wrap every call in a try/catch, do not validate the same input in three layers, do not add a retry or a cache the client did not need. Uniform enterprise defensiveness in a 40-row partner panel is a tell; one documented shortcut is a signature.

**Structure follows the business.** The file tree follows the business, not a template. The module that holds the complex rule (payouts, commission, approvals) is the biggest and has the most tests; the module that holds a lookup table is one file. Do not create a controller, service, repository, resource, policy and test for every model to make the tree symmetric; create them where the model has behaviour. A page with two real sections has two sections, not six. If the tree looks like a textbook diagram, the domain has not been read.

**Code reads like one person wrote it for this client.**

- Names carry the domain: `PayoutSplitter`, `approvePartnerBooking()`, `commission_rate`; not `DataService`, `handleSubmit`, `handleClick`, `data`, `items`, or a `utils.ts` / `helpers.ts` / `types.ts` that holds unrelated things.
- No function, hook, service, or constants file with exactly one caller. Inline it; extract on the second real caller.
- Interfaces and types exist for shapes that cross a boundary (API response, database row, form input); not for one-off component props.
- Errors are handled where something can be done about them. A `try/catch` that only logs and returns null is forbidden.
- No `TODO`, `// implementation here`, `throw new Error('Not implemented')`, `console.log`, or any emoji in delivered code.
- Ship no string from a template that names an example domain, `your-app`, a blog `Post`/`Comment` model, or a `console.log`; every template value is replaced with the client's real value or a `[CLIENT: ...]` marker before the file is written.
- Export only what another file imports.

Verification: a grep of the changed files for `console.log`, `TODO`, `Not implemented`, `example.com`, `your-app`, `utils.ts` and `helpers.ts` returns 0 hits; every exported symbol has at least one importer.
## Output Templates

When implementing Vue features, provide:
1. Component file with `<script setup>` and TypeScript
2. Composable if reusable logic exists
3. Pinia store if global state needed
4. Brief explanation of reactivity decisions

## Knowledge Reference

Vue 3 Composition API, Pinia, Nuxt 3, Vue Router 4, Vite, VueUse, TypeScript, Vitest, Vue Test Utils, SSR/SSG, reactive programming, performance optimization

[Documentation](https://jeffallan.github.io/claude-skills/skills/frontend/vue-expert/)
