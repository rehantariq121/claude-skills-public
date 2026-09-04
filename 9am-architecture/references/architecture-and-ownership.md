# Architecture and Ownership

Read this reference for capability discovery, application boundaries, data ownership, deployment choices, admin information architecture, and architecture matrices.

## Five-axis model

Keep these decisions independent:

1. Business capability: the outcome, vocabulary, lifecycle, and rules a module owns.
2. Application boundary: the admin, customer, partner, operator, public, machine, or worker experience consuming capabilities.
3. Technical layer: transport, application, domain, infrastructure, and contracts, only where each responsibility exists.
4. Deployment boundary: what must scale, release, fail, comply, or be operated independently.
5. Data ownership: the single writer and system of record for every mutable business fact.

Do not infer deployment boundaries from folders. Do not infer capabilities from tables, controllers, or screens.

## Capability discovery

Cluster behavior that changes for the same business reason. Test each cluster against lifecycle, vocabulary, authorization, transaction, data, team, and change-cadence boundaries.

Use these categories as prompts, not mandatory modules:

- Identity and Access
- Master Data and Catalog
- Transactional Workflows
- Operations and Work Queues
- Finance and Ledger
- Engagement and Content
- Support, Trust, and Governance
- Analytics and Reporting
- Configuration and Feature Control
- Integrations and Platform Operations

Keep monetary movements owned by Finance, pending human or automated work visible as queues, and behavior switches separate from transactional facts.

## Data ownership

Assign one writer for mutable truth. Other capabilities may:

- call the owner synchronously;
- consume an owner-published event;
- query an explicit read service;
- hold a stale projection with a freshness contract;
- cache data with invalidation or expiry.

Never update another capability's tables directly. Record retention, audit, archival/deletion, synchronization, and reconciliation.

## Admin control plane

Organize navigation around operator goals:

1. goal group, such as Operations, Finance, Trust, Analytics, Configuration;
2. capability or work queue;
3. saved view or actionable segment.

Reject decorative dashboards and one-menu-item-per-table navigation. Make exception metrics link to scoped queues. Define queue eligibility, assignment, priority, deadline, actions by state, concurrency, audit, retry, escalation, and empty/stale/failure states.

## Deployment decision

Prefer one deployable modular monolith when one team operates the backend, transactions cross related capabilities, or independent operations have not earned their cost.

Split a service only for a demonstrated need such as independent scale, release cadence, failure isolation, legal/data separation, stable external contract, or end-to-end team ownership. Require automation, observability, contract tests, retry/idempotency, consistency strategy, and an operator before splitting.

## Artifacts by mode

Quick:

- one capability decision;
- owner and system of record;
- consumers and interface;
- trade-off and verification.

Standard:

- application map;
- capability map;
- data ownership matrix;
- admin navigation tree;
- role/capability matrix;
- representative end-to-end flow;
- risks and Unknowns.

Full:

- add contract, API, app-to-capability, navigation, configuration, retention, event/job, observability, test, migration, and deployment matrices;
- mark every gate Pass, Fail, or Not Applicable with evidence.
