# Full Architecture Standard

Read this exhaustive reference only for a full architecture audit, a high-risk platform redesign, or when a phase reference explicitly lacks required detail. For ordinary work, read only the phase reference selected by `SKILL.md`.

## 1. Mission

Design or refactor a multi-application platform as a set of owned business capabilities connected by explicit contracts.

Produce an architecture that:

- organizes the control plane around operator goals, lifecycle work, and decision queues;
- centralizes server-authoritative rules while allowing each client to present a distinct workflow;
- distinguishes business capabilities, applications, technical layers, deployments, and data ownership;
- defines stable API, event, permission, configuration, and observability contracts before implementation;
- begins as the simplest deployable architecture that satisfies current scale and team boundaries;
- leaves evidence that another agent can verify.

Treat an existing repository as evidence, not doctrine. For every important pattern, perform:

1. Observe the checked-in behavior.
2. Trace the behavior across UI, transport, policy, domain, persistence, and side effects.
3. Infer the problem the structure is solving; label the inference.
4. Evaluate the pattern as ADOPT, ADAPT, or AVOID.
5. Generalize only ADOPT patterns and corrected ADAPT patterns.
6. State when the generalized rule does not apply.
7. Codify the result as a decision rule, artifact, or pass/fail gate.

Record each major rule with:

| Field | Required content |
|---|---|
| Rule | One imperative sentence |
| Purpose | Failure or cost the rule prevents |
| Use when | Conditions that justify it |
| Do not use when | Conditions that favor a simpler or different design |
| Trade-off | Complexity, latency, ownership, or delivery cost introduced |
| Verification | Concrete code, contract, test, or diagram evidence |

## 2. When to Use / When Not to Use

Use this skill to:

- plan a greenfield platform with admin, customer, partner, operator, or public applications;
- recover architecture from a repository before a major change;
- restructure an admin panel whose navigation mirrors database tables;
- define module boundaries, ownership, APIs, permissions, workflows, events, or client integration;
- decide between a lightweight monolith, modular monolith, and independently deployed services;
- align mobile or web clients with a backend without duplicating core rules;
- prepare architecture deliverables before implementation.

Do not use this skill to:

- make visual styling, typography, spacing, or animation changes without an architecture concern;
- design one isolated component with no cross-module contract or ownership decision;
- prescribe microservices merely because the product has multiple applications;
- replace product discovery, threat modeling, data-governance review, or capacity testing;
- infer unverified behavior from folder names or framework conventions.

For a small CRUD tool, use the lightweight structure in section 9 and apply only the relevant gates. Do not manufacture layers that have no policy, lifecycle, integration, or testing value.

## 3. Required Inputs

Collect or discover:

- product goals, actors, tenants, channels, and sensitive operations;
- application list, deployment units, repository roots, entry points, and runtime versions;
- current navigation, routes, screens, forms, dashboards, queues, reports, and settings;
- important entities, lifecycles, ownership, retention, and audit expectations;
- API consumers, authentication methods, integrations, jobs, schedules, and webhooks;
- nonfunctional targets for availability, latency, throughput, recovery, privacy, and compliance;
- team ownership and expected rate of organizational or product change;
- known constraints, migration windows, and backward-compatibility commitments.

Inspect the repository to fill missing facts before asking questions. Ask only when a choice changes business behavior, authority, data ownership, compliance, deployment, or compatibility.

When reverse-engineering:

1. Prefer structural graph or language-aware tools for applications, symbols, dependencies, callers, and data flow.
2. Check index status, coverage, truncation, pagination, ignored paths, generated code, and stale results.
3. Verify critical graph conclusions against source, routes, migrations, configuration, UI navigation, and tests.
4. Use local text search for templates, literal endpoints, config values, migrations, and uncovered formats.
5. Treat checked-out source as current when it conflicts with an index.
6. Never expose credentials, private endpoints, tokens, personal data, or proprietary source excerpts.
7. Record unknowns explicitly; do not complete a matrix with invented facts.

## 4. Core Architecture Model

Model the platform on five independent axes.

### Business capability

Define what business outcome and rules a module owns: identity, catalog, booking, settlement, support, or configuration. A capability is not a framework folder or a table.

### Application boundary

Define which experience consumes capabilities:

- control plane for administrators and operators;
- customer client;
- partner or provider client;
- field-operator client;
- public site;
- machine-to-machine API;
- worker or scheduled processor.

Applications may share contracts. They must not silently share presentation state or bypass capability policies.

### Technical layer

Use these conceptual layers inside a capability when their responsibilities exist:

- presentation/transport: routes, controllers, UI adapters, request parsing, response mapping;
- application: use cases, orchestration, transaction boundaries, authorization invocation;
- domain: invariants, entities, value objects, state transitions, calculations;
- infrastructure: persistence, queues, storage, provider adapters, framework integration;
- contracts: externally stable DTOs, event schemas, error identifiers.

Keep controllers and widgets thin. Thin means they translate input, invoke one use case, and map the result; it does not mean a line-count target.

### Deployment boundary

Separate code ownership from deployment. Two capabilities may be separate modules in one process. Split deployment only when independent scaling, release cadence, isolation, regulatory boundaries, or team autonomy justify operational cost.

### Data ownership

Assign one system of record for each mutable business fact. Other modules may:

- call the owner synchronously;
- consume an owner-published event;
- hold an explicitly stale read model;
- cache data with an invalidation or expiry contract.

They must not update another capability's tables directly.

Use this responsibility model:

| Area | Owns | Must not own |
|---|---|---|
| Control plane | operator workflows, projections, forms, commands | hidden domain invariants |
| API/application | use-case orchestration, authorization, transactions | client-specific visual state |
| Domain module | invariants, transitions, calculations, ownership rules | HTTP or database details |
| Client app | presentation, local state, navigation, cache policy | final authorization or financial truth |
| Worker | durable asynchronous execution, retries, recovery | a second copy of domain rules |
| Shared contracts | schemas, identifiers, compatibility rules | mutable business behavior |
| Integration adapter | provider translation, timeout, retry, signatures | cross-provider business policy |
| Data store | durable owned facts and constraints | implicit workflow encoded only in ad hoc queries |

