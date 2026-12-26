---
name: software-testing
description: Design, write, review, and run software tests. Use for test planning, bug fixes, behavior changes, refactors, and test failure diagnosis.
---

# Software testing

1. **Discover the repo's workflow.** Start with nearby tests and the
   project's documented test commands. Check runner configuration or CI
   when the right command or test scope isn't clear. Follow local conventions.
2. **Test observable behavior.** Choose the smallest test that exercises
   the risk. Prefer sociable unit tests with fast, deterministic collaborators.
   Use an integration test when the risk is at a boundary.
   Before changing a callable's inputs, return values, or exceptions, inspect
   its callers, tests, and test doubles. Update affected uses in the same change.
3. **Prove bug fixes with regression tests.** When practical, verify the
   test fails for the expected reason before the fix and passes after it.
4. **Keep feedback fast enough that developers run tests often.** Run focused
   tests while editing, then the relevant broader checks before handoff when
   practical. Prefer quiet output for routine runs when failure diagnostics
   remain available. Report what ran, what passed or failed, and what remains
   unverified.

## Read only when needed

- Unsure what to test, where to test it, or what to mock?
  Read [Test design](references/test-design.md).
- Diagnosing a failure, choosing broader checks, or dealing with slow or
  flaky tests? Read [Test execution](references/test-execution.md).
