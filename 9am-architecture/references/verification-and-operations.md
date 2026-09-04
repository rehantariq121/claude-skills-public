# Verification and Operations

Read this reference for architecture review, post-implementation verification, security, observability, performance, and operational readiness.

## Architecture gates

Mark each applicable gate Pass, Fail, or Not Applicable with evidence:

- navigation reflects operator goals and queues rather than only tables;
- every capability and mutable fact has one owner;
- business rules are not duplicated across applications;
- protected decisions are enforced server-side and inside scoped queries;
- transitions are named and guarded;
- API errors, pagination, filters, sorting, versioning, idempotency, and concurrency are consistent;
- shared packages have an owner and admission rule;
- financial movements are immutable or compensated;
- long-running and retryable work is durable, idempotent, bounded, and recoverable;
- secrets and sensitive fields stay out of source, logs, clients, and unauthorized responses;
- every critical flow has success and high-risk-failure evidence;
- migration, compatibility, reconciliation, rollout, rollback, and decommission are explicit;
- tests and runtime telemetry cover the material risks;
- Unknowns and low-confidence inferences remain visible.

Do not approve while an applicable ownership, authorization, transaction, or critical-flow gate fails.

## Pair with code-review

Use code-review for a changed diff, not as a substitute for architecture verification.

Before invoking it:

1. resolve the recorded fixed point;
2. confirm the three-dot diff is non-empty;
3. identify the originating spec or state that none exists;
4. identify repository standards;
5. allow code-review to report Standards and Spec as separate axes.

If issue-tracker setup, the fixed point, or the spec precondition cannot be satisfied, do not claim that the complete code-review flow ran. Report the missing precondition and keep architecture verification independent.

After code-review, add a separate Architecture section. Do not merge or rerank the three axes into one score.

## Security

Verify authentication, authorization, tenant/owner/region/assignment scope, field and export access, CSRF/CORS where applicable, rate limits, upload policy, secret handling, audit, session revocation, step-up for sensitive actions, and two-person approval only where risk justifies it.

Treat specialized threat modeling, privacy review, compliance assessment, dependency scanning, and penetration testing as complementary work, not implied completion.

## Observability and recovery

Require:

- structured logs with request, trace, actor, tenant, capability, operation, and outcome identifiers;
- redaction of credentials, tokens, payment data, and personal fields;
- latency, error, saturation, queue-age, retry, and domain-outcome metrics;
- cross-module and provider tracing;
- separate liveness, readiness, dependency, and worker health;
- alerts based on user impact and recovery backlog;
- authorized inspection, replay, correction, reconciliation, and manual rerun paths.

## Performance

Bound every potentially unbounded read or export. Select only required fields, prevent N+1 and per-row remote calls, inspect measured query plans, index actual filter/sort patterns, define cache ownership and freshness, set external-call timeouts, and load-test critical commands and queues with realistic tenant skew.

## Final report

Report:

- architecture gate results with evidence;
- code-review Standards findings, if used;
- code-review Spec findings, if used;
- security and operational gaps;
- blocking failures versus accepted trade-offs;
- recommended next authorized action.
