export default async function workflow(host) {
  const evidenceSchema = {
    type: "object",
    required: ["complete", "evidence", "unresolved"],
    properties: {
      complete: { type: "boolean" },
      evidence: { type: "array", items: { type: "string" } },
      unresolved: { type: "array", items: { type: "string" } }
    }
  };
  const reports = await host.parallel([
    { input: "In /workspace/repo, locate code responsible for reporting a schema change reached via several properties of the same request/response body or parameter (dedup/fanout). Open diff/schema_diff_graph.go, diff/modified_subschemas.go, diff/schema_ref_map.go, diff/circular_fanout_test.go, checker/checker.go, checker/subschema_walk.go, checker/media_type_walker.go and related formatters (formatters/, report/). Describe current behavior: how shared-schema changes are expanded per property, and where dedup text like 'shared schema' or 'where else' would need to go. Return complete/evidence/unresolved with file:line citations for every claim.", label: "shared-schema-dedup" },
    { input: "In /workspace/repo, locate nullable-wrapper handling for request headers: diff/nullable_wrapping_diff.go, checker/nullable_wrapping.go, checker/check_request_header* and checker/media_type*. Open each body. Describe which header checks restate a nullable change and where suppression would go. Return complete/evidence/unresolved with file:line citations.", label: "nullable-header" },
    { input: "In /workspace/repo, locate string format widening logic: checker/type_format.go, checker/list_of_types_core.go, diff/type_diff.go, diff/schema_diff.go (format comparison). Open bodies and describe how date/time to date-time is treated. Return complete/evidence/unresolved with file:line citations.", label: "format-widening" },
    { input: "In /workspace/repo, locate ordering/determinism issues: findings differing only by media type (checker sorting, formatters/changes_by_group.go, checker/checker.go), list-of-types ordering (diff/list_of_types_diff.go, checker/list_of_types_core.go), flatten allOf chains through a cycle (flatten/allof/*). Open bodies, describe map iteration or unsorted output. Return complete/evidence/unresolved with file:line citations.", label: "determinism" },
    { input: "In /workspace/repo, locate changelog/diff/breaking output paths: internal/changelog.go, internal/diff.go, formatters/format_text.go, format_singleline.go, format_json.go, format_yaml.go, format_markup.go (markdown). Open bodies and describe how schema findings are rendered (operation, path, messages). Return complete/evidence/unresolved with file:line citations.", label: "output-paths" }
  ]);
  const synthesis = await host.agent({ input: "Synthesize these 5 compact evidence reports into a prioritized implementation plan for reproducing the hotfix. Reports: " + reports.map(r => r.ref).join("\n"), schema: evidenceSchema, label: "synthesis" });
  return { status: "complete", reports, synthesis };
}