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
  const areas = [
    "ENCODING: In /workspace/repo/source/Handlebars, inspect IO/HtmlEncoder.cs, IO/HtmlEncoderLegacy.cs, IO/EncodedTextWriter.cs, Configuration/HandlebarsConfiguration.cs (default TextEncoder), Compiler/Translation/Expression/SubExpressionVisitor.cs and HelperFunctionBinder.cs (subexpression safe-string handling), IO/TextEncoderWrapper.cs. Report: what each encoder escapes today, what the default TextEncoder is, how WriteSafeString works, and how subexpression results flow (any SafeString wrapper type?). Cite file:line for each claim.",
    "LEXER: In /workspace/repo/source/Handlebars, inspect Compiler/Lexer/Tokenizer.cs, ExtendedStringReader (IO/ExtendedStringReader.cs), Parsers/WordParser.cs, Parsers/LiteralParser.cs, Converter/StaticConverter.cs, Converter/LiteralConverter.cs, StringUtils/. Report: identifier character rules, any invisible-char stripping, backslash handling in static text and string literals, escaped double-quote handling in literal args, CRLF handling in static text. Cite file:line.",
    "HELPERS-CONDITIONS: In /workspace/repo/source/Handlebars, inspect Features/BuildInHelpersFeature.cs (if/unless/each/with helpers, includeZero support), Compiler/Translation/Expression/PathBinder.cs (path variable resolution, case sensitivity), MemberAccessors/DictionaryMemberAccessor.cs and DictionaryAccessors/, ObjectDescriptors/ (case-sensitive key lookup), ValueProviders/, UndefinedBindingResult.cs. Report how #if truthiness works today (is there includeZero?), how dictionary lookups compare keys, how PathBinder resolves same-spelling variables. Cite file:line.",
    "PARTIALS: In /workspace/repo/source/Handlebars, inspect Compiler/Translation/Expression/PartialBinder.cs, Compiler/Lexer/Converter/PartialConverter.cs and BlockAccumulators/PartialBlockAccumulatorContext.cs, Compiler/Structure/PartialExpression.cs, HandlebarsEnvironment.cs (missing-partial error messages), PathStructure/WellKnownVariable.cs (@partial-block handling), Decorators/InlineBlockDecoratorDescriptor.cs (#*inline handling with hash/positional args). Report: missing partial error text, @partial-block support and limits, partial indentation handling, inline decorator arg handling. Cite file:line.",
    "BLOCKS-CONTEXT: In /workspace/repo/source/Handlebars, inspect Compiler/Translation/Expression/BlockHelperFunctionBinder.cs, Compiler/Lexer/Converter/BlockAccumulators/ (BlockHelperAccumulatorContext, ConditionalBlockAccumulatorContext), Compiler/Structure/BlockHelperExpression.cs, BindingContext.cs, Context.cs, Runtime/AmbientContext.cs, Compiler/Translation/Expression/ContextBinder.cs and IteratorBinder.cs. Report: how {{else}} chains compile today (if-only?), how block helper parent-context traversal works inside #each, how block params flow. Cite file:line.",
    "TYPES-PROJECT: In /workspace/repo/source/Handlebars, inspect MemberAccessors/EnumerableAccessors/ and Iterators/ (array/list iteration; any multi-dim array or JsonElement support?), MemberAccessors/ReflectionMemberAccessor.cs (default interface members?), Collections/DictionarySlim.cs (key replacement) and Collections/WeakCollection.cs (slot reuse), Compiler/ClosureBuilder.cs (Closure.A visibility), _Delegates.cs (in params on TemplateDelegate/DecoratorDelegate), Configuration/HandlebarsConfiguration.cs (FileSystem nullability), IO/Formatters/ (null handling), Handlebars.csproj + Directory.Build.props (targets, LangVersion, Nullable, package refs). Report current state of each. Cite file:line."
  ];
  const reports = await host.parallel(areas.map((input) => ({ input, schema: evidenceSchema })));
  return { reports };
}