## 5. Capability Discovery and Categorization Workflow

### Discovery workflow

1. Inventory actors and the outcomes each actor seeks.
2. Map application entry points, navigation, routes, API groups, jobs, settings, models, and reports.
3. Trace at least one complete flow for each critical capability.
4. Cluster behaviors that change for the same business reason.
5. Separate daily operations from reference data and configuration.
6. Identify the lifecycle owner and system of record.
7. Identify cross-capability policies, events, integrations, and read models.
8. Classify each capability using the decision tree.
9. Build the matrices in section 8.
10. Test boundaries against likely changes, permissions, transactions, and team ownership.
11. Classify observed implementation patterns as ADOPT, ADAPT, or AVOID.
12. Name capabilities in domain language, not controller, screen, or table names.

### Capability categories

1. Identity and Access — principals, organizations, memberships, sessions, invitations, roles, permissions, and scopes.
2. Master Data and Catalog — reusable, slow-changing classifications, offerings, plans, templates, regions, and reference definitions.
3. Transactional Workflows — business records with ownership, lifecycle, transitions, approval, payment, fulfillment, cancellation, or completion.
4. Operations and Work Queues — pending work, assignments, exceptions, failed processes, escalations, and service-level deadlines.
5. Finance and Ledger — charges, payments, balances, invoices, commissions, refunds, settlements, payouts, tax, and immutable movements.
6. Engagement and Content — campaigns, promotions, notifications, announcements, feedback, content, and communication templates.
7. Support, Trust, and Governance — cases, disputes, verification, moderation, compliance, risk controls, policy decisions, and audit history.
8. Analytics and Reporting — metrics, trends, projections, exports, saved reports, and historical summaries.
9. Configuration and Feature Control — business settings, feature flags, limits, tenant overrides, remote client configuration, and provider selection.
10. Integrations and Platform Operations — provider adapters, webhooks, queues, schedules, storage, monitoring, health, and deployment controls.

### Classification decision tree

Apply the first strong match as the primary category, then add secondary relationships. Do not force one record to own unrelated policies.

1. Does it grant authority, establish identity, or constrain data visibility?
   - Yes: Identity and Access.
2. Does it record accountability, investigation, policy enforcement, or a dispute?
   - Yes: Support, Trust, and Governance.
3. Does it represent money owed, paid, reserved, refunded, settled, or posted?
   - Yes: Finance and Ledger. Link it to the triggering workflow; do not embed the ledger inside that workflow.
4. Does it have a business lifecycle with guarded transitions?
   - Yes: Transactional Workflows.
5. Is it work waiting for a person or automated process, including failures and deadlines?
   - Yes: Operations and Work Queues. The underlying record may remain owned by another category.
6. Does it define reusable, slow-changing information referenced by many transactions?
   - Yes: Master Data and Catalog.
7. Does it communicate, promote, publish, collect feedback, or shape engagement?
   - Yes: Engagement and Content.
8. Does it summarize historical or operational activity without becoming the system of record?
   - Yes: Analytics and Reporting.
9. Does it control behavior rather than record business activity?
   - Yes: Configuration and Feature Control.
10. Does it connect, run, store, monitor, or recover an outside or platform process?
    - Yes: Integrations and Platform Operations.

Resolve ambiguity with these tests:

- Change-coupling test: group behaviors that change for the same business policy.
- Lifecycle test: keep one owner for transition rules and history.
- Authority test: place final authorization with the server-side owner of the action.
- Data test: keep mutable truth with one writer; use projections for cross-capability reads.
- Operator test: model pending work as a queue, not merely a filtered table.
- Configuration test: separate behavior switches from transaction records.
- Finance test: use append-only movements for monetary history; derive balances.
- Integration test: isolate provider details behind a port; keep provider choice in configuration.

## 6. Admin Information Architecture Standard

Design navigation from operator goals and capability boundaries.

### Navigation hierarchy

Use three levels at most for frequent work:

1. Goal-oriented group: Operations, Customers, Partners, Finance, Growth, Trust, Analytics, Configuration, Platform.
2. Capability or work queue: Active Requests, Pending Verification, Exceptions, Payouts, Campaigns.
3. View or saved segment: Assigned to Me, Overdue, Failed, High Value.

Do not create one menu item per table. Expose a table only when operators recognize it as a task or reusable reference set.

Separate:

- daily operations from setup;
- queues requiring action from read-only reports;
- global capabilities from app-specific presentation settings;
- transactional configuration from provider credentials;
- sensitive finance and governance operations from routine CRUD.

### Operational dashboards

Make a dashboard actionable:

- show counts tied to a time window and scope;
- link every exception metric to a filtered queue;
- distinguish leading work indicators from historical KPIs;
- show stale-data time and source;
- preserve tenant, region, and permission scope in drill-down links.

Do not use dashboards as a decorative collection of totals.

### Work queues

For each queue, define:

- eligibility predicate;
- owner and assignment policy;
- priority and service-level deadline;
- allowed actions by state;
- concurrency behavior when two operators act;
- audit event for every decision;
- empty, loading, stale, partial, and failure states;
- retry or escalation path.

### List, detail, and form pages

List pages must provide:

- bounded pagination;
- stable sort with a deterministic tie-breaker;
- server-side filtering and search for large datasets;
- visible active filters;
- saved views when operators repeatedly recreate the same scope;
- column and export rules that respect permissions and privacy;
- bulk selection semantics across pages.

Detail pages must provide:

- current state, owner, important timestamps, and version;
- allowed next actions, not arbitrary status editing;
- related history and side effects;
- permission-aware sensitive fields;
- links to owning capabilities rather than duplicated editors.

Forms must provide:

- contract-derived validation hints;
- server error mapping to fields and form-level failures;
- dirty-state and duplicate-submission protection;
- explicit consequences for irreversible actions;
- optimistic concurrency when editing mutable shared records.

### Search, bulk actions, transitions, and exports

