# Requirements and Domain

Read this reference for discovery, reverse engineering, requirements gates, terminology, and architecture inputs.

## Evidence first

Inspect before asking questions:

- repository roots, applications, runtimes, deployments, and entry points;
- routes, screens, forms, dashboards, queues, reports, settings, and permissions;
- models, migrations, lifecycles, transactions, jobs, schedules, events, and webhooks;
- API consumers, authentication, integrations, storage, observability, and tests;
- existing CONTEXT.md, ADRs, specs, issue records, and compatibility commitments.

Prefer structural graph tools for code relationships. Verify critical graph conclusions against source, migrations, routes, configuration, UI navigation, and tests. Use text search for string literals and formats the graph does not cover. Record index gaps and Unknowns.

## Requirements gate

Capture:

| Area | Questions |
|---|---|
| Outcome | What business result is required and how is success observed? |
| Actors | Who initiates, approves, operates, receives, audits, or disputes the work? |
| Applications | Which admin, customer, partner, operator, public, machine, or worker apps participate? |
| Authority | Which actions and fields are sensitive, scoped, or approval-controlled? |
| Lifecycle | What states, guarded actions, failures, reversals, and terminal outcomes exist? |
| Data | What is mutable truth, who writes it, who reads it, and how long is it retained? |
| Contracts | Which APIs, events, jobs, files, or webhooks must remain compatible? |
| Operations | What queues, assignments, deadlines, retries, reconciliation, and recovery exist? |
| Quality | What availability, latency, throughput, recovery, privacy, compliance, and audit targets matter? |
| Delivery | What team ownership, migration window, rollout, rollback, and decommission constraints apply? |

## Pair with grill-with-docs

Use grill-with-docs before architecture when the user explicitly invokes it or explicitly requests a complete discovery-to-delivery flow and consequential questions remain unresolved.

During grilling:

1. Test assumptions with concrete scenarios.
2. Separate facts, inferences, decisions, and Unknowns.
3. Let domain-modeling maintain glossary terms and justified ADRs.
4. Exit only when architecture decisions can be made without guessing authority, ownership, compliance, or compatibility.

If grill-with-docs is not invoked, perform a bounded discovery directly. Ask only questions whose answers materially change behavior, authority, ownership, deployment, compliance, or compatibility.

If grill-with-docs is installed but its grilling primitive is unavailable, do not claim that grilling ran. Use this reference as the fallback discovery workflow, pair with domain-modeling when available, and disclose the degraded path.

## Pair with domain-modeling

Invoke domain-modeling when:

- one term names multiple concepts;
- two terms appear to name the same concept;
- code and conversation disagree about a lifecycle or relationship;
- a capability cannot be named in business language;
- a hard-to-reverse architecture trade-off needs an ADR.

Keep CONTEXT.md implementation-free. Put canonical terms there, not requirements or framework decisions. Create ADRs sparingly: the decision must be hard to reverse, surprising without context, and the result of a real trade-off.

## Exit artifacts

Produce or identify:

- concise requirements brief;
- actor/application inventory;
- critical lifecycle list;
- sensitive-operation list;
- nonfunctional constraints;
- glossary changes and ADRs, if any;
- evidence map with confidence and Unknowns.

Do not advance when an unresolved question changes final authority, system of record, legal obligation, or backwards compatibility.
