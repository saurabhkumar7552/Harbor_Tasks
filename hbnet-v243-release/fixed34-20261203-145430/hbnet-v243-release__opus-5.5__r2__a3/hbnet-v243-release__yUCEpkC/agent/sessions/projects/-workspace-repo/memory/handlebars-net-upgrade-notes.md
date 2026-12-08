---
name: handlebars-net-upgrade-notes
description: Non-obvious pitfalls and decisions from upgrading Handlebars.Net 2.1.6 -> 2.4.3 in /workspace/repo
metadata:
  node_type: memory
  type: project
  originSessionId: 3872518c-6b38-4250-8437-ff274f86a57c
  modified: 2026-12-04T07:37:01.719Z
---

Upgrade of Handlebars.Net 2.1.6 to 2.4.3 (spec in /workspace/spec, hidden tests replace source/Handlebars.Test). Done 2026-12-04, uncommitted at the time.

- ExpressionShortcuts quirk: `Call(() => A(x, B(y)))` with nested static calls on `Arg<object>` containers evaluated `B(y)` wrongly (includeZero=false acted as true). Build such calls with `Expression.Call` directly.
- Partial indentation follows Handlebars.js: every standalone `{{> x}}` (including `{{> @partial-block}}`) indents all output lines; this changed expectations of `IssueTests.TestNestedPartials` and `WhitespaceTests.StandalonePartials`. Uncertain whether upstream 2.4.3 did the same.
- `../` resolution skips frames whose Value is the same object (Handlebars.js depth semantics) — fixes #539.

**Why:** these were judgement calls / traps not visible from the code.
**How to apply:** if hidden tests disagree on partial indentation of `@partial-block`, revisit PartialBinder.InvokePartialWithFallback(indent).