- Use global search only for entities operators can lawfully discover.
- Return typed results with capability, scope, and matched-field context.
- Reauthorize each selected record during bulk actions.
- Preview bulk impact and report per-item success or failure.
- Represent domain transitions as named actions with reason, actor, version, and timestamp.
- Generate small exports synchronously only when a hard row/size limit keeps latency safe.
- Queue large exports, store them temporarily, authorize download, and audit access.

### Role-aware visibility

Hide unavailable navigation to reduce noise, but never treat hiding as authorization. Apply the same policy at route, use-case, data-query, export, and action boundaries.

Classify module reach explicitly:

| Reach | Use when | Example responsibility |
|---|---|---|
| Global | The capability governs every application or tenant | identity policy, audit search, platform health |
| Tenant-scoped | Each tenant owns data or policy within the same capability | membership, regional workflow rules |
| App-specific | The setting or workflow exists for one channel only | mobile onboarding content, partner-app navigation |
| Shared core with app adapters | All apps invoke one rule but present it differently | eligibility, cancellation, approval |

Do not duplicate a shared rule to make an app-specific screen easier to build. Keep the rule with its capability owner and create an app-specific transport or presentation adapter.

## 7. Module Boundary Rules

Keep behavior in one module when it shares:

- a lifecycle and invariant set;
- a primary system of record;
- a business vocabulary;
- the same authorization policies;
- the same transaction boundary;
- the same owner and change cadence.

Split a module when:

- two parts change for different business reasons;
- one part requires independent security, retention, or availability;
- a lifecycle has become independently meaningful;
- separate teams need stable contracts;
- an integration concern dominates domain code;
- one part is a read model with different scale.

Do not split only because:

- there are many tables;
- a controller is large;
- a framework has a modules generator;
- a client screen has a separate route;
- microservices appear more scalable in theory.

Share a component only when at least two consumers have:

- the same semantics, not merely similar fields;
- a named owner;
- a compatibility policy;
- tests covering each consumer;
- an expected shared change cadence.

Do not create a shared abstraction for coincidental duplication. Prefer two explicit implementations until the common concept is stable.

Place cross-cutting concerns as follows:

| Concern | Owner |
|---|---|
| Authentication mechanism | platform identity infrastructure |
| Authorization decision | capability policy invoked by application layer |
| Audit recording | shared audit mechanism with capability-defined event content |
| Logging/tracing | platform instrumentation |
| Validation syntax | transport/application boundary |
| Business invariant | domain owner |
| Transaction | application use case |
| Cache | owning read path with explicit freshness contract |
| Provider SDK | integration adapter |

Communicate between modules through:

- direct application ports inside one process for immediate consistency;
- domain/application events for decoupled side effects;
- durable integration events across deployments;
- query services or projections for cross-module reads.

Prevent cycles:

1. Draw the dependency direction before implementation.
2. Keep domain code independent of presentation and infrastructure.
3. Put shared primitives in a deliberately small shared kernel.
4. Replace bidirectional module calls with an orchestrating use case or event.
5. Reject a shared folder with no owner or admission rule.
6. Add architecture tests or import rules for forbidden dependencies.

## 8. Multi-App Ownership Model

Build every matrix before finalizing folders or endpoints. Use Unknown as a visible value; never leave ambiguity implicit.

### Capability matrix

| Capability | Category | Admin functions | Client functions | Partner/operator functions | API owner | Data owner | Lifecycle | Events/jobs | Settings | Integrations | Reports |
|---|---|---|---|---|---|---|---|---|---|---|---|
| <name> | <category> | <tasks> | <tasks> | <tasks> | <module> | <store> | <states> | <names> | <keys> | <ports> | <outputs> |

### Data ownership matrix

| Entity/fact | System of record | Writers | Readers | Mutable fields | Immutable fields | Audit | Delete/archive | Retention | Synchronization |
|---|---|---|---|---|---|---|---|---|---|
| <fact> | <module/store> | <actors> | <consumers> | <fields> | <fields> | <events> | <policy> | <period> | <event/query> |

### App-to-capability matrix

| Application | Capability | Reads | Commands | Local state | Offline behavior | Presentation divergence |
|---|---|---|---|---|---|---|
| <app> | <capability> | <queries> | <actions> | <cache> | <policy> | <reason> |

### Contract ownership matrix

| Contract | Owner | Consumers | Version | Compatibility window | Error schema | Idempotency/concurrency | Contract tests |
|---|---|---|---|---|---|---|---|
| <endpoint/event> | <module> | <apps> | <version> | <policy> | <schema> | <rule> | <suite> |

### API contract matrix

| Flow/endpoint | Consumer | Authentication | Request DTO | Response DTO | Error contract | Pagination/filtering | Idempotency/concurrency | Owner |
|---|---|---|---|---|---|---|---|---|
| <flow> | <app> | <method> | <schema> | <schema> | <codes> | <rules> | <rules> | <capability> |

### Navigation-to-capability matrix

| Navigation item | Operator goal | Capability owner | Queue/view/action | Permission | Data scope | Configuration or operations |
|---|---|---|---|---|---|---|
| <item> | <goal> | <capability> | <type> | <permission> | <scope> | <classification> |

Flag any navigation item with no operator goal or capability owner. It is likely a table-shaped menu entry or misplaced setting.

### Configuration ownership matrix

| Setting/flag | Owner | Scope | Default | Validation | Secret reference | Change approval | Audit | Client exposure |
|---|---|---|---|---|---|---|---|---|
| <key> | <module> | global/tenant/app | <value> | <rule> | <reference> | <policy> | <event> | none/safe subset |

### Role/capability matrix

| Role | Capability | Scope | Read | Create | Update | Delete | Domain actions | Sensitive field access | Approval |
|---|---|---|---|---|---|---|---|---|---|
| <role> | <capability> | own/tenant/region/global | allow/deny | allow/deny | allow/deny | allow/deny | <actions> | <fields> | <rule> |

Keep core rules centralized:

