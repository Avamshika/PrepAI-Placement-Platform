# Assessment content and scoring foundation

This is a Phase 1 foundation only. It does not provide production authentication, secure backend scoring, a student assessment, actual diagnostic results, or mastery measurement.

## Scope and layout

- `main/assessment/taxonomy.json` defines the released taxonomy slice: `apt.quant.percentages`, with percentage change and reverse percentage topics. Taxonomy dimensions allow later stage, branch and role metadata without inventing empty content banks.
- `main/assessment/question.schema.json` is the versioned public question-content contract. Public content may contain prompts and learning references, never answer keys.
- `main/assessment/evidence-policy.json` names the future evidence states but intentionally has no thresholds. No evidence state can be calculated in this phase.
- `catalog.cjs`, `scoring.cjs` and `evidence-policy.cjs` are Node/CommonJS modules outside the `main/` browser site. They are not wired to the student application and do not create a secure service by themselves.
- `test-fixtures/synthetic-percentages.cjs` contains four explicitly synthetic, unreviewed, unpublished test questions and their test-only answer keys. These are not content for students or a production bank.

## Question lifecycle and eligibility

Question lifecycle values are `DRAFT`, `IN_REVIEW`, `VALIDATED`, `PUBLISHED`, `RETIRED` and `INVALIDATED`. A question is eligible for diagnostic delivery only after structural/reference validation, content and answer review, approved reviewer metadata and date, verified source/license metadata, published status, and a matching private answer-key/validator version. `isDiagnosticEligible` also requires a trusted server-side verifier that checks an approval attestation bound to the SHA-256 digest of the exact question version. Metadata fields alone do not establish that a reviewer, source or license is genuine. The current fixtures deliberately fail eligibility.

If an item is ambiguous, incorrect, duplicated, outdated, or has a mismatched key/version, it must be invalidated or retired in the authoritative content store. Its historical attempt record should be retained with an invalidation marker; it must be excluded from current evidence and rescoring unless a separately reviewed correction policy is approved. This foundation does not implement that store or workflow.

## Scoring responsibilities

`scoring.cjs` is a deterministic scoring primitive for future trusted server code. It supports exact option-ID comparison and decimal-string numeric comparison. Numeric input accepts a bounded plain decimal string, trims surrounding whitespace, and rejects exponent notation, separators, non-finite values, malformed decimals and JavaScript numeric values. Decimal equivalence is exact after scale normalization (`0.30` equals `0.3`); there is no tolerance and no partial credit.

The future backend must authenticate the user, check session ownership and pinned item versions, load private answer keys, validate submissions, score, and persist idempotently. It must ignore any client-provided correctness or score. This phase only provides the isolated scoring primitive; it is not authoritative when run in a browser or by an untrusted caller.

## Promoting reviewed content

New question versions need stable IDs, topic references, variant-family metadata, explanation and resource references, source/license evidence, validated answer/validator versions, and independent review. Record real reviewer identity/date only when that review occurs. Keep answer keys in a server-only store. Run content, schema, scoring, security and variant-exposure checks before publication. Do not set `PUBLISHED` merely to make an item available.

## Current limitations

- No production question is included; the pilot still requires newly authored and reviewed content.
- Synthetic answers are test-only and must never be used for student results.
- No session management, persistence, attempt history, timing, evidence aggregation, recommendations, authentication integration, or secure backend exists here.
- Mastery/evidence thresholds are intentionally undefined; this phase creates no mastery labels.
- The current ZEVANTA application and its localStorage behavior are unchanged.

## Tests

When a supported Node.js runtime is available, run:

```sh
node --test assessment-engine/tests/*.test.cjs main/app/tests/*.test.js
```
