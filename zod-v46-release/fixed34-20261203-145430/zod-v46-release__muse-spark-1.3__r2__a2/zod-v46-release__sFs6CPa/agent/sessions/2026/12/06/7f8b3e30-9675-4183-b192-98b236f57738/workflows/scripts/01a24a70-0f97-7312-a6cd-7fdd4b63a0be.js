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
    { input: "Slice A: In /workspace/repo/packages/zod/src/v4 (classic/external.ts, classic/schemas.ts, classic/parse.ts, core/parse.ts, core/api.ts, core/compile.ts, core/util.ts, src/compile.ts, core/json-schema*.ts): locate implementation+test owners for: (1) z.validate/.validate/.validateAsync plumbing incl compiled schemas and abort-vs-continuable semantics, (2) z.withParser contract vs z.compile, (3) util.cached helper, (4) lazy safeParse error building, (5) z.url URL.canParse, (6) process/processSchema rename + no module-level process/Buffer/global/__dirname/__filename bindings. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Slice B: In /workspace/repo/packages/zod/src/v4 (core/checks.ts, core/api.ts, core/schemas.ts, core/compile.ts, classic/checks.ts, classic/schemas.ts, classic/external.ts, mini siblings): locate owners for properties/z.properties/instanceof().properties() check incl check:'properties' def, when field, iterable check, symbol keys, snapshot, async, nullish invalid_type at root, transformed-output-discard, compile fallback, template-literal interplay. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Slice C: In /workspace/repo/packages/zod/src/v4 (core/regexes.ts, core/api.ts, core/checks.ts, classic/schemas.ts, classic/iso.ts, mini, locales): locate owners for string formats: iban (regexes.iban), currencyCode/currency_code, emoji pattern, email pattern, base64/base64url runtime+JSON Schema patterns. Quote current patterns and check wiring. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Slice D: In /workspace/repo/packages/zod/src/v4 (core/to-json-schema.ts, json-schema-generator.ts, from-json-schema.ts, classic/from-json-schema, toZod): locate owners for: toJSONSchema bounds/multipleOf/allOf, record numeric-key emission, fromJSONSchema guards (uniqueItems/contains/minContains/maxContains/minProperties/maxProperties/propertyNames, io input/output defaults), toZod enum targets. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Slice E: In /workspace/repo/packages/zod/src/v4 (classic/schemas.ts, core/schemas.ts, core/api.ts, core/checks.ts): locate owners for: Classic metadata lazy accessors (format/minLength/maxLength/minValue/maxValue/isInt/minDate/maxDate/description/_def prototype semantics), numeric enum .options reverse mappings, checks-array factory option + def prototype inheritance, pick/omit/partial/required unknown-key throw + non-enumerable handling, array/set/map early upper-bound check + overwrite interaction, default/prefault once-per-parse + undefined-prefault key preservation + discriminated-union defaulted tags + recursive factory. Open every body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
  ]);
  const synthesis = await host.agent({ input: "Synthesize only this compact evidence into an implementation-owner map grouped by slice A-E with file paths + symbols + current behavior quotes. Refs: " + reports.map((r) => r.ref).join("\n"), schema: evidenceSchema });
  return { status: "complete", unresolved: [], synthesis, evidence: reports };
}