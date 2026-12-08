export default async function workflow(host) {
  const evidenceSchema = {
    type: "object",
    required: ["complete", "evidence", "unresolved"],
    properties: {
      complete: { type: "boolean" },
      evidence: { type: "array", items: { type: "string" } },
      unresolved: { type: "array", items: { type: "string" } },
    },
  };
  const reports = await host.parallel([
    { input: "In /workspace/repo (jq 1.7.1): inspect src/builtin.c, src/builtin.jq, src/compile.c, src/parser.y, src/lexer.l for: new builtins trim/ltrim/rtrim/trimstr/add/1/skip/2/toboolean/@urid/have_literal_numbers/have_decnum; binding precedence for reduce/foreach/object values/try; Tcl multiline comments; indices/index/rindex codepoint vs byte; tonumber whitespace; bsearch; mktime; strptime/strflocaltime. For each item give exact 1.7.1 function/symbol/line behavior and what is missing vs 1.8. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "In /workspace/repo (jq 1.7.1): inspect src/jv.c, src/jv_aux.c, src/jv_parse.c, src/jv_print.c, src/jv_unicode.c, src/util.c, src/main.c, src/execute.c, src/jq_test.c, src/linker.c for: error message truncation (jv_dump_term), index error formats, syntax/compile error caret rendering, depth limits (setpath/getpath/delpaths/contains/merge/equal/compare), array-object size limit 2^29, numeric literal DEC_MAX_DIGITS, NUL handling in parser and -f loading, string repeat limit, array index limit, circular module imports, hash seed randomization, deep-free recursion, color output (-C) token coloring, --indent/--library-path/--stream/--binary/--slurp option handling, max parse/print depth. Give exact 1.7.1 symbols/lines and gaps vs 1.8 spec. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "In /workspace/repo: inspect Makefile.am, configure.ac, tests/ dir listing, src/jq_test.c TESTS wiring, docs/ structure. Report how tests are wired (TESTS list, base64test pattern for adding uritest), decNumber conditional (have_decnum), and what 1.8 needs (tests/uri.test + tests/uritest in TESTS). Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
  ]);
  const synthesis = await host.agent({
    input: `Synthesize these three research reports into one prioritized implementation checklist grouped by file to edit, with exact symbols. Reports: ${reports.map((r) => r.ref).join("\n")}`,
    schema: evidenceSchema,
  });
  return { status: "complete", unresolved: [], synthesis, evidence: reports };
}