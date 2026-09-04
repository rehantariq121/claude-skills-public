# Modules and Contracts

Read this reference for module boundaries, repository shape, interfaces, APIs, client integration, workflows, events, jobs, and integrations.

## Module boundary

Keep behavior together when it shares lifecycle, invariants, vocabulary, authorization, transaction, data owner, team, and change cadence. Split when those forces materially diverge.

Do not split because a controller is large, there are many tables, a framework offers a generator, or microservices appear fashionable.

Prevent dependency cycles:

1. draw allowed dependency direction;
2. keep domain code independent of transport and infrastructure;
3. keep the shared kernel small and owned;
4. replace bidirectional calls with an orchestrating use case or event;
5. enforce forbidden imports with architecture tests.

## Pair with codebase-design

Invoke codebase-design when the hard question is the shape of one module.

Require:

- one small interface containing everything callers must know;
- substantial behavior hidden behind that interface;
- a deliberate seam;
- adapters only where variation is real;
- caller tests and module tests crossing the same interface;
- dependencies accepted rather than constructed;
- results returned where possible instead of hidden side effects.

Apply the deletion test: if removing the module merely deletes complexity, it is probably pass-through; if complexity spreads back across callers, the module was earning its depth.

## Repository shape

Choose the smallest structure that preserves ownership:

- lightweight feature folders for simple CRUD and one deployment;
- feature-first clients for meaningful feature state, APIs, caching, or navigation;
- modular-monolith capability folders for business rules and related transactions;
- independently deployed services only after the deployment gate passes.

Collapse empty layers. Framework folders translate architecture; they do not define it.

## API contracts

- Separate audience surfaces while reusing application use cases.
- Map persistence models to explicit request and response DTOs.
- Use named action endpoints for guarded transitions.
- Use stable machine error codes and semantic HTTP statuses.
- Bound pagination; whitelist filters and sorts; apply tenant and permission scope first.
- Require idempotency for retry-prone commands.
- Use expected versions or conditional requests for shared mutable records.
- Publish compatibility windows and consumer contract tests.

## Client integration

Use one-way flow:

interaction -> state/use case -> repository -> data source -> DTO mapping -> state -> UI

Keep HTTP out of widgets. Model loading, data, empty, stale, conflict, failure, and mutation progress. Treat client validation and capability hints as feedback only; recompute protected rules on the server.

Keep pricing, financial truth, authorization, ownership, limits, eligibility, lifecycle transitions, inventory/capacity, idempotency, concurrency, and audit server-authoritative.

## Events, jobs, and integrations

- Name events as past facts and commands/jobs as imperatives.
- Define owner, schema version, correlation, causation, tenant, and occurrence time.
- Use an outbox when commit and publication must agree.
- Make workers idempotent with durable deduplication.
- Bound retries and expose dead-letter inspection, replay, and correction.
- Keep slow, failure-prone, scheduled, fan-out, and provider work asynchronous when the caller can proceed after durable acceptance.
- Put provider translation behind an owned port; verify webhook signatures and receipts; reconcile finance and fulfillment.

## Flow evidence

Trace success and the highest-risk failure through:

actor -> UI -> client state -> contract -> middleware -> validation -> authorization -> application use case -> domain -> persistence -> side effects -> response -> client result -> audit/telemetry -> tests

Mark skipped stages as intentional or debt.
