export default async function workflow(host) {
  const schema = { type: "object", required: ["complete","evidence","unresolved"], properties: { complete: {type:"boolean"}, evidence: {type:"array", items:{type:"string"}}, unresolved: {type:"array", items:{type:"string"}} } };
  const groups = [
    "src/ast/ddl.rs lines 4-939 of ast-and-api-changes.rs vs /workspace/repo/src/ast/ddl.rs",
    "src/ast/dml.rs plus helpers lines 940-1387 vs /workspace/repo/src/ast/dml.rs and helpers",
    "src/ast/mod.rs lines 1388-4116 vs /workspace/repo/src/ast/mod.rs",
    "src/ast/query.rs lines 4116-4802 vs /workspace/repo/src/ast/query.rs",
    "src/ast/table_constraints.rs value.rs lines 4802-4989 vs repo",
    "src/dialect mod.rs clickhouse hive mssql mysql spark teradata lines 4989-7151 vs repo dialect files",
    "src/keywords.rs src/tokenizer.rs src/parser/mod.rs tokenizer parser changes inferred from spec and new-syntax-examples.md vs repo"
  ];
  const reports = await host.parallel(groups.map((g,i)=>({ input: `You are analyzing sqlparser-rs 0.61.0 -> 0.62.0 upgrade. Task group ${i}: ${g}. Open /workspace/spec/ast-and-api-changes.rs at the stated line range AND the corresponding repo file(s) under /workspace/repo/src. List: (1) every new/changed type, variant, field, function signature in spec range with exact definition, (2) whether it already exists in repo file, (3) exact Display/to_string convention needed if inferable. Return complete/evidence/unresolved with evidence strings citing file:line and symbol. Be thorough; read full bodies.`, schema, label: `analyze-${i}` })));
  const synthesis = await host.agent({ input: `Synthesize these analysis reports into one ordered implementation checklist grouped by repo file. Reports: ${reports.map(r=>r.ref).join("\n")}`, schema, label: "synthesis" });
  return { reports, synthesis };
}