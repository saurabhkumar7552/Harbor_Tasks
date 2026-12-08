---
name: expressionshortcuts-closure-scope
description: Handlebars.Net compiler pitfall - ExpressionShortcuts Call(() => ...) lambdas silently break when captured variables come from different C# scopes
metadata:
  type: project
---

In Handlebars.Net (`/workspace/repo/source/Handlebars/Compiler/Translation/Expression/*Binder.cs`), expressions are built with the ExpressionShortcuts package: `Call(() => Method(a, b))` where `a`/`b` are `ExpressionContainer<T>` locals.

If the captured locals are declared in *different* C# scopes (e.g. one in the method body, another inside an `if` block), the C# compiler nests the display classes and the library no longer substitutes the containers: struct arguments arrive as `default` and `object` arguments arrive as the container object itself. No compile error, wrong behaviour at render time (NullReferenceException on `options.Frame`, conditions always true).

**Why:** cost several debugging rounds while porting 2.1.6 -> 2.4.3 (December 2026).

**How to apply:** declare every variable captured by one `Call`/`New` lambda in the same scope, or build the node with `Expression.Call(methodInfo, ...)` directly (as `BoolishConverter` does for `includeZero`).
