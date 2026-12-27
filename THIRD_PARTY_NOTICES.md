# Third-Party Notices

This project includes material derived from third-party open source software,
listed below with its license.

---

## addyosmani/agent-skills

- Source: https://github.com/addyosmani/agent-skills
- License: MIT
- Copyright: Copyright (c) 2025 Addy Osmani
- Upstream files used:
  - `skills/planning-and-task-breakdown/SKILL.md` → `skills/plan/SKILL.md`
  - `skills/planning-and-task-breakdown/references/shared/definition-of-done.md` → `skills/plan/references/shared/definition-of-done.md`
  - `skills/incremental-implementation/SKILL.md` and `skills/test-driven-development/SKILL.md` → `skills/build/SKILL.md`
  - `skills/incremental-implementation/references/shared/definition-of-done.md` → `skills/build/references/shared/definition-of-done.md`
  - `skills/test-driven-development/references/shared/testing-patterns.md` → `skills/build/references/shared/testing-patterns.md`

Modifications: renamed the plan skill to `plan` and the implementation skill to
`build`, removed external tracker support, added requirements for human
clarification of uncertainties (including test-command discovery and failure),
per-task output directories, and Definition of Done references. The build skill
merges incremental implementation and test-driven development around
end-to-end tests (integration and unit tests deprioritized), prohibits automatic
commits, and uses the shared stack-agnostic Definition of Done also used by the
plan skill. The testing-patterns reference was reoriented to end-to-end testing
and made language/framework-agnostic.

### License text

MIT License

Copyright (c) 2025 Addy Osmani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
