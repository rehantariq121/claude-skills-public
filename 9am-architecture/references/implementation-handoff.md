# Implementation Handoff

Read this reference when converting approved architecture into a spec, tickets, vertical slices, migration work, or an implementation request.

## Readiness gate

Do not invoke implement until all applicable items are explicit:

- bounded scope and acceptance criteria;
- capability, data, contract, permission, and operational owners;
- allowed transitions and invariants;
- transaction boundary, concurrency, and idempotency;
- events, jobs, integrations, retries, and recovery;
- compatibility and migration behavior;
- security, observability, test, rollout, and rollback expectations;
- resolved decisions or separate investigation work for Unknowns.

## Implementation packet

Provide:

| Field | Required content |
|---|---|
| Objective | Observable business outcome |
| Scope | Included and excluded behavior |
| Architecture | Capability/module owner and allowed dependencies |
| Contracts | API/event/job DTOs, errors, versions, idempotency |
| Data | Schema ownership, constraints, migration, reconciliation |
| Authority | Authentication, permission, tenant/owner scope, audit |
| Flow | Success plus highest-risk failure |
| Tests | Unit, application, integration, contract, end-to-end, architecture as applicable |
| Operations | Logs, metrics, traces, alerts, retry/replay, rollback |
| Acceptance | Concrete pass/fail evidence |

## Pair with implement

Invoke implement only when the user has authorized code changes and supplied or accepted the implementation packet.

Before implementation:

1. confirm the working tree and repository instructions;
2. record the baseline commit or fixed point for later review;
3. identify pre-agreed seams and the smallest vertical slice;
4. preserve unrelated user changes;
5. confirm whether the repository workflow permits commits.

During implementation:

- drive behavior with tests where practical;
- run focused tests and typechecking regularly;
- keep domain policy out of controllers and UI;
- implement one owner for mutable truth;
- avoid speculative abstractions and premature service extraction;
- update contracts and architecture evidence when implementation reveals a contradiction.

If implement is present but its dedicated tdd companion is unavailable, use the repository's focused-test and full-suite workflow at the agreed seams. State that the dedicated TDD flow did not run.

After implementation:

- run the full relevant test suite once;
- record migrations, compatibility, rollout, and rollback evidence;
- use code-review against the recorded fixed point;
- re-run applicable architecture gates.

Do not silently continue coding when implementation disproves an ownership, authority, transaction, or compatibility decision. Return to the relevant architecture phase and record the change.
