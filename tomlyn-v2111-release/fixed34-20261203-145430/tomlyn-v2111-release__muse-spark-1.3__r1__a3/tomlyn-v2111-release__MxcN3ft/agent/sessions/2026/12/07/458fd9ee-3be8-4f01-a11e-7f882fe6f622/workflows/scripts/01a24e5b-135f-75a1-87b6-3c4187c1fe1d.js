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
    { input: "Map the serializer core in /workspace/repo/src/Tomlyn: list files owning TomlSerializerOptions, TomlSerializer, TomlTypeInfo, serialization of tables/arrays/strings/dictionaries/collections, metadata store (TomlMetadataStore/TomlPropertyMetadata), and TomlFormatHelper/Helpers. Open each implementation body you cite. Return complete/evidence/unresolved with concrete paths and key symbols.", schema: evidenceSchema },
    { input: "Map the source generator in /workspace/repo/src/Tomlyn.SourceGeneration: list files owning TomlSerializable handling, TomlSourceGenerationOptionsAttribute, converter resolution, generated type-info/collection code, GeneratedCode/ExcludeFromCoverage emission, and context base-class/options handling. Open each body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Map the parser/lexer in /workspace/repo/src/Tomlyn: integer parsing (Int64 overflow), multi-line basic string escaping (CRLF), newline handling, and existing tests layout in /workspace/repo/src/Tomlyn.Tests. Open each body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
  ]);
  const synthesis = await host.agent({
    input: `Synthesize these three mapping reports into one implementation plan for the Tomlyn 2.6.0->2.11.1 upgrade. Reports: ${reports.map((r) => r.ref).join("\n")}. Organize by: new options/attributes, serializer writer changes, metadata/trivia changes, parser fixes, source-gen changes. Return complete/evidence/unresolved.`,
    schema: evidenceSchema,
  });
  return { status: "complete", reports, synthesis };
}