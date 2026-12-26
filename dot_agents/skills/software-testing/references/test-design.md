# Test design

- Name the failure the test should catch. Assert the result, state change, error, or interaction that callers actually depend on. Avoid assertions about call order or private helpers unless they are part of the contract.
- Let the behavior define the unit. A function, class, or small group of collaborators can be a unit; don't force one test file per class.
- Use real collaborators when they're fast and deterministic. Use doubles to control time, randomness, remote services, or hard-to-trigger failures. Don't mock the boundary whose behavior the test is meant to verify.
- Choose integration tests for risks such as serialization, persistence, or component wiring. Use end-to-end tests when confidence depends on exercising a complete user flow.
- Add cases for meaningful boundaries and failure modes, not just to raise coverage. Keep test setup small enough that the scenario is easy to read.
