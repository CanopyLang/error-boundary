# canopy/error-boundary — TODO

## Status: Production Ready (v1.0.0)

Error boundary system with graceful degradation, recovery strategies, RemoteData, error reporting.

---

## Features to Add

- [ ] Error aggregation — group similar errors to avoid report spam
- [ ] Error fingerprinting — deduplicate identical errors
- [ ] Integration with external error reporting services (Sentry-style)
- [ ] Error boundary nesting — child boundaries escalate to parent
- [ ] `Error.Boundary.withTimeout` — Error boundary with timeout for slow operations
- [ ] Source map integration for stack trace deobfuscation
- [ ] User feedback collection on error (optional "report a problem" form)

---

## Test Improvements

- [ ] Good coverage (5 test files + Main runner) — maintain for new additions
