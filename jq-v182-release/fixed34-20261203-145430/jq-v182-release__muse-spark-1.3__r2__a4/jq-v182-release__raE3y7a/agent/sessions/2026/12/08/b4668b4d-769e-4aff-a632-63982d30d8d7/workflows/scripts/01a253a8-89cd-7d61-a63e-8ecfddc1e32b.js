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
    { input: "In /workspace/repo/src, inspect error-message formatting: read src/util.c (jv_dump / error truncation, 'Cannot index', quoting-issues suffix), src/jv_print.c, src/builtin.c error strings ('cannot be negated', 'cannot be added', 'not valid base64', 'cannot be searched'), src/jv.c setpath/getpath/delpaths/contains/merge/equality/comparison depth handling. For each, report exact function names, file:line, and current behavior (truncation length, message text). Return complete/evidence/unresolved.", schema: evidenceSchema, label: "errors-depths" },
    { input: "In /workspace/repo/src, inspect parser/lexer/compiler: read src/parser.y (binding precedence, reduce/foreach source grammar, object value rules, try/if rules, object key rules), src/lexer.l + src/lexer.c, src/compile.c + src/bytecode.c (param/definition limits, error reporting with line/column/caret), src/linker.c + src/main.c -f handling (module import, circular detection, NUL handling). Report exact grammar rules and functions with file:line. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "parser-compile" },
    { input: "In /workspace/repo/src, inspect builtins: read src/builtin.jq (trim/ltrim/rtrim/trimstr/add/skip/toboolean/from_entries definitions present or not), src/builtin.c (indices/index/rindex, tonumber, bsearch, limit, ltrimstr/rtrimstr/startswith/endswith, _strindices, strftime/strflocaltime/mktime/strptime, unique, @uri/@base64, repeat *, array index, toboolean, have_* builtins, modulo, f_env). Report which exist and exact C function names + file:line. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "builtins" },
    { input: "In /workspace/repo/src, inspect jv core: read src/jv.c + src/jv.h (string append/copy, hash seed, object merge, equality/comparison, setpath/getpath/delpaths, array/object size limits, deep free), src/jv_parse.c (NUL handling, DEC digit limits, NaN payload, depth 256 vs 10000, tokenadd/tokenbuf), src/jv_unicode.c + src/jv_print.c (printing depth limit). Report exact functions + file:line + current limits. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "jv-core" },
    { input: "In /workspace/repo/src, inspect CLI: read src/main.c fully (option parsing --indent/--compact/--library-path/--slurp/--stream/--binary/--args/args2obj, -f loading, ~/.jq, color output JQ_COLORS/NO_COLOR, die(), raw input multibyte, syntax-error-at-end, short options order) and src/jq_test.c + tests/shtest color expectations. Report exact functions + file:line + current behavior. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "cli" },
    { input: "In /workspace/repo, inspect build: read Makefile.am (TESTS list, source file lists, oniguruma/decNumber wiring), configure.ac (oniguruma/decnum/maintainer-mode options), src/builtin.h, tests/*.test file list, tests/shtest. Report exact TESTS lines, source lists, and whether uri.test/uritest exist. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "build" },
  ]);
  const synthesis = await host.agent({ input: "Synthesize these 6 compact research reports into one implementation plan for porting jq 1.7.1 to 1.8.2 per /workspace/spec/RELEASE-NOTES.md. Reports: " + reports.map(r => r.ref).join("\n"), schema: evidenceSchema, label: "synthesis" });
  return { reports, synthesis };
}