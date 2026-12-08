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
    { input: "In /workspace/repo/minijinja/src: inspect value model (value/mod.rs, value/argtypes.rs, value/serialize.rs, value/object.rs, value/ops.rs, macros.rs, functions.rs). For each: how Value is built from serde vs From, how function args (FunctionArgs/ArgType/Rest/Kwargs) work, how ValueKind/ValueRepr look, how sequences/maps render, how iteration (try_iter) and invalid values work, how Object::call/call_method signatures look, how State looks (vm/state.rs). Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "value-model" },
    { input: "In /workspace/repo/minijinja/src: inspect environment.rs, loader.rs, template.rs, syntax.rs, compiler/lexer.rs, compiler/parser.rs, compiler/ast.rs, compiler/codegen.rs, vm/mod.rs, filters.rs, tests.rs, defaults.rs, error.rs, debug.rs, format_utils.rs, output.rs. For each: loader storage + set_loader signature, trim/lstrip/keep settings location, custom_syntax gating, AutoEscape def + State::auto_escape, format_filter location, Template render APIs (render_and_return_state/render_to_write/eval_to_state), Filter/Test aliases, intern, Template::undeclared_variables, division/modulo/round/upper/lower/title/sequence/min/max/int/float/format/wordwrap/indent/zip/items/list/sort/in-operator code locations, unary minus parsing, tuple handling, private underscore handling, chained number lookup, whitespace unicode handling. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "engine-behavior" },
    { input: "In /workspace/repo/minijinja: inspect Cargo.toml features+deps, src/lib.rs exports, tests/*.rs expectations that contradict 3.0 notes (serde usage, deserialization, loader/custom_syntax/key_interning features, format_filter import path, trim/lstrip settings on Environment, AutoEscape::Custom usage, Template old APIs, Value::from_serialize/ViaDeserialize/intern usage). Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema, label: "cargo-tests" },
  ]);
  const synthesis = await host.agent({ input: "Synthesize these research reports into an implementation plan: " + reports.map(r => r.ref).join("\n"), schema: evidenceSchema, label: "synthesis" });
  return { reports, synthesis };
}