- let clients decide layout, sequencing, drafts, and presentation;
- let the server decide authorization, ownership, pricing, limits, state transitions, financial outcomes, and side-effect eligibility;
- return allowed actions or capability hints when useful, but recompute them on every command;
- never make one client the source of truth for a rule used by another client.

## 9. Folder Structure Blueprints

Choose the smallest structure that preserves ownership and testability.

### Framework-neutral multi-app repository

    apps/
      admin/
      customer-client/
      partner-client/
      operator-client/
      public-site/
    services/
      core-api/
      workers/
    packages/
      contracts/
      shared-kernel/
      observability/
      ui-system/
    infrastructure/
      deployment/
      migrations/
      monitoring/
    docs/
      architecture/
      contracts/
      operations/

Use this when several applications share a product and coordinated contracts. Do not assume every folder is independently deployed.

### Modular-monolith backend

    src/
      modules/
        <capability>/
          domain/
          application/
          infrastructure/
          presentation/
          contracts/
          tests/
      platform/
        identity/
        audit/
        messaging/
        observability/
      bootstrap/
    tests/
      architecture/
      integration/
      contract/

Use this by default when transactions cross closely related capabilities, one team operates the backend, or deployment independence is not yet valuable.

Inside a capability:

    modules/<capability>/
      domain/
        entities/
        value-objects/
        policies/
        events/
      application/
        commands/
        queries/
        ports/
        dto/
      infrastructure/
        persistence/
        integrations/
        messaging/
      presentation/
        http/
        admin/
      tests/

Collapse empty layers. A simple reference-data capability may need one application service, one repository adapter, and transport tests.

### Feature-first client

    lib-or-src/
      app/
        bootstrap/
        navigation/
        theme/
      core/
        networking/
        storage/
        telemetry/
        auth/
      features/
        <capability>/
          presentation/
          state/
          domain/
          data/
          contracts/
          tests/

Use this when client features have meaningful state, APIs, caching, or navigation. Keep platform widgets in core only when semantics are truly cross-feature.

### Lightweight small-project structure

    src/
      features/
        <capability>/
          routes/
          service/
          model/
          repository/
          tests/
      platform/
      app/

Use this for one deployment, a small team, limited integrations, and simple lifecycles. Deepen a feature only after policy or complexity appears.

### Optional services-based structure

    services/
      identity/
      workflow/
      finance/
      notifications/
      reporting/
    packages/
      contracts/
      telemetry/
    platform/
      gateway/
      messaging/
      deployment/

Use independently deployed services only when at least one is true:

- scaling characteristics differ materially;
- release cadence or failure isolation must differ;
- legal or data boundaries require separation;
- a team owns the service end to end;
- an external contract already forms a stable seam.

Require observability, deployment automation, contract testing, retry/idempotency, data-consistency strategy, and operational ownership before splitting.

## 10. API Architecture Standard

### Surface separation

- Separate admin, customer, partner, operator, and machine endpoints by route space, audience policy, or explicit contract package.
- Reuse application use cases beneath those surfaces.
- Do not add client-type branches deep in domain rules.
- Return only fields the audience may see.

### Resource versus action

Use resource operations for ordinary create, read, replace, patch, and delete semantics.

Use an action endpoint when the operation:

- represents a named domain command;
- has transition guards or side effects;
- requires a reason, approval, or idempotency key;
- cannot be expressed as setting arbitrary fields.

Prefer:

    POST /v1/admin/requests/{request_id}/actions/approve

Avoid:

    PATCH /v1/admin/requests/{request_id}
    { "status": "approved" }

### Naming and versioning

- Use plural resource nouns and stable identifiers.
- Keep transport names independent of database table names.
- Use one casing convention per API.
- Version breaking contracts at the boundary, not internal modules.
- Prefer additive changes; deprecate with dates, telemetry, and a migration plan.
- Do not version merely because implementation changed.

### DTOs and envelopes

Define request and response DTOs separately from persistence models. Explicitly map them.

Success:

    {
      "data": {
        "id": "req_123",
        "status": "pending",
        "version": 4
      },
      "meta": {
        "request_id": "trace_456"
      }
    }

Validation failure:

    {
      "error": {
        "code": "validation_failed",
        "message": "The request contains invalid fields.",
        "fields": [
          {
            "field": "start_at",
            "code": "must_be_future",
            "message": "Start time must be in the future."
          }
        ],
        "request_id": "trace_456"
      }
    }

Use stable machine codes. Treat localized messages as presentation aids, not branching keys.

### Status codes

- 200 for successful reads or idempotent updates returning a body.
- 201 for creation.
- 202 for accepted asynchronous work.
- 204 for successful no-content operations.
- 400 for malformed requests.
- 401 for missing or invalid authentication.
- 403 for authenticated but unauthorized actions.
- 404 for absent or deliberately undisclosed resources.
- 409 for state conflicts or duplicate commands.
- 412 for failed preconditions or version checks.
- 422 for semantic validation.
- 429 for rate limiting with Retry-After.
- 500-class responses for server failures without leaking internals.

Do not return success codes for errors to accommodate one client.

### Pagination, filtering, sorting, and search

Choose one pagination strategy per resource:

- cursor pagination for changing feeds and large datasets;
- page/offset pagination for stable operator tables requiring direct page access.

Example:

    GET /v1/admin/requests?status=pending&sort=-created_at,id&page=2&page_size=50

    {
      "data": [],
      "meta": {
        "page": 2,
        "page_size": 50,
        "total": 0
      },
      "links": {
        "next": null,
        "previous": "/v1/admin/requests?page=1&page_size=50"
      }
    }

- Cap page size server-side.
- Whitelist filter and sort fields.
- Use a stable tie-breaker.
- Document search syntax and matching behavior.
- Apply tenant and permission scopes before filters.

### Authentication and authorization

- Authenticate at the edge and carry a verified principal context.
- Authorize the use case and the target resource on the server.
- Scope queries by tenant, ownership, region, or assignment before loading data.
- Reauthorize bulk items individually.
- Revoke or rotate sessions/tokens according to risk.
- Never store user passwords for convenience.

### Transitions, idempotency, and concurrency

