# Testing Patterns Reference (Stack-Agnostic, E2E-First)

Patterns for writing **end-to-end tests** that illustrate the universal
principles in the `build` skill. The syntax differs by language and framework;
the principles do not. In any stack, follow the repository's own framework,
conventions, and confirmed commands.

**Default priority:** end-to-end tests first. Integration and unit tests are
deprioritized and only added with an agreed reason.

## Table of Contents

- [What Makes a Test End-to-End](#what-makes-a-test-end-to-end)
- [Discovering the E2E Command](#discovering-the-e2e-command)
- [Test Structure (Arrange-Act-Assert)](#test-structure-arrange-act-assert)
- [Test Naming Conventions](#test-naming-conventions)
- [Assertions by Intent](#assertions-by-intent)
- [Waiting and Asynchrony](#waiting-and-asynchrony)
- [Test Data, Isolation, and Cleanup](#test-data-isolation-and-cleanup)
- [Mocks and Test Doubles](#mocks-and-test-doubles)
- [Proving Bug Fixes](#proving-bug-fixes)
- [When Integration or Unit Tests Are Justified](#when-integration-or-unit-tests-are-justified)
- [Stack-Specific E2E Examples](#stack-specific-e2e-examples)
- [Test Anti-Patterns](#test-anti-patterns)

## What Makes a Test End-to-End

An end-to-end test:

1. Starts at the **outermost public entry point** a user or caller uses (browser
   UI, HTTP endpoint, CLI binary, packaged public API, running app).
2. Exercises the **real code path** and real boundaries (real routing, real
   persistence, real serialization, real process startup) unless an external
   service is impossible to run locally.
3. Asserts on an **observable outcome** — what the user sees, what the API
   returns, what persisted state changed, what the process exits with.
4. Does **not** reach into private functions or assert on internal call
   sequences.

If you find yourself importing an internal module and calling one function
directly, ask whether the same behavior can be verified through the outer
public seam. If yes, write the E2E test instead.

## Discovering the E2E Command

Never assume a language default. Look for evidence in the repository:

| Evidence | What it tells you |
|---|---|
| `package.json` scripts, Playwright/Cypress config | JS/TS test runners and E2E entry points |
| `pyproject.toml`, `tox.ini`, `pytest.ini`, `Makefile` | Python test commands and markers/directories |
| `go.mod`, `*_test.go`, `e2e/` directories | Go test invocation and build tags |
| `Cargo.toml`, `tests/` | Rust test targets and feature flags |
| `pom.xml`, `build.gradle`, `./mvnw`, `./gradlew` | Java/Kotlin test tasks and wrappers |
| `Gemfile`, `.rspec`, Rake tasks | Ruby test commands |
| `composer.json`, `phpunit.xml` | PHP test commands |
| `AGENTS.md`, README, CONTRIBUTING, CI workflows | Documented commands and required setup |

Prefer checked-in wrappers and repo scripts over globally installed tools. Then:

1. Identify how to run **one focused E2E test**.
2. Identify how to run the **full E2E/regression suite**.
3. Run a known test to prove the command works before writing new tests.
4. If the command is missing, fails, needs unavailable setup, or runs the wrong
   suite, **stop before editing any file and clarify with the human** with the
   evidence and options. Do not silently substitute a generic command and do not
   proceed with manual checks, unit tests, build, or lint as a fallback.

## Test Structure (Arrange-Act-Assert)

Applies in every language and framework.

```text
test "describes expected user-visible behavior":
    // Arrange: create isolated data, start/prepare the app
    setup -> unique user/account/task fixture

    // Act: perform the action through the public entry point
    user -> clicks/cli call/http request/public API call

    // Assert: verify the observable outcome
    outcome -> visible state, response, persisted record, exit code
```

Keep setup, action, and assertion visually distinct. If a test has several
actions, it is probably testing several behaviors — split it.

## Test Naming Conventions

Use the pattern: **[public entry point] [expected behavior] [condition]**.

```text
Task UI > create task
  creates a task with pending status by default
  shows a validation error when the title is empty
  trims whitespace from the title

POST /tasks
  returns 201 and persists the task
  returns 422 when the title is missing

CLI `tasks add`
  exits 0 and prints the new task id
  exits 1 with a clear error when the file is not writable
```

Avoid vague names such as `works`, `handles errors`, `test 3`, or names that
describe internals (`calls query with ORDER BY`).

## Assertions by Intent

Assert on **state and outcomes**, not on how the code produced them. Syntax
varies (e.g., `expect` in JS, `assert` in Python, `if ... t.Fatalf` in Go,
`assert` macros in Rust/Java), but the intent is universal.

| Intent | Assert on | Avoid |
|---|---|---|
| Equality | Exact value, response body, visible text | Truthiness only |
| Collections | Membership, count, ordering when meaningful | Whole-object snapshots |
| Persistence | Reload/re-read through public entry point and verify state | Checking private cache fields |
| Errors | Public status code, error code/message, exit status | Internal exception type only |
| Async result | Eventually observable condition with bounded wait | Fixed sleep |
| Side effects | Downstream observable effect (email fake outbox, file written, row updated) | Internal method call counts |

Prefer specific assertions over broad ones: `expect(status).toBe(422)` and
`expect(body.error.code).toBe('VALIDATION_ERROR')` catch more regressions than
`expect(response).toBeDefined()`.

Avoid whole-output snapshots unless the snapshot is small and reviewed. Assert
specific observable values instead.

## Waiting and Asynchrony

E2E tests fail more often from timing than from logic. Never use arbitrary
sleeps.

- **Wait for a condition** with a bounded timeout: element visible, URL changed,
  response received, row present, process exited, log line appeared.
- **Poll, don't sleep.** Use the framework's retrying assertion/await helper, or
  a short-interval poll with a deadline.
- **Always await async operations** and fail on unhandled errors; swallowed
  errors cause false passes.
- **Bound timeouts** so a real failure surfaces with a useful message instead of
  hanging forever.
- **Avoid asserting on transient states** that may be skipped entirely.

Pseudo-example:

```text
// Good: wait until the observable state is true
await_until(timeout=10s, condition=task_visible("Buy groceries"))
assert row_in_database("tasks", title="Buy groceries")

// Bad: hope the operation finishes in 500ms
sleep(500ms)
assert task_visible("Buy groceries")
```

## Test Data, Isolation, and Cleanup

- **Isolate each test.** Create unique users, records, temp directories, ports,
  or databases so tests never depend on execution order or share mutable state.
- **Seed through supported paths** (public API, CLI, fixtures, migrations) when
  practical, and reset state before or after each test.
- **Use ephemeral resources** — temporary databases/schemas, temp directories,
  random ports, in-memory or local fake services — and clean them up even on
  failure.
- **Never depend on production or shared staging data.** Never commit real
  credentials.
- **Control time and randomness** when behavior depends on them (inject a clock,
  freeze time, or use tolerant assertions for timestamps).
- **Make tests repeatable:** running the same test twice in a row must pass both
  times.

## Mocks and Test Doubles

Use the simplest double that gets the job done, preferring real code.

```
Preference order (most to least preferred):
1. Real implementation     — highest confidence, catches real bugs
2. Fake                    — in-memory/local version of an external dependency
3. Stub                    — canned responses, no behavior
4. Mock (interaction)      — verifies calls; use sparingly
```

**Mock only at external boundaries** that are slow, non-deterministic, costly,
or unsafe to run locally:

| Mock or fake these | Do not mock these |
|---|---|
| Third-party payment/email/SMS APIs | Your own modules and business logic |
| External identity providers (use a local fake) | Your routing, validation, serialization |
| Clock/randomness when behavior depends on it | Database/persistence in an E2E test |
| Hardware/device unavailable in CI | Internal utility functions |
| Slow remote services with no local stand-in | Data transformations and pure functions |

Over-mocking produces tests that pass while production breaks. For crash,
rollback, or process-termination behavior, exercise the real boundary — an
injected exception is not process termination, and a mocked transaction is not a
database rollback.

## Proving Bug Fixes

Start by writing an E2E test that reproduces the reported bug.

```text
Bug report arrives
       │
       ▼
Write an E2E test through the public entry point
       │
       ▼
Run it -> FAILS for the right reason (bug confirmed)
       │
       ▼
Implement the fix
       │
       ▼
Run it -> PASSES (fix proven)
       │
       ▼
Run the regression suite for existing behavior
```

Do not patch first and add a test afterward; a test written after the fix may
only confirm the implementation.

For complex bugs, a subagent can write the reproduction test without knowing the
intended fix. The main agent verifies it fails, then implements and verifies the
fix.

## When Integration or Unit Tests Are Justified

E2E tests are the default. Integration and unit tests are deprioritized, not
banned. Add one only when it is genuinely the right tool **and** the human has
agreed. Good reasons:

- The behavior cannot be exercised end-to-end locally (hardware, external
  system) and an integration seam is the outermost runnable entry point.
- Pure combinatorial or algorithmic logic (parsers, pricing rules, date math)
  has many edge cases that would be prohibitively slow or flaky to drive
  through the UI.
- A safety-critical boundary needs exhaustive edge coverage.

Bad reasons:

- "Unit tests are faster."
- "The repo already has lots of unit tests."
- "The framework makes it easy."
- "I couldn't figure out the E2E setup." → Clarify the E2E command/setup with
  the human instead of downgrading the test.

When a non-E2E test is agreed, still test behavior through public boundaries,
avoid internal mocks, and do not remove or replace the E2E coverage for the same
user-visible behavior.

## Stack-Specific E2E Examples

The examples below illustrate the same principles in different ecosystems.
Follow the repository's actual framework and conventions; these are not
prescriptive.

### TypeScript / Playwright (browser UI)

```typescript
import { test, expect } from '@playwright/test';

test('user can create and complete a task', async ({ page }) => {
  // Arrange: isolated user/session provided by test fixture
  await page.goto('/');
  await signIn(page, uniqueTestUser());

  // Act: create a task through the UI
  await page.getByRole('button', { name: /new task/i }).click();
  await page.getByRole('textbox', { name: /title/i }).fill('Buy groceries');
  await page.getByRole('button', { name: /create/i }).click();

  // Assert: observable outcome
  const task = page.getByRole('listitem').filter({ hasText: /buy groceries/i });
  await expect(task).toBeVisible();
  await task.getByRole('checkbox', { name: /complete/i }).check();
  await expect(task).toContainText(/completed/i);
});
```

### Python / pytest (HTTP API or CLI)

```python
import subprocess

def test_cli_add_reports_created_task(tmp_path):
    # Arrange: isolated data directory
    env = {"TASKS_DB": str(tmp_path / "tasks.db")}

    # Act: invoke the real executable through its public interface
    result = subprocess.run(
        ["tasks", "add", "Buy groceries"],
        env=env,
        capture_output=True,
        text=True,
    )

    # Assert: observable outcome
    assert result.returncode == 0
    assert "Buy groceries" in result.stdout
    assert "Buy groceries" in subprocess.run(
        ["tasks", "list"], env=env, capture_output=True, text=True
    ).stdout
```

### Go / `testing` (HTTP service)

```go
func TestCreateTaskPersistsAndLists(t *testing.T) {
    // Arrange: start the real service against an isolated test database
    srv := startTestServer(t) // t.Cleanup shuts it down
    client := srv.Client()

    // Act: call the public HTTP endpoint
    resp, err := client.Post(srv.URL+"/tasks", "application/json",
        strings.NewReader(`{"title":"Buy groceries"}`))
    if err != nil { t.Fatalf("post task: %v", err) }
    defer resp.Body.Close()

    // Assert: public response and observable state
    if resp.StatusCode != http.StatusCreated {
        t.Fatalf("status = %d, want 201", resp.StatusCode)
    }
    listResp, err := client.Get(srv.URL + "/tasks")
    if err != nil { t.Fatalf("list tasks: %v", err) }
    defer listResp.Body.Close()
    body, _ := io.ReadAll(listResp.Body)
    if !strings.Contains(string(body), "Buy groceries") {
        t.Fatalf("list body = %s, want created task", body)
    }
}
```

### Generic shell / CLI

```sh
# Arrange: isolated workspace and fixture
WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

# Act: run the built command
output="$("$BIN" init --dir "$WORKDIR" 2>&1)"
status=$?

# Assert: exit status and observable output/state
[ "$status" -eq 0 ] || { echo "expected exit 0, got $status: $output"; exit 1; }
grep -q "initialized" <<<"$output"
test -f "$WORKDIR/config.json"
```

## Test Anti-Patterns

| Anti-Pattern | Problem | Better Approach |
|---|---|---|
| Starting at an internal module | Passes while the real user path is broken | Start at the outermost public entry point |
| Testing implementation details | Breaks on refactor even when behavior is unchanged | Test observable outcomes and state |
| Fixed sleeps | Flaky under load, slow on fast machines | Wait for an observable condition with a timeout |
| Shared mutable state / order dependence | Tests pass alone but fail together | Isolate data and setup per test |
| Mocking your own modules | Hidden integration bugs | Use real code; mock only external boundaries |
| Snapshot abuse | Unreviewable diffs; breaks on unrelated changes | Assert specific values |
| One giant test with many assertions | Hard to diagnose which behavior broke | One behavior per test |
| Skipping tests to get green | Hides real bugs | Fix or delete the test, never leave it skipped |
| Asserting on method calls | Brittle and low-confidence | Assert on state and outcomes |
| Downgrading to unit tests to avoid setup | Loses end-to-end proof | Clarify the E2E command/setup with the human |
| Assuming `npm test` / `pytest` / `go test` | Wrong suite or missing setup | Discover and prove the repo's command; ask if it fails |
| Running the same command twice unchanged | Wasted time, no new information | Re-run only after code changes |
