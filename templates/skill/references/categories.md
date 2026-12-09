# Convention Categories (C01-C20)

Cover ALL categories. If a category has no evidence, record it under "Not found / not applicable". Never skip silently.

| ID | Category | What to extract |
|----|----------|-----------------|
| C01 | Structure | directory layout, file placement, module boundaries, layering, public vs internal exports |
| C02 | Naming | files, folders, functions, classes, variables, constants, DB tables/columns, routes, env vars, test names; case style |
| C03 | Imports | order, grouping, aliasing, absolute vs relative, barrel files |
| C04 | Function signatures and argument passing | positional vs options object, parameter order, defaults, optional handling, types/annotations, return types, sync vs async, mutation of arguments |
| C05 | Initialization and config | how clients/services/connections/configs are created and injected, singleton vs per-call, env/config access, startup order, dependency injection |
| C06 | Validation | layer where it happens, library/helper, schema style, error raised, sanitization, null/undefined handling, coercion |
| C07 | DB queries | ORM vs builder vs raw SQL, parameterization, selected columns, aliasing, transactions/sessions, connection lifecycle, pagination/ordering/filtering, soft-delete and timestamps, locking, bulk ops, N+1 avoidance, repository layering, migration style/naming, indexes |
| C08 | Error handling | error types, thrown vs caught, wrapping, retry, message format, response shape, status codes |
| C09 | Logging and observability | logger, levels, message format, context fields, metrics, tracing, no-PII rules |
| C10 | API contracts | request/response envelope, DTO/serializer style, naming case, pagination format, versioning, auth/permission checks and where they sit |
| C11 | Async and concurrency | async style, await rules, promises vs callbacks, parallelism, queues/jobs, timeouts, cancellation |
| C12 | Types and data modeling | type/interface/schema style, enums, nullability, shared types location |
| C13 | Constants and config values | magic numbers, feature flags, where constants live |
| C14 | Comments and docs | docstring style, comment norms, README/doc conventions |
| C15 | Testing | framework, file placement, naming, structure, fixtures, mocks/stubs, DB handling in tests, coverage expectations |
| C16 | Dependencies | approved libraries per purpose, banned or replaced libraries, wrappers that MUST be used instead of raw libraries |
| C17 | Security | secrets handling, authz checks, escaping, safe query patterns |
| C18 | Performance | caching, batching, indexing, lazy loading |
| C19 | Reuse registry | existing helpers/utils/constants/types developers MUST reuse, with locations and purpose |
| C20 | Git and release | commit message style, branch naming, changelog/PR conventions visible in `git log` or docs |

## Rule entry format (use for every rule)

```
#### C07-03 <short rule title>
- Rule: <one imperative sentence>
- Status: Established | Mixed | Legacy
- Frequency: N of M (e.g., 41 of 44)
- Evidence: path:line, path:line, path:line (minimum 2)
- Canonical example: <5-10 line snippet copied from the code, with path:line>
- Anti-pattern: <what NOT to do, and where it still exists if Legacy>
- Confidence: High | Medium | Low
```