- Route all status changes through one transition policy.
- Accept expected_version or If-Match for shared mutable records.
- Return 409 or 412 with current version and allowed actions on conflict.
- Require an Idempotency-Key for payment, creation, submission, import, and other retry-prone commands.
- Persist the key, actor, request fingerprint, outcome, and expiry atomically.
- Use database uniqueness, compare-and-swap, row locks, or serializable transactions where invariants require them.
- Never generate identifiers with max(id) + 1.

### Uploads

- Validate content type from bytes, extension, size, dimensions, and count.
- Authorize the parent resource before accepting data.
- Store outside executable paths with generated object names.
- scan when risk warrants it;
- strip unsafe metadata where appropriate;
- return an opaque media identifier;
- make replacement and deletion auditable;
- use pre-signed uploads for large files.

### Webhooks and external calls

- Verify signatures, timestamps, and replay windows.
- Store webhook receipt identifiers idempotently.
- Acknowledge quickly and process durable work asynchronously.
- Retry outbound calls with capped exponential backoff and jitter only for retryable failures.
- Use timeouts and circuit breaking.
- expose dead-letter or recovery operations to authorized operators;
- redact credentials and sensitive payload fields.

### Rate limiting and compatibility

- Rate-limit by principal, tenant, IP, endpoint cost, and abuse risk as appropriate.
- Return 429 and Retry-After consistently.
- Publish contract tests for each consumer.
- Add fields compatibly; never change meaning in place.
- Keep deprecation telemetry until old consumers are retired.

## 11. End-to-End Flow Template

Document at least one complete flow for every critical capability before declaring the architecture complete.

Use this template:

| Stage | Evidence/decision |
|---|---|
| Actor intent | Goal, application, role, tenant, risk |
| UI interaction | screen/form/action, loading and duplicate-submit behavior |
| Client state | controller/store/use case and state transitions |
| Client contract | DTO, local validation, endpoint/event |
| Transport | method, route, version, headers, idempotency/version |
| Middleware | auth, tenancy, rate limit, localization |
| Validation | syntax and semantic rules |
| Authorization | policy, scope, resource ownership |
| Application use case | orchestration and transaction boundary |
| Domain | invariants, allowed transition, calculations |
| Persistence | repositories, queries, locks, constraints |
| Side effects | events, jobs, notifications, integrations |
| Response | DTO, status, error envelope |
| Client result | success, empty, stale, conflict, retry, failure |
| Audit/telemetry | actor event, log, metric, trace |
| Tests | unit, integration, contract, end-to-end |

Trace both success and the highest-risk failure. Mark skipped layers as intentional or as debt.

## 12. Client Application Integration Standard

Organize each substantial feature into:

- presentation: screens, widgets, navigation, accessibility;
- state: loading, data, empty, stale, conflict, failure, mutation progress;
- domain: client-only interaction models and safe formatting;
- data: repositories, remote/local data sources, DTO mapping;
- contracts: generated or hand-maintained API types with compatibility tests.

Use one-way flow:

    interaction -> state/use case -> repository -> data source -> DTO mapping -> state -> UI

### Rules

- Keep HTTP calls out of widgets.
- Map transport DTOs to client models; do not expose raw persistence shapes.
- Centralize base URL, headers, timeouts, correlation IDs, and error parsing.
- Store access tokens in platform-appropriate secure storage; keep refresh tokens more protected and narrowly used.
- Coordinate refresh so concurrent 401 responses produce one refresh attempt.
- Clear local sensitive data on revocation or logout.
- Cache only with a freshness, invalidation, schema-version, and privacy policy.
- Show cached content as stale when freshness cannot be guaranteed.
- Preserve list identity and stable pagination cursors.
- Deduplicate pages and prevent parallel duplicate loads.
- Model offline commands explicitly; do not silently replay non-idempotent actions.
- Retry reads and idempotent operations only for retryable failures.
- Route push and deep links through a typed parser, authentication gate, and authorization-aware destination.
- Treat remote flags as hints; enforce protected behavior on the server.
- Instrument crashes, failed requests, navigation failures, and key funnels without logging secrets.

The server must remain authoritative for:

- authentication and authorization;
- tenant and ownership scope;
- prices, fees, balances, limits, eligibility, and tax;
- lifecycle transitions and approval;
- inventory or capacity;
- sensitive validation;
- idempotency and concurrency;
- audit outcomes.

Client validation improves feedback. It never replaces server validation.

## 13. Identity, RBAC, and Sensitive Operations

Define permissions as capability actions with scope. A useful convention is:

    <capability>.<action>.<scope>

Examples:

    requests.read.tenant
    requests.approve.region
    payouts.release.global

Use another convention when it expresses the same semantics consistently.

### Policy rules

- Keep role templates separate from permission checks.
- Evaluate principal, capability action, resource attributes, tenant, region, assignment, and sensitive-field scope.
- Enforce policy in the server application boundary before mutation.
- Apply data scope inside queries to prevent existence leaks.
- Keep UI visibility derived from permissions but non-authoritative.
- Deny by default.
- Audit grants, revocations, impersonation, exports, and denied sensitive actions.

### Sensitive operations

For refunds, payouts, credential changes, bulk destructive actions, privacy exports, impersonation, and policy overrides:

- require recent authentication or step-up;
- capture a reason and case/reference;
- show an impact preview;
- apply idempotency and optimistic concurrency;
- emit an immutable audit record;
- notify affected parties when appropriate;
- use two-person approval only when fraud, compliance, or blast radius justifies delay.

### Session and token security

- use short-lived access tokens where feasible;
- rotate refresh tokens and detect reuse;
- revoke on logout, compromise, role reduction, or account disablement;
- bind administrative sessions to stronger controls than low-risk public sessions;
- protect cookies with Secure, HttpOnly, SameSite, and CSRF defenses where applicable;
- never place credentials or reusable secrets in client source, logs, URLs, or convenience cookies.

## 14. Data and Workflow Modeling

Model:

- entities with identity and lifecycle;
- value objects for validated concepts such as money, address, interval, and scope;
- aggregates only where one transaction must protect invariants;
- immutable history or ledger entries for accountability.

