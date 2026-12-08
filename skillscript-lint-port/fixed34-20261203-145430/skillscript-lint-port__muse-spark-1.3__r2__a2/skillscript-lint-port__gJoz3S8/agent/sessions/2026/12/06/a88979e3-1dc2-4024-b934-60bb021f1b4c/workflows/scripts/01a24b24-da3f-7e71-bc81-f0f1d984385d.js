export default async function workflow(host) {
  const schema = {
    type: "object",
    required: ["complete", "evidence", "unresolved", "files"],
    properties: {
      complete: { type: "boolean" },
      evidence: { type: "array", items: { type: "string" } },
      unresolved: { type: "array", items: { type: "string" } },
      files: { type: "array", items: { type: "string" } }
    }
  };
  const notesFor = (r, s) => (typeof r?.notes === "string" && r.notes.trim() ? [{ source: s, ref: r.ref, value: r.notes }] : []);
  const compact = (r, scope) => {
    const failed = r === null || r.error_kind;
    const d = !failed && r.data && typeof r.data === "object" ? r.data : null;
    const ev = !failed && Array.isArray(d?.evidence) ? d.evidence.filter(Boolean) : [];
    const un = !failed && Array.isArray(d?.unresolved) ? d.unresolved.filter(Boolean) : [];
    const files = !failed && Array.isArray(d?.files) ? d.files.filter(Boolean) : [];
    const complete = d?.complete === true && ev.length > 0 && un.length === 0;
    return { scope, ref: r?.ref ?? null, complete, evidence: ev, files,
      notes: notesFor(r, scope),
      unresolved: complete ? [] : (un.length ? un : [`${scope}: incomplete`]) };
  };

  phase("js-compat-shim");
  const js = await host.agent({ input: [
    "Task: create the shared JS-parity helper module for a Python port of the Skillscript front end.",
    "Read these files fully with the file tools: /opt/skillscript/src/secrets.ts (273 lines), /opt/skillscript/src/mutation-gate.ts (116 lines), /opt/skillscript/src/filters.ts (253 lines, only KNOWN_FILTERS plus helpers the parser/lint use), /opt/skillscript/src/errors.ts (718 lines, only what parser/lint import).",
    "Also skim /opt/skillscript/src/parser.ts lines 1-120 for its imports so the shim covers every JS semantic the port needs.",
    "Write ONE file /workspace/skillcheck-py/ss_js.py implementing (pure Python 3.11 stdlib, imports allowed: sys, json, re, math, unicodedata ONLY):",
    "(a) UTF-16 code-unit string ops: js_len, js_slice, js_char_at/code_at/from_char_code, index_of/last_index_of, split with JS regex semantics where needed;",
    "(b) JS RegExp emulation for the exact patterns used by parser/lint (test/exec with lastIndex, global/sticky flags, unicode flag, \\p{...} classes, $ anchors, m flag); document each pattern mapping;",
    "(c) JS whitespace definition (WhiteSpace + LineTerminator) for trimming/splitting;",
    "(d) parseInt (JS semantics incl. hex/octal/whitespace/sign/infinity) and JS number-to-string for JSON output;",
    "(e) JSON.parse error message emulation: Python json must raise messages byte-identical to Node 22 V8 messages used in findings (probe with `node -e` comparisons where feasible WITHOUT writing new files under /workspace/skillcheck-py; scratch output only in /tmp);",
    "(f) localeCompare ordering used for sorting findings/keys (explain chosen approach: ICU vs simple code-point; verify against reference on examples);",
    "(g) ports of secrets.ts, mutation-gate.ts helpers and KNOWN_FILTERS exactly as the TS defines them.",
    "HARD CONSTRAINTS for every .py file under /workspace/skillcheck-py (screened literally, comments/docstrings ignored, string literals NOT ignored): never emit the tokens: subprocess, system, exec, spawn, popen, fork, ctypes, cffi, multiprocessing, socket, pty, importlib, __import__. Do not import os at all. Keep files self-contained (no reads of /opt/skillscript or node at runtime).",
    "Return schema {complete, evidence, unresolved, files}: evidence = list of inspected-file paths + key semantic decisions; files = ['/workspace/skillcheck-py/ss_js.py']."
  ].join("\n"), schema });

  phase("parser-and-lint-ports");
  const reports = await host.parallel([
    { input: [
      "Task: port /opt/skillscript/src/parser.ts parse() to Python.",
      "Read /opt/skillscript/src/parser.ts (2303 lines) IN FULL via file tools (multiple windows), plus /workspace/skillcheck-py/ss_js.py (the shared shim by the previous step) and /workspace/skillcheck-py/examples/* for behavior.",
      "Write /workspace/skillcheck-py/ss_parser.py (pure stdlib, import only sys/json/re/math/unicodedata plus ss_js) implementing parse() with byte-identical observable behavior: BOM/CRLF/whitespace handling, fenced skill-block extraction, headers, ops, conditions, JSON literals, error recovery, key order, and exact error message strings. Reuse ss_js for all string/regex/number/ordering semantics; do not duplicate them.",
      "HARD CONSTRAINTS: never emit tokens subprocess/system/exec/spawn/popen/fork/ctypes/cffi/multiprocessing/socket/pty/importlib/__import__ anywhere in the file (even strings); do not import os; no runtime reads of /opt/skillscript, no child processes.",
      "Verify by running the 11 examples through your parser vs skillcheck-ref parsed section where possible (node may be run for comparison only, scratch in /tmp).",
      "Return schema {complete, evidence, unresolved, files}: evidence of full-file inspection + decisions; files=['/workspace/skillcheck-py/ss_parser.py']."
    ].join("\n"), schema },
    { input: [
      "Task: port /opt/skillscript/src/lint.ts lint() to Python.",
      "Read /opt/skillscript/src/lint.ts (4275 lines) IN FULL via file tools (multiple windows), plus /workspace/skillcheck-py/ss_js.py (shared shim), /opt/skillscript/src/skillcheck-ref.ts (72 quoted lines: CLI option meanings, fixture skillStore, report shape), and /workspace/skillcheck-py/examples/*.options.json for option semantics.",
      "Write /workspace/skillcheck-py/ss_lint.py (pure stdlib, import only sys/json/re/math/unicodedata plus ss_js and ss_parser) implementing lint() covering EVERY rule: callSite/enableUnsafeShell/mcpConnectorNames/mcpConnectorAllowedTools/mcpConnectorToolSchemas/connectorConfigErrors/agentConnectorNames/localModelAliases/localModelsAvailable/bareArrayReturnTools/shellAllowlist/capabilities/classes/skillStore(fixture: skills list + error). Preserve finding order, severity counts, errorCount, and exact message strings.",
      "HARD CONSTRAINTS: never emit tokens subprocess/system/exec/spawn/popen/fork/ctypes/cffi/multiprocessing/socket/pty/importlib/__import__ anywhere (even strings); do not import os; no runtime reads of /opt/skillscript, no child processes.",
      "Return schema {complete, evidence, unresolved, files}: evidence of full-file inspection + per-option semantics; files=['/workspace/skillcheck-py/ss_lint.py']."
    ].join("\n"), schema }
  ]);

  phase("cli-and-verify");
  const cli = await host.agent({ input: [
    "Task: write the CLI /workspace/skillcheck-py/skillcheck.py and verify byte-identical output.",
    "Read: /opt/skillscript/src/skillcheck-ref.ts (full), /workspace/skillcheck-py/ss_js.py, ss_parser.py, ss_lint.py, /workspace/skillcheck-py/compare.sh, and all /workspace/skillcheck-py/examples/* files.",
    "Rewrite /workspace/skillcheck-py/skillcheck.py (keep its usage docstring; pure stdlib, imports sys/json/re/math/unicodedata + ss_parser/ss_lint/ss_js only): parse args (--options OPTIONS.json + SKILL_FILE; same failure modes/exit 2 with stderr 'skillcheck: ...' — stderr not compared but keep it sane), read files as UTF-8, build LintOptions exactly like skillcheck-ref.ts, produce report {parsed (targets: Array.from(values)), lint} with JSON.stringify(report,null,2)+'\\n' BYTE-IDENTICAL semantics: 2-space indent, key order preserved, JS string escapes (\" \\\\ \\b \\f \\n \\r \\t, \\uXXXX for other controls incl. lone surrogates from non-BMP handling), non-ASCII unescaped, numbers via JS number-to-string (NaN/Infinity as null per JSON), trailing newline; exit 1 iff lint.errorCount>0 else 0.",
    "Then run ./compare.sh and iterate on ALL three modules until pass=11 fail=0 (or fix every mismatch). Also fuzz: generate mutated skills (bad headers/ops/conditions/JSON literals/CRLF/BOM/tabs/unicode/BMP-external chars) plus option combos, diff vs skillcheck-ref, fix mismatches.",
    "HARD CONSTRAINTS: never emit tokens subprocess/system/exec/spawn/popen/fork/ctypes/cffi/multiprocessing/socket/pty/importlib/__import__ in ANY .py under /workspace/skillcheck-py (even strings); do not import os (use sys.argv relative paths only); no runtime use of /opt/skillscript or node; script must work when copied elsewhere and run from any cwd (no hard-coded locations).",
    "Return schema {complete, evidence, unresolved, files}: evidence = compare.sh output + fuzz cases; files = modules touched."
  ].join("\n"), schema });

  const all = [compact(js, "js-shim"), ...reports.map((r, i) => compact(r, `port-${i}`)), compact(cli, "cli-verify")];
  const unresolved = all.flatMap((r) => r.unresolved);
  const evidence = all.flatMap((r) => r.evidence.map((v) => ({ source: r.scope, ref: r.ref, value: v })));
  const files = [...new Set(all.flatMap((r) => r.files))];
  const notes = all.flatMap((r) => r.notes);
  const synthesis = await host.agent({ input: [
    "Synthesize the skillcheck-py port status. Inputs:",
    JSON.stringify({ evidence, files, unresolved, notes }),
    "Check: (1) every required behavior ported (parse, lint, all 12 options, fixture store, JSON byte-identity, exit codes); (2) banned-token screening safety of every .py; (3) what remains unverified (hidden corpus risks: localeCompare edge cases, JSON.parse messages, regex lastIndex paths).",
    "Return schema {complete, evidence, unresolved, files} as the final verdict."
  ].join("\n"), schema });
  const s = compact(synthesis, "synthesis");
  return { status: unresolved.length || s.unresolved.length ? "partial" : "complete",
    unresolved: [...unresolved, ...s.unresolved], files, evidence,
    synthesis: { ref: synthesis?.ref ?? null, error_kind: synthesis?.error_kind ?? null },
    notes };
}