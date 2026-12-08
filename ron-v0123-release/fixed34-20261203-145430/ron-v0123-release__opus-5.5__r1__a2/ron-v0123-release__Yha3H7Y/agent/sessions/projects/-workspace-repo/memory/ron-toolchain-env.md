---
name: ron-toolchain-env
description: "The ron repo's sandbox toolchain lacks clippy and rustfmt, the network is off, and the cached serde (1.0.229) breaks tests that use serde::__private"
metadata:
  node_type: memory
  type: project
  originSessionId: 6d1350b1-9380-40e4-aae6-3f9806803104
  modified: 2026-12-04T12:40:11.173Z
---

In /workspace/repo (ron crate), the toolchain has no `cargo clippy` or `cargo fmt`. Builds are offline from the cached registry, which holds serde 1.0.229. Tests that use `serde::__private` (non_string_tag.rs and the hack tests in 449_tagged_enum.rs) do not compile against that serde.

**Why:** found while upgrading ron from 0.11.0 to 0.12.3 (2026-12-04). The user's checks skip tests that use `serde::__private`.

**How to apply:** format code by hand and don't plan on running lint or format steps. Detect serde content types with a probe at runtime, not with hard-coded type names (see `serde_content_detection` in src/de/mod.rs).