### State transitions

Define a transition table:

| From | Action | To | Actor/policy | Preconditions | Side effects | Audit |
|---|---|---|---|---|---|---|
| pending | approve | approved | reviewer with tenant scope | version matches; checks pass | publish event | actor, reason, before/after |

- Do not allow generic status assignment.
- Reject impossible transitions consistently.
- Store actor, reason, timestamp, source, and version.
- Keep transition logic out of controllers, widgets, and ad hoc database updates.

### Deletion, archival, and retention

- Use hard deletion for disposable data with no audit or reference need.
- Use soft deletion for short recovery windows when every query reliably excludes deleted data.
- Use archival for completed records retained for history or regulation.
- Never soft-delete immutable ledger movements to simulate reversal; post compensating entries.
- Define retention and purge jobs with legal holds and verification.

### Concurrency and transactions

- Place transaction boundaries in application use cases.
- Recheck authorization and invariants inside the transaction when races matter.
- use unique constraints for uniqueness invariants;
- use optimistic versions for collaborative edits;
- use row locks only for short, contention-sensitive calculations;
- avoid external network calls inside database transactions;
- publish events with an outbox when commit and delivery must agree.

## 15. Configuration, Tenancy, and Feature Control

Separate:

| Type | Storage | Example |
|---|---|---|
| Environment/deployment config | environment or deployment system | database host, log level |
| Secret | secret manager reference | provider credential |
| Business setting | validated database record | cancellation window |
| Feature flag | flag service or owned config | staged workflow |
| Remote client config | safe versioned API subset | minimum supported version |
| Tenant override | scoped config with inheritance | regional limit |

Apply precedence explicitly:

    safe request override -> tenant/app override -> global business setting -> code default

Do not allow request overrides for protected behavior.

For every mutable setting:

- assign an owner;
- define type, unit, valid range, default, scope, and dependency rules;
- preview impact;
- audit before/after values and actor;
- require approval for high-risk changes;
- invalidate caches;
- publish change events when consumers need them;
- never return secrets to clients.

Keep configuration records separate from transactional records even when both use one database.

## 16. Events, Jobs, Notifications, and Integrations

Keep work synchronous when the caller needs the result to complete the invariant and latency is bounded.

Use asynchronous work when:

- the side effect is slow or failure-prone;
- fan-out is large;
- a provider can be temporarily unavailable;
- the work needs retries, scheduling, throttling, or independent scaling;
- the caller can proceed after durable acceptance.

### Event and job rules

- Name domain events in past tense.
- Name commands/jobs in imperative form.
- Use domain events for facts meaningful inside the business model; use application or integration events for orchestration and external consumers.
- Keep events factual; do not embed UI instructions.
- Define schema owner, version, correlation ID, causation ID, tenant, and occurred-at time.
- Use an outbox for reliable post-commit publication.
- Make workers idempotent with durable deduplication.
- Classify retryable and terminal failures.
- cap attempts and backoff;
- expose dead-letter inspection, replay, and correction;
- record job age, attempts, duration, and outcome.

### Scheduled work

- Assign each schedule an owner, timezone, frequency, and service-level expectation.
- Define misfire behavior: skip, catch up once, or process every missed interval.
- Prevent overlapping runs with a lease, leader lock, or partition ownership.
- Make each run idempotent and checkpoint large scans.
- Bound each batch and resume from a stable cursor.
- Provide an authorized manual rerun with dry-run or impact preview when risk warrants it.
- Monitor last start, last success, duration, processed count, failure count, and next due time.
- Separate schedule triggering from business execution so HTTP, CLI, and scheduler adapters invoke the same application use case.

### Notifications

Treat notification delivery as a fan-out capability:

1. Consume a business event.
2. Resolve recipients and preferences.
3. Render a versioned template.
4. enqueue channel-specific deliveries;
5. send through adapters;
6. record outcome and suppression reason.

Do not send email, SMS, or push inside a critical database transaction.

### Integrations and webhooks

- Define a port in the owning capability.
- Put provider-specific mapping in adapters.
- Store credential references in secret management.
- Normalize provider errors without discarding provider correlation IDs.
- Verify inbound signatures and idempotency.
- Reconcile provider state for finance and fulfillment.
- Provide health, failure, and replay operations without exposing secrets.

## 17. Security, Observability, Testing, and Performance

### Security gates

- authenticate every protected surface;
- authorize every command, resource, field, export, and bulk item;
- validate request shape and domain semantics;
- scope every query by tenant/ownership;
- protect browser mutations with CSRF defenses;
- restrict CORS to intended origins and methods;
- rate-limit authentication, search, export, upload, and sensitive actions;
- validate uploads by bytes and policy;
- keep secrets out of source and client bundles;
- audit sensitive reads and writes;
- run dependency, static, and secret scanning.

### Observability

- emit structured logs with request, trace, actor, tenant, capability, operation, and outcome identifiers;
- redact credentials, tokens, payment data, and personal fields;
- measure request latency, error rate, saturation, queue age, retry count, and domain outcomes;
- trace cross-module and external calls;
- report unhandled errors with correlation IDs;
- expose liveness, readiness, dependency, and worker health separately;
- alert on user-impacting symptoms and recovery backlog, not raw log volume.

### Testing

Require:

- unit tests for domain policies, calculations, and transitions;
- application tests for authorization, transactions, and idempotency;
- repository/integration tests for queries, constraints, locks, and migrations;
- API contract tests for envelopes, errors, pagination, and compatibility;
- event contract and worker idempotency tests;
- client tests for state transitions, mapping, cache, offline, and deep links;
- end-to-end tests for critical cross-application flows;
- architecture tests for forbidden dependencies and ownership violations.

### Performance

- paginate every potentially unbounded read;
- select required fields and preload known relationships;
- inspect query plans for high-volume filters and sorts;
- index tenant, foreign key, lifecycle, time, and stable-sort columns based on measured queries;
- avoid per-row remote calls and N+1 queries;
- cache derived/read-heavy data with owner, key, freshness, and invalidation rules;
- move large exports and fan-out to workers;
- set timeouts and budgets for every external call;
- load-test critical commands and queues with realistic tenant skew.

