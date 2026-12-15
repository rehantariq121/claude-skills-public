---
name: typescript-pro
description: Implements advanced TypeScript type systems, creates custom type guards, utility types, and branded types, and configures tRPC for end-to-end type safety. Use when building TypeScript applications requiring advanced generics, conditional or mapped types, discriminated unions, monorepo setup, or full-stack type safety with tRPC.
license: MIT
metadata:
  author: https://github.com/Jeffallan
  version: "1.1.0"
  domain: language
  triggers: TypeScript, generics, type safety, conditional types, mapped types, tRPC, tsconfig, type guards, discriminated unions
  role: specialist
  scope: implementation
  output-format: code
  related-skills: fullstack-guardian, api-designer
---

# TypeScript Pro

## Core Workflow

1. **Analyze type architecture** - Review tsconfig, type coverage, build performance
2. **Design type-first APIs** - Create branded types, generics, utility types
3. **Implement with type safety** - Write type guards, discriminated unions, conditional types; run `tsc --noEmit` to catch type errors before proceeding
4. **Optimize build** - Configure project references, incremental compilation, tree shaking; re-run `tsc --noEmit` to confirm zero errors after changes
5. **Test types** - Confirm type coverage with a tool like `type-coverage`; validate that all public APIs have explicit return types; iterate on steps 3–4 until all checks pass

## Reference Guide

Load detailed guidance based on context:

| Topic | Reference | Load When |
|-------|-----------|-----------|
| Advanced Types | `references/advanced-types.md` | Generics, conditional types, mapped types, template literals |
| Type Guards | `references/type-guards.md` | Type narrowing, discriminated unions, assertion functions |
| Utility Types | `references/utility-types.md` | Partial, Pick, Omit, Record, custom utilities |
| Configuration | `references/configuration.md` | tsconfig options, strict mode, project references |
| Patterns | `references/patterns.md` | Builder pattern, factory pattern, type-safe APIs |

## Code Examples

### Branded Types
```typescript
// Branded type for domain modeling
type Brand<T, B extends string> = T & { readonly __brand: B };
type UserId  = Brand<string, "UserId">;
type OrderId = Brand<number, "OrderId">;

const toUserId  = (id: string): UserId  => id as UserId;
const toOrderId = (id: number): OrderId => id as OrderId;

// Usage — prevents accidental id mix-ups at compile time
function getOrder(userId: UserId, orderId: OrderId) { /* ... */ }
```

### Discriminated Unions & Type Guards
```typescript
type LoadingState = { status: "loading" };
type SuccessState = { status: "success"; data: string[] };
type ErrorState   = { status: "error";   error: Error };
type RequestState = LoadingState | SuccessState | ErrorState;

// Type predicate guard
function isSuccess(state: RequestState): state is SuccessState {
  return state.status === "success";
}

// Exhaustive switch with discriminated union
function renderState(state: RequestState): string {
  switch (state.status) {
    case "loading": return "Loading…";
    case "success": return state.data.join(", ");
    case "error":   return state.error.message;
    default: {
      const _exhaustive: never = state;
      throw new Error(`Unhandled state: ${_exhaustive}`);
    }
  }
}
```

### Custom Utility Types
```typescript
// Deep readonly — immutable nested objects
type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K];
};

// Require exactly one of a set of keys
type RequireExactlyOne<T, Keys extends keyof T = keyof T> =
  Pick<T, Exclude<keyof T, Keys>> &
  { [K in Keys]-?: Required<Pick<T, K>> & Partial<Record<Exclude<Keys, K>, never>> }[Keys];
```

### Recommended tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": true,
    "isolatedModules": true,
    "declaration": true,
    "declarationMap": true,
    "incremental": true,
    "skipLibCheck": false
  }
}
```

## Constraints

### MUST DO
- Enable strict mode with all compiler flags
- Use type-first API design
- Implement branded types for domain modeling
- Use `satisfies` operator for type validation
- Create discriminated unions for state machines
- Use type predicates (`x is T`) and assertion functions (`asserts x is T`) for narrowing
- Generate declaration files for libraries
- Optimize for type inference

### MUST NOT DO
- Use explicit `any` without justification
- Skip type coverage for public APIs
- Mix type-only and value imports
- Disable strict null checks
- Use `as` assertions without necessity
- Ignore compiler performance warnings
- Skip declaration file generation
- Use enums (prefer const objects with `as const`)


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

When implementing TypeScript features, provide:
1. Type definitions (interfaces, types, generics)
2. Implementation with type guards
3. tsconfig configuration if needed
4. Brief explanation of type design decisions

## Knowledge Reference

TypeScript 5.0+, generics, conditional types, mapped types, template literal types, discriminated unions, type guards, branded types, tRPC, project references, incremental compilation, declaration files, const assertions, satisfies operator

[Documentation](https://jeffallan.github.io/claude-skills/skills/language/typescript-pro/)
