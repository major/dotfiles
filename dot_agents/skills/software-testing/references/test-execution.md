# Test execution

- Run the smallest relevant set during edits. Widen to the affected suite, then to the repo's normal pre-commit or CI checks when practical.
- Read the repository's check target before invoking its wrapper. If the wrapper is unavailable, run the declared commands directly in the documented order.
- On failure, reproduce it in a focused run and check that it failed for the reason you expected. Keep expected-failure output brief; expand diagnostics if the reason is unclear or unexpected. If the failure may predate the change, verify that on an unchanged baseline when practical; otherwise say it's unknown.
- Treat intermittent failures as signals. Investigate shared state, test order, timing, randomness, and external dependencies. A passing rerun does not establish that the original failure is fixed.
- Judge speed by whether developers run tests often enough to trace a failure to a small set of recent changes. If developers defer or skip runs because of the wait, the suite is too slow for that feedback loop. There is no universal time limit.
- If a suite is too slow for its role, measure it and identify the biggest bottlenecks before changing the tests. Keep a fast local subset and run valuable slower checks at their designated CI stage; don't drop coverage just to make a run faster. If a check is deferred to CI, report it as unverified locally.
- Report commands, outcomes, and gaps. Distinguish a product failure from a test blocked by missing dependencies, configuration, or services.