## 18. Framework Translation Table

Treat this table as translation, not architecture.

| Concept | Laravel | NestJS | Django/FastAPI | Spring Boot/.NET | Go | Flutter | React/Next.js/React Native |
|---|---|---|---|---|---|---|---|
| Transport | routes/controllers/requests/resources | controllers/pipes/DTOs | views/routers/schemas | controllers/minimal APIs/DTOs | handlers/router structs | screens/navigation | routes/pages/screens |
| Application | actions/services/jobs | providers/use cases | service/use-case modules | application services/handlers | use-case packages | controllers/notifiers/services | hooks/stores/use cases |
| Domain | models/value objects/policies | entities/domain services | domain modules | entities/value objects/domain services | domain packages | client domain models | domain modules |
| Infrastructure | Eloquent/adapters/queues | repositories/adapters | ORM/repositories/tasks | repositories/adapters/message clients | store/adapters/workers | repositories/data sources | API clients/storage adapters |
| Authorization | policies/gates/middleware | guards/policies | permissions/dependencies | policies/filters/interceptors | middleware/policy package | UI hints only | UI hints and server checks |
| Contracts | form requests/resources/events | DTOs/events | schemas/events | records/contracts/events | structs/schemas | DTOs/serializers | schemas/types |

## 19. Architecture Deliverables Template

Produce these artifacts before implementation:

1. System context — actors, applications, external systems, trust boundaries.
2. Application map — purpose, runtime, entry point, deployment, owner, consumed/provided contracts.
3. Capability map — category, scope, owner, lifecycle, dependencies.
4. Admin navigation tree — goals, queues, configuration, permission visibility.
5. Role/permission matrix — action and data scopes, sensitive operations.
6. Data ownership matrix — writers, readers, retention, synchronization.
7. Module boundary diagram — allowed dependencies and communication.
8. Folder tree — chosen blueprint with reasons and simplifications.
9. API conventions — naming, DTOs, errors, pagination, versioning, idempotency.
10. Representative flows — one complete flow per critical capability.
11. Event/job map — producers, consumers, retries, dead letters, schedules.
12. Configuration map — environment, secrets, business settings, flags, tenant overrides.
13. Observability plan — logs, metrics, traces, health, alerts.
14. Test strategy — unit, integration, contract, end-to-end, architecture.
15. Risk register — security, consistency, scale, migration, ownership, unknowns.
16. Architecture decisions — rule, context, options, choice, trade-off, verification.
17. Implementation phases — vertical slices, migration steps, compatibility, rollback.

For refactoring, add:

- current-to-target mapping;
- strangler or compatibility seams;
- data migration and reconciliation;
- feature-flag rollout;
- rollback and decommission criteria.

## 20. Quality Gates

Mark each gate Pass, Fail, or Not Applicable with evidence.

- [ ] Navigation is organized by operator goals and capabilities, not only tables.
- [ ] Every capability and mutable fact has one owner.
- [ ] Business rules are not duplicated across clients or applications.
- [ ] Controllers, handlers, widgets, and templates contain no domain policy.
- [ ] API success, error, pagination, filter, and sort contracts are consistent.
- [ ] Authentication and authorization are enforced server-side.
- [ ] Tenant, ownership, region, and assignment scopes are applied in queries.
- [ ] Every unbounded dataset is paginated or hard-limited.
- [ ] Status changes pass through named, guarded transitions.
- [ ] Sensitive operations use step-up, reason, audit, concurrency, and approval where justified.
- [ ] Shared packages have an owner and admission rule.
- [ ] Long-running, fan-out, and retryable work is asynchronous.
- [ ] Jobs are idempotent and recoverable.
- [ ] Secrets are absent from source, logs, client bundles, and response DTOs.
- [ ] Core design uses framework-neutral capability and contract concepts.
- [ ] Microservices are justified by deployment needs, not fashion.
- [ ] Every critical capability has a documented end-to-end flow.
- [ ] Financial movements are immutable or compensated.
- [ ] Retry-prone commands are idempotent.
- [ ] Shared mutable records use concurrency protection.
- [ ] Uploads are authorized, validated, isolated, and auditable.
- [ ] Large exports are bounded or queued.
- [ ] Config types, precedence, scopes, validation, and audit are explicit.
- [ ] Logs, metrics, traces, health, and alerts cover critical paths.
- [ ] Unit, integration, contract, end-to-end, and architecture tests cover their risks.
- [ ] Unknowns and low-confidence inferences are recorded.

Do not approve the architecture while any applicable ownership, authorization, transaction, or critical-flow gate fails.

## 21. Anti-Patterns and Corrective Actions

