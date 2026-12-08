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
  const scopes = [
    "ENCODERS: inspect source/Handlebars/IO/HtmlEncoder.cs, HtmlEncoderLegacy.cs, EncodedTextWriter.cs, Configuration/HandlebarsConfiguration.cs (TextEncoder default), IO/PolledStringWriter.cs. Report exact current behavior: which chars each encoder escapes, default TextEncoder, WriteSafeString/double-encoding handling, SafeString mechanism if any.",
    "HELPERS-TRUTHINESS: inspect source/Handlebars/Compiler/Lexer/Converter/BlockAccumulators/ConditionalBlockAccumulatorContext.cs, source/Handlebars/Compiler/Translation/Expression/BoolishConverter.cs, HandlebarsUtils truthiness (HandlebarsUtils.cs), HelperFunctionBinder/BlockHelperFunctionBinder. Report how {{#if}}/{else if}/{{else}} chains are parsed today, whether else-with-helper-args chains for generic block helpers, and truthiness rules incl includeZero handling.",
    "PARTIALS: inspect source/Handlebars/Compiler/Translation/Expression/PartialBinder.cs, BlockAccumulators/PartialBlockAccumulatorContext.cs, PartialConverter.cs, Decorators/InlineBlockDecoratorDescriptor.cs, BindingContext.cs (PartialBlockTemplate/CreateChildContext), HandlebarsEnvironment partial resolution. Report missing-partial error text, @partial-block support limits (inside #if, as block partial), inline partial hash args support, partial indentation handling, partial argument/partial-block fallback mechanics.",
    "PATHS-MEMBERS: inspect source/Handlebars/Compiler/Translation/Expression/PathBinder.cs, PathStructure/PathInfo.cs + ChainSegment.cs + PathResolver.cs, MemberAccessors/* (ReflectionMemberAccessor, DictionaryMemberAccessor, DictionaryAccessors/*, EnumerableAccessors/*), ObjectDescriptors/*. Report case-sensitivity behavior, parent-context traversal (../) in each, default interface member resolution, multi-dim array and JsonElement support (likely absent).",
    "LEXER-ITERATORS-FORMATTERS: inspect Compiler/Lexer/Tokenizer.cs, Parsers/WordParser.cs, Converter/StaticConverter.cs + WhitespaceRemover.cs + LiteralParser.cs, Iterators/*.cs, IO/Formatters/*. Report static text handling (CRLF, backslashes, escaped quotes), identifier rules (unicode first char, invisible chars), each-iteration mechanics and boxed-int cache (Runtime/BoxedValues.cs), formatter null-behavior (ArgumentNullException vs NullReferenceException).",
    "DELEGATES-COLLECTIONS-CLOSURE: inspect source/Handlebars/Compiler/HandlebarsCompiler.cs (TemplateDelegate), Translation/Expression/DecoratorDefinition.cs (DecoratorDelegate), _Delegates.cs, Collections/WeakCollection.cs + DictionarySlim.cs, Compiler/ClosureBuilder.cs (Closure.A field). Report exact delegate signatures incl in-modifiers, WeakCollection.Add reuse behavior, Closure.A accessibility, DictionarySlim growth behavior."
  ];
  const reports = await host.parallel(scopes.map((input) => ({ input: input + " Open every implementation body you cite before submitting. Return complete/evidence/unresolved. Keep each evidence string compact with file path and key facts.", schema: evidenceSchema })));
  const all = reports.map((r, i) => ({ scope: scopes[i].slice(0, 24), ref: r ? r.ref : null, error_kind: r ? r.error_kind : "null-result", data: r ? r.data : null, text: r ? r.text : null, notes: r ? r.notes : null }));
  return { status: "complete", unresolved: [], synthesis: null, evidence: all, spilledResults: [], notes: [] };
}