| Symptom | Why harmful | Preferred correction | Acceptable when |
|---|---|---|---|
| Menu mirrors tables | Hides operator goals and lifecycle work | Group by capability, queue, and decision | Tiny internal CRUD tool with trained users |
| Fat controller or handler | Couples transport, policy, persistence, and side effects | Extract a use case and domain policies | Simple pass-through with no business rule |
| Business logic in widget/template | Duplicates rules and permits client bypass | Keep feedback locally; enforce rule on server | Pure display formatting |
| Generic status update | Allows invalid transitions and loses intent | Define named actions and transition policy | Non-business display label |
| Magic status/role strings | Causes drift across apps | Define owned enums/identifiers and contract tests | Short-lived migration adapter |
| Coarse module-only permission | Cannot express action or data scope | Use capability, action, and scope policies | Very small single-tenant trusted tool |
| UI-only permission | Direct requests bypass controls | Enforce policy and scoped query server-side | Never for protected operations |
| Direct update by unscoped ID | Enables cross-owner or cross-tenant mutation | Query through owner/tenant scope and policy | Public immutable reference data |
| max(id) + 1 identifiers | Races create collisions | Use database sequences, UUID/ULID, or locked allocator | Isolated offline import into empty target |
| Transaction opened before fallible validation | Early returns leak or prolong transactions | Validate first; use transaction closure around writes | No transaction has begun |
| External call inside transaction | Holds locks and couples provider failure to commit | Commit with outbox; process side effect after | Strict provider reservation with bounded latency and compensation |
| Inconsistent errors/status codes | Forces client branching and hides failures | Adopt one error envelope and semantic status policy | Compatibility adapter at one edge |
| Client-specific backend branches | Spreads channel concerns through domain code | Separate transport adapters over shared use cases | Explicit contractual behavior difference |
| Shared folder dumping ground | Creates hidden coupling and no ownership | Assign owner; move code into capability or narrow kernel | Generated immutable contract types |
| Settings mega-module | Couples unrelated policies and permissions | Assign settings to capability owners; keep a unified UI shell | Small application with few settings |
| Synchronous email/push/export | Adds latency and loses retry/recovery | Queue after commit; expose job status | Small bounded payload with hard latency limit |
| Scheduled command invokes controller | Reuses the wrong boundary and bypasses intent | Invoke an application use case from both adapters | Transitional refactor with tests |
| Unbounded export/list | Exhausts memory and leaks broad data | Bound, stream, or queue with permission-aware scope | Provably tiny fixed dataset |
| Password retained for convenience | Increases credential exposure | Use secure sessions, refresh rotation, or reauthentication | Never |
| Hard-coded environment data in client | Prevents safe promotion and may expose secrets | Build-time environment config and secret-free remote config | Non-sensitive public identifier with documented rotation |
| Token cleared only on client | Leaves stolen token valid | Revoke server session/token and clear client state | Stateless short-lived token with accepted residual risk |
| Retry without idempotency | Duplicates charges or records | Persist idempotency outcome atomically | Safe read |
| Financial balance as editable field | Loses traceability and permits drift | Append ledger entries and derive/reconcile balance | Cached projection rebuilt from ledger |
| Premature service split | Adds distributed failure and consistency cost | Start modular; split at proven boundary | Required isolation, scale, or legal boundary |
| Framework model returned as API DTO | Couples schema and leaks fields | Map to explicit versioned response DTO | Private prototype with no compatibility promise |
| Minimal example-only tests | Leaves critical rules unverified | Add risk-based suites and architecture tests | Disposable spike that will not ship |
| Log-only observability | Cannot measure user impact or recovery | Add metrics, traces, health, correlation, alerts | Local development |

## 22. Worked Generic Example

Consider a multi-tenant equipment-rental platform with customer, supplier, field-agent, and admin applications.

### Capability categorization

| Capability | Category | Owner |
|---|---|---|
| Organizations, memberships, roles | Identity and Access | identity module |
| Equipment types and rate plans | Master Data and Catalog | catalog module |
| Rental requests and extensions | Transactional Workflows | rental module |
| Inspection and handover queues | Operations and Work Queues | operations module |
| Deposits, charges, refunds, supplier payouts | Finance and Ledger | finance module |
| Campaigns and reminders | Engagement and Content | engagement module |
| Damage disputes and verification | Support, Trust, and Governance | trust module |
| Utilization and revenue reports | Analytics and Reporting | analytics module |
| Cancellation windows and regional limits | Configuration and Feature Control | owning modules with config shell |
| Payment, mapping, messaging, and storage adapters | Integrations and Platform Operations | platform integrations |

### Admin navigation

    Operations
      Active Rentals
      Handover Queue
      Return Inspection Queue
      Exceptions
    Customers and Suppliers
      Organizations
      Verification
    Catalog
      Equipment Types
      Rate Plans
      Service Regions
    Finance
      Deposits
      Refund Queue
      Supplier Payouts
      Ledger
    Trust and Support
      Damage Cases
      Appeals
      Audit History
    Analytics
      Utilization
      Revenue
      Saved Exports
    Configuration
      Rental Policies
      Client Features
      Integration Health

### Ownership

The rental module owns rental state and allowed transitions. Finance owns all monetary movements. Operations projects rentals into assignment queues. The customer app may calculate an estimate for feedback, but the rental command returns the server-authoritative quote.

### One API flow

1. Customer selects equipment and dates.
2. Client validates required fields and sends POST /v1/rentals with Idempotency-Key.
3. Edge authenticates the principal, applies tenant rate limits, and validates the DTO.
4. Rental policy checks membership, availability, date rules, and catalog references.
5. Application use case opens a transaction, locks or atomically reserves capacity, stores the rental, and writes an outbox event.
6. Commit succeeds; the API returns 201 with rental ID, status, quote, and version.
7. Worker publishes RentalRequested; operations creates a queue projection and engagement sends a confirmation.
8. Client maps the DTO, clears the draft, and shows the allowed next actions.

### Small modular tree

    apps/
      admin/
      customer-client/
      supplier-client/
    services/
      core-api/
        modules/
          identity/
          catalog/
          rentals/
          operations/
          finance/
          trust/
      workers/
    packages/
      contracts/
    infrastructure/
    docs/

This example illustrates ownership and flow. Adapt names and depth to the target domain.

## 23. Final Self-Review Checklist

Before saving an architecture or generated skill, verify:

- [ ] No reference brand or proprietary terminology remains.
- [ ] The guidance applies beyond the source domain.
- [ ] The core rules do not require a specific backend or client framework.
- [ ] Every instruction is imperative, testable, or attached to a decision rule.
- [ ] Major decisions state purpose, applicability, limits, trade-off, and verification.
- [ ] Examples are generic and do not become mandatory templates.
- [ ] The architecture supports greenfield delivery.
- [ ] The architecture supports incremental refactoring and compatibility.
- [ ] Weak observed patterns appear only as corrected guidance or anti-patterns.
- [ ] Every source-derived conclusion was verified against current source.
- [ ] Index coverage, skipped paths, truncation, and drift were checked.
- [ ] Critical flows, matrices, ownership, and risks are complete or explicitly marked unknown.
- [ ] No credentials, tokens, private URLs, personal data, or proprietary excerpts are present.
- [ ] No required deliverable or quality gate is silently omitted.
