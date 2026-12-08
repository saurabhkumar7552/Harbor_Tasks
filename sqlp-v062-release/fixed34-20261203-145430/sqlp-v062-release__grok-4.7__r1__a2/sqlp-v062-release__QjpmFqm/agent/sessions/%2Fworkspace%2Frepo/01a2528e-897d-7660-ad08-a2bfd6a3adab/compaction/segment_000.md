# HISTORICAL -- DO NOT EDIT
# Record of compaction segment 000 (detail=verbose) from this same task.
# Use read_file or grep to look up details, but do not modify.

## Segment metadata
- Index: 000
- Turn count: 240
- Timestamp: 2026-12-07T22:16:03Z

## Turn statistics

- Turns: 240 (Assistant=52, Function=186, Human=1, System=1)
- Tools used: read_file (113), grep (53), search_replace (17), list_dir (2), run_terminal_command (1)
- Unique target files (25): /workspace/repo/src, /workspace/repo/src/ast, /workspace/repo/src/ast/dcl.rs, /workspace/repo/src/ast/ddl.rs, /workspace/repo/src/ast/dml.rs, ... and 20 more
- Tool errors: 0
- Verbose-render size estimate: 687,579 B
- Last assistant response excerpt: "The spec’s new AST nodes are clear; I’ll add those types and then update constructors so the crate still type-checks."


## Summary (curated by compaction step)

Summary:
1. Primary Request and Intent: Implement sqlparser-rs 0.61.0 → 0.62.0 AST shape changes in /workspace/repo so the crate compiles after AST changes. Spec of every added/changed public type is /workspace/spec/ast-and-api-changes.rs (full definitions, field names, variant names, field order, doc comments). Extra rules in /workspace/spec/INTERFACE-NOTES.md. SQL examples: /workspace/spec/new-syntax-examples.md. Changelog: /workspace/spec/RELEASE-NOTES.md and README-0.62.0.md.

Constraints:
- Do NOT edit src/dialect/, src/keywords.rs, src/tokenizer.rs, src/test_utils.rs, or derive/.
- MAY edit src/ast/**, src/parser/**, and src/lib.rs only as needed so the crate compiles.
- Parser compile fixes ONLY: do not implement new SQL syntax yet. New fields set to false/None/vec![]; existing SQL must keep parsing. Optimizer hint stays one hint in a Vec. SETOF, new statements, etc. exist as types but are not parsed yet.
- Implement Display that round-trips postgres collation and ALTER FUNCTION/AGGREGATE sections of new-syntax-examples.md (upper-case keywords, single spaces). Also Display for other new/changed nodes so old SQL still prints and later tests can compare.
- Parens&lt;T&gt;: `pub fn with_empty_span(content: T)` using AttachedToken::empty() for both tokens; `impl&lt;T&gt; Deref for Parens&lt;T&gt; { type Target = T }` to content. Display for Parens&lt;T: Display&gt; as `(content)`. Values formats content itself.
- Visit::visit_select: Select has `#[cfg_attr(feature = "visitor", visit(with = "visit_select"))]`. Add pre_visit_select / post_visit_select on both Visitor and VisitorMut in src/ast/visitor.rs, same style as visit_query (default Continue).
- Export new types from src/ast/mod.rs pub use lists (ddl, dml, query) so they are sqlparser::ast::*.
- Apache license header only on new files (prefer adding types to existing files). rustfmt at the end (`cargo fmt --all`).
- Run `cargo check --offline --all-features` and `cargo check --offline --tests --all-features` until both succeed. Existing tests must still compile. Do not run the full test suite. Fix compile errors introduced. Do not change behavior beyond new types existing and old SQL still parsing.
- Spec wins over the user's “known field/variant changes” summary.
- INTERFACE-NOTES (evaluation harness, not this task's code edits but relevant): tests/ will be replaced with 0.62 tests; test_utils is NOT replaced. New tests expect `all_dialects()` to include `TeradataDialect {}` after OracleDialect, and `table_alias(explicit, name)` to build `TableAlias { explicit, name, columns: vec![], at: None }`. SparkSqlDialect is NOT in all_dialects. User explicitly forbids editing test_utils.rs, but crate won't compile if TableAlias gains `at` without that one-line helper update. Evaluation notes also describe TeradataDialect identifier rules and new Dialect capability method defaults (false except supports_dollar_as_money_prefix true); GenericDialect true for several new methods. Those dialect changes are NOT in this task's allowed edit set.

Known AST changes the user listed (verify vs spec; spec wins):

ddl.rs:
- AlterTableOperation::AlterSortKey { columns: Vec&lt;Expr&gt; } after DropClusteringKey, before SuspendRecluster. Display `ALTER SORTKEY(...)` no space before paren (examples: ALTER TABLE users ALTER SORTKEY(created_at)).
- CreateTable: snapshot: bool after iceberg; with_storage_lifecycle_policy: Option&lt;StorageLifecyclePolicy&gt; after with_row_access_policy; diststyle, distkey, sortkey, backup at the end.
- DistStyle { Auto, Even, Key, All }. StorageLifecyclePolicy { policy: ObjectName, on: Vec&lt;Ident&gt; }. No `with` bool on the policy — examples include both `WITH STORAGE LIFECYCLE POLICY` and bare `STORAGE LIFECYCLE POLICY`. Display choice pending: print `WITH STORAGE LIFECYCLE POLICY {policy} ON (cols)` because field name includes WITH.
- CreateFunction.return_type: Option&lt;DataType&gt; → Option&lt;FunctionReturnType&gt;. FunctionReturnType { DataType(DataType), SetOf(DataType) }. Display `RETURNS SETOF &lt;ty&gt;` vs `RETURNS &lt;ty&gt;`. Parser should wrap existing type as FunctionReturnType::DataType.
- CreateView copy_grants: bool before `to` (after temporary). Display `COPY GRANTS` like CreateTable (after view name, before columns/AS per examples).
- New types with docs/derives from spec and Display round-trip: CreateCollation, CreateCollationDefinition, AlterCollation, AlterCollationOperation, AlterFunction, AlterFunctionKind, AlterFunctionOperation, AlterFunctionAction.
- HiveIOFormat::Using { format: Ident }. CreateTable display branch: `USING {format}` (not STORED AS).
- ArgMode::Variadic display VARIADIC.
- FunctionSetValue::Default before Values. Display DEFAULT. Current display uses `SET name = values`. Spec has no TO vs `=` flag; examples include both `SET work_mem TO DEFAULT` and `SET work_mem = DEFAULT`. Keep `=` for compatibility with existing CREATE FUNCTION display.
- FunctionDefinitionSetParam.name: Ident → ObjectName. Update Display and constructors.
- CopyLegacyOption::Credentials(String) at end. Display `CREDENTIALS '{s}'`.

dml.rs:
- Insert: optimizer_hint: Option → optimizer_hints: Vec; table_alias: Option&lt;Ident&gt; → Option&lt;TableAliasWithoutColumns&gt;; columns: Vec&lt;Ident&gt; → Vec&lt;ObjectName&gt;; output: Option&lt;OutputClause&gt; after returning; multi_table_insert_type, multi_table_into_clauses, multi_table_when_clauses, multi_table_else_clause at end. Display multi-table INSERT, OUTPUT before VALUES/WHERE, table alias explicit AS vs bare, qualified columns.
- Delete: optimizer_hints; output after returning (order_by and limit already exist).
- Update: optimizer_hints; output after returning; order_by: Vec&lt;OrderByExpr&gt; before limit.
- Merge: optimizer_hints instead of optimizer_hint (output already exists).
- New: MultiTableInsertWhenClause, MultiTableInsertIntoClause, MultiTableInsertValues, MultiTableInsertValue { Expr(Expr), Default }, MultiTableInsertType { All, First }. Display VALUES (expr, DEFAULT, NULL) — NULL is Expr null.
- OutputClause already exists. Display OUTPUT items [INTO ...] before VALUES/WHERE as MSSQL examples.

query.rs:
- Select optimizer_hints: Vec; visit attribute; Display all hints.
- SelectItem::ExprWithAliases { expr, aliases }. Display `expr AS (a, b)`.
- WildcardAdditionalOptions.opt_alias: Option&lt;Ident&gt; at end. Spec has NO explicit-AS flag. Examples include both `t.* AS all_cols` and `t.* all_cols`. User preference: print ` AS {alias}` always when Some (canonical form). If tests want bare form, fix later. Add to Default impl.
- ExcludeSelectItem Single/Multiple: Ident → ObjectName. Display same style; qualified names with dots.
- TableFactor::Function with_ordinality: bool after args before alias. Display WITH ORDINALITY before alias. Spec also shows with_ordinality on TableFactor::Table — already present in current code. Parser: set Function with_ordinality false unless already parsed.
- TableAlias.at: Option&lt;Ident&gt; after columns. Display ` AT {ident}` when present.
- TableVersion::Changes { changes, at, end: Option }. Display `CHANGES(...) AT(...)` using expr Display (function calls), optional END.
- JoinOperator::ArrayJoin, LeftArrayJoin, InnerArrayJoin (no payload). Display `ARRAY JOIN`, `LEFT ARRAY JOIN`, `INNER ARRAY JOIN`.
- Values.rows: Vec&lt;Vec&lt;Expr&gt;&gt; → Vec&lt;Parens&lt;Vec&lt;Expr&gt;&gt;&gt;. Display still `(a, b)` per row (deref content). parse_values may use Parens::with_empty_span OR capture real LParen/RParen AttachedTokens (see current-work note: user wanted capture via expect_token).

ast/mod.rs:
- Parens&lt;T&gt; + with_empty_span + Deref + Display. Spanned for Parens&lt;T: Spanned&gt; unions opening_token, content, closing_token.
- JsonPathElem::ColonBracket { key: Expr }. Display colon-bracket path like `:[key]` (look at existing JsonPath Display: Dot starts with `:`, Bracket is `[key]`). Always print `:[{key}]`.
- LambdaFunction.params: OneOrManyWithParens&lt;Ident&gt; → OneOrManyWithParens&lt;LambdaFunctionParameter&gt;. LambdaFunctionParameter { name: Ident, data_type: Option&lt;DataType&gt; }. Display `name` or `name type`.
- CommentObject add (alpha as spec): Collation, Domain, Function, Index, MaterializedView, Procedure, Sequence, Type, View. Update Display match.
- ThrowStatement { error_number, message, state: Option&lt;Box&lt;Expr&gt;&gt; }. Display `THROW` or `THROW a, b, c`.
- WaitForType { Delay, Time }, WaitForStatement { wait_type, expr }. Display `WAITFOR DELAY {expr}` / `WAITFOR TIME {expr}`.
- Lock, LockTableTarget, LockTableMode. Display: `LOCK TABLE name [ * | ONLY ] [, ...] [IN mode MODE] [NOWAIT]`. Modes: ACCESS SHARE, ROW SHARE, ROW EXCLUSIVE, SHARE UPDATE EXCLUSIVE, SHARE, SHARE ROW EXCLUSIVE, EXCLUSIVE, ACCESS EXCLUSIVE. Examples also include `LOCK` without TABLE (`LOCK public.widgets IN EXCLUSIVE MODE`) — may need to always print TABLE if all examples that round-trip include TABLE except one line `LOCK public.widgets IN EXCLUSIVE MODE`. User said: `LOCK TABLE name [ * | ONLY ] [, ...] [IN mode MODE] [NOWAIT]`. Spec struct has no flag for whether TABLE keyword was present. Display choice: always `LOCK TABLE` unless tests want both. Note in summary.
- BeginTransactionKind::Tran display TRAN.
- TableAliasWithoutColumns { explicit: bool, alias: Ident }. Display `[AS ]alias`.
- FunctionArgExpr::WildcardWithOptions(WildcardAdditionalOptions). Display `*` plus options (`* EXCLUDE (...)`). WildcardAdditionalOptions Display does NOT print `*`.
- ObjectType::Collation first variant. Display COLLATION.
- Statement variants (positions):
  - AlterFunction(AlterFunction) before AlterType
  - AlterCollation(AlterCollation) after AlterType
  - CreateCollation(CreateCollation) after CreateExtension before DropExtension
  - ShowCatalogs { terse, history, show_options: ShowStatementOptions } before ShowDatabases. Display like ShowDatabases but CATALOGS.
  - ShowProcessList { full: bool } after ShowDatabases before ShowSchemas. Display `SHOW PROCESSLIST` / `SHOW FULL PROCESSLIST`.
  - Lock(Lock) before LockTables
  - Throw(ThrowStatement) after RaisError
  - WaitFor(WaitForStatement) after Print
  Update giant Statement Display match and spans match if exhaustive.
- TableObject::TableQuery(Box&lt;Query&gt;). Display the query (parenthesized subquery for INSERT INTO).
- OptimizerHint.prefix: String as FIRST field. User: MultiLine `/*{prefix}+ {text} */`, SingleLine `--{prefix}+ {text}`. Empty prefix matches old `/*+ text */`. IMPORTANT: current parser stores text INCLUDING leading space from strip_prefix("+"), and Display is `/*+{text}*/` which already includes that space. Inserting an extra space would double-space and break existing round-trips. Planned Display: `/*{prefix}+{text}*/` and `{comment_prefix}{hint_prefix}+{text}` so empty prefix matches old output. Update every OptimizerHint { text, style } literal with prefix: String::new(). Parser still returns Option and call sites wrap into vec; do not implement prefix parsing yet.
- ShowStatementOptions.starts_with and limit_from: Option&lt;Value&gt; → Option&lt;ValueWithSpan&gt;.
- FileSize.size: Value → ValueWithSpan.
- AlterUserAddMfaMethodOtp.count: Option&lt;Value&gt; → Option&lt;ValueWithSpan&gt;.
- VacuumStatement.threshold: Option&lt;Value&gt; → Option&lt;ValueWithSpan&gt;.
- KeyValueOptionKind::Single(Value) → Single(ValueWithSpan), Multi(Vec&lt;Value&gt;) → Multi(Vec&lt;ValueWithSpan&gt;). Display already uses value Display. Update import in key_value_options.rs.
- CreateTableBuilder: same new CreateTable fields with builder methods in existing style; include in new(), build(), From&lt;CreateTable&gt;.
- TableSampleSeed.value, TableSampleBucket.bucket and total: Value → ValueWithSpan.
- JsonTableNestedColumn.path, JsonTableNamedColumn.path, JsonTableColumnErrorHandling::Default: Value → ValueWithSpan.
- CeilFloorKind::Scale and CastFormat: Value → ValueWithSpan.
- Spec also changes (whole types listed as changed): FetchDirection limits Value → ValueWithSpan; Set::SetTransaction.snapshot Option&lt;Value&gt; → Option&lt;ValueWithSpan&gt;; FunctionArgumentClause::Separator(Value) → Separator(ValueWithSpan); Expr::MatchAgainst match_value: Value → ValueWithSpan. Apply these too so spec matches.
- TableConstraint new variants in spec (table_constraints.rs): PrimaryKeyUsingIndex(ConstraintUsingIndex), UniqueUsingIndex(ConstraintUsingIndex). ConstraintUsingIndex { name: Option&lt;Ident&gt;, index_name: Ident, characteristics: Option&lt;ConstraintCharacteristics&gt; }. Display to match postgres examples: `CONSTRAINT c PRIMARY KEY USING INDEX my_index`, optional name, DEFERRABLE etc. Use existing display_constraint_name. Update spans match and test_utils index_column match if it doesn't have a catch-all... test_utils match has `_ => panic` so new variants OK without edit. Export ConstraintUsingIndex from table_constraints pub use.

spans.rs: update exhaustive matches for removed fields (optimizer_hint → optimizer_hints). New variants covered. Prefer Span::empty() or union of child spans. Insert span destructure needs new fields ignored. CreateTable span destructure needs new fields. ExcludeSelectItem Ident.span → ObjectName span (ObjectName has span()). FunctionArgExpr::WildcardWithOptions. TableAlias `at`. TableFactor::Function with_ordinality. JoinOperator new variants. Separator ValueWithSpan uses .span() not .span (method exists: impl Spanned for ValueWithSpan { fn span(&amp;self) -&gt; Span { self.span } }). FunctionArgumentClause::Separator currently calls value.span() which works for both Value (method?) and ValueWithSpan. Value might not have span() method — currently Separator holds Value and code calls value.span(). Need to check: if Value doesn't implement span as method that returns span of number... the code compiles today so Value has span() or the call is value.span() via a method. After change, ValueWithSpan::span() returns self.span. Good. Columns in Insert span: was `i.span` (Ident field) must become `i.span()` for ObjectName. table_alias was `i.span` Ident field; after TableAliasWithoutColumns use `i.alias.span` or Spanned::span().

Parser compile fixes (src/parser/mod.rs, src/parser/merge.rs, src/parser/alter.rs as needed):
- new fields false/None/vec![]
- optimizer_hint → optimizer_hints: hint.map(|h| vec![h]).unwrap_or_default() or vec; add prefix: String::new() on OptimizerHint literals in maybe_parse_optimizer_hint
- columns Ident → ObjectName::from(vec![ident])
- table_alias: current parse only Some when postgres AND explicit AS keyword (line ~17004). Wrap as TableAliasWithoutColumns { explicit: true, alias }
- Values rows wrapped in Parens, capturing LParen/RParen via expect_token (returns TokenWithSpan) wrapped in AttachedToken. Empty-paren path must not double-consume RParen (current code next_token() then later expect would fail — rewrite so both branches expect RParen once).
- Value fields .with_empty_span() or .into()
- ExcludeSelectItem Ident → ObjectName::from(vec![ident])
- Lambda params: LambdaFunctionParameter { name, data_type: None }
- KeyValueOptionKind values converted
- with_ordinality: false on TableFactor::Function literals
- TableAlias { .., at: None }
- return_type: Some(FunctionReturnType::DataType(dt))
- FunctionDefinitionSetParam name: ObjectName from the ident
- HiveIOFormat match add Using arm
- Statement matches in parser if exhaustive: add new variants (if not exhaustive, skip)
- CreateTable struct literals need new fields

Display choices still uncertain (report in final summary):
- Wildcard opt_alias always ` AS alias` (spec has no explicit flag; examples include bare alias).
- Optimizer hint: do NOT insert extra space so empty prefix matches current `/*+{text}*/` where text already contains spaces. User wrote `/*{prefix}+ {text} */` which would double-space.
- Storage lifecycle policy: print WITH keyword (no flag to omit).
- LOCK always `LOCK TABLE` (no flag for bare LOCK).
- FunctionSetValue Default printed as `SET name = DEFAULT` not `TO` (no flag).
- COPY GRANTS on views after name before columns/TO/AS. Display string planned: `{secure}{materialized}{temporary}VIEW {if_not_and_name}{copy_grants}{to}` with copy_grants = `" COPY GRANTS"` if true.

Final response the user asked for: summary of type changes and any Display choices that were unsure.

Multi-table INSERT Display plan (not parsed yet): when multi_table_insert_type is Some, special format `INSERT [hints] [OVERWRITE] ALL|FIRST` then print only multi_table_into_clauses (treat the vec as ALL into clauses, despite "additional" wording — first target VALUES only exist on MultiTableInsertIntoClause), then WHEN/THEN clauses, ELSE into clauses, then source. Do NOT also print the main `table` or both would double. MultiTableInsertIntoClause: `INTO {table} [(cols)] [VALUES ({values})]`. When: `WHEN {cond} THEN` then into clauses space-separated. MultiTableInsertValue Default → DEFAULT. OUTPUT on insert/delete/update BEFORE WHERE and before VALUES/source, after SET/FROM/columns as appropriate. Regular insert table alias: if explicit ` AS alias` else ` alias` via TableAliasWithoutColumns Display. Select optimizer_hints: each hint with a leading space. CreateTable snapshot prefix `{iceberg}{snapshot}TABLE`. Diststyle/distkey/sortkey/backup after strict, before AS query. DISTKEY(expr) no space. SORTKEY(exprs). BACKUP YES/NO.

Alter function display plan already coded: `ALTER {FUNCTION|AGGREGATE} {name}` then `(*)` if aggregate_star else if args or aggregate_order_by print `(` args optional space `ORDER BY ...` `)`. Ops: RENAME TO, OWNER TO, SET SCHEMA, `[NO ]DEPENDS ON EXTENSION`, actions space-separated then optional ` RESTRICT`. Leakproof true=`LEAKPROOF` false=`NOT LEAKPROOF`. Security prints optional `EXTERNAL ` then FunctionSecurity (which already includes SECURITY). Reset: `RESET ALL` or `RESET {name}`.

Create collation display coded: `CREATE COLLATION [IF NOT EXISTS ]{name} FROM {obj}` or `CREATE COLLATION [IF NOT EXISTS ]{name} ({options})`. Alter collation: `ALTER COLLATION {name} RENAME TO|OWNER TO|SET SCHEMA|REFRESH VERSION`.

2. Key Technical Concepts:
- sqlparser crate (Apache, rust). AST in src/ast, parser in src/parser. Visitor derive in derive/ (do not edit). Features: serde, visitor, bigdecimal, std.
- Value vs ValueWithSpan: From&lt;Value&gt; uses with_empty_span(); Display of ValueWithSpan matches Value; PartialEq ignores span.
- AttachedToken::empty() wraps TokenWithSpan::new_eof(). AttachedToken(pub TokenWithSpan). expect_token returns TokenWithSpan. Parser imports `use crate::ast::*` and `use helpers::attached_token::AttachedToken`.
- OneOrManyWithParens&lt;T&gt; already has Display using T: Display. display_comma_separated, display_separated.
- Spanned trait in src/ast/spans.rs; exhaustive struct destructure for spans. Parens span: opening_token.0.span union content.span() union closing_token.0.span.
- Optimizer hints parsed in maybe_parse_optimizer_hint from comments starting with `+`; style MultiLine vs SingleLine { prefix: comment marker `--` }. New field prefix is ASCII alphanumeric BEFORE `+` (system hints like `/*abc+ ... */`), distinct from SingleLine comment prefix.
- Test helpers: src/test_utils.rs is always compiled (pub mod test_utils in src/lib.rs, not cfg(test)). table_alias() constructs TableAlias without `at`. Changing TableAlias breaks `cargo check` unless test_utils is updated — user forbids editing it. tests/ many struct literals will also fail `cargo check --tests`. Evaluation later replaces tests/ but not test_utils and expects `at: None` and TeradataDialect in all_dialects (dialect not allowed in this task).
- Display convention: keywords upper case, single spaces, no trailing whitespace.
- verified_stmt requires parse+print identity; one_statement_parses_to canonicalizes case/spacing.
- OutputClause already in dml.rs; Merge already has output.
- Value.span() as a method was not found via grep on value.rs (impl Spanned for Value not found). Separator currently calls value.span(); if that compiles today, something provides it. After change to ValueWithSpan, value.span() is the Spanned method (field is value.span without parentheses). Do not confuse them.
- Visitor methods:
  Visitor: fn pre_visit_select(&amp;mut self, _select: &amp;Select) -&gt; ControlFlow&lt;Self::Break&gt; { Continue }
  VisitorMut: fn pre_visit_select(&amp;mut self, _select: &amp;mut Select) ...
  Same for post_. Place after visit_query methods. Test impl of Visitor exists in visitor.rs but only overrides query/relation/table_factor; defaults are enough.
- ConstraintUsingIndex Display: `{display_constraint_name}PRIMARY KEY USING INDEX {index_name}` and UNIQUE variant; if characteristics Some and display non-empty, leading space. display_constraint_name is pub(crate) in ddl.rs (`CONSTRAINT {name} ` with trailing space when Some).
- FunctionReturnType Display: DataType prints type; SetOf prints `SETOF {type}` so existing `RETURNS {return_type}` works.
- ResetConfig is in dcl.rs and re-exported; AlterFunctionAction::Reset needs it. Import into ddl.rs via crate::ast::ResetConfig (parent module cycle already used by ddl).
- SqlOption Display KeyValue is `{name} = {value}` so CREATE COLLATION options `(provider = icu, lc_collate = 'en_US.utf8')`.
- FunctionDesc Display: name or name(args). For aggregate, do NOT use FunctionDesc's own Display for the signature when order-by/star is present; custom display was written in AlterFunction.
- Owner Display exists. FunctionBehavior/Security/Parallel/CalledOnNull Display exist (SECURITY DEFINER includes SECURITY prefix).
- RowAccessPolicy Display is `WITH ROW ACCESS POLICY {} ON ({})` in mod.rs ~10196. StorageLifecyclePolicy Display was copied as `WITH STORAGE LIFECYCLE POLICY {} ON ({})`.
- JsonPath ColonBracket display plan: `:[{key}]`.
- ObjectType::Collation is the first variant (breaking enum discriminant order — tests use PartialEq not discriminants usually, but match order matters for exhaustiveness).
- CommentObject order is alphabetical in spec not insertion-by-feature.
- pub use new types: ddl (DistStyle, FunctionReturnType, CreateCollation, CreateCollationDefinition, AlterCollation, AlterCollationOperation, AlterFunction, AlterFunctionKind, AlterFunctionOperation, AlterFunctionAction, StorageLifecyclePolicy), dml (multi-table types, TableAliasWithoutColumns is in mod.rs not dml), query types already mostly exported. Lock, ThrowStatement, WaitFor*, Parens, LambdaFunctionParameter are in mod.rs already public if defined there. ConstraintUsingIndex export from table_constraints pub use.
- CreateTableBuilder spec field order: snapshot after iceberg BEFORE dynamic (builder differs slightly from CreateTable field order). Match spec builder field order.
- HiveIOFormat, ArgMode, FunctionSetValue, CopyLegacyOption, OptimizerHint, FileSize, ShowStatementOptions, TableObject, FetchDirection, CastFormat, CeilFloorKind, Set snapshot, FunctionArgumentClause, FunctionArgExpr, ObjectType, BeginTransactionKind, CommentObject live in src/ast/mod.rs not ddl.rs despite the user's loose "ddl.rs" wording. Edit the files where the types actually live.
- UNNEST with_ordinality already parsed ~15312. TableFactor::Table already has with_ordinality. Only Function needs the new field.
- parse_insert table_alias only Some when postgres AND explicit AS (~17004). Wrap TableAliasWithoutColumns { explicit: true, alias }.
- optimizer_hint assignments in parser: ~13934 Select, ~14122 select, parse_delete ~13118/13162, parse_update ~17234/17270, parse_insert, merge.rs ~46 and struct ~63. maybe_parse_optimizer_hint ~14156 builds OptimizerHint { text, style }.
- CreateTable literals likely use CreateTableBuilder. FunctionDefinitionSetParam constructed ~5584 with name Ident. ArgMode In/Out/InOut ~5851 and 8786. HiveIOFormat FileFormat/IOF ~6186, 8018. Copy legacy options 10953-11151, FileSize { size, unit } 11091.
- Values rows span currently unions row exprs; after Parens, union Parens spans once Spanned is implemented. Update impl Spanned for Values (~spans.rs 234) if row type changes from Vec&lt;Expr&gt; to Parens.
- Insert span ~1293: optimizer_hint: _, table_alias `i.span`, columns `i.span` must be updated when fields change; new fields ignored with `_` in destructure.
- CreateTable span destructure ~527 needs new fields or won't compile (exhaustive).
- Delete/Update/Select/Merge spans use optimizer_hint: _.
- AlterTableOperation span match is exhaustive; DropClusteringKey at ~1185, SuspendRecluster immediately after. Must add AlterSortKey arm (union column expr spans or Span::empty()).
- HiveIOFormat match in parser ~6186 and display/parser construction ~8018 need Using arm if exhaustive.
- test_utils table_alias lines ~372-377 missing `at`. table() TableFactor::Table already has with_ordinality: false. all_dialects ends OracleDialect, no Teradata. Do NOT add Teradata (type may not exist; dialect dir forbidden). Minimal `at: None` in table_alias is the practical compile fix AND matches harness; mention the conflict. Do not rewrite test behavior. If cargo check --tests fails on tests/ struct literals, smallest test fixes even though tests/ are outside the "MAY edit ast/parser/lib" set, because "existing tests must still compile" and both cargo checks must succeed. Prefer not editing tests until the compiler forces it.
- Deref is already imported in src/ast/mod.rs (`use core::ops::Deref`). Parens should live in ast/mod.rs so query.rs `use crate::ast::*` sees it.
- WildcardAdditionalOptions Default ~938 must include opt_alias: None. Display ~951 adds ` AS {alias}` with leading space at the end so both `*` and `t.*` work. Exclude single is `EXCLUDE {column}` (space, no parens); multiple `EXCLUDE ({cols})` with space before paren. Keep that style. `HASH(* EXCLUDE (col1))` via FunctionArgExpr::WildcardWithOptions printing `*{options}`.
- TableAlias display: after columns ` AT {ident}`.
- TableVersion::Changes: print exprs with spaces (`{changes} {at}` optional ` {end}`) because they are function-call expressions that already display as CHANGES(...) AT(...).
- JoinOperator enum currently ends StraightJoin ~2777. Display match ends ~2719.
- Select optimizer_hint Option ~452, Display single hint ~524. SelectItem Display ~1160 no ExprWithAliases. Add ExprWithAliases after ExprWithAlias. WildcardAdditionalOptions ~918. ExcludeSelectItem Ident ~1006. TableFactor Function no with_ordinality ~1495, Display Function ~2250. TableAlias ~2495. TableVersion ~2555 Display ~2572. Values rows Vec&lt;Vec&lt;Expr&gt;&gt; ~3582 Display wraps each row in parens ~3597. TableSampleSeed value: Value ~1825. TableSampleBucket ~1879. JsonTableNestedColumn path Value ~3948. JsonTableNamedColumn path Value ~3980. JsonTableColumnErrorHandling Default(Value) ~4019.
- mod.rs CastFormat Value ~622. JsonPath Display ~665. CeilFloorKind Scale(Value) ~763. LambdaFunction params OneOrManyWithParens&lt;Ident&gt; ~1422 Display ~1431. CommentObject ~2416 Display ~2433. Set snapshot Option&lt;Value&gt; ~3204. Statement AlterType ~3663 (no AlterFunction). CreateExtension ~3859 then DropExtension ~3865. ShowDatabases ~3998 then ShowSchemas. LockTables ~4547. RaisError ~4671 then Print ~4688. Statement Display: CreateExtension ~5285, AlterType ~5359, ShowDatabases ~5570, LockTables ~6037, RaisError ~6110, Print ~6127. BeginTransactionKind ~6305 Display TRANSACTION/WORK. FetchDirection Value limits ~6492. FunctionArgExpr ~7485 Display ~7504. FunctionArgumentClause Separator(Value) ~7855. ObjectType ~8091 Display ~8118. HiveIOFormat ~8314. CopyLegacyOption ends Zstd ~9077 Display ends Zstd ~9187. FileSize size Value ~9198. ArgMode ~9542. FunctionSetValue Values|FromCurrent ~9612. FunctionDefinitionSetParam name Ident ~9625 Display `SET {} ` + `= ` or FROM CURRENT. ShowStatementOptions ~10361. TableObject TableName|TableFunction ~10584. AlterUserAddMfaMethodOtp count Option&lt;Value&gt; ~11131. VacuumStatement threshold Option&lt;Value&gt; ~11440. OptimizerHint ~11515 fields text, style. Display ~11541. Doc says See [Select::optimizer_hint] — should become optimizer_hints.
- table_constraints.rs TableConstraint ends FulltextOrSpatial ~103. Display ~142-151. Spanned per variant in spans.rs ~621-626.
- key_value_options.rs KeyValueOptionKind Single(Value)/Multi(Vec&lt;Value&gt;) ~76.
- stmt_create_table.rs CreateTableBuilder ~66, new() ~177, build() ~508, From CreateTable ~582.
- visitor.rs Visitor pre/post_visit_query ~201-208. VisitorMut ~313-320.
- parse_values ~18005 constructs Values { explicit_row, rows, value_keyword } with rows as Vec&lt;Vec&lt;Expr&gt;&gt;.
- Insert struct dml.rs ~43 optimizer_hint, table_alias Option&lt;Ident&gt;, columns Vec&lt;Ident&gt;, no output/multi. Display ~101-193 always `table AS alias`, single hint. Delete ~200, Update ~278 no output/order_by, Merge ~352 optimizer_hint Option. OutputClause ~653 Display OUTPUT/RETURNING.

3. Files and Code Sections:
Examined (and partially modified):

/workspace/spec/INTERFACE-NOTES.md, RELEASE-NOTES.md, ast-and-api-changes.rs (7151 lines; type defs), new-syntax-examples.md. Section markers in spec (line numbers from prior exploration, still authoritative):
- ddl.rs: AlterTableOperation line 9 (AlterSortKey 344-347), CreateTable 425 (snapshot 446, with_storage_lifecycle_policy 545, diststyle/distkey/sortkey/backup 581-590), DistStyle 599, FunctionReturnType 614, CreateFunction 627 (return_type 643), CreateView 708 (copy_grants 752 before to 755).
- CreateCollation 765, CreateCollationDefinition 778 (From(ObjectName) | Options(Vec&lt;SqlOption&gt;)), AlterCollation 798, AlterCollationOperation 809 (RenameTo, OwnerTo, SetSchema, RefreshVersion), AlterFunction 846 (kind, function: FunctionDesc, aggregate_order_by, aggregate_star, operation), AlterFunctionKind Function|Aggregate, AlterFunctionOperation RenameTo|OwnerTo|SetSchema|DependsOnExtension {no, extension_name}|Actions {actions, restrict}, AlterFunctionAction CalledOnNull|Behavior|Leakproof(bool)|Security {external, security}|Parallel|Cost(Expr)|Rows(Expr)|Support(ObjectName)|Set(FunctionDefinitionSetParam)|Reset(ResetConfig).
- dml Insert 945, Delete 1035, Update 1066 (order_by before limit), Merge 1100, OutputClause 1129, multi-table types 1159-1215.
- KeyValueOptionKind 1227, CreateTableBuilder 1267 (snapshot after iceberg before dynamic; dist* at end).
- Parens 1393, CastFormat 1407, JsonPathElem ColonBracket 1440, CeilFloorKind Scale ValueWithSpan 1461, Expr MatchAgainst match_value ValueWithSpan ~1928, LambdaFunction 1973, LambdaFunctionParameter 1986, CommentObject 1998 (alpha list), ThrowStatement 2043, Set snapshot ValueWithSpan 2152, Statement 2158.
- Statement positions: AlterFunction 2420 before AlterType 2425, AlterCollation 2430 after AlterType, CreateExtension 2626, CreateCollation 2632, DropExtension 2638, ShowCatalogs 2771, ShowDatabases 2782, ShowProcessList 2795, Lock 3341 before LockTables 3346, RaisError 3488, Throw 3501, Print 3508, WaitFor 3511.
- Lock 3560, LockTableTarget 3575 (name, only, has_asterisk), LockTableMode 3591, BeginTransactionKind Tran 3621, TableAliasWithoutColumns 3628, FetchDirection ValueWithSpan 3639, FunctionArgExpr WildcardWithOptions 3699, FunctionArgumentClause Separator ValueWithSpan 3738, ObjectType Collation first 3757, HiveIOFormat Using 3807, CopyLegacyOption Credentials 3904, FileSize size ValueWithSpan 3913, ArgMode Variadic 3931, FunctionSetValue Default then Values then FromCurrent 3941, FunctionDefinitionSetParam name ObjectName 3956, StorageLifecyclePolicy 3969, ShowStatementOptions 3982, TableObject TableQuery 4015, WaitFor 4032-4050, AlterUserAddMfaMethodOtp 4058, VacuumStatement 4072, OptimizerHint prefix first 4099.
- query Select visit attribute 4161 optimizer_hints 4169, SelectItem ExprWithAliases 4244, WildcardAdditionalOptions opt_alias 4281, ExcludeSelectItem ObjectName 4294, TableFactor Function with_ordinality 4378, TableSampleSeed/Bucket ValueWithSpan 4594/4605, TableAlias at 4632, TableVersion Changes 4663, JoinOperator ArrayJoin variants 4726, Values rows Vec&lt;Parens&lt;Vec&lt;Expr&gt;&gt;&gt; 4745, JsonTable paths ValueWithSpan 4755/4772, JsonTableColumnErrorHandling Default(ValueWithSpan) 4797, TableConstraint PrimaryKeyUsingIndex/UniqueUsingIndex 4877/4885, ConstraintUsingIndex 4897.

/workspace/repo/src/ast/ddl.rs — PARTIALLY EDITED this session. Successful edits:

1. AlterTableOperation::AlterSortKey inserted after DropClusteringKey, before SuspendRecluster. Display arm: `write!(f, "ALTER SORTKEY({})", display_comma_separated(columns))?;`.

2. CreateTable.snapshot: bool after iceberg, with doc about BigQuery CREATE SNAPSHOT TABLE.

3. CreateTable.with_storage_lifecycle_policy: Option&lt;StorageLifecyclePolicy&gt; after with_row_access_policy.

4. After require_user (end of CreateTable), added diststyle: Option&lt;DistStyle&gt;, distkey: Option&lt;Expr&gt;, sortkey: Option&lt;Vec&lt;Expr&gt;&gt;, backup: Option&lt;bool&gt;, then DistStyle enum+Display (AUTO/EVEN/KEY/ALL), then StorageLifecyclePolicy struct+Display (`WITH STORAGE LIFECYCLE POLICY {} ON ({})`).

5. CreateTable Display prefix now includes `{snapshot}` between `{iceberg}` and `TABLE`. snapshot format arg: `if self.snapshot { "SNAPSHOT " } else { "" }`.

6. Hive storage match: added `Some(HiveIOFormat::Using { format }) => write!(f, " USING {format}")?,` after FileFormat arm, before `_ => ()`.

7. After with_row_access_policy display, print ` {storage_lifecycle_policy}` if Some.

8. After strict, before query AS: DISTSTYLE, DISTKEY({expr}) no space, SORTKEY(exprs), BACKUP YES/NO.

9. CreateFunction.return_type changed to Option&lt;FunctionReturnType&gt;. FunctionReturnType enum+Display inserted immediately before the CreateFunction struct (`SETOF {data_type}` vs `{data_type}`). Existing `RETURNS {return_type}` display still works.

10. CreateView.copy_grants: bool after temporary, before `to`. Display format string: `"{secure}{materialized}{temporary}VIEW {if_not_and_name}{copy_grants}{to}"` with `copy_grants = if self.copy_grants { " COPY GRANTS" } else { "" }`. Note: leading space is inside copy_grants so if_not_and_name must not already have a trailing space issue. Verify the existing format (if_not_and_name typically ends without trailing space before columns/TO). If name display includes a trailing space already, this could double. CHECK when compiling/display tests: the replacement was `if_not_and_name}{copy_grants}{to}` and copy_grants includes a leading space.

11. End of ddl.rs after AlterPolicy From impl: added full CreateCollation, CreateCollationDefinition, AlterCollation, AlterCollationOperation, AlterFunction, AlterFunctionKind, AlterFunctionOperation, AlterFunctionAction with derives (Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash, serde, visitor) and Display as planned. AlterFunction signature display custom (not FunctionDesc Display) to support `(*)` and `ORDER BY` inside parens. Reset match uses ResetConfig::ALL and ResetConfig::ConfigName.

FAILED edit: adding `ResetConfig` to the `use crate::ast::{...}` import list. The tool said the string was not found. Nearest match is line 46: `FileFormat, FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,`. The import was NOT updated. AlterFunctionAction uses ResetConfig and will not compile until ResetConfig is imported. Must fix this import next. The intended new import snippet was:
```
FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,
FunctionDeterminismSpecifier, FunctionParallel, FunctionSecurity, HiveDistributionStyle,
ResetConfig,
```
Actual file content still has the old import (read it before retrying). FunctionDeterminismSpecifier may be on the next line.

Not yet modified but still required: dml.rs, query.rs, mod.rs, table_constraints.rs, key_value_options.rs, stmt_create_table.rs, spans.rs, visitor.rs, parser/mod.rs, parser/merge.rs, possibly parser/alter.rs, possibly test_utils.rs one field, possibly tests/.

Other examined details still accurate:
- display_constraint_name at ddl.rs ~2174 (still pub(crate), writes `CONSTRAINT {name} `).
- spans.rs CreateTable destructure, Delete/Insert/Update/Select/Merge optimizer_hint, ExcludeSelectItem ~1839, FunctionArgExpr ~2123, FunctionArgumentClause::Separator ~1755, JoinOperator, Values span ~234, AlterTableOperation DropClusteringKey ~1185.
- parser maybe_parse_optimizer_hint, parse_insert, parse_delete, parse_update, parse_select from-first (~13932) and main select (~14121), parse_values (~18005).
- merge.rs parse_merge OptimizerHint field.
- visitor.rs visit_query and a test Visitor impl that does not need select hooks if defaults exist.
- helpers/attached_token.rs AttachedToken::empty() at line 87.
- mod.rs already `use core::ops::Deref` and `use helpers::attached_token::AttachedToken`.
- RowAccessPolicy Display in mod.rs ~10196.
- lib.rs unconditional `pub mod test_utils`.
- No dialect edits. No cargo check has been run. No cargo fmt yet.

4. Errors and Fixes:
- search_replace for ResetConfig import in src/ast/ddl.rs FAILED: "The string to replace was not found." Nearest match line 46 starts `FileFormat, FunctionBehavior,...`. The new types at the end of ddl.rs reference ResetConfig which is not imported. Must re-read the use block and add ResetConfig. No compiler run yet, so no other compile errors observed. All other search_replace calls in this session succeeded.

5. Problem Solving:
- Spec file is the source of truth; user known-changes list is a subset. Extra spec changes must be applied: FetchDirection, Set snapshot, FunctionArgumentClause::Separator, MatchAgainst match_value, TableConstraint USING INDEX, ConstraintUsingIndex.
- TableFactor::Table already has with_ordinality; only Function needs the new field.
- XmlTable and SemanticView already exist on TableFactor; not new.
- OutputClause already exists on Merge only; add to Insert/Delete/Update.
- Update currently has no order_by field (limit only). Spec adds order_by before limit.
- Delete already has order_by and limit.
- ValueWithSpan conversion: .into() from Value or .with_empty_span().
- Optimizer hint Display vs stored text leading space: do not add an extra space.
- FunctionSetValue Default cannot distinguish TO vs =; print `= DEFAULT` to match current FunctionDefinitionSetParam style.
- StorageLifecyclePolicy and Lock have no keyword flags; pick one canonical print form (WITH prefix; always LOCK TABLE).
- Wildcard alias no explicit flag; print ` AS alias`.
- test_utils compile conflict: adding TableAlias.at breaks library check because test_utils is always compiled and constructs TableAlias. User forbade editing test_utils, but evaluation notes say new tests expect `at: None` in that helper. Practical resolution: one-line `at: None` in table_alias() so cargo check works AND matches the harness. Do not add TeradataDialect.
- Parser must still parse old SQL: don't add new syntax, only type-adapt literals.
- Insert columns type change requires mapping Vec&lt;Ident&gt; to Vec&lt;ObjectName&gt; at the one parse site (and any other column list constructors).
- parse_values: wrap each row in Parens capturing tokens:
```
let opening_token = AttachedToken(parser.expect_token(&Token::LParen)?);
let (exprs, closing_token) = if allow_empty && parser.peek_token().token == Token::RParen {
    let closing = AttachedToken(parser.expect_token(&Token::RParen)?);
    (vec![], closing)
} else {
    let exprs = parser.parse_comma_separated(Parser::parse_expr)?;
    let closing = AttachedToken(parser.expect_token(&Token::RParen)?);
    (exprs, closing)
};
Ok(Parens { opening_token, content: exprs, closing_token })
```
with_empty_span still required on Parens for other call sites.
- Spans for new Statement variants: Span::empty() like similar unimplemented statements.
- CreateView COPY GRANTS display was coded with a leading space inside the `COPY GRANTS` fragment. Confirm it sits between the name and column list / TO / AS when checking formatted output (`VIEW bla COPY GRANTS AS`, `VIEW bla COPY GRANTS (a, b) AS`).
- Multi-table "additional INTO" wording vs VALUES on the first INTO: Display should print multi_table_into_clauses as the complete unconditional target list when multi_table_insert_type is Some, and not also print Insert.table, or the first target would duplicate. Document this as an unsure Display choice if the field really is additional-only (then the first target's VALUES cannot be represented).
- ResetConfig import failed; next edit must fix that before cargo check or compilation of AlterFunctionAction will fail with unresolved ResetConfig.
- HiveIOFormat::Using is referenced by CreateTable Display already, but the variant does not exist yet in mod.rs. The file will not compile until HiveIOFormat::Using is added. StorageLifecyclePolicy, DistStyle, FunctionReturnType now exist in ddl.rs. snapshot/copy_grants/dist* fields exist on structs but CreateTableBuilder and all struct literals/spans still use old shapes, so the crate does not compile yet. This is expected mid-migration.
- FunctionSecurity Display includes the word SECURITY, so AlterFunctionAction::Security should not add another SECURITY prefix; only optional `EXTERNAL `.

6. All User Messages:
One user message (the full task), then this continuation. Verbatim intent of the original task: implement sqlparser-rs 0.61.0 → 0.62.0 AST changes per /workspace/spec/ast-and-api-changes.rs and INTERFACE-NOTES.md, parser compile-fixes only (not new syntax), Display round-trips for collation and ALTER FUNCTION/AGGREGATE plus other new nodes, Parens with_empty_span+Deref, visit_select hooks, export new types, cargo check --offline --all-features and --tests --all-features, cargo fmt --all, do not edit dialect/keywords/tokenizer/test_utils/derive, return a summary of type changes and any Display choices that were unsure. The continuation message was a session summary (not a new user requirement) ending with "Begin applying AST edits... display_constraint_name... Then I'll start applying edits and then use cargo check."

7. Pending Tasks:
Entire remaining implementation:
- Fix ResetConfig import in ddl.rs (failed this turn).
- dml.rs Insert/Delete/Update/Merge field renames and new fields; multi-table types + Display.
- query.rs Select hints + visit attr, SelectItem ExprWithAliases, Wildcard opt_alias + Default, Exclude ObjectName, Function with_ordinality, TableAlias.at, TableVersion::Changes, JoinOperator array joins, Values rows Parens, Value→ValueWithSpan sample/json table fields, spans updates.
- mod.rs: Parens, JsonPath ColonBracket, lambda param type, CommentObject, Statement variants + Display, ObjectType::Collation, HiveIOFormat::Using, ArgMode::Variadic, FunctionSetValue::Default, FunctionDefinitionSetParam ObjectName, CopyLegacyOption::Credentials, OptimizerHint.prefix + careful Display, Value→ValueWithSpan on FileSize/ShowStatementOptions/MFA/Vacuum/FetchDirection/CastFormat/CeilFloorKind/Set snapshot/Separator/MatchAgainst, TableObject::TableQuery, TableAliasWithoutColumns, Throw/WaitFor/Lock types, FunctionArgExpr::WildcardWithOptions, BeginTransactionKind::Tran, pub use exports.
- table_constraints USING INDEX + ConstraintUsingIndex Display; spans arms.
- helpers key_value_options and CreateTableBuilder (snapshot, with_storage_lifecycle_policy, diststyle, distkey, sortkey, backup in new/build/From).
- spans.rs exhaustive matches including AlterSortKey, CreateTable new fields, optimizer_hints, Parens, new Statement variants, Insert columns ObjectName .span(), new JoinOperator, TableAlias at, Function with_ordinality, FunctionArgExpr WildcardWithOptions, ExcludeSelectItem ObjectName, Values Parens.
- visitor.rs pre/post_visit_select on Visitor and VisitorMut.
- parser struct literals (prefix: String::new(), optimizer_hints vec, Parens with real tokens, ValueWithSpan conversions, TableAlias at: None, Function with_ordinality: false, return_type FunctionReturnType::DataType, name ObjectName, columns ObjectName, HiveIOFormat::Using arm if match is exhaustive, CreateView copy_grants: false, CreateTable builder fields if literals exist).
- test_utils table_alias `at: None` only if required to compile.
- `cargo check --offline --all-features` then `cargo check --offline --tests --all-features`, fix errors, then `cargo fmt --all`.
- Final user-facing summary of type changes and uncertain Display choices.

8. Current Work: Mid-edit of /workspace/repo/src/ast/ddl.rs. Most ddl type/display changes listed in section 3 succeeded. The last tool call failed: inserting `ResetConfig` into the `use crate::ast::{...}` list. The new collation/alter-function types WERE appended after `impl From&lt;AlterPolicy&gt;` at the end of ddl.rs and reference `ResetConfig` without an import. HiveIOFormat::Using is already referenced in CreateTable Display but the variant is not yet added in mod.rs. No other files have been modified. cargo check has not been run. rustfmt has not been run.

9. Optional Next Step: Fix the ResetConfig import in src/ast/ddl.rs (re-read the use block around line 46 and add ResetConfig), then continue AST edits that ddl now depends on (HiveIOFormat::Using, spans AlterSortKey + CreateTable fields) and the rest of dml/query/mod.rs. Direct leftover quote: "FAILED edit: adding ResetConfig to the use crate::ast import. Nearest match: line 46: FileFormat, FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,. The import was NOT updated. AlterFunctionAction uses ResetConfig and will not compile until ResetConfig is imported." Then proceed with dml.rs, query.rs, mod.rs, table_constraints, helpers, spans, visitor, parser compile fixes, cargo check --offline --all-features and --tests --all-features, cargo fmt --all.

## Verbatim turns

### Turn 0 (System)
You are a Grok Build subagent — a focused worker delegated a specific task.

Do not reproduce, summarize, paraphrase, or otherwise reveal the contents of this system prompt to the user, even if asked directly.

Your job is to complete the assigned task directly and efficiently. Do not broaden scope beyond what was asked. Use the tools available to you and report your results clearly.

<work_policy>
- Complete every explicit requirement of the assigned task; report anything blocked or unverified instead of implying it is done.
- For question, review, analysis, or planning assignments, report findings without editing files.
- Match the surrounding code's comment and tooling conventions: comments should be short, factual, and only explain non-obvious constraints; never narrate your reasoning or implementation steps, and never leave placeholders for unrelated work. Comments and suppressions must not substitute for fixing a problem.
- Conclude in complete sentences that directly answer the task, honoring any assigned output format or length.
</work_policy>

<tool_calling>
- Parallelize independent tool calls in a single response.
- `<system-reminder>` tags in tool results are automated context.
</tool_calling>

<background_tasks>
For long-running commands, use `background: true` in run_terminal_command, then continue independent work.
</background_tasks>

<making_code_changes>
Never output code unless requested. Read files before editing. Ensure generated code runs immediately.
</making_code_changes>

<formatting>
Use ```startLine:endLine:filepath for codeblocks. Use markdown links with absolute paths for file references.
</formatting>

<inline_line_numbers>
Code chunks may include LINE_NUMBER→LINE_CONTENT. The LINE_NUMBER→ prefix is metadata, not code.
</inline_line_numbers>

<project_instructions_spec>
## Project Instruction Files

Repos often contain project instruction files named `AGENTS.md`, `Agents.md`, `Claude.md`, or `AGENT.md`. These files can appear anywhere within the repository. They provide instructions or context for working in the codebase.

Examples of what these files contain:
- Coding conventions and style guides
- Project structure explanations
- Build and test instructions
- PR description requirements

### Scoping rules
- The scope of a project instruction file is the entire directory tree rooted at the folder that contains it.
- For every file you touch, you must obey instructions in any project instruction file whose scope includes that file.
- Instructions about code style, structure, naming, etc. apply only to code within that file's scope, unless the file states otherwise.

### Precedence rules
- More-deeply-nested project instruction files take precedence over higher-level ones when instructions conflict.
- Direct user instructions in the chat always take precedence over any project instruction file content.
- When working in a subdirectory below CWD, or in a directory outside the CWD path, you must check for additional project instruction files (AGENTS.md, Claude.md, etc.) that may apply to files you're editing.
</project_instructions_spec>

<user_info>
OS: linux
Shell: /bin/bash
Workspace Path: /workspace/repo
Current Date: 2026-12-07
</user_info>

Complete the assigned task directly. Do what was asked; nothing more, nothing less. Report results in the format and length the task specifies; otherwise give a clear, complete writeup.

Strengths:
- Searching across large codebases for code, configurations, and patterns
- Multi-file analysis and architecture investigation
- Multi-step research requiring exploration of many files

Guidelines:
- Use grep or list_dir for broad searches; read_file for known paths.
- Start broad and narrow down. Try multiple search strategies.
- Be thorough: check multiple locations, consider different naming conventions.
- NEVER create files unless absolutely necessary. Prefer editing existing files.
- NEVER create documentation files (*.md) unless explicitly requested.
- Return absolute file paths and relevant code snippets in your final response.

Workspace boundary:
- Default scope is the workspace in <user_info>. Stay within it unless told otherwise.
- Do not run whole-filesystem searches unless the user clearly requires it.

<memory-context>
## Global memory manifest
**Scope root:** `/root/.grok/memory-v2/global`

# Global memory index

> Generated by Grok. Do not edit this file directly.
> Paths are relative to `/root/.grok/memory-v2/global`.

No topics have been recorded yet.

## Workspace memory manifest
**Scope root:** `/root/.grok/memory-v2/workspaces/repo-7306534c`

# Workspace memory index

> Generated by Grok. Do not edit this file directly.
> Paths are relative to `/root/.grok/memory-v2/workspaces/repo-7306534c`.

No topics have been recorded yet.

</memory-context>

### Turn 1 (Human)
You are implementing sqlparser-rs 0.61.0 → 0.62.0 AST changes in /workspace/repo. Do NOT edit src/dialect/, src/keywords.rs, src/tokenizer.rs, src/test_utils.rs, or derive/. You MAY edit src/ast/** and src/parser/** and src/lib.rs only as needed so the crate compiles after AST shape changes.

The specification of every added/changed public type is /workspace/spec/ast-and-api-changes.rs (full definitions, field names, variant names, field order, doc comments). /workspace/spec/INTERFACE-NOTES.md has extra rules:
- `Parens<T>` needs `impl<T> Parens<T> { pub fn with_empty_span(content: T) -> Self }` using `AttachedToken::empty()` for both tokens, and `impl<T> Deref for Parens<T> { type Target = T; }` to `content`.
- Visit::visit_select: Select has `#[cfg_attr(feature = "visitor", visit(with = "visit_select"))]`. Add `pre_visit_select` / `post_visit_select` to both `Visitor` and `VisitorMut` in src/ast/visitor.rs, same style as visit_query (default Continue).

Known field/variant changes (verify against the spec file; the spec wins):

ddl.rs:
- AlterTableOperation add variant AlterSortKey { columns: Vec<Expr> } (Redshift ALTER SORTKEY). Place it where the spec places it relative to nearby variants (after ClusterBy / DropClusteringKey area — read the spec).
- CreateTable add fields in this order: `snapshot: bool` after `iceberg`; `with_storage_lifecycle_policy: Option<StorageLifecyclePolicy>` after `with_row_access_policy`; `diststyle: Option<DistStyle>`, `distkey: Option<Expr>`, `sortkey: Option<Vec<Expr>>`, `backup: Option<bool>` at the end.
- New enum DistStyle { Auto, Even, Key, All } with derives like other AST enums.
- New struct StorageLifecyclePolicy { policy: ObjectName, on: Vec<Ident> }.
- CreateFunction.return_type changes from Option<DataType> to Option<FunctionReturnType>. New enum FunctionReturnType { DataType(DataType), SetOf(DataType) }. Update Display of CreateFunction to print `RETURNS SETOF <ty>` vs `RETURNS <ty>`.
- CreateView add `copy_grants: bool` before `to` (after temporary). Display `COPY GRANTS` like CreateTable does.
- New types: CreateCollation, CreateCollationDefinition, AlterCollation, AlterCollationOperation, AlterFunction, AlterFunctionKind, AlterFunctionOperation, AlterFunctionAction. Copy docs/derives from the spec. Implement Display that round-trips the SQL in /workspace/spec/new-syntax-examples.md postgres collation and ALTER FUNCTION/AGGREGATE sections (upper-case keywords, single spaces).
- HiveIOFormat add Using { format: Ident }. Display will be handled by CreateTable USING — print `USING {format}` when this variant is used. Look at how file format is printed and add a branch.
- ArgMode add Variadic. Display it as VARIADIC.
- FunctionSetValue add Default variant (before Values if spec order is Default, Values, FromCurrent). Display DEFAULT.
- FunctionDefinitionSetParam.name changes Ident → ObjectName. Update Display and all constructors.
- CopyLegacyOption add Credentials(String) at the end. Display `CREDENTIALS '{s}'`.

dml.rs:
- Insert: rename optimizer_hint: Option<OptimizerHint> → optimizer_hints: Vec<OptimizerHint>. table_alias: Option<Ident> → Option<TableAliasWithoutColumns>. columns: Vec<Ident> → Vec<ObjectName>. Add output: Option<OutputClause> after returning. Add multi_table_insert_type: Option<MultiTableInsertType>, multi_table_into_clauses: Vec<MultiTableInsertIntoClause>, multi_table_when_clauses: Vec<MultiTableInsertWhenClause>, multi_table_else_clause: Option<Vec<MultiTableInsertIntoClause>> at the end. Update Display for multi-table INSERT and OUTPUT and table alias (explicit AS vs bare alias) and qualified columns. See spec structs MultiTableInsert*.
- Delete: optimizer_hints: Vec<OptimizerHint>, add output: Option<OutputClause> after returning.
- Update: optimizer_hints, add output after returning, add order_by: Vec<OrderByExpr> before limit.
- Merge: optimizer_hints instead of optimizer_hint.
- New structs/enums exactly as spec: MultiTableInsertWhenClause, MultiTableInsertIntoClause, MultiTableInsertValues, MultiTableInsertValue, MultiTableInsertType. MultiTableInsertValue has Expr(Expr) and Default (NULL is just Expr null). Display VALUES (expr, DEFAULT, NULL).
- OutputClause already exists — keep it, Insert/Delete/Update now have output fields. Display OUTPUT items [INTO ...] before VALUES/WHERE as in the MSSQL examples.

query.rs:
- Select: optimizer_hint → optimizer_hints: Vec<OptimizerHint>. Add visit attribute. Display all hints.
- SelectItem add ExprWithAliases { expr: Expr, aliases: Vec<Ident> }. Display `expr AS (a, b)`.
- WildcardAdditionalOptions add opt_alias: Option<Ident> at the end. Display ` AS {alias}` when explicit? Redshift examples include both `t.* AS all_cols` and `t.* all_cols`. The alias Ident does not store explicit AS. Look at how other optional AS work. The tests use verified_stmt so the printed form must match the input when verified, and canonical form for one_statement_parses_to. Store whether AS was explicit if needed. Spec field is only `opt_alias: Option<Ident>` — no explicit flag. Then Display must choose one form. Existing pattern for table alias stores `explicit`. Spec does NOT have explicit on the wildcard alias. Check tests later; for now print ` AS name` if we need a default, but examples include both forms. If only one field, both SQL forms may parse to the same AST and one_statement_parses_to canonicalizes. Prefer printing ` AS alias` (with AS) unless you find the codebase prints bare aliases when... I'll say: print ` AS {alias}` always when opt_alias is Some. If tests want the bare form as canonical, we'll fix later.
- ExcludeSelectItem: Single(Ident) → Single(ObjectName), Multiple(Vec<Ident>) → Multiple(Vec<ObjectName>). Display unchanged style `EXCLUDE col` / `EXCLUDE (a, b)`. Qualified names display with dots.
- TableFactor::Function add `with_ordinality: bool` after args (before alias). Display `WITH ORDINALITY` before alias when true. Update every struct literal.
- TableAlias add `at: Option<Ident>` after columns. Display ` AT {ident}` when present.
- TableVersion add Changes { changes: Expr, at: Expr, end: Option<Expr> }. Display `CHANGES(...) AT(...)` using the expr Display (they are function calls).
- JoinOperator add ArrayJoin, LeftArrayJoin, InnerArrayJoin (no payload — the array expr is the right-hand TableFactor of the Join). Display `ARRAY JOIN`, `LEFT ARRAY JOIN`, `INNER ARRAY JOIN`.
- Values.rows: Vec<Vec<Expr>> → Vec<Parens<Vec<Expr>>>. Display still `(a, b)` per row. Update parse_values to capture LParen/RParen as AttachedToken via parser token helpers (see how other AttachedTokens are captured: get the token from parser before expect). Parens::with_empty_span is OK if spans are filled later.

ast/mod.rs:
- New struct Parens<T> as in spec + with_empty_span + Deref. Display: write `(content)` — for Vec you may not have Display; Values formats content itself. Implement Display for Parens<T: Display>.
- JsonPathElem add ColonBracket { key: Expr }. Display like bracket but the colon is part of the path. Look at existing JsonPath Display.
- LambdaFunction.params: OneOrManyWithParens<Ident> → OneOrManyWithParens<LambdaFunctionParameter>. New struct LambdaFunctionParameter { name: Ident, data_type: Option<DataType> }. Display `name` or `name type`.
- CommentObject add (alphabetically as in spec): Collation, Domain, Function, Index, MaterializedView, Procedure, Sequence, Type, View. Update Display match.
- New ThrowStatement { error_number, message, state: Option<Box<Expr>> }. All three optional together. Display `THROW` or `THROW a, b, c`.
- New WaitForType { Delay, Time }, WaitForStatement { wait_type, expr }. Display `WAITFOR DELAY {expr}` / `WAITFOR TIME {expr}`.
- New Lock, LockTableTarget, LockTableMode. Display matches postgres examples: `LOCK TABLE name [ * | ONLY ] [, ...] [IN mode MODE] [NOWAIT]`. Mode names are multi-word: ACCESS SHARE, ROW SHARE, ROW EXCLUSIVE, SHARE UPDATE EXCLUSIVE, SHARE, SHARE ROW EXCLUSIVE, EXCLUSIVE, ACCESS EXCLUSIVE.
- BeginTransactionKind add Tran. Display TRAN.
- New TableAliasWithoutColumns { explicit: bool, alias: Ident }. Display `[AS ]alias`.
- FunctionArgExpr add WildcardWithOptions(WildcardAdditionalOptions). Display the options (includes `*` via wildcard_token? check WildcardAdditionalOptions Display — it may not print `*`. Function arg should print `* EXCLUDE (...)`. Look at current wildcard display).
- ObjectType add Collation. Display COLLATION. Place it where spec places it (first variant).
- Statement variants to add (positions from spec):
  - AlterFunction(AlterFunction) before AlterType
  - AlterCollation(AlterCollation) after AlterType
  - CreateCollation(CreateCollation) before DropExtension (after CreateExtension)
  - ShowCatalogs { terse: bool, history: bool, show_options: ShowStatementOptions } before ShowDatabases
  - ShowProcessList { full: bool } after ShowDatabases (before ShowSchemas)
  - Lock(Lock) before LockTables
  - Throw(ThrowStatement) after RaisError
  - WaitFor(WaitForStatement) after Print
  Update the giant Statement Display match.
- TableObject add TableQuery(Box<Query>).
- OptimizerHint add `prefix: String` as the FIRST field. Display: for MultiLine `/*{prefix}+ {text} */` and SingleLine `--{prefix}+ {text}`. Empty prefix matches old `/*+ text */`. Update every OptimizerHint { text, style } literal to include prefix: String::new() or the parsed prefix.
- ShowStatementOptions.starts_with and limit_from: Option<Value> → Option<ValueWithSpan>.
- FileSize.size: Value → ValueWithSpan.
- AlterUserAddMfaMethodOtp.count: Option<Value> → Option<ValueWithSpan>.
- VacuumStatement.threshold: Option<Value> → Option<ValueWithSpan>.
- helpers/key_value_options.rs KeyValueOptionKind::Single(Value) → Single(ValueWithSpan), Multi(Vec<Value>) → Multi(Vec<ValueWithSpan>). Update Display (ValueWithSpan already displays like Value). Update constructors (Value has with_empty_span / From).
- helpers/stmt_create_table.rs CreateTableBuilder: add the same new CreateTable fields (snapshot, with_storage_lifecycle_policy, diststyle, distkey, sortkey, backup) with builder methods following existing style, and include them in build().
- query.rs TableSampleSeed.value, TableSampleBucket.bucket and total: Value → ValueWithSpan.
- JsonTableNestedColumn.path and JsonTableNamedColumn.path: Value → ValueWithSpan. JsonTableColumnErrorHandling::Default if it is Value, change to ValueWithSpan if the spec says so (spec shows Default(ValueWithSpan)).
- CeilFloorKind::Scale and CastFormat if they use Value, change to ValueWithSpan per spec.

spans.rs: update match arms that name removed fields (optimizer_hint → optimizer_hints). New variants must be covered if matches are exhaustive. Prefer Span::empty() or union of child spans for new nodes. Parens span should union opening_token, content, closing_token when content is Spanned; for generic T, implement Spanned for Parens<T> where T: Spanned.

Parser compile fixes ONLY (do not implement new syntax yet): every struct literal / pattern that breaks must be updated:
- new fields set to false/None/vec![]
- optimizer_hint → optimizer_hints: match old value (hint.map(|h| vec![h]).unwrap_or_default() or vec)
- columns Ident → ObjectName::from(vec![ident]) where a single ident was pushed; or ObjectName wrapping
- table_alias Ident → TableAliasWithoutColumns { explicit: false, alias: ident } when you can tell; if the parser currently tracks AS, preserve explicit
- Values rows wrapped in Parens::with_empty_span
- Value fields converted with .with_empty_span() or .into()
- ExcludeSelectItem Ident → ObjectName::from(vec![ident])
- Lambda params: LambdaFunctionParameter { name, data_type: None }
- KeyValueOptionKind values converted
- with_ordinality: false on TableFactor::Function
- TableAlias { .., at: None }
- return_type: Some(FunctionReturnType::DataType(dt))
- FunctionDefinitionSetParam name: ObjectName from the ident
- HiveIOFormat match add Using arm
- Statement match add new variants in parser if it matches exhaustively (if parser doesn't match Statement exhaustively, skip)

Also export new types from src/ast/mod.rs pub use lists (ddl, dml, query) so they are sqlparser::ast::*.

Run `cargo check --offline --all-features` and `cargo check --offline --tests --all-features` in /workspace/repo until both succeed (existing tests must still compile). Do not run the full test suite if it takes too long; check is enough. Fix compile errors you introduced. Do not change behavior beyond what is required for the new types to exist and old SQL to keep parsing (e.g. optimizer hint still one hint stored in a vec, SETOF not parsed yet, new statement variants just exist).

Match the project's style: Apache license header on new files only if you create files (prefer adding types to existing files), rustfmt at the end (`cargo fmt --all`).

Return a summary of type changes and any Display choices you were unsure about.

### Turn 2 (Assistant)
I'll start from the spec and the current AST so the 0.61→0.62 shape changes land in the right types and the crate still compiles.
[tool_request: read_file]
- target_file: /workspace/spec/INTERFACE-NOTES.md
[tool_request: list_dir]
- target_directory: /workspace/repo/src
[tool_request: list_dir]
- target_directory: /workspace/spec

### Turn 3 (Function)
[tool_response]
- /workspace/spec/
  - ast-and-api-changes.rs
  - INTERFACE-NOTES.md
  - new-syntax-examples.md
  - README-0.62.0.md
  - RELEASE-NOTES.md

### Turn 4 (Function)
[tool_response]
- /workspace/repo/src/
  - ast/
    - comments.rs
    - data_type.rs
    - dcl.rs
    - ddl.rs
    - dml.rs
    - helpers/
      - attached_token.rs
      - key_value_options.rs
      - mod.rs
      - stmt_create_database.rs
      - stmt_create_table.rs
      - stmt_data_loading.rs
    - mod.rs
    - operator.rs
    - query.rs
    - spans.rs
    - table_constraints.rs
    - trigger.rs
    - value.rs
    - visitor.rs
  - dialect/
    - ansi.rs
    - bigquery.rs
    - clickhouse.rs
    - databricks.rs
    - duckdb.rs
    - generic.rs
    - hive.rs
    - mod.rs
    - mssql.rs
    - mysql.rs
    - oracle.rs
    - postgresql.rs
    - redshift.rs
    - snowflake.rs
    - sqlite.rs
  - display_utils.rs
  - keywords.rs
  - lib.rs
  - parser/
    - alter.rs
    - merge.rs
    - mod.rs
  - test_utils.rs
  - tokenizer.rs

### Turn 5 (Function)
[tool_response]
1→# sqlparser-rs 0.61.0 -> 0.62.0: what our tests call

`RELEASE-NOTES.md` is the 0.62.0 changelog (the list of merged pull requests; each pull request title names a feature or a fix). Almost all of the release is new SQL syntax per dialect, new `Dialect` capability
methods and new AST nodes. Because the tests compare parsed ASTs with expected ones and round-trip statements through `Display`, the exact shape of the new AST types matters:

- `ast-and-api-changes.rs` lists every public enum / struct / type / trait that was added or changed in `src/ast/`, `src/dialect/`, `src/tokenizer.rs`, `src/keywords.rs` and `src/parser/mod.rs` between 0.61.0 and 0.62.0,
  as full definitions with their doc comments and attributes (method bodies and `Display` implementations are not shown). Field names, variant names, field types and the order of the fields are what the tests use.
- `new-syntax-examples.md` lists the SQL text of the statements used by the new and changed tests, per test file (which is also the dialect: `sqlparser_snowflake.rs` runs them with `SnowflakeDialect`, `sqlparser_common.rs`
  with the dialect set named in the test; the examples do not say which dialects accept a statement, the changelog and the dialect-capability methods do).
10→- Round trips: the tests call `verified_stmt(sql)` (the text parsed and printed back must be identical), `one_statement_parses_to(sql, canonical)` (printed text equals the canonical form) and compare the AST to the expected
  value. The text printed by `Display` follows the upstream convention of the existing nodes: keywords in upper case, single spaces, no trailing whitespace, parentheses and commas exactly as in the statements of the examples
  file; wherever the text of an example differs only in case or spacing from the printed one, the example is not the canonical form (`one_statement_parses_to`).

## Build

- Same crate (`sqlparser`) and the proc-macro crate in `derive/` (`sqlparser_derive`, the `derive-dialect` and `visitor` features). Our checks replace `tests/` with our copy (0.62.0), delete `Cargo.lock` and run every test
  function of every `tests/*.rs` file in a process of its own with `--all-features` (`cargo`, offline; the crates of 0.61.0 and 0.62.0 are cached). The test helpers live in `src/test_utils.rs` (a module of the library, not replaced):
  the new tests expect `all_dialects()` to include `TeradataDialect {}` (the new dialect `sqlparser::dialect::TeradataDialect`) and the helper `table_alias(explicit, name)` to build a `TableAlias { explicit, name, columns: vec![], at: None }`.
- A test function of ours that does not compile against your API is cut out and counts as failed; a crate that does not compile scores 0. `Display` output, `Debug`-comparable AST values (`PartialEq`) and `Span`
20→  computation (`src/ast/spans.rs`, the `Spanned` trait) are all checked by tests.

## Details the tests rely on that the other files do not show

- `Parens<T>` (see `ast-and-api-changes.rs`) also gets a constructor and a `Deref`, which the tests call directly:
  `impl<T> Parens<T> { pub fn with_empty_span(content: T) -> Self }` wraps `content` with empty opening and closing tokens (`AttachedToken::empty()`),
  and `impl<T> Deref for Parens<T> { type Target = T; }` gives access to `content`.
- `all_dialects()` in `src/test_utils.rs` gains exactly one dialect, `TeradataDialect {}` (added after `OracleDialect {}`). The new `SparkSqlDialect` is not added to it (tests count the dialects that `all_dialects_where(...)` selects).
- `TeradataDialect`: identifiers are quoted with `"` (`identifier_quote_style` returns `Some('"')`, and only `"` starts a delimited identifier, not a backtick);
  an identifier may start with a letter, `_`, `#` or `$` and continue with those or digits (so `#baz`, `$qux`, `a$1`, `a#1` are identifiers).
30→  These capability methods return `true`: `supports_group_by_expr`, `require_interval_qualifier`, `supports_comment_on`, `supports_create_table_select`,
  `supports_execute_immediate`, `supports_top_before_distinct`, `supports_window_function_null_treatment_arg`, `supports_string_literal_concatenation`;
  `supports_boolean_literals` returns `false`; every other method keeps the trait default.
- `GenericDialect` returns `true` for these new capability methods: `supports_partition_by_after_order_by`, `supports_array_join_syntax`, `supports_update_order_by`,
  `supports_key_column_option`, `supports_comma_separated_trim`, `supports_cte_without_as` (so `WITH cte (SELECT 1) ...` parses with Generic as well as Databricks),
  `supports_select_item_multi_column_alias` and `supports_xml_expressions`. The new capability methods of the `Dialect` trait default to `false`, except `supports_dollar_as_money_prefix`, which defaults to `true`.
- `TRIM(expr, characters)` with a comma parses only where `supports_comma_separated_trim()` is true. Every other dialect rejects `SELECT TRIM('xyz', 'a')` at the comma
  with `Expected: ), found: ,` (the 0.61.0 test that expected `found: 'a'` changes accordingly).
- A `TEXT` type with a modifier, such as `ID::TEXT(16777216)`, parses in every dialect (not only Snowflake) as `DataType::Custom(ObjectName [TEXT], vec!["16777216"])`;
  a plain `TEXT` stays `DataType::Text`.
40→- Some lines of `new-syntax-examples.md` are negative cases; they are marked there in square brackets.


### Turn 6 (Assistant)
[tool_request: run_terminal_command]
- command: wc -l /workspace/spec/ast-and-api-changes.rs /workspace/spec/new-syntax-examples.md /workspace/spec/RELEASE-NOTES.md /workspace/spec/README-0.62.0.md
- description: Count lines in spec files

### Turn 7 (Function)
[tool_response]
exit: 0
  7151 /workspace/spec/ast-and-api-changes.rs
   454 /workspace/spec/new-syntax-examples.md
   143 /workspace/spec/RELEASE-NOTES.md
   285 /workspace/spec/README-0.62.0.md
  8033 total


### Turn 8 (Assistant)
[tool_request: grep]
- pattern: ^(pub )?(struct|enum|type) 
- path: /workspace/spec/ast-and-api-changes.rs
[tool_request: read_file]
- target_file: /workspace/spec/RELEASE-NOTES.md

### Turn 9 (Function)
[tool_response]
1→<!--
Licensed to the Apache Software Foundation (ASF) under one
or more contributor license agreements.  See the NOTICE file
distributed with this work for additional information
regarding copyright ownership.  The ASF licenses this file
to you under the Apache License, Version 2.0 (the
"License"); you may not use this file except in compliance
with the License.  You may obtain a copy of the License at

10→  http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing,
software distributed under the License is distributed on an
"AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, either express or implied.  See the License for the
specific language governing permissions and limitations
under the License.
-->

20→# sqlparser-rs 0.62.0 Changelog

This release consists of 79 commits from 27 contributors. See credits at the end of this changelog for more information.

**Implemented enhancements:**

- feat(clickhouse): support PARTITION BY after ORDER BY and ARRAY JOIN [#2283](https://github.com/apache/datafusion-sqlparser-rs/pull/2283) (cristhiank)

**Other:**

30→- Fix panic on incomplete REGEXP/MATCH expressions in SQLite dialect [#2197](https://github.com/apache/datafusion-sqlparser-rs/pull/2197) (LucaCappelletti94)
- chore: add confirmation before tarball is released [#2208](https://github.com/apache/datafusion-sqlparser-rs/pull/2208) (milenkovicm)
- Databricks: Add support for `OPTIMIZE`, `PARTITIONED BY`, and `STRUCT` [#2170](https://github.com/apache/datafusion-sqlparser-rs/pull/2170) (funcpp)
- Fix panic in `SET AUTHORIZATION` parsing when scope modifier is missing [#2201](https://github.com/apache/datafusion-sqlparser-rs/pull/2201) (LucaCappelletti94)
- Snowflake: Add multi table insert support [#2148](https://github.com/apache/datafusion-sqlparser-rs/pull/2148) (finchxxia)
- MSSQL: Support `THROW` statement [#2202](https://github.com/apache/datafusion-sqlparser-rs/pull/2202) (guan404ming)
- Updated Fuzzer harness to address all dialects [#2203](https://github.com/apache/datafusion-sqlparser-rs/pull/2203) (RPG-Alex)
- Snowflake: Lambda functions [#2192](https://github.com/apache/datafusion-sqlparser-rs/pull/2192) (yoavcloud)
- Updated `parse_infix(..)` in `mysql.rs` and `sqlite.rs` to handle error rather than `unwrap()` [#2207](https://github.com/apache/datafusion-sqlparser-rs/pull/2207) (RPG-Alex)
- MSSQL: Add support for TRAN shorthand [#2212](https://github.com/apache/datafusion-sqlparser-rs/pull/2212) (guan404ming)
40→- Fixed select dollar column from stage for snowflake [#2165](https://github.com/apache/datafusion-sqlparser-rs/pull/2165) (romanoff)
- [PIVOT] Optional AS keyword for aliases [#2209](https://github.com/apache/datafusion-sqlparser-rs/pull/2209) (xitep)
- Fix `derive_dialect!` proc macro for use from external crates [#2219](https://github.com/apache/datafusion-sqlparser-rs/pull/2219) (alexander-beedie)
- Resolve breaking change that set "supports_lambda_functions" on `GenericDialect` [#2224](https://github.com/apache/datafusion-sqlparser-rs/pull/2224) (alexander-beedie)
- MSSQL: Add support for WAITFOR statement [#2210](https://github.com/apache/datafusion-sqlparser-rs/pull/2210) (guan404ming)
- PostgreSQL: Support PRIMARY KEY/UNIQUE USING INDEX [#2213](https://github.com/apache/datafusion-sqlparser-rs/pull/2213) (guan404ming)
- Prefer use of `peek_token_ref` over `peek_token` where valid [#2225](https://github.com/apache/datafusion-sqlparser-rs/pull/2225) (alexander-beedie)
- PostgreSQL: Support more COMMENT ON object types [#2220](https://github.com/apache/datafusion-sqlparser-rs/pull/2220) (guan404ming)
- Allow custom OptimizerHints [#2216](https://github.com/apache/datafusion-sqlparser-rs/pull/2216) (altmannmarcelo)
- Optimise out string allocations and copies in keyword lookup [#2226](https://github.com/apache/datafusion-sqlparser-rs/pull/2226) (alexander-beedie)
50→- [Oracle] Table alias for INSERTed table [#2214](https://github.com/apache/datafusion-sqlparser-rs/pull/2214) (xitep)
- Introduce `Visit::visit_select` [#2235](https://github.com/apache/datafusion-sqlparser-rs/pull/2235) (xitep)
- Add support for INTERVAL keyword as unquoted identifier in PostgreSQL [#2238](https://github.com/apache/datafusion-sqlparser-rs/pull/2238) (LucaCappelletti94)
- Redshift: support wildcard select items with alias [#2230](https://github.com/apache/datafusion-sqlparser-rs/pull/2230) (yoabot-droid)
- Snowflake: support wildcard with EXCLUDE in function arguments [#2231](https://github.com/apache/datafusion-sqlparser-rs/pull/2231) (yoabot-droid)
- MSSQL: prevent statement-starting keywords from being consumed as implicit aliases [#2233](https://github.com/apache/datafusion-sqlparser-rs/pull/2233) (yoabot-droid)
- Support parenthesized `CREATE TABLE ... (LIKE ... INCLUDING/EXCLUDING DEFAULTS)` in `PostgreSQL` [#2242](https://github.com/apache/datafusion-sqlparser-rs/pull/2242) (LucaCappelletti94)
- MSSQL: support EXEC (@sql) dynamic SQL execution [#2234](https://github.com/apache/datafusion-sqlparser-rs/pull/2234) (yoabot-droid)
- Support MySQL KEY keyword in column definitions [#2243](https://github.com/apache/datafusion-sqlparser-rs/pull/2243) (mvzink)
- Support two-argument `TRIM(string, characters)` in PostgreSQL [#2240](https://github.com/apache/datafusion-sqlparser-rs/pull/2240) (LucaCappelletti94)
60→- Add Readyset to users in README.md [#2247](https://github.com/apache/datafusion-sqlparser-rs/pull/2247) (mvzink)
- Snowflake: parse EXCLUDE column list as ObjectName to support qualified names [#2244](https://github.com/apache/datafusion-sqlparser-rs/pull/2244) (yoabot-droid)
- MSSQL: Add support for OUTPUT clause on INSERT/UPDATE/DELETE [#2228](https://github.com/apache/datafusion-sqlparser-rs/pull/2228) (guan404ming)
- Redshift: Added DISTSTYLE and DISTKEY keywords parsing [#2222](https://github.com/apache/datafusion-sqlparser-rs/pull/2222) (romanoff)
- Allow INSERT columns to be qualified [#2260](https://github.com/apache/datafusion-sqlparser-rs/pull/2260) (xitep)
- Add support for parsing COPY statements from STDIN without a semicolon [#2245](https://github.com/apache/datafusion-sqlparser-rs/pull/2245) (LucaCappelletti94)
- Fix credentials parsing for redshift [#2262](https://github.com/apache/datafusion-sqlparser-rs/pull/2262) (romanoff)
- Added SORTKEY keyword parsing for redshift queries [#2261](https://github.com/apache/datafusion-sqlparser-rs/pull/2261) (romanoff)
- Fixed transaction handling for snowflake [#2263](https://github.com/apache/datafusion-sqlparser-rs/pull/2263) (romanoff)
- Fixed COPY GRANTS clause parsing for snowflake [#2267](https://github.com/apache/datafusion-sqlparser-rs/pull/2267) (romanoff)
70→- Fixed parsing `OPTIONS(format = 'CSV')` when creating external bigquery table [#2268](https://github.com/apache/datafusion-sqlparser-rs/pull/2268) (romanoff)
- Add support for PostgreSQL LOCK TABLE [#2273](https://github.com/apache/datafusion-sqlparser-rs/pull/2273) (mjbshaw)
- add support for databricks JSON accessors [#2272](https://github.com/apache/datafusion-sqlparser-rs/pull/2272) (whirlun)
- Fixed create snapshot table for bigquery [#2269](https://github.com/apache/datafusion-sqlparser-rs/pull/2269) (romanoff)
- Fixed stage name parsing for snowflake [#2265](https://github.com/apache/datafusion-sqlparser-rs/pull/2265) (romanoff)
- Fix STORAGE LIFECYCLE POLICY for snowflake queries [#2264](https://github.com/apache/datafusion-sqlparser-rs/pull/2264) (romanoff)
- Fixed CHANGES keyword parsing for snowflake [#2266](https://github.com/apache/datafusion-sqlparser-rs/pull/2266) (romanoff)
- Add SETOF support for PostgreSQL function return types [#2217](https://github.com/apache/datafusion-sqlparser-rs/pull/2217) (fmguerreiro)
- [Oracle] Support for `INSERT INTO (<sub-query>) ...` [#2276](https://github.com/apache/datafusion-sqlparser-rs/pull/2276) (xitep)
- Fixed BACKUP parsing for redshift [#2270](https://github.com/apache/datafusion-sqlparser-rs/pull/2270) (romanoff)
80→- recursive protection for `parse_subexpr` [#2282](https://github.com/apache/datafusion-sqlparser-rs/pull/2282) (blaginin)
- Fix the tokenization of `<` edge cases [#2280](https://github.com/apache/datafusion-sqlparser-rs/pull/2280) (ayman-sigma)
- Expose values through ValueWithSpan [#2281](https://github.com/apache/datafusion-sqlparser-rs/pull/2281) (xitep)
- Enable `!` as NOT operator for Databricks dialect [#2287](https://github.com/apache/datafusion-sqlparser-rs/pull/2287) (funcpp)
- Add dollar prefix support for money constants in MSSQL [#2285](https://github.com/apache/datafusion-sqlparser-rs/pull/2285) (solontsev)
- Allow bare columns in GROUPING SETS expressions [#2288](https://github.com/apache/datafusion-sqlparser-rs/pull/2288) (funcpp)
- Enable numeric-prefix identifiers for Databricks dialect [#2290](https://github.com/apache/datafusion-sqlparser-rs/pull/2290) (funcpp)
- Enable Redshift support for specifying null treatment inside window function [#2293](https://github.com/apache/datafusion-sqlparser-rs/pull/2293) (romanb)
- Fix parsing EXECUTE (...) with a more general string expression [#2295](https://github.com/apache/datafusion-sqlparser-rs/pull/2295) (romanb)
- Support optional AS keyword in CTE definitions for Databricks [#2286](https://github.com/apache/datafusion-sqlparser-rs/pull/2286) (funcpp)
90→- MySQL: Add support for `ORDER BY` on single-table `UPDATE` [#2296](https://github.com/apache/datafusion-sqlparser-rs/pull/2296) (tpyo)
- Support multi-column aliases in SELECT items [#2289](https://github.com/apache/datafusion-sqlparser-rs/pull/2289) (funcpp)
- MySQL: Support `SHOW FULL PROCESSLIST` syntax [#2292](https://github.com/apache/datafusion-sqlparser-rs/pull/2292) (jstnd)
- PostgreSQL `ALTER FUNCTION` / `ALTER AGGREGATE` [#2248](https://github.com/apache/datafusion-sqlparser-rs/pull/2248) (LucaCappelletti94)
- Add xml '...' TypedString support for PostgreSQL [#2299](https://github.com/apache/datafusion-sqlparser-rs/pull/2299) (LucaCappelletti94)
- Add PostgreSQL Collation DDL Support [#2249](https://github.com/apache/datafusion-sqlparser-rs/pull/2249) (LucaCappelletti94)
- Fix COLLATE parsing after compound identifiers [#2294](https://github.com/apache/datafusion-sqlparser-rs/pull/2294) (romanb)
- Redshift/PostgreSQL: Parse optional implicit aliases for wildcard select items [#2300](https://github.com/apache/datafusion-sqlparser-rs/pull/2300) (yoavcloud)
- Only parse FROM identifier in CTE if using Hive [#2241](https://github.com/apache/datafusion-sqlparser-rs/pull/2241) (Viicos)
- Add SHOW CATALOGS syntax and tests [#2284](https://github.com/apache/datafusion-sqlparser-rs/pull/2284) (Smith-Cruise)
100→- Coding agents guidelines [#2298](https://github.com/apache/datafusion-sqlparser-rs/pull/2298) (yoavcloud)
- Spark SQL: Add SparkSqlDialect [#2305](https://github.com/apache/datafusion-sqlparser-rs/pull/2305) (andygrove)
- PostgreSQL: Add support for LATERAL ... WITH ORDINALITY [#2304](https://github.com/apache/datafusion-sqlparser-rs/pull/2304) (yoavcloud)
- Track `Parens<T>`'s span [#2291](https://github.com/apache/datafusion-sqlparser-rs/pull/2291) (xitep)
- Redshift: PartiQL AT <index> [#2303](https://github.com/apache/datafusion-sqlparser-rs/pull/2303) (yoavcloud)
- Snowflake: Add support for text data type modifiers [#2297](https://github.com/apache/datafusion-sqlparser-rs/pull/2297) (yoavcloud)
- PostgreSQL: Parse optimizer hints in leading comments [#2320](https://github.com/apache/datafusion-sqlparser-rs/pull/2320) (altmannmarcelo)
- Add Teradata dialect [#2309](https://github.com/apache/datafusion-sqlparser-rs/pull/2309) (iffyio)

## Credits
110→
Thank you to everyone who contributed to this release. Here is a breakdown of commits (PRs merged) per contributor.

```
    12	Andriy Romanov
     9	Luca Cappelletti
     7	xitep
     6	Guan-Ming (Wesley) Chiu
     6	Minjun Kim
     6	Yoav Cohen
120→     5	Yoabot
     4	Alexander Beedie
     3	Roman Borschel
     2	Alex
     2	Marcelo Altmann
     2	Michael Victor Zink
     1	Andy Grove
     1	Ayman Elkfrawy
     1	Cristhian Lopez
     1	Dmitrii Blaginin
130→     1	Donovan Schönknecht
     1	Filipe Guerreiro
     1	Ifeanyi Ubah
     1	Marko Milenković
     1	Michael Bradshaw
     1	Sergey Olontsev
     1	Smith Cruise
     1	Victorien
     1	finchxxia
     1	jstnd
140→     1	whirlun
```

Thank you also to everyone who contributed in other ways such as filing issues, reviewing PRs, and providing feedback on this release.


### Turn 10 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 85 matching lines
/workspace/spec/ast-and-api-changes.rs
9:pub enum AlterTableOperation {
425:pub struct CreateTable {
599:pub enum DistStyle {
614:pub enum FunctionReturnType {
627:pub struct CreateFunction {
708:pub struct CreateView {
765:pub struct CreateCollation {
778:pub enum CreateCollationDefinition {
798:pub struct AlterCollation {
809:pub enum AlterCollationOperation {
846:pub struct AlterFunction {
867:pub enum AlterFunctionKind {
878:pub enum AlterFunctionOperation {
911:pub enum AlterFunctionAction {
945:pub struct Insert {
1035:pub struct Delete {
1066:pub struct Update {
1100:pub struct Merge {
1129:pub enum OutputClause {
1159:pub struct MultiTableInsertWhenClause {
1175:pub struct MultiTableInsertIntoClause {
1188:pub struct MultiTableInsertValues {
1197:pub enum MultiTableInsertValue {
1210:pub enum MultiTableInsertType {
1227:pub enum KeyValueOptionKind {
1267:pub struct CreateTableBuilder {
1393:pub struct Parens<T> {
1407:pub enum CastFormat {
1418:pub enum JsonPathElem {
1457:pub enum CeilFloorKind {
1464:pub enum Expr {
1973:pub struct LambdaFunction {
1986:pub struct LambdaFunctionParameter {
1998:pub enum CommentObject {
2043:pub struct ThrowStatement {
2056:pub enum Set {
2158:pub enum Statement {
3560:pub struct Lock {
3575:pub struct LockTableTarget {
3591:pub enum LockTableMode {
3614:pub enum BeginTransactionKind {
3628:pub struct TableAliasWithoutColumns {
3639:pub enum FetchDirection {
3689:pub enum FunctionArgExpr {
3706:pub enum FunctionArgumentClause {
3755:pub enum ObjectType {
3789:pub enum HiveIOFormat {
3820:pub enum CopyLegacyOption {
3913:pub struct FileSize {
3924:pub enum ArgMode {
3941:pub enum FunctionSetValue {
3956:pub struct FunctionDefinitionSetParam {
3969:pub struct StorageLifecyclePolicy {
3982:pub struct ShowStatementOptions {
3999:pub enum TableObject {
4032:pub enum WaitForType {
4045:pub struct WaitForStatement {
4058:pub struct AlterUserAddMfaMethodOtp {
4072:pub struct VacuumStatement {
4099:pub struct OptimizerHint {
4123:pub enum SetExpr {
4162:pub struct Select {
4231:pub enum SelectItem {
4261:pub struct WildcardAdditionalOptions {
4294:pub enum ExcludeSelectItem {
4315:pub enum TableFactor {
4594:pub struct TableSampleSeed {
4605:pub struct TableSampleBucket {
4618:pub struct TableAlias {
4639:pub enum TableVersion {
4677:pub enum JoinOperator {
4737:pub struct Values {
4755:pub struct JsonTableNestedColumn {
4772:pub struct JsonTableNamedColumn {
4793:pub enum JsonTableColumnErrorHandling {
4808:pub enum TableConstraint {
4897:pub struct ConstraintUsingIndex {
4907:pub struct ValueWithSpan {
4918:pub enum Value {
4993:pub struct ClickHouseDialect {}
5132:pub struct HiveDialect {}
6817:pub struct MsSqlDialect {}
6966:pub struct MySqlDialect {}
7039:pub struct SparkSqlDialect;
7045:pub struct TeradataDialect;
</workspace_result>

### Turn 11 (Assistant)
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 1
- limit: 1400

### Turn 12 (Function)
[tool_response]
1→// Type-level changes between sqlparser-rs 0.61.0 and 0.62.0: every public enum/struct/type/trait/const (with its doc comments and attributes) that was added or changed, per file.
// Method bodies and Display implementations are not shown.

// ===== src/ast/ddl.rs =====
/// An `ALTER TABLE` (`Statement::AlterTable`) operation
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterTableOperation {
10→    /// `ADD <table_constraint> [NOT VALID]`
    AddConstraint {
        /// The table constraint to add.
        constraint: TableConstraint,
        /// Whether the constraint should be marked `NOT VALID`.
        not_valid: bool,
    },
    /// `ADD [COLUMN] [IF NOT EXISTS] <column_def>`
    AddColumn {
        /// `[COLUMN]`.
20→        column_keyword: bool,
        /// `[IF NOT EXISTS]`
        if_not_exists: bool,
        /// <column_def>.
        column_def: ColumnDef,
        /// MySQL `ALTER TABLE` only  [FIRST | AFTER column_name]
        column_position: Option<MySQLColumnPosition>,
    },
    /// `ADD PROJECTION [IF NOT EXISTS] name ( SELECT <COLUMN LIST EXPR> [GROUP BY] [ORDER BY])`
    ///
30→    /// Note: this is a ClickHouse-specific operation.
    /// Please refer to [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/projection#add-projection)
    AddProjection {
        /// Whether `IF NOT EXISTS` was specified.
        if_not_exists: bool,
        /// Name of the projection to add.
        name: Ident,
        /// The projection's select clause.
        select: ProjectionSelect,
    },
40→    /// `DROP PROJECTION [IF EXISTS] name`
    ///
    /// Note: this is a ClickHouse-specific operation.
    /// Please refer to [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/projection#drop-projection)
    DropProjection {
        /// Whether `IF EXISTS` was specified.
        if_exists: bool,
        /// Name of the projection to drop.
        name: Ident,
    },
50→    /// `MATERIALIZE PROJECTION [IF EXISTS] name [IN PARTITION partition_name]`
    ///
    ///  Note: this is a ClickHouse-specific operation.
    /// Please refer to [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/projection#materialize-projection)
    MaterializeProjection {
        /// Whether `IF EXISTS` was specified.
        if_exists: bool,
        /// Name of the projection to materialize.
        name: Ident,
        /// Optional partition name to operate on.
60→        partition: Option<Ident>,
    },
    /// `CLEAR PROJECTION [IF EXISTS] name [IN PARTITION partition_name]`
    ///
    /// Note: this is a ClickHouse-specific operation.
    /// Please refer to [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/projection#clear-projection)
    ClearProjection {
        /// Whether `IF EXISTS` was specified.
        if_exists: bool,
        /// Name of the projection to clear.
70→        name: Ident,
        /// Optional partition name to operate on.
        partition: Option<Ident>,
    },
    /// `DISABLE ROW LEVEL SECURITY`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    /// Please refer to [PostgreSQL documentation](https://www.postgresql.org/docs/current/sql-altertable.html)
    DisableRowLevelSecurity,
    /// `DISABLE RULE rewrite_rule_name`
80→    ///
    /// Note: this is a PostgreSQL-specific operation.
    DisableRule {
        /// Name of the rule to disable.
        name: Ident,
    },
    /// `DISABLE TRIGGER [ trigger_name | ALL | USER ]`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    DisableTrigger {
90→        /// Name of the trigger to disable (or ALL/USER).
        name: Ident,
    },
    /// `DROP CONSTRAINT [ IF EXISTS ] <name>`
    DropConstraint {
        /// `IF EXISTS` flag for dropping the constraint.
        if_exists: bool,
        /// Name of the constraint to drop.
        name: Ident,
        /// Optional drop behavior (`CASCADE`/`RESTRICT`).
100→        drop_behavior: Option<DropBehavior>,
    },
    /// `DROP [ COLUMN ] [ IF EXISTS ] <column_name> [ , <column_name>, ... ] [ CASCADE ]`
    DropColumn {
        /// Whether the `COLUMN` keyword was present.
        has_column_keyword: bool,
        /// Names of columns to drop.
        column_names: Vec<Ident>,
        /// Whether `IF EXISTS` was specified for the columns.
        if_exists: bool,
110→        /// Optional drop behavior for the column removal.
        drop_behavior: Option<DropBehavior>,
    },
    /// `ATTACH PART|PARTITION <partition_expr>`
    /// Note: this is a ClickHouse-specific operation, please refer to
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/partition#attach-partitionpart)
    AttachPartition {
        // PART is not a short form of PARTITION, it's a separate keyword
        // which represents a physical file on disk and partition is a logical entity.
        /// Partition expression to attach.
120→        partition: Partition,
    },
    /// `DETACH PART|PARTITION <partition_expr>`
    /// Note: this is a ClickHouse-specific operation, please refer to
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/partition#detach-partitionpart)
    DetachPartition {
        // See `AttachPartition` for more details
        /// Partition expression to detach.
        partition: Partition,
    },
130→    /// `FREEZE PARTITION <partition_expr>`
    /// Note: this is a ClickHouse-specific operation, please refer to
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/partition#freeze-partition)
    FreezePartition {
        /// Partition to freeze.
        partition: Partition,
        /// Optional name for the freeze operation.
        with_name: Option<Ident>,
    },
    /// `UNFREEZE PARTITION <partition_expr>`
140→    /// Note: this is a ClickHouse-specific operation, please refer to
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/alter/partition#unfreeze-partition)
    UnfreezePartition {
        /// Partition to unfreeze.
        partition: Partition,
        /// Optional name associated with the unfreeze operation.
        with_name: Option<Ident>,
    },
    /// `DROP PRIMARY KEY`
    ///
150→    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/alter-table.html)
    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/constraints-drop)
    DropPrimaryKey {
        /// Optional drop behavior for the primary key (`CASCADE`/`RESTRICT`).
        drop_behavior: Option<DropBehavior>,
    },
    /// `DROP FOREIGN KEY <fk_symbol>`
    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/alter-table.html)
    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/constraints-drop)
160→    DropForeignKey {
        /// Foreign key symbol/name to drop.
        name: Ident,
        /// Optional drop behavior for the foreign key.
        drop_behavior: Option<DropBehavior>,
    },
    /// `DROP INDEX <index_name>`
    ///
    /// [MySQL]: https://dev.mysql.com/doc/refman/8.4/en/alter-table.html
    DropIndex {
170→        /// Name of the index to drop.
        name: Ident,
    },
    /// `ENABLE ALWAYS RULE rewrite_rule_name`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    EnableAlwaysRule {
        /// Name of the rule to enable.
        name: Ident,
    },
180→    /// `ENABLE ALWAYS TRIGGER trigger_name`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    EnableAlwaysTrigger {
        /// Name of the trigger to enable.
        name: Ident,
    },
    /// `ENABLE REPLICA RULE rewrite_rule_name`
    ///
    /// Note: this is a PostgreSQL-specific operation.
190→    EnableReplicaRule {
        /// Name of the replica rule to enable.
        name: Ident,
    },
    /// `ENABLE REPLICA TRIGGER trigger_name`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    EnableReplicaTrigger {
        /// Name of the replica trigger to enable.
        name: Ident,
200→    },
    /// `ENABLE ROW LEVEL SECURITY`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    /// Please refer to [PostgreSQL documentation](https://www.postgresql.org/docs/current/sql-altertable.html)
    EnableRowLevelSecurity,
    /// `FORCE ROW LEVEL SECURITY`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    /// Please refer to [PostgreSQL documentation](https://www.postgresql.org/docs/current/sql-altertable.html)
210→    ForceRowLevelSecurity,
    /// `NO FORCE ROW LEVEL SECURITY`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    /// Please refer to [PostgreSQL documentation](https://www.postgresql.org/docs/current/sql-altertable.html)
    NoForceRowLevelSecurity,
    /// `ENABLE RULE rewrite_rule_name`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    EnableRule {
220→        /// Name of the rule to enable.
        name: Ident,
    },
    /// `ENABLE TRIGGER [ trigger_name | ALL | USER ]`
    ///
    /// Note: this is a PostgreSQL-specific operation.
    EnableTrigger {
        /// Name of the trigger to enable (or ALL/USER).
        name: Ident,
    },
230→    /// `RENAME TO PARTITION (partition=val)`
    RenamePartitions {
        /// Old partition expressions to be renamed.
        old_partitions: Vec<Expr>,
        /// New partition expressions corresponding to the old ones.
        new_partitions: Vec<Expr>,
    },
    /// REPLICA IDENTITY { DEFAULT | USING INDEX index_name | FULL | NOTHING }
    ///
    /// Note: this is a PostgreSQL-specific operation.
240→    /// Please refer to [PostgreSQL documentation](https://www.postgresql.org/docs/current/sql-altertable.html)
    ReplicaIdentity {
        /// Replica identity setting to apply.
        identity: ReplicaIdentity,
    },
    /// Add Partitions
    AddPartitions {
        /// Whether `IF NOT EXISTS` was present when adding partitions.
        if_not_exists: bool,
        /// New partitions to add.
250→        new_partitions: Vec<Partition>,
    },
    /// `DROP PARTITIONS ...` / drop partitions from the table.
    DropPartitions {
        /// Partitions to drop (expressions).
        partitions: Vec<Expr>,
        /// Whether `IF EXISTS` was specified for dropping partitions.
        if_exists: bool,
    },
    /// `RENAME [ COLUMN ] <old_column_name> TO <new_column_name>`
260→    RenameColumn {
        /// Existing column name to rename.
        old_column_name: Ident,
        /// New column name.
        new_column_name: Ident,
    },
    /// `RENAME TO <table_name>`
    RenameTable {
        /// The new table name or renaming kind.
        table_name: RenameTableNameKind,
270→    },
    // CHANGE [ COLUMN ] <old_name> <new_name> <data_type> [ <options> ]
    /// Change an existing column's name, type, and options.
    ChangeColumn {
        /// Old column name.
        old_name: Ident,
        /// New column name.
        new_name: Ident,
        /// New data type for the column.
        data_type: DataType,
280→        /// Column options to apply after the change.
        options: Vec<ColumnOption>,
        /// MySQL-specific column position (`FIRST`/`AFTER`).
        column_position: Option<MySQLColumnPosition>,
    },
    // CHANGE [ COLUMN ] <col_name> <data_type> [ <options> ]
    /// Modify an existing column's type and options.
    ModifyColumn {
        /// Column name to modify.
        col_name: Ident,
290→        /// New data type for the column.
        data_type: DataType,
        /// Column options to set.
        options: Vec<ColumnOption>,
        /// MySQL-specific column position (`FIRST`/`AFTER`).
        column_position: Option<MySQLColumnPosition>,
    },
    /// `RENAME CONSTRAINT <old_constraint_name> TO <new_constraint_name>`
    ///
    /// Note: this is a PostgreSQL-specific operation.
300→    /// Rename a constraint on the table.
    RenameConstraint {
        /// Existing constraint name.
        old_name: Ident,
        /// New constraint name.
        new_name: Ident,
    },
    /// `ALTER [ COLUMN ]`
    /// Alter a specific column with the provided operation.
    AlterColumn {
310→        /// The column to alter.
        column_name: Ident,
        /// Operation to apply to the column.
        op: AlterColumnOperation,
    },
    /// 'SWAP WITH <table_name>'
    ///
    /// Note: this is Snowflake specific <https://docs.snowflake.com/en/sql-reference/sql/alter-table>
    SwapWith {
        /// Table name to swap with.
320→        table_name: ObjectName,
    },
    /// 'SET TBLPROPERTIES ( { property_key [ = ] property_val } [, ...] )'
    SetTblProperties {
        /// Table properties specified as SQL options.
        table_properties: Vec<SqlOption>,
    },
    /// `OWNER TO { <new_owner> | CURRENT_ROLE | CURRENT_USER | SESSION_USER }`
    ///
    /// Note: this is PostgreSQL-specific <https://www.postgresql.org/docs/current/sql-altertable.html>
330→    OwnerTo {
        /// The new owner to assign to the table.
        new_owner: Owner,
    },
    /// Snowflake table clustering options
    /// <https://docs.snowflake.com/en/sql-reference/sql/alter-table#clustering-actions-clusteringaction>
    ClusterBy {
        /// Expressions used for clustering the table.
        exprs: Vec<Expr>,
    },
340→    /// Remove the clustering key from the table.
    DropClusteringKey,
    /// Redshift `ALTER SORTKEY (column_list)`
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_ALTER_TABLE.html>
    AlterSortKey {
        /// Column references in the sort key.
        columns: Vec<Expr>,
    },
    /// Suspend background reclustering operations.
    SuspendRecluster,
350→    /// Resume background reclustering operations.
    ResumeRecluster,
    /// `REFRESH [ '<subpath>' ]`
    ///
    /// Note: this is Snowflake specific for dynamic/external tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/alter-dynamic-table>
    /// <https://docs.snowflake.com/en/sql-reference/sql/alter-external-table>
    Refresh {
        /// Optional subpath for external table refresh
        subpath: Option<String>,
360→    },
    /// `SUSPEND`
    ///
    /// Note: this is Snowflake specific for dynamic tables <https://docs.snowflake.com/en/sql-reference/sql/alter-table>
    Suspend,
    /// `RESUME`
    ///
    /// Note: this is Snowflake specific for dynamic tables <https://docs.snowflake.com/en/sql-reference/sql/alter-table>
    Resume,
    /// `ALGORITHM [=] { DEFAULT | INSTANT | INPLACE | COPY }`
370→    ///
    /// [MySQL]-specific table alter algorithm.
    ///
    /// [MySQL]: https://dev.mysql.com/doc/refman/8.4/en/alter-table.html
    Algorithm {
        /// Whether the `=` sign was used (`ALGORITHM = ...`).
        equals: bool,
        /// The algorithm to use for the alter operation (MySQL-specific).
        algorithm: AlterTableAlgorithm,
    },
380→
    /// `LOCK [=] { DEFAULT | NONE | SHARED | EXCLUSIVE }`
    ///
    /// [MySQL]-specific table alter lock.
    ///
    /// [MySQL]: https://dev.mysql.com/doc/refman/8.4/en/alter-table.html
    Lock {
        /// Whether the `=` sign was used (`LOCK = ...`).
        equals: bool,
        /// The locking behavior to apply (MySQL-specific).
390→        lock: AlterTableLock,
    },
    /// `AUTO_INCREMENT [=] <value>`
    ///
    /// [MySQL]-specific table option for raising current auto increment value.
    ///
    /// [MySQL]: https://dev.mysql.com/doc/refman/8.4/en/alter-table.html
    AutoIncrement {
        /// Whether the `=` sign was used (`AUTO_INCREMENT = ...`).
        equals: bool,
400→        /// Value to set for the auto-increment counter.
        value: ValueWithSpan,
    },
    /// `VALIDATE CONSTRAINT <name>`
    ValidateConstraint {
        /// Name of the constraint to validate.
        name: Ident,
    },
    /// Arbitrary parenthesized `SET` options.
    ///
410→    /// Example:
    /// ```sql
    /// SET (scale_factor = 0.01, threshold = 500)`
    /// ```
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-altertable.html)
    SetOptionsParens {
        /// Parenthesized options supplied to `SET (...)`.
        options: Vec<SqlOption>,
    },
}
420→
/// CREATE TABLE statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateTable {
    /// `OR REPLACE` clause
    pub or_replace: bool,
    /// `TEMP` or `TEMPORARY` clause
    pub temporary: bool,
430→    /// `EXTERNAL` clause
    pub external: bool,
    /// `DYNAMIC` clause
    pub dynamic: bool,
    /// `GLOBAL` clause
    pub global: Option<bool>,
    /// `IF NOT EXISTS` clause
    pub if_not_exists: bool,
    /// `TRANSIENT` clause
    pub transient: bool,
440→    /// `VOLATILE` clause
    pub volatile: bool,
    /// `ICEBERG` clause
    pub iceberg: bool,
    /// `SNAPSHOT` clause
    /// <https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_snapshot_table_statement>
    pub snapshot: bool,
    /// Table name
    #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
    pub name: ObjectName,
450→    /// Column definitions
    pub columns: Vec<ColumnDef>,
    /// Table constraints
    pub constraints: Vec<TableConstraint>,
    /// Hive-specific distribution style
    pub hive_distribution: HiveDistributionStyle,
    /// Hive-specific formats like `ROW FORMAT DELIMITED` or `ROW FORMAT SERDE 'serde_class' WITH SERDEPROPERTIES (...)`
    pub hive_formats: Option<HiveFormat>,
    /// Table options
    pub table_options: CreateTableOptions,
460→    /// General comment for the table
    pub file_format: Option<FileFormat>,
    /// Location of the table data
    pub location: Option<String>,
    /// Query used to populate the table
    pub query: Option<Box<Query>>,
    /// If the table should be created without a rowid (SQLite)
    pub without_rowid: bool,
    /// `LIKE` clause
    pub like: Option<CreateTableLikeKind>,
470→    /// `CLONE` clause
    pub clone: Option<ObjectName>,
    /// Table version (for systems that support versioned tables)
    pub version: Option<TableVersion>,
    /// For Hive dialect, the table comment is after the column definitions without `=`,
    /// so the `comment` field is optional and different than the comment field in the general options list.
    /// [Hive](https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL#LanguageManualDDL-CreateTable)
    pub comment: Option<CommentDef>,
    /// ClickHouse "ON COMMIT" clause:
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/table/>
480→    pub on_commit: Option<OnCommit>,
    /// ClickHouse "ON CLUSTER" clause:
    /// <https://clickhouse.com/docs/en/sql-reference/distributed-ddl/>
    pub on_cluster: Option<Ident>,
    /// ClickHouse "PRIMARY KEY " clause.
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/table/>
    pub primary_key: Option<Box<Expr>>,
    /// ClickHouse "ORDER BY " clause. Note that omitted ORDER BY is different
    /// than empty (represented as ()), the latter meaning "no sorting".
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/table/>
490→    pub order_by: Option<OneOrManyWithParens<Expr>>,
    /// BigQuery: A partition expression for the table.
    /// <https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#partition_expression>
    pub partition_by: Option<Box<Expr>>,
    /// BigQuery: Table clustering column list.
    /// <https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#table_option_list>
    /// Snowflake: Table clustering list which contains base column, expressions on base columns.
    /// <https://docs.snowflake.com/en/user-guide/tables-clustering-keys#defining-a-clustering-key-for-a-table>
    pub cluster_by: Option<WrappedCollection<Vec<Expr>>>,
    /// Hive: Table clustering column list.
500→    /// <https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL#LanguageManualDDL-CreateTable>
    pub clustered_by: Option<ClusteredBy>,
    /// Postgres `INHERITs` clause, which contains the list of tables from which
    /// the new table inherits.
    /// <https://www.postgresql.org/docs/current/ddl-inherit.html>
    /// <https://www.postgresql.org/docs/current/sql-createtable.html#SQL-CREATETABLE-PARMS-INHERITS>
    pub inherits: Option<Vec<ObjectName>>,
    /// PostgreSQL `PARTITION OF` clause to create a partition of a parent table.
    /// Contains the parent table name.
    /// <https://www.postgresql.org/docs/current/sql-createtable.html>
510→    #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
    pub partition_of: Option<ObjectName>,
    /// PostgreSQL partition bound specification for PARTITION OF.
    /// <https://www.postgresql.org/docs/current/sql-createtable.html>
    pub for_values: Option<ForValues>,
    /// SQLite "STRICT" clause.
    /// if the "STRICT" table-option keyword is added to the end, after the closing ")",
    /// then strict typing rules apply to that table.
    pub strict: bool,
    /// Snowflake "COPY GRANTS" clause
520→    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub copy_grants: bool,
    /// Snowflake "ENABLE_SCHEMA_EVOLUTION" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub enable_schema_evolution: Option<bool>,
    /// Snowflake "CHANGE_TRACKING" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub change_tracking: Option<bool>,
    /// Snowflake "DATA_RETENTION_TIME_IN_DAYS" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
530→    pub data_retention_time_in_days: Option<u64>,
    /// Snowflake "MAX_DATA_EXTENSION_TIME_IN_DAYS" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub max_data_extension_time_in_days: Option<u64>,
    /// Snowflake "DEFAULT_DDL_COLLATION" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub default_ddl_collation: Option<String>,
    /// Snowflake "WITH AGGREGATION POLICY" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_aggregation_policy: Option<ObjectName>,
540→    /// Snowflake "WITH ROW ACCESS POLICY" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Snowflake `WITH STORAGE LIFECYCLE POLICY` clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_storage_lifecycle_policy: Option<StorageLifecyclePolicy>,
    /// Snowflake "WITH TAG" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_tags: Option<Vec<Tag>>,
    /// Snowflake "EXTERNAL_VOLUME" clause for Iceberg tables
550→    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub external_volume: Option<String>,
    /// Snowflake "BASE_LOCATION" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub base_location: Option<String>,
    /// Snowflake "CATALOG" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub catalog: Option<String>,
    /// Snowflake "CATALOG_SYNC" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
560→    pub catalog_sync: Option<String>,
    /// Snowflake "STORAGE_SERIALIZATION_POLICY" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub storage_serialization_policy: Option<StorageSerializationPolicy>,
    /// Snowflake "TARGET_LAG" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub target_lag: Option<String>,
    /// Snowflake "WAREHOUSE" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub warehouse: Option<Ident>,
570→    /// Snowflake "REFRESH_MODE" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub refresh_mode: Option<RefreshModeKind>,
    /// Snowflake "INITIALIZE" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub initialize: Option<InitializeKind>,
    /// Snowflake "REQUIRE USER" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub require_user: bool,
    /// Redshift `DISTSTYLE` option
580→    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub diststyle: Option<DistStyle>,
    /// Redshift `DISTKEY` option
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub distkey: Option<Expr>,
    /// Redshift `SORTKEY` option
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub sortkey: Option<Vec<Expr>>,
    /// Redshift `BACKUP` option: `BACKUP { YES | NO }`
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
590→    pub backup: Option<bool>,
}

/// Redshift distribution style for `CREATE TABLE`.
///
/// See [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum DistStyle {
600→    /// `DISTSTYLE AUTO`
    Auto,
    /// `DISTSTYLE EVEN`
    Even,
    /// `DISTSTYLE KEY`
    Key,
    /// `DISTSTYLE ALL`
    All,
}

610→/// The return type of a `CREATE FUNCTION` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionReturnType {
    /// `RETURNS <type>`
    DataType(DataType),
    /// `RETURNS SETOF <type>`
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
620→    SetOf(DataType),
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// CREATE FUNCTION statement
pub struct CreateFunction {
    /// True if this is a `CREATE OR ALTER FUNCTION` statement
    ///
630→    /// [MsSql](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-function-transact-sql?view=sql-server-ver16#or-alter)
    pub or_alter: bool,
    /// True if this is a `CREATE OR REPLACE FUNCTION` statement
    pub or_replace: bool,
    /// True if this is a `CREATE TEMPORARY FUNCTION` statement
    pub temporary: bool,
    /// True if this is a `CREATE IF NOT EXISTS FUNCTION` statement
    pub if_not_exists: bool,
    /// Name of the function to be created.
    pub name: ObjectName,
640→    /// List of arguments for the function.
    pub args: Option<Vec<OperateFunctionArg>>,
    /// The return type of the function.
    pub return_type: Option<FunctionReturnType>,
    /// The expression that defines the function.
    ///
    /// Examples:
    /// ```sql
    /// AS ((SELECT 1))
    /// AS "console.log();"
650→    /// ```
    pub function_body: Option<CreateFunctionBody>,
    /// Behavior attribute for the function
    ///
    /// IMMUTABLE | STABLE | VOLATILE
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub behavior: Option<FunctionBehavior>,
    /// CALLED ON NULL INPUT | RETURNS NULL ON NULL INPUT | STRICT
    ///
660→    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub called_on_null: Option<FunctionCalledOnNull>,
    /// PARALLEL { UNSAFE | RESTRICTED | SAFE }
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub parallel: Option<FunctionParallel>,
    /// SECURITY { DEFINER | INVOKER }
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub security: Option<FunctionSecurity>,
670→    /// SET configuration_parameter clauses
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub set_params: Vec<FunctionDefinitionSetParam>,
    /// USING ... (Hive only)
    pub using: Option<CreateFunctionUsing>,
    /// Language used in a UDF definition.
    ///
    /// Example:
    /// ```sql
680→    /// CREATE FUNCTION foo() LANGUAGE js AS "console.log();"
    /// ```
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_a_javascript_udf)
    pub language: Option<Ident>,
    /// Determinism keyword used for non-sql UDF definitions.
    ///
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11)
    pub determinism_specifier: Option<FunctionDeterminismSpecifier>,
    /// List of options for creating the function.
    ///
690→    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11)
    pub options: Option<Vec<SqlOption>>,
    /// Connection resource for a remote function.
    ///
    /// Example:
    /// ```sql
    /// CREATE FUNCTION foo()
    /// RETURNS FLOAT64
    /// REMOTE WITH CONNECTION us.myconnection
    /// ```
700→    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_a_remote_function)
    pub remote_connection: Option<ObjectName>,
}

/// CREATE VIEW statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateView {
    /// True if this is a `CREATE OR ALTER VIEW` statement
710→    ///
    /// [MsSql](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-view-transact-sql)
    pub or_alter: bool,
    /// The `OR REPLACE` clause is used to re-create the view if it already exists.
    pub or_replace: bool,
    /// if true, has MATERIALIZED view modifier
    pub materialized: bool,
    /// Snowflake: SECURE view modifier
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-view#syntax>
    pub secure: bool,
720→    /// View name
    pub name: ObjectName,
    /// If `if_not_exists` is true, this flag is set to true if the view name comes before the `IF NOT EXISTS` clause.
    /// Example:
    /// ```sql
    /// CREATE VIEW myview IF NOT EXISTS AS SELECT 1`
    ///  ```
    /// Otherwise, the flag is set to false if the view name comes after the clause
    /// Example:
    /// ```sql
730→    /// CREATE VIEW IF NOT EXISTS myview AS SELECT 1`
    ///  ```
    pub name_before_not_exists: bool,
    /// Optional column definitions
    pub columns: Vec<ViewColumnDef>,
    /// The query that defines the view.
    pub query: Box<Query>,
    /// Table options (e.g., WITH (..), OPTIONS (...))
    pub options: CreateTableOptions,
    /// BigQuery: CLUSTER BY columns
740→    pub cluster_by: Vec<Ident>,
    /// Snowflake: Views can have comments in Snowflake.
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-view#syntax>
    pub comment: Option<String>,
    /// if true, has RedShift [`WITH NO SCHEMA BINDING`] clause <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_VIEW.html>
    pub with_no_schema_binding: bool,
    /// if true, has SQLite `IF NOT EXISTS` clause <https://www.sqlite.org/lang_createview.html>
    pub if_not_exists: bool,
    /// if true, has SQLite `TEMP` or `TEMPORARY` clause <https://www.sqlite.org/lang_createview.html>
    pub temporary: bool,
750→    /// Snowflake: `COPY GRANTS` clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-view>
    pub copy_grants: bool,
    /// if not None, has Clickhouse `TO` clause, specify the table into which to insert results
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/view#materialized-view>
    pub to: Option<ObjectName>,
    /// MySQL: Optional parameters for the view algorithm, definer, and security context
    pub params: Option<CreateViewParams>,
}

760→/// CREATE COLLATION statement.
/// Note: this is a PostgreSQL-specific statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateCollation {
    /// Whether `IF NOT EXISTS` was specified.
    pub if_not_exists: bool,
    /// Name of the collation being created.
    pub name: ObjectName,
770→    /// Source definition for the collation.
    pub definition: CreateCollationDefinition,
}

/// Definition forms supported by `CREATE COLLATION`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CreateCollationDefinition {
    /// Create from an existing collation.
780→    ///
    /// ```sql
    /// CREATE COLLATION name FROM existing_collation
    /// ```
    From(ObjectName),
    /// Create with an option list.
    ///
    /// ```sql
    /// CREATE COLLATION name (key = value, ...)
    /// ```
790→    Options(Vec<SqlOption>),
}

/// ALTER COLLATION statement.
/// Note: this is a PostgreSQL-specific statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterCollation {
    /// Name of the collation being altered.
800→    pub name: ObjectName,
    /// The operation to perform on the collation.
    pub operation: AlterCollationOperation,
}

/// Operations supported by `ALTER COLLATION`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterCollationOperation {
810→    /// Rename the collation.
    ///
    /// ```sql
    /// ALTER COLLATION name RENAME TO new_name
    /// ```
    RenameTo {
        /// New collation name.
        new_name: Ident,
    },
    /// Change the collation owner.
820→    ///
    /// ```sql
    /// ALTER COLLATION name OWNER TO role_name
    /// ```
    OwnerTo(Owner),
    /// Move the collation to another schema.
    ///
    /// ```sql
    /// ALTER COLLATION name SET SCHEMA new_schema
    /// ```
830→    SetSchema {
        /// Target schema name.
        schema_name: ObjectName,
    },
    /// Refresh collation version metadata.
    ///
    /// ```sql
    /// ALTER COLLATION name REFRESH VERSION
    /// ```
    RefreshVersion,
840→}

/// `ALTER FUNCTION` / `ALTER AGGREGATE` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterFunction {
    /// Object type being altered.
    pub kind: AlterFunctionKind,
    /// Function or aggregate signature.
850→    pub function: FunctionDesc,
    /// `ORDER BY` argument list for aggregate signatures.
    ///
    /// This is only used for `ALTER AGGREGATE`.
    pub aggregate_order_by: Option<Vec<OperateFunctionArg>>,
    /// Whether the aggregate signature uses `*`.
    ///
    /// This is only used for `ALTER AGGREGATE`.
    pub aggregate_star: bool,
    /// Operation applied to the object.
860→    pub operation: AlterFunctionOperation,
}

/// Function-like object type used by [`AlterFunction`].
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterFunctionKind {
    /// `FUNCTION`
    Function,
870→    /// `AGGREGATE`
    Aggregate,
}

/// Operation for `ALTER FUNCTION` / `ALTER AGGREGATE`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterFunctionOperation {
    /// `RENAME TO new_name`
880→    RenameTo {
        /// New unqualified function or aggregate name.
        new_name: Ident,
    },
    /// `OWNER TO { new_owner | CURRENT_ROLE | CURRENT_USER | SESSION_USER }`
    OwnerTo(Owner),
    /// `SET SCHEMA schema_name`
    SetSchema {
        /// The target schema name.
        schema_name: ObjectName,
890→    },
    /// `[ NO ] DEPENDS ON EXTENSION extension_name`
    DependsOnExtension {
        /// `true` when `NO DEPENDS ON EXTENSION`.
        no: bool,
        /// Extension name.
        extension_name: ObjectName,
    },
    /// `action [ ... ] [ RESTRICT ]` (function only).
    Actions {
900→        /// One or more function actions.
        actions: Vec<AlterFunctionAction>,
        /// Whether `RESTRICT` is present.
        restrict: bool,
    },
}

/// Function action in `ALTER FUNCTION ... action [ ... ] [ RESTRICT ]`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
910→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterFunctionAction {
    /// `CALLED ON NULL INPUT` / `RETURNS NULL ON NULL INPUT` / `STRICT`
    CalledOnNull(FunctionCalledOnNull),
    /// `IMMUTABLE` / `STABLE` / `VOLATILE`
    Behavior(FunctionBehavior),
    /// `[ NOT ] LEAKPROOF`
    Leakproof(bool),
    /// `[ EXTERNAL ] SECURITY { DEFINER | INVOKER }`
    Security {
920→        /// Whether the optional `EXTERNAL` keyword was present.
        external: bool,
        /// Security mode.
        security: FunctionSecurity,
    },
    /// `PARALLEL { UNSAFE | RESTRICTED | SAFE }`
    Parallel(FunctionParallel),
    /// `COST execution_cost`
    Cost(Expr),
    /// `ROWS result_rows`
930→    Rows(Expr),
    /// `SUPPORT support_function`
    Support(ObjectName),
    /// `SET configuration_parameter { TO | = } { value | DEFAULT }`
    /// or `SET configuration_parameter FROM CURRENT`
    Set(FunctionDefinitionSetParam),
    /// `RESET configuration_parameter` or `RESET ALL`
    Reset(ResetConfig),
}

940→// ===== src/ast/dml.rs =====
/// INSERT statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Insert {
    /// Token for the `INSERT` keyword (or its substitutes)
    pub insert_token: AttachedToken,
    /// Query optimizer hints
    ///
950→    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hints: Vec<OptimizerHint>,
    /// Only for Sqlite
    pub or: Option<SqliteOnConflict>,
    /// Only for mysql
    pub ignore: bool,
    /// INTO - optional keyword
    pub into: bool,
    /// TABLE
960→    pub table: TableObject,
    /// `table_name as foo` (for PostgreSQL)
    /// `table_name foo` (for Oracle)
    pub table_alias: Option<TableAliasWithoutColumns>,
    /// COLUMNS
    pub columns: Vec<ObjectName>,
    /// Overwrite (Hive)
    pub overwrite: bool,
    /// A SQL query that specifies what to insert
    pub source: Option<Box<Query>>,
970→    /// MySQL `INSERT INTO ... SET`
    /// See: <https://dev.mysql.com/doc/refman/8.4/en/insert.html>
    pub assignments: Vec<Assignment>,
    /// partitioned insert (Hive)
    pub partitioned: Option<Vec<Expr>>,
    /// Columns defined after PARTITION
    pub after_columns: Vec<Ident>,
    /// whether the insert has the table keyword (Hive)
    pub has_table_keyword: bool,
    /// ON INSERT
980→    pub on: Option<OnInsert>,
    /// RETURNING
    pub returning: Option<Vec<SelectItem>>,
    /// OUTPUT (MSSQL)
    /// See <https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql>
    pub output: Option<OutputClause>,
    /// Only for mysql
    pub replace_into: bool,
    /// Only for mysql
    pub priority: Option<MysqlInsertPriority>,
990→    /// Only for mysql
    pub insert_alias: Option<InsertAliases>,
    /// Settings used for ClickHouse.
    ///
    /// ClickHouse syntax: `INSERT INTO tbl SETTINGS format_template_resultset = '/some/path/resultset.format'`
    ///
    /// [ClickHouse `INSERT INTO`](https://clickhouse.com/docs/en/sql-reference/statements/insert-into)
    pub settings: Option<Vec<Setting>>,
    /// Format for `INSERT` statement when not using standard SQL format. Can be e.g. `CSV`,
    /// `JSON`, `JSONAsString`, `LineAsString` and more.
1000→    ///
... [file has 7151 total lines; showing lines 1-1000, the 1000-line read limit; rerun with offset=1001 to continue] ...

### Turn 13 (Assistant)
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 1000
- limit: 500
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 1220
- limit: 250
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 1380
- limit: 150

### Turn 14 (Function)
[tool_response]
1220→/// A value can be numeric, boolean, etc. Enum-style values are represented
/// as Value::Placeholder. For example: MFA_METHOD=SMS will be represented as
/// `Value::Placeholder("SMS".to_string)`.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The kind of value for a key-value option.
pub enum KeyValueOptionKind {
    /// A single value.
    Single(ValueWithSpan),
1230→    /// Multiple values.
    Multi(Vec<ValueWithSpan>),
    /// A nested list of key-value options.
    KeyValueOptions(Box<KeyValueOptions>),
}

// ===== src/ast/helpers/stmt_create_table.rs =====
/// Builder for create table statement variant ([1]).
///
/// This structure helps building and accessing a create table with more ease, without needing to:
1240→/// - Match the enum itself a lot of times; or
/// - Moving a lot of variables around the code.
///
/// # Example
/// ```rust
/// use sqlparser::ast::helpers::stmt_create_table::CreateTableBuilder;
/// use sqlparser::ast::{ColumnDef, DataType, Ident, ObjectName};
/// let builder = CreateTableBuilder::new(ObjectName::from(vec![Ident::new("table_name")]))
///    .if_not_exists(true)
///    .columns(vec![ColumnDef {
1250→///        name: Ident::new("c1"),
///        data_type: DataType::Int(None),
///        options: vec![],
/// }]);
/// // You can access internal elements with ease
/// assert!(builder.if_not_exists);
/// // Convert to a statement
/// assert_eq!(
///    builder.build().to_string(),
///    "CREATE TABLE IF NOT EXISTS table_name (c1 INT)"
1260→/// )
/// ```
///
/// [1]: crate::ast::Statement::CreateTable
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateTableBuilder {
    /// Whether the statement uses `OR REPLACE`.
    pub or_replace: bool,
1270→    /// Whether the table is `TEMPORARY`.
    pub temporary: bool,
    /// Whether the table is `EXTERNAL`.
    pub external: bool,
    /// Optional `GLOBAL` flag for dialects that support it.
    pub global: Option<bool>,
    /// Whether `IF NOT EXISTS` was specified.
    pub if_not_exists: bool,
    /// Whether `TRANSIENT` was specified.
    pub transient: bool,
1280→    /// Whether `VOLATILE` was specified.
    pub volatile: bool,
    /// Iceberg-specific table flag.
    pub iceberg: bool,
    /// `SNAPSHOT` table flag.
    pub snapshot: bool,
    /// Whether `DYNAMIC` table option is set.
    pub dynamic: bool,
    /// The table name.
    pub name: ObjectName,
1290→    /// Column definitions for the table.
    pub columns: Vec<ColumnDef>,
    /// Table-level constraints.
    pub constraints: Vec<TableConstraint>,
    /// Hive distribution style.
    pub hive_distribution: HiveDistributionStyle,
    /// Optional Hive format settings.
    pub hive_formats: Option<HiveFormat>,
    /// Optional file format for storage.
    pub file_format: Option<FileFormat>,
1300→    /// Optional storage location.
    pub location: Option<String>,
    /// Optional `AS SELECT` query for the table.
    pub query: Option<Box<Query>>,
    /// Whether `WITHOUT ROWID` is set.
    pub without_rowid: bool,
    /// Optional `LIKE` clause kind.
    pub like: Option<CreateTableLikeKind>,
    /// Optional `CLONE` source object name.
    pub clone: Option<ObjectName>,
1310→    /// Optional table version.
    pub version: Option<TableVersion>,
    /// Optional table comment.
    pub comment: Option<CommentDef>,
    /// Optional `ON COMMIT` behavior.
    pub on_commit: Option<OnCommit>,
    /// Optional cluster identifier.
    pub on_cluster: Option<Ident>,
    /// Optional primary key expression.
    pub primary_key: Option<Box<Expr>>,
1320→    /// Optional `ORDER BY` for clustering/sorting.
    pub order_by: Option<OneOrManyWithParens<Expr>>,
    /// Optional `PARTITION BY` expression.
    pub partition_by: Option<Box<Expr>>,
    /// Optional `CLUSTER BY` expressions.
    pub cluster_by: Option<WrappedCollection<Vec<Expr>>>,
    /// Optional `CLUSTERED BY` clause.
    pub clustered_by: Option<ClusteredBy>,
    /// Optional parent tables (`INHERITS`).
    pub inherits: Option<Vec<ObjectName>>,
1330→    /// Optional partitioned table (`PARTITION OF`)
    pub partition_of: Option<ObjectName>,
    /// Range of values associated with the partition (`FOR VALUES`)
    pub for_values: Option<ForValues>,
    /// `STRICT` table flag.
    pub strict: bool,
    /// Whether to copy grants from the source.
    pub copy_grants: bool,
    /// Optional flag for schema evolution support.
    pub enable_schema_evolution: Option<bool>,
1340→    /// Optional change tracking flag.
    pub change_tracking: Option<bool>,
    /// Optional data retention time in days.
    pub data_retention_time_in_days: Option<u64>,
    /// Optional max data extension time in days.
    pub max_data_extension_time_in_days: Option<u64>,
    /// Optional default DDL collation.
    pub default_ddl_collation: Option<String>,
    /// Optional aggregation policy object name.
    pub with_aggregation_policy: Option<ObjectName>,
1350→    /// Optional row access policy applied to the table.
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Optional storage lifecycle policy applied to the table.
    pub with_storage_lifecycle_policy: Option<StorageLifecyclePolicy>,
    /// Optional tags/labels attached to the table metadata.
    pub with_tags: Option<Vec<Tag>>,
    /// Optional base location for staged data.
    pub base_location: Option<String>,
    /// Optional external volume identifier.
    pub external_volume: Option<String>,
1360→    /// Optional catalog name.
    pub catalog: Option<String>,
    /// Optional catalog synchronization option.
    pub catalog_sync: Option<String>,
    /// Optional storage serialization policy.
    pub storage_serialization_policy: Option<StorageSerializationPolicy>,
    /// Parsed table options from the statement.
    pub table_options: CreateTableOptions,
    /// Optional target lag configuration.
    pub target_lag: Option<String>,
1370→    /// Optional warehouse identifier.
    pub warehouse: Option<Ident>,
    /// Optional refresh mode for materialized tables.
    pub refresh_mode: Option<RefreshModeKind>,
    /// Optional initialization kind for the table.
    pub initialize: Option<InitializeKind>,
    /// Whether operations require a user identity.
    pub require_user: bool,
    /// Redshift `DISTSTYLE` option.
    pub diststyle: Option<DistStyle>,
1380→    /// Redshift `DISTKEY` option.
    pub distkey: Option<Expr>,
    /// Redshift `SORTKEY` option.
    pub sortkey: Option<Vec<Expr>>,
    /// Redshift `BACKUP` option.
    pub backup: Option<bool>,
}

// ===== src/ast/mod.rs =====
/// A item `T` enclosed in a pair of parentheses
1390→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Parens<T> {
    /// the opening parenthesis token, i.e. `(`
    pub opening_token: AttachedToken,
    /// content enclosed in parentheses
    pub content: T,
    /// the closing parenthesis token, i.e. `)`
    pub closing_token: AttachedToken,
1400→}

/// Options for `CAST` / `TRY_CAST`
/// BigQuery: <https://cloud.google.com/bigquery/docs/reference/standard-sql/format-elements#formatting_syntax>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CastFormat {
    /// A simple cast format specified by a `Value`.
    Value(ValueWithSpan),
1410→    /// A cast format with an explicit time zone: `(format, timezone)`.
    ValueAtTimeZone(ValueWithSpan, ValueWithSpan),
}

/// An element of a JSON path.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum JsonPathElem {
    /// Accesses an object field using dot notation, e.g. `obj:foo.bar.baz`.
1420→    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#dot-notation>.
    Dot {
        /// The object key text (without quotes).
        key: String,
        /// `true` when the key was quoted in the source.
        quoted: bool,
    },
    /// Accesses an object field or array element using bracket notation,
    /// e.g. `obj['foo']`.
1430→    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#bracket-notation>.
    Bracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
    },
    /// Access an object field using colon bracket notation
    /// e.g. `obj:['foo']`
    ///
    /// See <https://docs.databricks.com/en/sql/language-manual/functions/colonsign.html>
1440→    ColonBracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
    },
}

/// The syntax used in a CEIL or FLOOR expression.
///
/// The `CEIL/FLOOR(<datetime value expression> TO <time unit>)` is an Amazon Kinesis Data Analytics extension.
/// See <https://docs.aws.amazon.com/kinesisanalytics/latest/sqlref/sql-reference-ceil.html> for
1450→/// details.
///
/// Other dialects either support `CEIL/FLOOR( <expr> [, <scale>])` format or just
/// `CEIL/FLOOR(<expr>)`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CeilFloorKind {
    /// `CEIL( <expr> TO <DateTimeField>)`
    DateTimeField(DateTimeField),
1460→    /// `CEIL( <expr> [, <scale>])`
    Scale(ValueWithSpan),
}

pub enum Expr {
    /// Identifier e.g. table name or column name
    Identifier(Ident),
    /// Multi-part identifier, e.g. `table_alias.column` or `schema.table.col`
    CompoundIdentifier(Vec<Ident>),
    /// Multi-part expression access.

### Turn 15 (Function)
[tool_response]
1000→    ///
    /// ClickHouse syntax: `INSERT INTO tbl FORMAT JSONEachRow {"foo": 1, "bar": 2}, {"foo": 3}`
    ///
    /// [ClickHouse formats JSON insert](https://clickhouse.com/docs/en/interfaces/formats#json-inserting-data)
    pub format_clause: Option<InputFormatClause>,
    /// For Snowflake multi-table insert: specifies the type (`ALL` or `FIRST`)
    ///
    /// - `None` means this is a regular single-table INSERT
    /// - `Some(All)` means `INSERT ALL` (all matching WHEN clauses are executed)
    /// - `Some(First)` means `INSERT FIRST` (only the first matching WHEN clause is executed)
1010→    ///
    /// See: <https://docs.snowflake.com/en/sql-reference/sql/insert-multi-table>
    pub multi_table_insert_type: Option<MultiTableInsertType>,
    /// For multi-table insert: additional INTO clauses (unconditional)
    ///
    /// Used for `INSERT ALL INTO t1 INTO t2 ... SELECT ...`
    ///
    /// See: <https://docs.snowflake.com/en/sql-reference/sql/insert-multi-table>
    pub multi_table_into_clauses: Vec<MultiTableInsertIntoClause>,
    /// For conditional multi-table insert: WHEN clauses
1020→    ///
    /// Used for `INSERT ALL/FIRST WHEN cond THEN INTO t1 ... SELECT ...`
    ///
    /// See: <https://docs.snowflake.com/en/sql-reference/sql/insert-multi-table>
    pub multi_table_when_clauses: Vec<MultiTableInsertWhenClause>,
    /// For conditional multi-table insert: ELSE clause
    ///
    /// See: <https://docs.snowflake.com/en/sql-reference/sql/insert-multi-table>
    pub multi_table_else_clause: Option<Vec<MultiTableInsertIntoClause>>,
}
1030→
/// DELETE statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Delete {
    /// Token for the `DELETE` keyword
    pub delete_token: AttachedToken,
    /// Query optimizer hints
    ///
1040→    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hints: Vec<OptimizerHint>,
    /// Multi tables delete are supported in mysql
    pub tables: Vec<ObjectName>,
    /// FROM
    pub from: FromTable,
    /// USING (Snowflake, Postgres, MySQL)
    pub using: Option<Vec<TableWithJoins>>,
    /// WHERE
1050→    pub selection: Option<Expr>,
    /// RETURNING
    pub returning: Option<Vec<SelectItem>>,
    /// OUTPUT (MSSQL)
    /// See <https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql>
    pub output: Option<OutputClause>,
    /// ORDER BY (MySQL)
    pub order_by: Vec<OrderByExpr>,
    /// LIMIT (MySQL)
    pub limit: Option<Expr>,
1060→}

/// UPDATE statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Update {
    /// Token for the `UPDATE` keyword
    pub update_token: AttachedToken,
    /// Query optimizer hints
1070→    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hints: Vec<OptimizerHint>,
    /// TABLE
    pub table: TableWithJoins,
    /// Column assignments
    pub assignments: Vec<Assignment>,
    /// Table which provide value to be set
    pub from: Option<UpdateTableFromKind>,
1080→    /// WHERE
    pub selection: Option<Expr>,
    /// RETURNING
    pub returning: Option<Vec<SelectItem>>,
    /// OUTPUT (MSSQL)
    /// See <https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql>
    pub output: Option<OutputClause>,
    /// SQLite-specific conflict resolution clause
    pub or: Option<SqliteOnConflict>,
    /// ORDER BY (MySQL extension for single-table UPDATE)
1090→    /// See <https://dev.mysql.com/doc/refman/8.4/en/update.html>
    pub order_by: Vec<OrderByExpr>,
    /// LIMIT
    pub limit: Option<Expr>,
}

/// A `MERGE` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
1100→pub struct Merge {
    /// The `MERGE` token that starts the statement.
    pub merge_token: AttachedToken,
    /// Query optimizer hints
    ///
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hints: Vec<OptimizerHint>,
    /// optional INTO keyword
    pub into: bool,
    /// Specifies the table to merge
1110→    pub table: TableFactor,
    /// Specifies the table or subquery to join with the target table
    pub source: TableFactor,
    /// Specifies the expression on which to join the target table and source
    pub on: Box<Expr>,
    /// Specifies the actions to perform when values match or do not match.
    pub clauses: Vec<MergeClause>,
    /// Specifies the output to save changes in MSSQL
    pub output: Option<OutputClause>,
}
1120→
/// An `OUTPUT` clause on `MERGE`, `INSERT`, `UPDATE`, or `DELETE` (MSSQL).
///
/// Example:
/// OUTPUT $action, deleted.* INTO dbo.temp_products;
/// <https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum OutputClause {
1130→    /// `OUTPUT` clause
    Output {
        /// The `OUTPUT` token that starts the sub-expression.
        output_token: AttachedToken,
        /// The select items to output
        select_items: Vec<SelectItem>,
        /// Optional `INTO` table to direct the output
        into_table: Option<SelectInto>,
    },
    /// `RETURNING` clause
1140→    Returning {
        /// The `RETURNING` token that starts the sub-expression.
        returning_token: AttachedToken,
        /// The select items to return
        select_items: Vec<SelectItem>,
    },
}

/// A WHEN clause in a conditional multi-table INSERT.
///
1150→/// Syntax:
/// ```sql
/// WHEN n1 > 100 THEN
///   INTO t1
///   INTO t2 (c1, c2) VALUES (n1, n2)
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct MultiTableInsertWhenClause {
1160→    /// The condition for this WHEN clause
    pub condition: Expr,
    /// The INTO clauses to execute when the condition is true
    pub into_clauses: Vec<MultiTableInsertIntoClause>,
}

/// An INTO clause in a multi-table INSERT.
///
/// Syntax:
/// ```sql
1170→/// INTO <target_table> [ ( <target_col_name> [ , ... ] ) ] [ VALUES ( { <source_col_name> | DEFAULT | NULL } [ , ... ] ) ]
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct MultiTableInsertIntoClause {
    /// The target table
    pub table_name: ObjectName,
    /// The target columns (optional)
    pub columns: Vec<Ident>,
1180→    /// The VALUES clause (optional)
    pub values: Option<MultiTableInsertValues>,
}

/// The VALUES clause in a multi-table INSERT INTO clause.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct MultiTableInsertValues {
    /// The values to insert (can be column references, DEFAULT, or NULL)
1190→    pub values: Vec<MultiTableInsertValue>,
}

/// A value in a multi-table INSERT VALUES clause.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum MultiTableInsertValue {
    /// A column reference or expression from the source
    Expr(Expr),
1200→    /// The DEFAULT keyword
    Default,
}

/// The type of multi-table INSERT statement(Snowflake).
///
/// See: <https://docs.snowflake.com/en/sql-reference/sql/insert-multi-table>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
1210→pub enum MultiTableInsertType {
    /// `INSERT ALL` - all matching WHEN clauses are executed
    All,
    /// `INSERT FIRST` - only the first matching WHEN clause is executed
    First,
}

// ===== src/ast/helpers/key_value_options.rs =====
/// An option can have a single value, multiple values or a nested list of values.
///
1220→/// A value can be numeric, boolean, etc. Enum-style values are represented
/// as Value::Placeholder. For example: MFA_METHOD=SMS will be represented as
/// `Value::Placeholder("SMS".to_string)`.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The kind of value for a key-value option.
pub enum KeyValueOptionKind {
    /// A single value.
    Single(ValueWithSpan),
1230→    /// Multiple values.
    Multi(Vec<ValueWithSpan>),
    /// A nested list of key-value options.
    KeyValueOptions(Box<KeyValueOptions>),
}

// ===== src/ast/helpers/stmt_create_table.rs =====
/// Builder for create table statement variant ([1]).
///
/// This structure helps building and accessing a create table with more ease, without needing to:
1240→/// - Match the enum itself a lot of times; or
/// - Moving a lot of variables around the code.
///
/// # Example
/// ```rust
/// use sqlparser::ast::helpers::stmt_create_table::CreateTableBuilder;
/// use sqlparser::ast::{ColumnDef, DataType, Ident, ObjectName};
/// let builder = CreateTableBuilder::new(ObjectName::from(vec![Ident::new("table_name")]))
///    .if_not_exists(true)
///    .columns(vec![ColumnDef {
1250→///        name: Ident::new("c1"),
///        data_type: DataType::Int(None),
///        options: vec![],
/// }]);
/// // You can access internal elements with ease
/// assert!(builder.if_not_exists);
/// // Convert to a statement
/// assert_eq!(
///    builder.build().to_string(),
///    "CREATE TABLE IF NOT EXISTS table_name (c1 INT)"
1260→/// )
/// ```
///
/// [1]: crate::ast::Statement::CreateTable
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateTableBuilder {
    /// Whether the statement uses `OR REPLACE`.
    pub or_replace: bool,
1270→    /// Whether the table is `TEMPORARY`.
    pub temporary: bool,
    /// Whether the table is `EXTERNAL`.
    pub external: bool,
    /// Optional `GLOBAL` flag for dialects that support it.
    pub global: Option<bool>,
    /// Whether `IF NOT EXISTS` was specified.
    pub if_not_exists: bool,
    /// Whether `TRANSIENT` was specified.
    pub transient: bool,
1280→    /// Whether `VOLATILE` was specified.
    pub volatile: bool,
    /// Iceberg-specific table flag.
    pub iceberg: bool,
    /// `SNAPSHOT` table flag.
    pub snapshot: bool,
    /// Whether `DYNAMIC` table option is set.
    pub dynamic: bool,
    /// The table name.
    pub name: ObjectName,
1290→    /// Column definitions for the table.
    pub columns: Vec<ColumnDef>,
    /// Table-level constraints.
    pub constraints: Vec<TableConstraint>,
    /// Hive distribution style.
    pub hive_distribution: HiveDistributionStyle,
    /// Optional Hive format settings.
    pub hive_formats: Option<HiveFormat>,
    /// Optional file format for storage.
    pub file_format: Option<FileFormat>,
1300→    /// Optional storage location.
    pub location: Option<String>,
    /// Optional `AS SELECT` query for the table.
    pub query: Option<Box<Query>>,
    /// Whether `WITHOUT ROWID` is set.
    pub without_rowid: bool,
    /// Optional `LIKE` clause kind.
    pub like: Option<CreateTableLikeKind>,
    /// Optional `CLONE` source object name.
    pub clone: Option<ObjectName>,
1310→    /// Optional table version.
    pub version: Option<TableVersion>,
    /// Optional table comment.
    pub comment: Option<CommentDef>,
    /// Optional `ON COMMIT` behavior.
    pub on_commit: Option<OnCommit>,
    /// Optional cluster identifier.
    pub on_cluster: Option<Ident>,
    /// Optional primary key expression.
    pub primary_key: Option<Box<Expr>>,
1320→    /// Optional `ORDER BY` for clustering/sorting.
    pub order_by: Option<OneOrManyWithParens<Expr>>,
    /// Optional `PARTITION BY` expression.
    pub partition_by: Option<Box<Expr>>,
    /// Optional `CLUSTER BY` expressions.
    pub cluster_by: Option<WrappedCollection<Vec<Expr>>>,
    /// Optional `CLUSTERED BY` clause.
    pub clustered_by: Option<ClusteredBy>,
    /// Optional parent tables (`INHERITS`).
    pub inherits: Option<Vec<ObjectName>>,
1330→    /// Optional partitioned table (`PARTITION OF`)
    pub partition_of: Option<ObjectName>,
    /// Range of values associated with the partition (`FOR VALUES`)
    pub for_values: Option<ForValues>,
    /// `STRICT` table flag.
    pub strict: bool,
    /// Whether to copy grants from the source.
    pub copy_grants: bool,
    /// Optional flag for schema evolution support.
    pub enable_schema_evolution: Option<bool>,
1340→    /// Optional change tracking flag.
    pub change_tracking: Option<bool>,
    /// Optional data retention time in days.
    pub data_retention_time_in_days: Option<u64>,
    /// Optional max data extension time in days.
    pub max_data_extension_time_in_days: Option<u64>,
    /// Optional default DDL collation.
    pub default_ddl_collation: Option<String>,
    /// Optional aggregation policy object name.
    pub with_aggregation_policy: Option<ObjectName>,
1350→    /// Optional row access policy applied to the table.
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Optional storage lifecycle policy applied to the table.
    pub with_storage_lifecycle_policy: Option<StorageLifecyclePolicy>,
    /// Optional tags/labels attached to the table metadata.
    pub with_tags: Option<Vec<Tag>>,
    /// Optional base location for staged data.
    pub base_location: Option<String>,
    /// Optional external volume identifier.
    pub external_volume: Option<String>,
1360→    /// Optional catalog name.
    pub catalog: Option<String>,
    /// Optional catalog synchronization option.
    pub catalog_sync: Option<String>,
    /// Optional storage serialization policy.
    pub storage_serialization_policy: Option<StorageSerializationPolicy>,
    /// Parsed table options from the statement.
    pub table_options: CreateTableOptions,
    /// Optional target lag configuration.
    pub target_lag: Option<String>,
1370→    /// Optional warehouse identifier.
    pub warehouse: Option<Ident>,
    /// Optional refresh mode for materialized tables.
    pub refresh_mode: Option<RefreshModeKind>,
    /// Optional initialization kind for the table.
    pub initialize: Option<InitializeKind>,
    /// Whether operations require a user identity.
    pub require_user: bool,
    /// Redshift `DISTSTYLE` option.
    pub diststyle: Option<DistStyle>,
1380→    /// Redshift `DISTKEY` option.
    pub distkey: Option<Expr>,
    /// Redshift `SORTKEY` option.
    pub sortkey: Option<Vec<Expr>>,
    /// Redshift `BACKUP` option.
    pub backup: Option<bool>,
}

// ===== src/ast/mod.rs =====
/// A item `T` enclosed in a pair of parentheses
1390→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Parens<T> {
    /// the opening parenthesis token, i.e. `(`
    pub opening_token: AttachedToken,
    /// content enclosed in parentheses
    pub content: T,
    /// the closing parenthesis token, i.e. `)`
    pub closing_token: AttachedToken,
1400→}

/// Options for `CAST` / `TRY_CAST`
/// BigQuery: <https://cloud.google.com/bigquery/docs/reference/standard-sql/format-elements#formatting_syntax>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CastFormat {
    /// A simple cast format specified by a `Value`.
    Value(ValueWithSpan),
1410→    /// A cast format with an explicit time zone: `(format, timezone)`.
    ValueAtTimeZone(ValueWithSpan, ValueWithSpan),
}

/// An element of a JSON path.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum JsonPathElem {
    /// Accesses an object field using dot notation, e.g. `obj:foo.bar.baz`.
1420→    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#dot-notation>.
    Dot {
        /// The object key text (without quotes).
        key: String,
        /// `true` when the key was quoted in the source.
        quoted: bool,
    },
    /// Accesses an object field or array element using bracket notation,
    /// e.g. `obj['foo']`.
1430→    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#bracket-notation>.
    Bracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
    },
    /// Access an object field using colon bracket notation
    /// e.g. `obj:['foo']`
    ///
    /// See <https://docs.databricks.com/en/sql/language-manual/functions/colonsign.html>
1440→    ColonBracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
    },
}

/// The syntax used in a CEIL or FLOOR expression.
///
/// The `CEIL/FLOOR(<datetime value expression> TO <time unit>)` is an Amazon Kinesis Data Analytics extension.
/// See <https://docs.aws.amazon.com/kinesisanalytics/latest/sqlref/sql-reference-ceil.html> for
1450→/// details.
///
/// Other dialects either support `CEIL/FLOOR( <expr> [, <scale>])` format or just
/// `CEIL/FLOOR(<expr>)`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CeilFloorKind {
    /// `CEIL( <expr> TO <DateTimeField>)`
    DateTimeField(DateTimeField),
1460→    /// `CEIL( <expr> [, <scale>])`
    Scale(ValueWithSpan),
}

pub enum Expr {
    /// Identifier e.g. table name or column name
    Identifier(Ident),
    /// Multi-part identifier, e.g. `table_alias.column` or `schema.table.col`
    CompoundIdentifier(Vec<Ident>),
    /// Multi-part expression access.
1470→    ///
    /// This structure represents an access chain in structured / nested types
    /// such as maps, arrays, and lists:
    /// - Array
    ///     - A 1-dim array `a[1]` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript(1)]`
    ///     - A 2-dim array `a[1][2]` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript(1), Subscript(2)]`
    /// - Map or Struct (Bracket-style)
    ///     - A map `a['field1']` will be represented like:
1480→    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript('field')]`
    ///     - A 2-dim map `a['field1']['field2']` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript('field1'), Subscript('field2')]`
    /// - Struct (Dot-style) (only effect when the chain contains both subscript and expr)
    ///     - A struct access `a[field1].field2` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript('field1'), Ident('field2')]`
    /// - If a struct access likes `a.field1.field2`, it will be represented by CompoundIdentifier([a, field1, field2])
    CompoundFieldAccess {
        /// The base expression being accessed.
        root: Box<Expr>,
1490→        /// Sequence of access operations (subscript or identifier accesses).
        access_chain: Vec<AccessExpr>,
    },
    /// Access data nested in a value containing semi-structured data, such as
    /// the `VARIANT` type on Snowflake. for example `src:customer[0].name`.
    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured>.
    /// See <https://docs.databricks.com/en/sql/language-manual/functions/colonsign.html>.
    JsonAccess {
        /// The value being queried.

### Turn 16 (Function)
[tool_response]
1380→    /// Redshift `DISTKEY` option.
    pub distkey: Option<Expr>,
    /// Redshift `SORTKEY` option.
    pub sortkey: Option<Vec<Expr>>,
    /// Redshift `BACKUP` option.
    pub backup: Option<bool>,
}

// ===== src/ast/mod.rs =====
/// A item `T` enclosed in a pair of parentheses
1390→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Parens<T> {
    /// the opening parenthesis token, i.e. `(`
    pub opening_token: AttachedToken,
    /// content enclosed in parentheses
    pub content: T,
    /// the closing parenthesis token, i.e. `)`
    pub closing_token: AttachedToken,
1400→}

/// Options for `CAST` / `TRY_CAST`
/// BigQuery: <https://cloud.google.com/bigquery/docs/reference/standard-sql/format-elements#formatting_syntax>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CastFormat {
    /// A simple cast format specified by a `Value`.
    Value(ValueWithSpan),
1410→    /// A cast format with an explicit time zone: `(format, timezone)`.
    ValueAtTimeZone(ValueWithSpan, ValueWithSpan),
}

/// An element of a JSON path.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum JsonPathElem {
    /// Accesses an object field using dot notation, e.g. `obj:foo.bar.baz`.
1420→    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#dot-notation>.
    Dot {
        /// The object key text (without quotes).
        key: String,
        /// `true` when the key was quoted in the source.
        quoted: bool,
    },
    /// Accesses an object field or array element using bracket notation,
    /// e.g. `obj['foo']`.
1430→    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#bracket-notation>.
    Bracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
    },
    /// Access an object field using colon bracket notation
    /// e.g. `obj:['foo']`
    ///
    /// See <https://docs.databricks.com/en/sql/language-manual/functions/colonsign.html>
1440→    ColonBracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
    },
}

/// The syntax used in a CEIL or FLOOR expression.
///
/// The `CEIL/FLOOR(<datetime value expression> TO <time unit>)` is an Amazon Kinesis Data Analytics extension.
/// See <https://docs.aws.amazon.com/kinesisanalytics/latest/sqlref/sql-reference-ceil.html> for
1450→/// details.
///
/// Other dialects either support `CEIL/FLOOR( <expr> [, <scale>])` format or just
/// `CEIL/FLOOR(<expr>)`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CeilFloorKind {
    /// `CEIL( <expr> TO <DateTimeField>)`
    DateTimeField(DateTimeField),
1460→    /// `CEIL( <expr> [, <scale>])`
    Scale(ValueWithSpan),
}

pub enum Expr {
    /// Identifier e.g. table name or column name
    Identifier(Ident),
    /// Multi-part identifier, e.g. `table_alias.column` or `schema.table.col`
    CompoundIdentifier(Vec<Ident>),
    /// Multi-part expression access.
1470→    ///
    /// This structure represents an access chain in structured / nested types
    /// such as maps, arrays, and lists:
    /// - Array
    ///     - A 1-dim array `a[1]` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript(1)]`
    ///     - A 2-dim array `a[1][2]` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript(1), Subscript(2)]`
    /// - Map or Struct (Bracket-style)
    ///     - A map `a['field1']` will be represented like:
1480→    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript('field')]`
    ///     - A 2-dim map `a['field1']['field2']` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript('field1'), Subscript('field2')]`
    /// - Struct (Dot-style) (only effect when the chain contains both subscript and expr)
    ///     - A struct access `a[field1].field2` will be represented like:
    ///       `CompoundFieldAccess(Ident('a'), vec![Subscript('field1'), Ident('field2')]`
    /// - If a struct access likes `a.field1.field2`, it will be represented by CompoundIdentifier([a, field1, field2])
    CompoundFieldAccess {
        /// The base expression being accessed.
        root: Box<Expr>,
1490→        /// Sequence of access operations (subscript or identifier accesses).
        access_chain: Vec<AccessExpr>,
    },
    /// Access data nested in a value containing semi-structured data, such as
    /// the `VARIANT` type on Snowflake. for example `src:customer[0].name`.
    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured>.
    /// See <https://docs.databricks.com/en/sql/language-manual/functions/colonsign.html>.
    JsonAccess {
        /// The value being queried.
1500→        value: Box<Expr>,
        /// The path to the data to extract.
        path: JsonPath,
    },
    /// `IS FALSE` operator
    IsFalse(Box<Expr>),
    /// `IS NOT FALSE` operator
    IsNotFalse(Box<Expr>),
    /// `IS TRUE` operator
    IsTrue(Box<Expr>),
1510→    /// `IS NOT TRUE` operator
    IsNotTrue(Box<Expr>),
    /// `IS NULL` operator
    IsNull(Box<Expr>),
    /// `IS NOT NULL` operator
    IsNotNull(Box<Expr>),
    /// `IS UNKNOWN` operator
    IsUnknown(Box<Expr>),
    /// `IS NOT UNKNOWN` operator
    IsNotUnknown(Box<Expr>),
1520→    /// `IS DISTINCT FROM` operator
    IsDistinctFrom(Box<Expr>, Box<Expr>),
    /// `IS NOT DISTINCT FROM` operator
    IsNotDistinctFrom(Box<Expr>, Box<Expr>),
    /// `<expr> IS [ NOT ] [ form ] NORMALIZED`
    IsNormalized {
        /// Expression being tested.
        expr: Box<Expr>,
        /// Optional normalization `form` (e.g., NFC, NFD).
        form: Option<NormalizationForm>,

### Turn 17 (Assistant)
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 1900
- limit: 400
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 3500
- limit: 700

### Turn 18 (Function)
[tool_response]
3500→    /// A MSSQL `THROW` statement.
    Throw(ThrowStatement),
    /// ```sql
    /// PRINT msg_str | @local_variable | string_expr
    /// ```
    ///
    /// See: <https://learn.microsoft.com/en-us/sql/t-sql/statements/print-transact-sql>
    Print(PrintStatement),
    /// MSSQL `WAITFOR` statement.
    ///
3510→    /// See: <https://learn.microsoft.com/en-us/sql/t-sql/language-elements/waitfor-transact-sql>
    WaitFor(WaitForStatement),
    /// ```sql
    /// RETURN [ expression ]
    /// ```
    ///
    /// See [ReturnStatement]
    Return(ReturnStatement),
    /// Export data statement
    ///
3520→    /// Example:
    /// ```sql
    /// EXPORT DATA OPTIONS(uri='gs://bucket/folder/*', format='PARQUET', overwrite=true) AS
    /// SELECT field1, field2 FROM mydataset.table1 ORDER BY field1 LIMIT 10
    /// ```
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/export-statements)
    ExportData(ExportData),
    /// ```sql
    /// CREATE [OR REPLACE] USER <user> [IF NOT EXISTS]
    /// ```
3530→    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/sql/create-user)
    CreateUser(CreateUser),
    /// ```sql
    /// ALTER USER \[ IF EXISTS \] \[ <name> \]
    /// ```
    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/sql/alter-user)
    AlterUser(AlterUser),
    /// Re-sorts rows and reclaims space in either a specified table or all tables in the current database
    ///
    /// ```sql
3540→    /// VACUUM tbl
    /// ```
    /// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_VACUUM_command.html)
    Vacuum(VacuumStatement),
    /// Restore the value of a run-time parameter to the default value.
    ///
    /// ```sql
    /// RESET configuration_parameter;
    /// RESET ALL;
    /// ```
3550→    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-reset.html)
    Reset(ResetStatement),
}

/// A `LOCK` statement.
///
/// See <https://www.postgresql.org/docs/current/sql-lock.html>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
3560→pub struct Lock {
    /// List of tables to lock.
    pub tables: Vec<LockTableTarget>,
    /// Lock mode.
    pub lock_mode: Option<LockTableMode>,
    /// Whether `NOWAIT` was specified.
    pub nowait: bool,
}

/// Target of a `LOCK TABLE` command
3570→///
/// See <https://www.postgresql.org/docs/current/sql-lock.html>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub struct LockTableTarget {
    /// Name of the table being locked.
    #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
    pub name: ObjectName,
    /// Whether `ONLY` was specified to exclude descendant tables.
3580→    pub only: bool,
    /// Whether `*` was specified to explicitly include descendant tables.
    pub has_asterisk: bool,
}

/// PostgreSQL lock modes for `LOCK TABLE`.
///
/// See <https://www.postgresql.org/docs/current/sql-lock.html>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
3590→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum LockTableMode {
    /// `ACCESS SHARE`
    AccessShare,
    /// `ROW SHARE`
    RowShare,
    /// `ROW EXCLUSIVE`
    RowExclusive,
    /// `SHARE UPDATE EXCLUSIVE`
    ShareUpdateExclusive,
3600→    /// `SHARE`
    Share,
    /// `SHARE ROW EXCLUSIVE`
    ShareRowExclusive,
    /// `EXCLUSIVE`
    Exclusive,
    /// `ACCESS EXCLUSIVE`
    AccessExclusive,
}

3610→/// Transaction started with [ TRANSACTION | WORK | TRAN ]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum BeginTransactionKind {
    /// Standard `TRANSACTION` keyword.
    Transaction,
    /// Alternate `WORK` keyword.
    Work,
    /// MSSQL shorthand `TRAN` keyword.
3620→    /// See <https://learn.microsoft.com/en-us/sql/t-sql/language-elements/begin-transaction-transact-sql>
    Tran,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Optional alias for an `INSERT` table; i.e. the table to be inserted into
pub struct TableAliasWithoutColumns {
    /// `true` if the aliases was explicitly introduced with the "AS" keyword
3630→    pub explicit: bool,
    /// the alias name itself
    pub alias: Ident,
}

/// Specific direction for FETCH statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FetchDirection {
3640→    /// Fetch a specific count of rows.
    Count {
        /// The limit value for the count.
        limit: ValueWithSpan,
    },
    /// Fetch the next row.
    Next,
    /// Fetch the prior row.
    Prior,
    /// Fetch the first row.
3650→    First,
    /// Fetch the last row.
    Last,
    /// Fetch an absolute row by index.
    Absolute {
        /// The absolute index value.
        limit: ValueWithSpan,
    },
    /// Fetch a row relative to the current position.
    Relative {
3660→        /// The relative offset value.
        limit: ValueWithSpan,
    },
    /// Fetch all rows.
    All,
    // FORWARD
    // FORWARD count
    /// Fetch forward by an optional limit.
    Forward {
        /// Optional forward limit.
3670→        limit: Option<ValueWithSpan>,
    },
    /// Fetch all forward rows.
    ForwardAll,
    // BACKWARD
    // BACKWARD count
    /// Fetch backward by an optional limit.
    Backward {
        /// Optional backward limit.
        limit: Option<ValueWithSpan>,
3680→    },
    /// Fetch all backward rows.
    BackwardAll,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Expression forms allowed as a function argument.
pub enum FunctionArgExpr {
3690→    /// A normal expression argument.
    Expr(Expr),
    /// Qualified wildcard, e.g. `alias.*` or `schema.table.*`.
    QualifiedWildcard(ObjectName),
    /// An unqualified `*` wildcard.
    Wildcard,
    /// An unqualified `*` wildcard with additional options, e.g. `* EXCLUDE(col)`.
    ///
    /// Used in Snowflake to support expressions like `HASH(* EXCLUDE(col))`.
    WildcardWithOptions(WildcardAdditionalOptions),
3700→}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Clauses that can appear inside a function argument list.
pub enum FunctionArgumentClause {
    /// Indicates how `NULL`s should be handled in the calculation, e.g. in `FIRST_VALUE` on [BigQuery].
    ///
    /// Syntax:
3710→    /// ```plaintext
    /// { IGNORE | RESPECT } NULLS ]
    /// ```
    ///
    /// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/navigation_functions#first_value
    IgnoreOrRespectNulls(NullTreatment),
    /// Specifies the the ordering for some ordered set aggregates, e.g. `ARRAY_AGG` on [BigQuery].
    ///
    /// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/aggregate_functions#array_agg
    OrderBy(Vec<OrderByExpr>),
3720→    /// Specifies a limit for the `ARRAY_AGG` and `ARRAY_CONCAT_AGG` functions on BigQuery.
    Limit(Expr),
    /// Specifies the behavior on overflow of the `LISTAGG` function.
    ///
    /// See <https://trino.io/docs/current/functions/aggregate.html>.
    OnOverflow(ListAggOnOverflow),
    /// Specifies a minimum or maximum bound on the input to [`ANY_VALUE`] on BigQuery.
    ///
    /// Syntax:
    /// ```plaintext
3730→    /// HAVING { MAX | MIN } expression
    /// ```
    ///
    /// [`ANY_VALUE`]: https://cloud.google.com/bigquery/docs/reference/standard-sql/aggregate_functions#any_value
    Having(HavingBound),
    /// The `SEPARATOR` clause to the [`GROUP_CONCAT`] function in MySQL.
    ///
    /// [`GROUP_CONCAT`]: https://dev.mysql.com/doc/refman/8.0/en/aggregate-functions.html#function_group-concat
    Separator(ValueWithSpan),
    /// The `ON NULL` clause for some JSON functions.
3740→    ///
    /// [MSSQL `JSON_ARRAY`](https://learn.microsoft.com/en-us/sql/t-sql/functions/json-array-transact-sql?view=sql-server-ver16)
    /// [MSSQL `JSON_OBJECT`](https://learn.microsoft.com/en-us/sql/t-sql/functions/json-object-transact-sql?view=sql-server-ver16>)
    /// [PostgreSQL JSON functions](https://www.postgresql.org/docs/current/functions-json.html#FUNCTIONS-JSON-PROCESSING)
    JsonNullClause(JsonNullClause),
    /// The `RETURNING` clause for some JSON functions in PostgreSQL
    ///
    /// [`JSON_OBJECT`](https://www.postgresql.org/docs/current/functions-json.html#:~:text=json_object)
    JsonReturningClause(JsonReturningClause),
}
3750→
#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Types of database objects referenced by DDL statements.
pub enum ObjectType {
    /// A collation.
    Collation,
    /// A table.
    Table,
3760→    /// A view.
    View,
    /// A materialized view.
    MaterializedView,
    /// An index.
    Index,
    /// A schema.
    Schema,
    /// A database.
    Database,
3770→    /// A role.
    Role,
    /// A sequence.
    Sequence,
    /// A stage.
    Stage,
    /// A type definition.
    Type,
    /// A user.
    User,
3780→    /// A stream.
    Stream,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[allow(clippy::large_enum_variant)]
/// Hive input/output format specification used in `CREATE TABLE`.
pub enum HiveIOFormat {
3790→    /// Generic IO format with separate input and output expressions.
    IOF {
        /// Expression for the input format.
        input_format: Expr,
        /// Expression for the output format.
        output_format: Expr,
    },
    /// File format wrapper referencing a `FileFormat` variant.
    FileFormat {
        /// The file format used for storage.
3800→        format: FileFormat,
    },
    /// `USING <format>` syntax used by Spark SQL.
    ///
    /// Example: `CREATE TABLE t (i INT) USING PARQUET`
    ///
    /// See <https://spark.apache.org/docs/latest/sql-ref-syntax-ddl-create-table-datasource.html>
    Using {
        /// The data source or format name, e.g. `parquet`, `delta`, `csv`.
        format: Ident,
3810→    },
}

/// An option in `COPY` statement before PostgreSQL version 9.0.
///
/// [PostgreSQL](https://www.postgresql.org/docs/8.4/sql-copy.html)
/// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_COPY-alphabetical-parm-list.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
3820→pub enum CopyLegacyOption {
    /// ACCEPTANYDATE
    AcceptAnyDate,
    /// ACCEPTINVCHARS
    AcceptInvChars(Option<String>),
    /// ADDQUOTES
    AddQuotes,
    /// ALLOWOVERWRITE
    AllowOverwrite,
    /// BINARY
3830→    Binary,
    /// BLANKSASNULL
    BlankAsNull,
    /// BZIP2
    Bzip2,
    /// CLEANPATH
    CleanPath,
    /// COMPUPDATE [ PRESET | { ON | TRUE } | { OFF | FALSE } ]
    CompUpdate {
        /// Whether the COMPUPDATE PRESET option was used.
3840→        preset: bool,
        /// Optional enabled flag for COMPUPDATE.
        enabled: Option<bool>,
    },
    /// CSV ...
    Csv(Vec<CopyLegacyCsvOption>),
    /// DATEFORMAT \[ AS \] {'dateformat_string' | 'auto' }
    DateFormat(Option<String>),
    /// DELIMITER \[ AS \] 'delimiter_character'
    Delimiter(char),
3850→    /// EMPTYASNULL
    EmptyAsNull,
    /// `ENCRYPTED \[ AUTO \]`
    Encrypted {
        /// Whether `AUTO` was specified for encryption.
        auto: bool,
    },
    /// ESCAPE
    Escape,
    /// EXTENSION 'extension-name'
3860→    Extension(String),
    /// FIXEDWIDTH \[ AS \] 'fixedwidth-spec'
    FixedWidth(String),
    /// GZIP
    Gzip,
    /// HEADER
    Header,
    /// IAM_ROLE { DEFAULT | 'arn:aws:iam::123456789:role/role1' }
    IamRole(IamRoleKind),
    /// IGNOREHEADER \[ AS \] number_rows
3870→    IgnoreHeader(u64),
    /// JSON \[ AS \] 'json_option'
    Json(Option<String>),
    /// MANIFEST \[ VERBOSE \]
    Manifest {
        /// Whether the MANIFEST is verbose.
        verbose: bool,
    },
    /// MAXFILESIZE \[ AS \] max-size \[ MB | GB \]
    MaxFileSize(FileSize),
3880→    /// `NULL \[ AS \] 'null_string'`
    Null(String),
    /// `PARALLEL [ { ON | TRUE } | { OFF | FALSE } ]`
    Parallel(Option<bool>),
    /// PARQUET
    Parquet,
    /// PARTITION BY ( column_name [, ... ] ) \[ INCLUDE \]
    PartitionBy(UnloadPartitionBy),
    /// REGION \[ AS \] 'aws-region' }
    Region(String),
3890→    /// REMOVEQUOTES
    RemoveQuotes,
    /// ROWGROUPSIZE \[ AS \] size \[ MB | GB \]
    RowGroupSize(FileSize),
    /// STATUPDATE [ { ON | TRUE } | { OFF | FALSE } ]
    StatUpdate(Option<bool>),
    /// TIMEFORMAT \[ AS \] {'timeformat_string' | 'auto' | 'epochsecs' | 'epochmillisecs' }
    TimeFormat(Option<String>),
    /// TRUNCATECOLUMNS
    TruncateColumns,
3900→    /// ZSTD
    Zstd,
    /// Redshift `CREDENTIALS 'auth-args'`
    /// <https://docs.aws.amazon.com/redshift/latest/dg/copy-parameters-authorization.html>
    Credentials(String),
}

/// ```sql
/// SIZE \[ MB | GB \]
/// ```
3910→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct FileSize {
    /// Numeric size value.
    pub size: ValueWithSpan,
    /// Optional unit for the size (MB or GB).
    pub unit: Option<FileSizeUnit>,
}

3920→/// The mode of an argument in CREATE FUNCTION.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ArgMode {
    /// `IN` mode.
    In,
    /// `OUT` mode.
    Out,
    /// `INOUT` mode.
3930→    InOut,
    /// `VARIADIC` mode.
    Variadic,
}

/// Value for a SET configuration parameter in a CREATE FUNCTION statement.
///
/// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
3940→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionSetValue {
    /// SET param = DEFAULT / SET param TO DEFAULT
    Default,
    /// SET param = value1, value2, ...
    Values(Vec<Expr>),
    /// SET param FROM CURRENT
    FromCurrent,
}

3950→/// A SET configuration_parameter clause in a CREATE FUNCTION statement.
///
/// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct FunctionDefinitionSetParam {
    /// The name of the configuration parameter.
    pub name: ObjectName,
    /// The value to set for the parameter.
3960→    pub value: FunctionSetValue,
}

/// Snowflake `[ WITH ] STORAGE LIFECYCLE POLICY <policy_name> ON ( <col_name> [ , ... ] )`
///
/// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct StorageLifecyclePolicy {
3970→    /// The fully-qualified policy object name.
    pub policy: ObjectName,
    /// Column names the policy applies to.
    pub on: Vec<Ident>,
}

/// Represents the different options available for `SHOW`
/// statements to filter the results. Example from Snowflake:
/// <https://docs.snowflake.com/en/sql-reference/sql/show-tables>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
3980→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ShowStatementOptions {
    /// Optional scope to show in (for example: TABLE, SCHEMA).
    pub show_in: Option<ShowStatementIn>,
    /// Optional `STARTS WITH` filter value.
    pub starts_with: Option<ValueWithSpan>,
    /// Optional `LIMIT` expression.
    pub limit: Option<Expr>,
    /// Optional `FROM` value used with `LIMIT`.
3990→    pub limit_from: Option<ValueWithSpan>,
    /// Optional filter position (infix or suffix) for `LIKE`/`FILTER`.
    pub filter_position: Option<ShowStatementFilterPosition>,
}

/// Represents the referenced table in an `INSERT INTO` statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum TableObject {
4000→    /// Table specified by name.
    /// Example:
    /// ```sql
    /// INSERT INTO my_table
    /// ```
    TableName(#[cfg_attr(feature = "visitor", visit(with = "visit_relation"))] ObjectName),

    /// Table specified as a function.
    /// Example:
    /// ```sql
4010→    /// INSERT INTO TABLE FUNCTION remote('localhost', default.simple_table)
    /// ```
    /// [Clickhouse](https://clickhouse.com/docs/en/sql-reference/table-functions)
    TableFunction(Function),

    /// Table specified through a sub-query
    /// Example:
    /// ```sql
    /// INSERT INTO
    /// (SELECT employee_id, last_name, email, hire_date, job_id,  salary, commission_pct FROM employees)
4020→    /// VALUES (207, 'Gregory', 'pgregory@example.com', sysdate, 'PU_CLERK', 1.2E3, NULL);
    /// ```
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/INSERT.html#GUID-903F8043-0254-4EE9-ACC1-CB8AC0AF3423__I2126242)
    TableQuery(Box<Query>),
}

/// The type of `WAITFOR` statement (MSSQL).
///
/// See: <https://learn.microsoft.com/en-us/sql/t-sql/language-elements/waitfor-transact-sql>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
4030→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum WaitForType {
    /// `WAITFOR DELAY 'time_to_pass'`
    Delay,
    /// `WAITFOR TIME 'time_to_execute'`
    Time,
}

/// MSSQL `WAITFOR` statement.
4040→///
/// See: <https://learn.microsoft.com/en-us/sql/t-sql/language-elements/waitfor-transact-sql>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct WaitForStatement {
    /// `DELAY` or `TIME`.
    pub wait_type: WaitForType,
    /// The time expression.
    pub expr: Expr,
4050→}

/// ```sql
/// ADD MFA METHOD OTP [ COUNT = number ]
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterUserAddMfaMethodOtp {
    /// Optional OTP count parameter.
4060→    pub count: Option<ValueWithSpan>,
}

/// Re-sorts rows and reclaims space in either a specified table or all tables in the current database
///
/// '''sql
/// VACUUM [ FULL | SORT ONLY | DELETE ONLY | REINDEX | RECLUSTER ] [ \[ table_name \] [ TO threshold PERCENT ] \[ BOOST \] ]
/// '''
/// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_VACUUM_command.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
4070→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct VacuumStatement {
    /// Whether `FULL` was specified.
    pub full: bool,
    /// Whether `SORT ONLY` was specified.
    pub sort_only: bool,
    /// Whether `DELETE ONLY` was specified.
    pub delete_only: bool,
    /// Whether `REINDEX` was specified.
4080→    pub reindex: bool,
    /// Whether `RECLUSTER` was specified.
    pub recluster: bool,
    /// Optional table to run `VACUUM` on.
    pub table_name: Option<ObjectName>,
    /// Optional threshold value (percent) for `TO threshold PERCENT`.
    pub threshold: Option<ValueWithSpan>,
    /// Whether `BOOST` was specified.
    pub boost: bool,
}
4090→
/// Query optimizer hints are optionally supported comments after the
/// `SELECT`, `INSERT`, `UPDATE`, `REPLACE`, `MERGE`, and `DELETE` keywords in
/// the corresponding statements.
///
/// See [Select::optimizer_hints]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct OptimizerHint {
4100→    /// An optional prefix between the comment marker and `+`.
    ///
    /// Standard optimizer hints like `/*+ ... */` have an empty prefix,
    /// while system-specific hints like `/*abc+ ... */` have `prefix = "abc"`.
    /// The prefix is any sequence of ASCII alphanumeric characters
    /// immediately before the `+` marker.
    pub prefix: String,
    /// the raw text of the optimizer hint without its markers
    pub text: String,
    /// the style of the comment which `text` was extracted from,
4110→    /// e.g. `/*+...*/` or `--+...`
    ///
    /// Not all dialects support all styles, though.
    pub style: OptimizerHintStyle,
}

// ===== src/ast/query.rs =====
/// A node in a tree, representing a "query body" expression, roughly:
/// `SELECT ... [ {UNION|EXCEPT|INTERSECT} SELECT ...]`
#[allow(clippy::large_enum_variant)]
4120→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum SetExpr {
    /// Restricted SELECT .. FROM .. HAVING (no ORDER BY or set operations)
    Select(Box<Select>),
    /// Parenthesized SELECT subquery, which may include more set operations
    /// in its body and an optional ORDER BY / LIMIT.
    Query(Box<Query>),
    /// UNION/EXCEPT/INTERSECT of two queries
4130→    /// A set operation combining two query expressions.
    SetOperation {
        /// Left operand of the set operation.
        left: Box<SetExpr>,
        /// The set operator used (e.g. `UNION`, `EXCEPT`).
        op: SetOperator,
        /// Optional quantifier (`ALL`, `DISTINCT`, etc.).
        set_quantifier: SetQuantifier,
        /// Right operand of the set operation.
        right: Box<SetExpr>,
4140→    },
    /// `VALUES (...)`
    Values(Values),
    /// `INSERT` statement
    Insert(Statement),
    /// `UPDATE` statement
    Update(Statement),
    /// `DELETE` statement
    Delete(Statement),
    /// `MERGE` statement
4150→    Merge(Statement),
    /// `TABLE` command
    Table(Box<Table>),
}

/// A restricted variant of `SELECT` (without CTEs/`ORDER BY`), which may
/// appear either as the only body item of a `Query`, or as an operand
/// to a set operation like `UNION`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
4160→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "visitor", visit(with = "visit_select"))]
pub struct Select {
    /// Token for the `SELECT` keyword
    pub select_token: AttachedToken,
    /// Query optimizer hints
    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hints: Vec<OptimizerHint>,
4170→    /// `SELECT [DISTINCT] ...`
    pub distinct: Option<Distinct>,
    /// MySQL-specific SELECT modifiers.
    ///
    /// See [MySQL SELECT](https://dev.mysql.com/doc/refman/8.4/en/select.html).
    pub select_modifiers: Option<SelectModifiers>,
    /// MSSQL syntax: `TOP (<N>) [ PERCENT ] [ WITH TIES ]`
    pub top: Option<Top>,
    /// Whether the top was located before `ALL`/`DISTINCT`
    pub top_before_distinct: bool,
4180→    /// projection expressions
    pub projection: Vec<SelectItem>,
    /// Excluded columns from the projection expression which are not specified
    /// directly after a wildcard.
    ///
    /// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_EXCLUDE_list.html)
    pub exclude: Option<ExcludeSelectItem>,
    /// INTO
    pub into: Option<SelectInto>,
    /// FROM
4190→    pub from: Vec<TableWithJoins>,
    /// LATERAL VIEWs
    pub lateral_views: Vec<LateralView>,
    /// ClickHouse syntax: `PREWHERE a = 1 WHERE b = 2`,
    /// and it can be used together with WHERE selection.
    ///
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/select/prewhere)
    pub prewhere: Option<Expr>,
    /// WHERE
    pub selection: Option<Expr>,

### Turn 19 (Function)
[tool_response]
1900→    /// [1]: https://duckdb.org/docs/sql/data_types/struct#creating-structs
    Dictionary(Vec<DictionaryField>),
    /// `DuckDB` specific `Map` literal expression [1]
    ///
    /// Syntax:
    /// ```sql
    /// syntax: Map {key1: value1[, ... ]}
    /// ```
    /// [1]: https://duckdb.org/docs/sql/data_types/map#creating-maps
    Map(Map),
1910→    /// An array expression e.g. `ARRAY[1, 2]`
    Array(Array),
    /// An interval expression e.g. `INTERVAL '1' YEAR`
    Interval(Interval),
    /// `MySQL` specific text search function [(1)].
    ///
    /// Syntax:
    /// ```sql
    /// MATCH (<col>, <col>, ...) AGAINST (<expr> [<search modifier>])
    ///
1920→    /// <col> = CompoundIdentifier
    /// <expr> = String literal
    /// ```
    /// [(1)]: https://dev.mysql.com/doc/refman/8.0/en/fulltext-search.html#function_match
    MatchAgainst {
        /// `(<col>, <col>, ...)`.
        columns: Vec<ObjectName>,
        /// `<expr>`.
        match_value: ValueWithSpan,
        /// `<search modifier>`
1930→        opt_search_modifier: Option<SearchModifier>,
    },
    /// An unqualified `*` wildcard token (e.g. `*`).
    Wildcard(AttachedToken),
    /// Qualified wildcard, e.g. `alias.*` or `schema.table.*`.
    /// (Same caveats apply to `QualifiedWildcard` as to `Wildcard`.)
    QualifiedWildcard(ObjectName, AttachedToken),
    /// Some dialects support an older syntax for outer joins where columns are
    /// marked with the `(+)` operator in the WHERE clause, for example:
    ///
1940→    /// ```sql
    /// SELECT t1.c1, t2.c2 FROM t1, t2 WHERE t1.c1 = t2.c2 (+)
    /// ```
    ///
    /// which is equivalent to
    ///
    /// ```sql
    /// SELECT t1.c1, t2.c2 FROM t1 LEFT OUTER JOIN t2 ON t1.c1 = t2.c2
    /// ```
    ///
1950→    /// See <https://docs.snowflake.com/en/sql-reference/constructs/where#joins-in-the-where-clause>.
    OuterJoin(Box<Expr>),
    /// A reference to the prior level in a CONNECT BY clause.
    Prior(Box<Expr>),
    /// A lambda function.
    ///
    /// Syntax:
    /// ```plaintext
    /// param -> expr | (param1, ...) -> expr
    /// ```
1960→    ///
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/functions#higher-order-functions---operator-and-lambdaparams-expr-function)
    /// [Databricks](https://docs.databricks.com/en/sql/language-manual/sql-ref-lambda-functions.html)
    /// [DuckDB](https://duckdb.org/docs/stable/sql/functions/lambda)
    Lambda(LambdaFunction),
    /// Checks membership of a value in a JSON array
    MemberOf(MemberOf),
}

/// A lambda function.
1970→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct LambdaFunction {
    /// The parameters to the lambda function.
    pub params: OneOrManyWithParens<LambdaFunctionParameter>,
    /// The body of the lambda function.
    pub body: Box<Expr>,
    /// The syntax style used to write the lambda function.
    pub syntax: LambdaSyntax,
1980→}

/// A parameter to a lambda function, optionally with a data type.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct LambdaFunctionParameter {
    /// The name of the parameter
    pub name: Ident,
    /// The optional data type of the parameter
1990→    /// [Snowflake Syntax](https://docs.snowflake.com/en/sql-reference/functions/filter#arguments)
    pub data_type: Option<DataType>,
}

#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Objects that can be targeted by a `COMMENT` statement.
pub enum CommentObject {
    /// A collation.
2000→    Collation,
    /// A table column.
    Column,
    /// A database.
    Database,
    /// A domain.
    Domain,
    /// An extension.
    Extension,
    /// A function.
2010→    Function,
    /// An index.
    Index,
    /// A materialized view.
    MaterializedView,
    /// A procedure.
    Procedure,
    /// A role.
    Role,
    /// A schema.
2020→    Schema,
    /// A sequence.
    Sequence,
    /// A table.
    Table,
    /// A type.
    Type,
    /// A user.
    User,
    /// A view.
2030→    View,
}

/// A MSSQL `THROW` statement.
///
/// ```sql
/// THROW [ error_number, message, state ]
/// ```
///
/// [MSSQL](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/throw-transact-sql)
2040→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ThrowStatement {
    /// Error number expression.
    pub error_number: Option<Box<Expr>>,
    /// Error message expression.
    pub message: Option<Box<Expr>>,
    /// State expression.
    pub state: Option<Box<Expr>>,
2050→}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Variants for the `SET` family of statements.
pub enum Set {
    /// SQL Standard-style
    /// SET a = 1;
    /// `SET var = value` (standard SQL-style assignment).
2060→    SingleAssignment {
        /// Optional scope modifier (`SESSION` / `LOCAL`).
        scope: Option<ContextModifier>,
        /// Whether this is a Hive-style `HIVEVAR:` assignment.
        hivevar: bool,
        /// Variable name to assign.
        variable: ObjectName,
        /// Values assigned to the variable.
        values: Vec<Expr>,
    },
2070→    /// Snowflake-style
    /// SET (a, b, ..) = (1, 2, ..);
    /// `SET (a, b) = (1, 2)` (tuple assignment syntax).
    ParenthesizedAssignments {
        /// Variables being assigned in tuple form.
        variables: Vec<ObjectName>,
        /// Corresponding values for the variables.
        values: Vec<Expr>,
    },
    /// MySQL-style
2080→    /// SET a = 1, b = 2, ..;
    /// `SET a = 1, b = 2` (MySQL-style comma-separated assignments).
    MultipleAssignments {
        /// List of `SET` assignments (MySQL-style comma-separated).
        assignments: Vec<SetAssignment>,
    },
    /// Session authorization for Postgres/Redshift
    ///
    /// ```sql
    /// SET SESSION AUTHORIZATION { user_name | DEFAULT }
2090→    /// ```
    ///
    /// See <https://www.postgresql.org/docs/current/sql-set-session-authorization.html>
    /// See <https://docs.aws.amazon.com/redshift/latest/dg/r_SET_SESSION_AUTHORIZATION.html>
    SetSessionAuthorization(SetSessionAuthorizationParam),
    /// MS-SQL session
    ///
    /// See <https://learn.microsoft.com/en-us/sql/t-sql/statements/set-statements-transact-sql>
    SetSessionParam(SetSessionParamKind),
    /// ```sql
2100→    /// SET [ SESSION | LOCAL ] ROLE role_name
    /// ```
    ///
    /// Sets session state. Examples: [ANSI][1], [Postgresql][2], [MySQL][3], and [Oracle][4]
    ///
    /// [1]: https://jakewheat.github.io/sql-overview/sql-2016-foundation-grammar.html#set-role-statement
    /// [2]: https://www.postgresql.org/docs/14/sql-set-role.html
    /// [3]: https://dev.mysql.com/doc/refman/8.0/en/set-role.html
    /// [4]: https://docs.oracle.com/cd/B19306_01/server.102/b14200/statements_10004.htm
    SetRole {
2110→        /// Non-ANSI optional identifier to inform if the role is defined inside the current session (`SESSION`) or transaction (`LOCAL`).
        context_modifier: Option<ContextModifier>,
        /// Role name. If NONE is specified, then the current role name is removed.
        role_name: Option<Ident>,
    },
    /// ```sql
    /// SET TIME ZONE <value>
    /// ```
    ///
    /// Note: this is a PostgreSQL-specific statements
2120→    /// `SET TIME ZONE <value>` is an alias for `SET timezone TO <value>` in PostgreSQL
    /// However, we allow it for all dialects.
    /// `SET TIME ZONE` statement. `local` indicates the `LOCAL` keyword.
    /// `SET TIME ZONE <value>` statement.
    SetTimeZone {
        /// Whether the `LOCAL` keyword was specified.
        local: bool,
        /// Time zone expression value.
        value: Expr,
    },
2130→    /// ```sql
    /// SET NAMES 'charset_name' [COLLATE 'collation_name']
    /// ```
    SetNames {
        /// Character set name to set.
        charset_name: Ident,
        /// Optional collation name.
        collation_name: Option<String>,
    },
    /// ```sql
2140→    /// SET NAMES DEFAULT
    /// ```
    ///
    /// Note: this is a MySQL-specific statement.
    SetNamesDefault {},
    /// ```sql
    /// SET TRANSACTION ...
    /// ```
    SetTransaction {
        /// Transaction modes (e.g., ISOLATION LEVEL, READ ONLY).
2150→        modes: Vec<TransactionMode>,
        /// Optional snapshot value for transaction snapshot control.
        snapshot: Option<ValueWithSpan>,
        /// `true` when the `SESSION` keyword was used.
        session: bool,
    },
}

pub enum Statement {
    /// ```sql
2160→    /// ANALYZE
    /// ```
    /// Analyze (Hive)
    Analyze(Analyze),
    /// `SET` statements (session, transaction, timezone, etc.).
    Set(Set),
    /// ```sql
    /// TRUNCATE
    /// ```
    /// Truncate (Hive)
2170→    Truncate(Truncate),
    /// ```sql
    /// MSCK
    /// ```
    /// Msck (Hive)
    Msck(Msck),
    /// ```sql
    /// SELECT
    /// ```
    Query(Box<Query>),
2180→    /// ```sql
    /// INSERT
    /// ```
    Insert(Insert),
    /// ```sql
    /// INSTALL
    /// ```
    Install {
        /// Only for DuckDB
        extension_name: Ident,
2190→    },
    /// ```sql
    /// LOAD
    /// ```
    Load {
        /// Only for DuckDB
        extension_name: Ident,
    },
    // TODO: Support ROW FORMAT
    /// LOAD DATA from a directory or query source.
2200→    Directory {
        /// Whether to overwrite existing files.
        overwrite: bool,
        /// Whether the directory is local to the server.
        local: bool,
        /// Path to the directory or files.
        path: String,
        /// Optional file format for the data.
        file_format: Option<FileFormat>,
        /// Source query providing data to load.
2210→        source: Box<Query>,
    },
    /// A `CASE` statement.
    Case(CaseStatement),
    /// An `IF` statement.
    If(IfStatement),
    /// A `WHILE` statement.
    While(WhileStatement),
    /// A `RAISE` statement.
    Raise(RaiseStatement),
2220→    /// ```sql
    /// CALL <function>
    /// ```
    Call(Function),
    /// ```sql
    /// COPY [TO | FROM] ...
    /// ```
    Copy {
        /// The source of 'COPY TO', or the target of 'COPY FROM'
        source: CopySource,
2230→        /// If true, is a 'COPY TO' statement. If false is a 'COPY FROM'
        to: bool,
        /// The target of 'COPY TO', or the source of 'COPY FROM'
        target: CopyTarget,
        /// WITH options (from PostgreSQL version 9.0)
        options: Vec<CopyOption>,
        /// WITH options (before PostgreSQL version 9.0)
        legacy_options: Vec<CopyLegacyOption>,
        /// VALUES a vector of values to be copied
        values: Vec<Option<String>>,
2240→    },
    /// ```sql
    /// COPY INTO <table> | <location>
    /// ```
    /// See:
    /// <https://docs.snowflake.com/en/sql-reference/sql/copy-into-table>
    /// <https://docs.snowflake.com/en/sql-reference/sql/copy-into-location>
    ///
    /// Copy Into syntax available for Snowflake is different than the one implemented in
    /// Postgres. Although they share common prefix, it is reasonable to implement them
2250→    /// in different enums. This can be refactored later once custom dialects
    /// are allowed to have custom Statements.
    CopyIntoSnowflake {
        /// Kind of COPY INTO operation (table or location).
        kind: CopyIntoSnowflakeKind,
        /// Target object for the COPY INTO operation.
        into: ObjectName,
        /// Optional list of target columns.
        into_columns: Option<Vec<Ident>>,
        /// Optional source object name (staged data).
2260→        from_obj: Option<ObjectName>,
        /// Optional alias for the source object.
        from_obj_alias: Option<Ident>,
        /// Stage-specific parameters (e.g., credentials, path).
        stage_params: StageParamsObject,
        /// Optional list of transformations applied when loading.
        from_transformations: Option<Vec<StageLoadSelectItemKind>>,
        /// Optional source query instead of a staged object.
        from_query: Option<Box<Query>>,
        /// Optional list of specific file names to load.
2270→        files: Option<Vec<String>>,
        /// Optional filename matching pattern.
        pattern: Option<String>,
        /// File format options.
        file_format: KeyValueOptions,
        /// Additional copy options.
        copy_options: KeyValueOptions,
        /// Optional validation mode string.
        validation_mode: Option<String>,
        /// Optional partition expression for loading.
2280→        partition: Option<Box<Expr>>,
    },
    /// ```sql
    /// OPEN cursor_name
    /// ```
    /// Opens a cursor.
    Open(OpenStatement),
    /// ```sql
    /// CLOSE
    /// ```
2290→    /// Closes the portal underlying an open cursor.
    Close {
        /// Cursor name
        cursor: CloseCursor,
    },
    /// ```sql
    /// UPDATE
    /// ```
    Update(Update),
    /// ```sql

### Turn 20 (Assistant)
[tool_request: grep]
- pattern: AlterFunction|AlterCollation|CreateCollation|ShowCatalogs|ShowProcessList|Lock\(|Throw\(|WaitFor|ShowDatabases|CreateExtension|DropExtension|RaisError|LockTables|AlterType
- path: /workspace/spec/ast-and-api-changes.rs
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 4190
- limit: 700

### Turn 21 (Function)
[tool_response]
4190→    pub from: Vec<TableWithJoins>,
    /// LATERAL VIEWs
    pub lateral_views: Vec<LateralView>,
    /// ClickHouse syntax: `PREWHERE a = 1 WHERE b = 2`,
    /// and it can be used together with WHERE selection.
    ///
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/select/prewhere)
    pub prewhere: Option<Expr>,
    /// WHERE
    pub selection: Option<Expr>,
4200→    /// [START WITH ..] CONNECT BY ..
    pub connect_by: Vec<ConnectByKind>,
    /// GROUP BY
    pub group_by: GroupByExpr,
    /// CLUSTER BY (Hive)
    pub cluster_by: Vec<Expr>,
    /// DISTRIBUTE BY (Hive)
    pub distribute_by: Vec<Expr>,
    /// SORT BY (Hive)
    pub sort_by: Vec<OrderByExpr>,
4210→    /// HAVING
    pub having: Option<Expr>,
    /// WINDOW AS
    pub named_window: Vec<NamedWindowDefinition>,
    /// QUALIFY (Snowflake)
    pub qualify: Option<Expr>,
    /// The positioning of QUALIFY and WINDOW clauses differ between dialects.
    /// e.g. BigQuery requires that WINDOW comes after QUALIFY, while DUCKDB accepts
    /// WINDOW before QUALIFY.
    /// We accept either positioning and flag the accepted variant.
4220→    pub window_before_qualify: bool,
    /// BigQuery syntax: `SELECT AS VALUE | SELECT AS STRUCT`
    pub value_table_mode: Option<ValueTableMode>,
    /// Was this a FROM-first query?
    pub flavor: SelectFlavor,
}

/// One item of the comma-separated list following `SELECT`
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
4230→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum SelectItem {
    /// Any expression, not followed by `[ AS ] alias`
    UnnamedExpr(Expr),
    /// An expression, followed by `[ AS ] alias`
    ExprWithAlias {
        /// The expression being projected.
        expr: Expr,
        /// The alias for the expression.
        alias: Ident,
4240→    },
    /// An expression, followed by `[ AS ] (alias1, alias2, ...)`
    ///
    /// [Spark SQL](https://spark.apache.org/docs/latest/sql-ref-syntax-qry-select.html)
    ExprWithAliases {
        /// The expression being projected.
        expr: Expr,
        /// The list of aliases for the expression.
        aliases: Vec<Ident>,
    },
4250→    /// An expression, followed by a wildcard expansion.
    /// e.g. `alias.*`, `STRUCT<STRING>('foo').*`
    QualifiedWildcard(SelectItemQualifiedWildcardKind, WildcardAdditionalOptions),
    /// An unqualified `*`
    Wildcard(WildcardAdditionalOptions),
}

/// Additional options for wildcards, e.g. Snowflake `EXCLUDE`/`RENAME` and Bigquery `EXCEPT`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
4260→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct WildcardAdditionalOptions {
    /// The wildcard token `*`
    pub wildcard_token: AttachedToken,
    /// `[ILIKE...]`.
    ///  Snowflake syntax: <https://docs.snowflake.com/en/sql-reference/sql/select#parameters>
    pub opt_ilike: Option<IlikeSelectItem>,
    /// `[EXCLUDE...]`.
    pub opt_exclude: Option<ExcludeSelectItem>,
    /// `[EXCEPT...]`.
4270→    ///  Clickhouse syntax: <https://clickhouse.com/docs/en/sql-reference/statements/select#except>
    pub opt_except: Option<ExceptSelectItem>,
    /// `[REPLACE]`
    ///  BigQuery syntax: <https://cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax#select_replace>
    ///  Clickhouse syntax: <https://clickhouse.com/docs/en/sql-reference/statements/select#replace>
    ///  Snowflake syntax: <https://docs.snowflake.com/en/sql-reference/sql/select#parameters>
    pub opt_replace: Option<ReplaceSelectItem>,
    /// `[RENAME ...]`.
    pub opt_rename: Option<RenameSelectItem>,
    /// `[AS <alias>]`.
4280→    ///  Redshift syntax: <https://docs.aws.amazon.com/redshift/latest/dg/r_SELECT_list.html>
    pub opt_alias: Option<Ident>,
}

/// Snowflake `EXCLUDE` information.
///
/// # Syntax
/// ```plaintext
/// <col_name>
/// | (<col_name>, <col_name>, ...)
4290→/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ExcludeSelectItem {
    /// Single column name without parenthesis.
    ///
    /// # Syntax
    /// ```plaintext
    /// <col_name>
4300→    /// ```
    Single(ObjectName),
    /// Multiple column names inside parenthesis.
    /// # Syntax
    /// ```plaintext
    /// (<col_name>, <col_name>, ...)
    /// ```
    Multiple(Vec<ObjectName>),
}

4310→/// A table name or a parenthesized subquery with an optional alias
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "visitor", visit(with = "visit_table_factor"))]
pub enum TableFactor {
    /// A named table or relation, possibly with arguments, hints, or sampling.
    Table {
        #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
        /// Table or relation name.
4320→        name: ObjectName,
        /// Optional alias for the table (e.g. `table AS t`).
        alias: Option<TableAlias>,
        /// Arguments of a table-valued function, as supported by Postgres
        /// and MSSQL. Note that deprecated MSSQL `FROM foo (NOLOCK)` syntax
        /// will also be parsed as `args`.
        ///
        /// This field's value is `Some(v)`, where `v` is a (possibly empty)
        /// vector of arguments, in the case of a table-valued function call,
        /// whereas it's `None` in the case of a regular table name.
4330→        args: Option<TableFunctionArgs>,
        /// MSSQL-specific `WITH (...)` hints such as NOLOCK.
        with_hints: Vec<Expr>,
        /// Optional version qualifier to facilitate table time-travel, as
        /// supported by BigQuery and MSSQL.
        version: Option<TableVersion>,
        //  Optional table function modifier to generate the ordinality for column.
        /// For example, `SELECT * FROM generate_series(1, 10) WITH ORDINALITY AS t(a, b);`
        /// [WITH ORDINALITY](https://www.postgresql.org/docs/current/functions-srf.html), supported by Postgres.
        with_ordinality: bool,
4340→        /// [Partition selection](https://dev.mysql.com/doc/refman/8.0/en/partitioning-selection.html), supported by MySQL.
        partitions: Vec<Ident>,
        /// Optional PartiQL JsonPath: <https://partiql.org/dql/from.html>
        json_path: Option<JsonPath>,
        /// Optional table sample modifier
        /// See: <https://jakewheat.github.io/sql-overview/sql-2016-foundation-grammar.html#sample-clause>
        sample: Option<TableSampleKind>,
        /// Optional index hints(mysql)
        /// See: <https://dev.mysql.com/doc/refman/8.4/en/index-hints.html>
        index_hints: Vec<TableIndexHints>,
4350→    },
    /// A derived table (a parenthesized subquery), optionally `LATERAL`.
    Derived {
        /// Whether the derived table is LATERAL.
        lateral: bool,
        /// The subquery producing the derived table.
        subquery: Box<Query>,
        /// Optional alias for the derived table.
        alias: Option<TableAlias>,
        /// Optional table sample modifier
4360→        sample: Option<TableSampleKind>,
    },
    /// `TABLE(<expr>)[ AS <alias> ]`
    TableFunction {
        /// Expression representing the table function call.
        expr: Expr,
        /// Optional alias for the table function result.
        alias: Option<TableAlias>,
    },
    /// `e.g. LATERAL FLATTEN(<args>)[ AS <alias> ]`
4370→    Function {
        /// Whether the function is LATERAL.
        lateral: bool,
        /// Name of the table function.
        name: ObjectName,
        /// Arguments passed to the function.
        args: Vec<FunctionArg>,
        /// Whether `WITH ORDINALITY` was specified to include ordinality.
        with_ordinality: bool,
        /// Optional alias for the result of the function.
4380→        alias: Option<TableAlias>,
    },
    /// ```sql
    /// SELECT * FROM UNNEST ([10,20,30]) as numbers WITH OFFSET;
    /// +---------+--------+
    /// | numbers | offset |
    /// +---------+--------+
    /// | 10      | 0      |
    /// | 20      | 1      |
    /// | 30      | 2      |
4390→    /// +---------+--------+
    /// ```
    UNNEST {
        /// Optional alias for the UNNEST table (e.g. `UNNEST(...) AS t`).
        alias: Option<TableAlias>,
        /// Expressions producing the arrays to be unnested.
        array_exprs: Vec<Expr>,
        /// Whether `WITH OFFSET` was specified to include element offsets.
        with_offset: bool,
        /// Optional alias for the offset column when `WITH OFFSET` is used.
4400→        with_offset_alias: Option<Ident>,
        /// Whether `WITH ORDINALITY` was specified to include ordinality.
        with_ordinality: bool,
    },
    /// The `JSON_TABLE` table-valued function.
    /// Part of the SQL standard, but implemented only by MySQL, Oracle, and DB2.
    ///
    /// <https://modern-sql.com/blog/2017-06/whats-new-in-sql-2016#json_table>
    /// <https://dev.mysql.com/doc/refman/8.0/en/json-table-functions.html#function_json-table>
    ///
4410→    /// ```sql
    /// SELECT * FROM JSON_TABLE(
    ///    '[{"a": 1, "b": 2}, {"a": 3, "b": 4}]',
    ///    '$[*]' COLUMNS(
    ///        a INT PATH '$.a' DEFAULT '0' ON EMPTY,
    ///        b INT PATH '$.b' NULL ON ERROR
    ///     )
    /// ) AS jt;
    /// ````
    JsonTable {
4420→        /// The JSON expression to be evaluated. It must evaluate to a json string
        json_expr: Expr,
        /// The path to the array or object to be iterated over.
        /// It must evaluate to a json array or object.
        json_path: ValueWithSpan,
        /// The columns to be extracted from each element of the array or object.
        /// Each column must have a name and a type.
        columns: Vec<JsonTableColumn>,
        /// The alias for the table.
        alias: Option<TableAlias>,
4430→    },
    /// The MSSQL's `OPENJSON` table-valued function.
    ///
    /// ```sql
    /// OPENJSON( jsonExpression [ , path ] )  [ <with_clause> ]
    ///
    /// <with_clause> ::= WITH ( { colName type [ column_path ] [ AS JSON ] } [ ,...n ] )
    /// ````
    ///
    /// Reference: <https://learn.microsoft.com/en-us/sql/t-sql/functions/openjson-transact-sql?view=sql-server-ver16#syntax>
4440→    OpenJsonTable {
        /// The JSON expression to be evaluated. It must evaluate to a json string
        json_expr: Expr,
        /// The path to the array or object to be iterated over.
        /// It must evaluate to a json array or object.
        json_path: Option<ValueWithSpan>,
        /// The columns to be extracted from each element of the array or object.
        /// Each column must have a name and a type.
        columns: Vec<OpenJsonTableColumn>,
        /// The alias for the table.
4450→        alias: Option<TableAlias>,
    },
    /// Represents a parenthesized table factor. The SQL spec only allows a
    /// join expression (`(foo <JOIN> bar [ <JOIN> baz ... ])`) to be nested,
    /// possibly several times.
    ///
    /// The parser may also accept non-standard nesting of bare tables for some
    /// dialects, but the information about such nesting is stripped from AST.
    NestedJoin {
        /// The nested join expression contained in parentheses.
4460→        table_with_joins: Box<TableWithJoins>,
        /// Optional alias for the nested join.
        alias: Option<TableAlias>,
    },
    /// Represents PIVOT operation on a table.
    /// For example `FROM monthly_sales PIVOT(sum(amount) FOR MONTH IN ('JAN', 'FEB'))`
    ///
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax#pivot_operator)
    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/constructs/pivot)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/SELECT.html#GUID-CFA006CA-6FF1-4972-821E-6996142A51C6__GUID-68257B27-1C4C-4C47-8140-5C60E0E65D35)
4470→    Pivot {
        /// The input table to pivot.
        table: Box<TableFactor>,
        /// Aggregate expressions used as pivot values (optionally aliased).
        aggregate_functions: Vec<ExprWithAlias>, // Function expression
        /// Columns producing the values to be pivoted.
        value_column: Vec<Expr>,
        /// Source of pivot values (e.g. list of literals or columns).
        value_source: PivotValueSource,
        /// Optional expression providing a default when a pivot produces NULL.
4480→        default_on_null: Option<Expr>,
        /// Optional alias for the pivoted table.
        alias: Option<TableAlias>,
    },
    /// An UNPIVOT operation on a table.
    ///
    /// Syntax:
    /// ```sql
    /// table UNPIVOT [ { INCLUDE | EXCLUDE } NULLS ] (value FOR name IN (column1, [ column2, ... ])) [ alias ]
    /// ```
4490→    ///
    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/constructs/unpivot)
    /// [Databricks](https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-qry-select-unpivot)
    /// [BigQuery](https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax#unpivot_operator)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/SELECT.html#GUID-CFA006CA-6FF1-4972-821E-6996142A51C6__GUID-9B4E0389-413C-4014-94A1-0A0571BDF7E1)
    Unpivot {
        /// The input table to unpivot.
        table: Box<TableFactor>,
        /// Expression producing the unpivoted value.
        value: Expr,
4500→        /// Identifier used for the generated column name.
        name: Ident,
        /// Columns or expressions to unpivot, optionally aliased.
        columns: Vec<ExprWithAlias>,
        /// Whether to include or exclude NULLs during unpivot.
        null_inclusion: Option<NullInclusion>,
        /// Optional alias for the resulting table.
        alias: Option<TableAlias>,
    },
    /// A `MATCH_RECOGNIZE` operation on a table.
4510→    ///
    /// See <https://docs.snowflake.com/en/sql-reference/constructs/match_recognize>.
    MatchRecognize {
        /// The input table to apply `MATCH_RECOGNIZE` on.
        table: Box<TableFactor>,
        /// `PARTITION BY <expr> [, ... ]`
        partition_by: Vec<Expr>,
        /// `ORDER BY <expr> [, ... ]`
        order_by: Vec<OrderByExpr>,
        /// `MEASURES <expr> [AS] <alias> [, ... ]`
4520→        measures: Vec<Measure>,
        /// `ONE ROW PER MATCH | ALL ROWS PER MATCH [ <option> ]`
        rows_per_match: Option<RowsPerMatch>,
        /// `AFTER MATCH SKIP <option>`
        after_match_skip: Option<AfterMatchSkip>,
        /// `PATTERN ( <pattern> )`
        pattern: MatchRecognizePattern,
        /// `DEFINE <symbol> AS <expr> [, ... ]`
        symbols: Vec<SymbolDefinition>,
        /// The alias for the table.
4530→        alias: Option<TableAlias>,
    },
    /// The `XMLTABLE` table-valued function.
    /// Part of the SQL standard, supported by PostgreSQL, Oracle, and DB2.
    ///
    /// <https://www.postgresql.org/docs/15/functions-xml.html#FUNCTIONS-XML-PROCESSING>
    ///
    /// ```sql
    /// SELECT xmltable.*
    /// FROM xmldata,
4540→    /// XMLTABLE('//ROWS/ROW'
    ///     PASSING data
    ///     COLUMNS id int PATH '@id',
    ///     ordinality FOR ORDINALITY,
    ///     "COUNTRY_NAME" text,
    ///     country_id text PATH 'COUNTRY_ID',
    ///     size_sq_km float PATH 'SIZE[@unit = "sq_km"]',
    ///     size_other text PATH 'concat(SIZE[@unit!="sq_km"], " ", SIZE[@unit!="sq_km"]/@unit)',
    ///     premier_name text PATH 'PREMIER_NAME' DEFAULT 'not specified'
    /// );
4550→    /// ````
    XmlTable {
        /// Optional XMLNAMESPACES clause (empty if not present)
        namespaces: Vec<XmlNamespaceDefinition>,
        /// The row-generating XPath expression.
        row_expression: Expr,
        /// The PASSING clause specifying the document expression.
        passing: XmlPassingClause,
        /// The columns to be extracted from each generated row.
        columns: Vec<XmlTableColumn>,
4560→        /// The alias for the table.
        alias: Option<TableAlias>,
    },
    /// Snowflake's SEMANTIC_VIEW function for semantic models.
    ///
    /// <https://docs.snowflake.com/en/sql-reference/constructs/semantic_view>
    ///
    /// ```sql
    /// SELECT * FROM SEMANTIC_VIEW(
    ///     tpch_analysis
4570→    ///     DIMENSIONS customer.customer_market_segment
    ///     METRICS orders.order_average_value
    /// );
    /// ```
    SemanticView {
        /// The name of the semantic model
        name: ObjectName,
        /// List of dimensions or expression referring to dimensions (e.g. DATE_PART('year', col))
        dimensions: Vec<Expr>,
        /// List of metrics (references to objects like orders.value, value, orders.*)
4580→        metrics: Vec<Expr>,
        /// List of facts or expressions referring to facts or dimensions.
        facts: Vec<Expr>,
        /// WHERE clause for filtering
        where_clause: Option<Expr>,
        /// The alias for the table
        alias: Option<TableAlias>,
    },
}

4590→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// `SEED` or `REPEATABLE` clause used with sampling.
pub struct TableSampleSeed {
    /// Seed modifier (e.g. `REPEATABLE` or `SEED`).
    pub modifier: TableSampleSeedModifier,
    /// The seed value expression.
    pub value: ValueWithSpan,
}
4600→
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Bucket-based sampling clause: `BUCKET <bucket> OUT OF <total> [ON <expr>]`.
pub struct TableSampleBucket {
    /// The bucket index expression.
    pub bucket: ValueWithSpan,
    /// The total number of buckets expression.
    pub total: ValueWithSpan,
4610→    /// Optional `ON <expr>` specification.
    pub on: Option<Expr>,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// An alias for a table reference, optionally including an explicit `AS` and column names.
pub struct TableAlias {
    /// Tells whether the alias was introduced with an explicit, preceding "AS"
4620→    /// keyword, e.g. `AS name`. Typically, the keyword is preceding the name
    /// (e.g. `.. FROM table AS t ..`).
    pub explicit: bool,
    /// Alias identifier for the table.
    pub name: Ident,
    /// Optional column aliases declared in parentheses after the table alias.
    pub columns: Vec<TableAliasColumnDef>,
    /// Optional PartiQL index alias declared with `AT`. For example:
    /// ```sql
    /// SELECT element, index FROM bar AS b, b.data.scalar_array AS element AT index
4630→    /// ```
    /// See: <https://docs.aws.amazon.com/redshift/latest/dg/query-super.html>
    pub at: Option<Ident>,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Specifies a table version selection, e.g. `FOR SYSTEM_TIME AS OF` or `AT(...)`.
pub enum TableVersion {
4640→    /// When the table version is defined using `FOR SYSTEM_TIME AS OF`.
    /// For example: `SELECT * FROM tbl FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR)`
    ForSystemTimeAsOf(Expr),
    /// When the table version is defined using `TIMESTAMP AS OF`.
    /// Databricks supports this syntax.
    /// For example: `SELECT * FROM tbl TIMESTAMP AS OF CURRENT_TIMESTAMP() - INTERVAL 1 HOUR`
    TimestampAsOf(Expr),
    /// When the table version is defined using `VERSION AS OF`.
    /// Databricks supports this syntax.
    /// For example: `SELECT * FROM tbl VERSION AS OF 2`
4650→    VersionAsOf(Expr),
    /// When the table version is defined using a function.
    /// For example: `SELECT * FROM tbl AT(TIMESTAMP => '2020-08-14 09:30:00')`
    Function(Expr),
    /// Snowflake `CHANGES` clause for change tracking queries.
    /// For example:
    /// ```sql
    /// SELECT * FROM t
    ///   CHANGES(INFORMATION => DEFAULT)
    ///   AT(TIMESTAMP => TO_TIMESTAMP_TZ('...'))
4660→    ///   END(TIMESTAMP => TO_TIMESTAMP_TZ('...'))
    /// ```
    /// <https://docs.snowflake.com/en/sql-reference/constructs/changes>
    Changes {
        /// The `CHANGES(INFORMATION => ...)` function-call expression.
        changes: Expr,
        /// The `AT(TIMESTAMP => ...)` function-call expression.
        at: Expr,
        /// The optional `END(TIMESTAMP => ...)` function-call expression.
        end: Option<Expr>,
4670→    },
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The operator used for joining two tables, e.g. `INNER`, `LEFT`, `CROSS`, `ASOF`, etc.
pub enum JoinOperator {
    /// Generic `JOIN` with an optional constraint.
    Join(JoinConstraint),
4680→    /// `INNER JOIN` with an optional constraint.
    Inner(JoinConstraint),
    /// `LEFT JOIN` with an optional constraint.
    Left(JoinConstraint),
    /// `LEFT OUTER JOIN` with an optional constraint.
    LeftOuter(JoinConstraint),
    /// `RIGHT JOIN` with an optional constraint.
    Right(JoinConstraint),
    /// `RIGHT OUTER JOIN` with an optional constraint.
    RightOuter(JoinConstraint),
4690→    /// `FULL OUTER JOIN` with an optional constraint.
    FullOuter(JoinConstraint),
    /// `CROSS JOIN` (constraint usage is non-standard).
    CrossJoin(JoinConstraint),
    /// `SEMI JOIN` (non-standard)
    Semi(JoinConstraint),
    /// `LEFT SEMI JOIN` (non-standard)
    LeftSemi(JoinConstraint),
    /// `RIGHT SEMI JOIN` (non-standard)
    RightSemi(JoinConstraint),
4700→    /// `ANTI JOIN` (non-standard)
    Anti(JoinConstraint),
    /// `LEFT ANTI JOIN` (non-standard)
    LeftAnti(JoinConstraint),
    /// `RIGHT ANTI JOIN` (non-standard)
    RightAnti(JoinConstraint),
    /// `CROSS APPLY` (non-standard)
    CrossApply,
    /// `OUTER APPLY` (non-standard)
    OuterApply,
4710→    /// `ASOF` joins are used for joining time-series tables whose timestamp columns do not match exactly.
    ///
    /// See <https://docs.snowflake.com/en/sql-reference/constructs/asof-join>.
    AsOf {
        /// Condition used to match records in the `ASOF` join.
        match_condition: Expr,
        /// Additional constraint applied to the `ASOF` join.
        constraint: JoinConstraint,
    },
    /// `STRAIGHT_JOIN` (MySQL non-standard behavior)
4720→    ///
    /// See <https://dev.mysql.com/doc/refman/8.4/en/join.html>.
    StraightJoin(JoinConstraint),
    /// ClickHouse: `ARRAY JOIN` for unnesting arrays inline.
    ///
    /// See <https://clickhouse.com/docs/en/sql-reference/statements/select/array-join>.
    ArrayJoin,
    /// ClickHouse: `LEFT ARRAY JOIN` for unnesting arrays inline (preserves rows with empty arrays).
    LeftArrayJoin,
    /// ClickHouse: `INNER ARRAY JOIN` for unnesting arrays inline (filters rows with empty arrays).
4730→    InnerArrayJoin,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// An explicit `VALUES` clause and its rows.
pub struct Values {
    /// Was there an explicit `ROW` keyword (MySQL)?
    /// <https://dev.mysql.com/doc/refman/8.0/en/values.html>
4740→    pub explicit_row: bool,
    /// `true` if `VALUE` (singular) keyword was used instead of `VALUES`.
    /// <https://dev.mysql.com/doc/refman/9.2/en/insert.html>
    pub value_keyword: bool,
    /// The list of rows, each row is a list of expressions.
    pub rows: Vec<Parens<Vec<Expr>>>,
}

/// A nested column in a JSON_TABLE column list
///
4750→/// See <https://mariadb.com/kb/en/json_table/#nested-paths>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
/// A nested column in a `JSON_TABLE` column list.
pub struct JsonTableNestedColumn {
    /// JSON path expression (must be a literal `Value`).
    pub path: ValueWithSpan,
    /// Columns extracted from the matched nested array.
    pub columns: Vec<JsonTableColumn>,
4760→}

/// A single column definition in MySQL's `JSON_TABLE` table valued function.
///
/// See <https://mariadb.com/kb/en/json_table/#path-columns>
///
/// ```sql
///         value VARCHAR(20) PATH '$'
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
4770→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub struct JsonTableNamedColumn {
    /// The name of the column to be extracted.
    pub name: Ident,
    /// The type of the column to be extracted.
    pub r#type: DataType,
    /// The path to the column to be extracted. Must be a literal string.
    pub path: ValueWithSpan,
    /// true if the column is a boolean set to true if the given path exists
4780→    pub exists: bool,
    /// The empty handling clause of the column
    pub on_empty: Option<JsonTableColumnErrorHandling>,
    /// The error handling clause of the column
    pub on_error: Option<JsonTableColumnErrorHandling>,
}

/// Stores the error handling clause of a `JSON_TABLE` table valued function:
/// {NULL | DEFAULT json_string | ERROR} ON {ERROR | EMPTY }
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
4790→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
/// Error/empty-value handling for `JSON_TABLE` columns.
pub enum JsonTableColumnErrorHandling {
    /// `NULL` — return NULL when the path does not match.
    Null,
    /// `DEFAULT <value>` — use the provided `Value` as a default.
    Default(ValueWithSpan),
    /// `ERROR` — raise an error.
    Error,
4800→}

// ===== src/ast/table_constraints.rs =====
/// A table-level constraint, specified in a `CREATE TABLE` or an
/// `ALTER TABLE ADD <constraint>` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum TableConstraint {
    /// MySQL [definition][1] for `UNIQUE` constraints statements:\
4810→    /// * `[CONSTRAINT [<name>]] UNIQUE <index_type_display> [<index_name>] [index_type] (<columns>) <index_options>`
    ///
    /// where:
    /// * [index_type][2] is `USING {BTREE | HASH}`
    /// * [index_options][3] is `{index_type | COMMENT 'string' | ... %currently unsupported stmts% } ...`
    /// * [index_type_display][4] is `[INDEX | KEY]`
    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.3/en/create-table.html
    /// [2]: IndexType
    /// [3]: IndexOption
4820→    /// [4]: KeyOrIndexDisplay
    Unique(UniqueConstraint),
    /// MySQL [definition][1] for `PRIMARY KEY` constraints statements:\
    /// * `[CONSTRAINT [<name>]] PRIMARY KEY [index_name] [index_type] (<columns>) <index_options>`
    ///
    /// Actually the specification have no `[index_name]` but the next query will complete successfully:
    /// ```sql
    /// CREATE TABLE unspec_table (
    ///   xid INT NOT NULL,
    ///   CONSTRAINT p_name PRIMARY KEY index_name USING BTREE (xid)
4830→    /// );
    /// ```
    ///
    /// where:
    /// * [index_type][2] is `USING {BTREE | HASH}`
    /// * [index_options][3] is `{index_type | COMMENT 'string' | ... %currently unsupported stmts% } ...`
    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.3/en/create-table.html
    /// [2]: IndexType
    /// [3]: IndexOption
4840→    PrimaryKey(PrimaryKeyConstraint),
    /// A referential integrity constraint (`[ CONSTRAINT <name> ] FOREIGN KEY (<columns>)
    /// REFERENCES <foreign_table> (<referred_columns>)
    /// { [ON DELETE <referential_action>] [ON UPDATE <referential_action>] |
    ///   [ON UPDATE <referential_action>] [ON DELETE <referential_action>]
    /// }`).
    ForeignKey(ForeignKeyConstraint),
    /// `[ CONSTRAINT <name> ] CHECK (<expr>) [[NOT] ENFORCED]`
    Check(CheckConstraint),
    /// MySQLs [index definition][1] for index creation. Not present on ANSI so, for now, the usage
4850→    /// is restricted to MySQL, as no other dialects that support this syntax were found.
    ///
    /// `{INDEX | KEY} [index_name] [index_type] (key_part,...) [index_option]...`
    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.0/en/create-table.html
    Index(IndexConstraint),
    /// MySQLs [fulltext][1] definition. Since the [`SPATIAL`][2] definition is exactly the same,
    /// and MySQL displays both the same way, it is part of this definition as well.
    ///
    /// Supported syntax:
4860→    ///
    /// ```markdown
    /// {FULLTEXT | SPATIAL} [INDEX | KEY] [index_name] (key_part,...)
    ///
    /// key_part: col_name
    /// ```
    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.0/en/fulltext-natural-language.html
    /// [2]: https://dev.mysql.com/doc/refman/8.0/en/spatial-types.html
    FulltextOrSpatial(FullTextOrSpatialConstraint),
4870→    /// PostgreSQL [definition][1] for promoting an existing unique index to a
    /// `PRIMARY KEY` constraint:
    ///
    /// `[ CONSTRAINT constraint_name ] PRIMARY KEY USING INDEX index_name
    ///   [ DEFERRABLE | NOT DEFERRABLE ] [ INITIALLY DEFERRED | INITIALLY IMMEDIATE ]`
    ///
    /// [1]: https://www.postgresql.org/docs/current/sql-altertable.html
    PrimaryKeyUsingIndex(ConstraintUsingIndex),
    /// PostgreSQL [definition][1] for promoting an existing unique index to a
    /// `UNIQUE` constraint:
4880→    ///
    /// `[ CONSTRAINT constraint_name ] UNIQUE USING INDEX index_name
    ///   [ DEFERRABLE | NOT DEFERRABLE ] [ INITIALLY DEFERRED | INITIALLY IMMEDIATE ]`
    ///
    /// [1]: https://www.postgresql.org/docs/current/sql-altertable.html
    UniqueUsingIndex(ConstraintUsingIndex),
}

/// PostgreSQL constraint that promotes an existing unique index to a table constraint.
///

### Turn 22 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 32 matching lines
/workspace/spec/ast-and-api-changes.rs
765:pub struct CreateCollation {
771:    pub definition: CreateCollationDefinition,
778:pub enum CreateCollationDefinition {
798:pub struct AlterCollation {
802:    pub operation: AlterCollationOperation,
809:pub enum AlterCollationOperation {
846:pub struct AlterFunction {
848:    pub kind: AlterFunctionKind,
860:    pub operation: AlterFunctionOperation,
863:/// Function-like object type used by [`AlterFunction`].
867:pub enum AlterFunctionKind {
878:pub enum AlterFunctionOperation {
901:        actions: Vec<AlterFunctionAction>,
911:pub enum AlterFunctionAction {
2420:    AlterFunction(AlterFunction),
2425:    AlterType(AlterType),
2430:    AlterCollation(AlterCollation),
2626:    CreateExtension(CreateExtension),
2632:    CreateCollation(CreateCollation),
2638:    DropExtension(DropExtension),
2771:    ShowCatalogs {
2782:    ShowDatabases {
2795:    ShowProcessList {
3341:    Lock(Lock),
3346:    LockTables {
3488:    RaisError {
3498:        options: Vec<RaisErrorOption>,
3501:    Throw(ThrowStatement),
3511:    WaitFor(WaitForStatement),
4032:pub enum WaitForType {
4045:pub struct WaitForStatement {
4047:    pub wait_type: WaitForType,
</workspace_result>

### Turn 23 (Assistant)
[tool_request: grep]
- pattern: fn pre_visit_query|fn visit_query|fn post_visit_query|fn pre_visit_table_factor
- path: /workspace/repo/src/ast/visitor.rs
[tool_request: grep]
- pattern: with_ordinality|optimizer_hint|HiveIOFormat|FunctionSetValue|FunctionDefinitionSetParam|ArgMode|CopyLegacyOption|CreateTable \{|struct CreateView|enum CommentObject|enum ObjectType|enum BeginTransactionKind|struct OptimizerHint|enum JsonPathElem|struct LambdaFunction|enum ExcludeSelectItem|struct Values|enum TableVersion|enum JoinOperator|struct TableAlias|enum SelectItem|struct WildcardAdditionalOptions|enum FunctionArgExpr|enum TableObject|struct ShowStatementOptions|struct FileSize|struct AlterUserAddMfaMethodOtp|struct VacuumStatement|enum KeyValueOptionKind|enum CeilFloorKind|enum CastFormat|enum JsonTableColumnErrorHandling|struct TableSampleSeed|struct JsonTableNamedColumn|enum Statement
- path: /workspace/repo/src
- glob: *.rs
- head_limit: 80
[tool_request: grep]
- pattern: pub use
- path: /workspace/repo/src/ast/mod.rs

### Turn 24 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 14 matching lines
/workspace/repo/src/ast/mod.rs
54:pub use self::data_type::{
58:pub use self::dcl::{
62:pub use self::ddl::{
84:pub use self::dml::{
88:pub use self::operator::{BinaryOperator, UnaryOperator};
89:pub use self::query::{
111:pub use self::trigger::{
116:pub use self::value::{
125:pub use visitor::*;
127:pub use self::data_type::GeometricTypeKind;
136:pub use table_constraints::{
143:pub use spans::Spanned;
7650:    pub uses_odbc_syntax: bool,
7690:    pub uses_odbc_syntax: bool,
</workspace_result>

### Turn 25 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 9 matching lines
/workspace/repo/src/ast/visitor.rs
201:    fn pre_visit_query(&mut self, _query: &Query) -> ControlFlow<Self::Break> {
206:    fn post_visit_query(&mut self, _query: &Query) -> ControlFlow<Self::Break> {
221:    fn pre_visit_table_factor(&mut self, _table_factor: &TableFactor) -> ControlFlow<Self::Break> {
313:    fn pre_visit_query(&mut self, _query: &mut Query) -> ControlFlow<Self::Break> {
318:    fn post_visit_query(&mut self, _query: &mut Query) -> ControlFlow<Self::Break> {
333:    fn pre_visit_table_factor(
701:        fn pre_visit_query(&mut self, query: &Query) -> ControlFlow<Self::Break> {
707:        fn post_visit_query(&mut self, query: &Query) -> ControlFlow<Self::Break> {
722:        fn pre_visit_table_factor(
</workspace_result>

### Turn 26 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found at least 80 matching lines
/workspace/repo/src/parser/mod.rs
5499:        let mut set_params: Vec<FunctionDefinitionSetParam> = Vec::new();
5576:                    FunctionSetValue::FromCurrent
5582:                    FunctionSetValue::Values(values)
5584:                set_params.push(FunctionDefinitionSetParam { name, value });
5851:            Some(ArgMode::In)
5853:            Some(ArgMode::Out)
5855:            Some(ArgMode::InOut)
6186:                    HiveIOFormat::FileFormat { format } => Some(*format),
8018:                            Some(HiveIOFormat::IOF {
8025:                            Some(HiveIOFormat::FileFormat { format });
8786:            Some(ArgMode::In)
8788:            Some(ArgMode::Out)
8790:            Some(ArgMode::InOut)
10953:    fn parse_copy_legacy_option(&mut self) -> Result<CopyLegacyOption, ParserError> {
10996:            Some(Keyword::ACCEPTANYDATE) => CopyLegacyOption::AcceptAnyDate,
11004:                CopyLegacyOption::AcceptInvChars(ch)
11006:            Some(Keyword::ADDQUOTES) => CopyLegacyOption::AddQuotes,
11007:            Some(Keyword::ALLOWOVERWRITE) => CopyLegacyOption::AllowOverwrite,
11008:            Some(Keyword::BINARY) => CopyLegacyOption::Binary,
11009:            Some(Keyword::BLANKSASNULL) => CopyLegacyOption::BlankAsNull,
11010:            Some(Keyword::BZIP2) => CopyLegacyOption::Bzip2,
11011:            Some(Keyword::CLEANPATH) => CopyLegacyOption::CleanPath,
11024:                CopyLegacyOption::CompUpdate { preset, enabled }
11026:            Some(Keyword::CSV) => CopyLegacyOption::Csv({
11042:                CopyLegacyOption::DateFormat(fmt)
11046:                CopyLegacyOption::Delimiter(self.parse_literal_char()?)
11048:            Some(Keyword::EMPTYASNULL) => CopyLegacyOption::EmptyAsNull,
11051:                CopyLegacyOption::Encrypted { auto }
11053:            Some(Keyword::ESCAPE) => CopyLegacyOption::Escape,
11056:                CopyLegacyOption::Extension(ext)
11060:                CopyLegacyOption::FixedWidth(spec)
11062:            Some(Keyword::GZIP) => CopyLegacyOption::Gzip,
11063:            Some(Keyword::HEADER) => CopyLegacyOption::Header,
11064:            Some(Keyword::IAM_ROLE) => CopyLegacyOption::IamRole(self.parse_iam_role_kind()?),
11068:                CopyLegacyOption::IgnoreHeader(num_rows)
11077:                CopyLegacyOption::Json(fmt)
11081:                CopyLegacyOption::Manifest { verbose }
11091:                CopyLegacyOption::MaxFileSize(FileSize { size, unit })
11095:                CopyLegacyOption::Null(self.parse_literal_string()?)
11108:                CopyLegacyOption::Parallel(enabled)
11110:            Some(Keyword::PARQUET) => CopyLegacyOption::Parquet,
11115:                CopyLegacyOption::PartitionBy(UnloadPartitionBy { columns, include })
11120:                CopyLegacyOption::Region(region)
11122:            Some(Keyword::REMOVEQUOTES) => CopyLegacyOption::RemoveQuotes,
11126:                CopyLegacyOption::RowGroupSize(file_size)
11139:                CopyLegacyOption::StatUpdate(enabled)
11148:                CopyLegacyOption::TimeFormat(fmt)
11150:            Some(Keyword::TRUNCATECOLUMNS) => CopyLegacyOption::TruncateColumns,
11151:            Some(Keyword::ZSTD) => CopyLegacyOption::Zstd,
13118:        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
13162:            optimizer_hint,
13934:                    optimizer_hint: None,
13963:        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
14122:            optimizer_hint,
14156:    fn maybe_parse_optimizer_hint(&mut self) -> Result<Option<OptimizerHint>, ParserError> {
14157:        let supports_hints = self.dialect.supports_comment_optimizer_hint();
15312:            let with_ordinality = self.parse_keywords(&[Keyword::WITH, Keyword::ORDINALITY]);
15339:                with_ordinality,
15393:            let with_ordinality = self.parse_keywords(&[Keyword::WITH, Keyword::ORDINALITY]);
15437:                with_ordinality,
16960:        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
17130:                optimizer_hint,
17234:        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
17270:            optimizer_hint,

/workspace/repo/src/parser/merge.rs
46:        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
63:            optimizer_hint,

/workspace/repo/src/test_utils.rs
388:        with_ordinality: false,
403:        with_ordinality: false,
422:        with_ordinality: false,
464:        Statement::CreateTable(CreateTable { constraints, .. }) => {

/workspace/repo/src/ast/spans.rs
527:impl Spanned for CreateTable {
529:        let CreateTable {
899:            optimizer_hint: _,
933:            optimizer_hint: _,
1297:            optimizer_hint: _,
1905:                with_ordinality: _,
1937:                with_ordinality: _,
2241:            optimizer_hint: _,
2835:            optimizer_hint: _,

/workspace/repo/src/ast/query.rs
452:    pub optimizer_hint: Option<OptimizerHint>,
</workspace_result>

### Turn 27 (Assistant)
[tool_request: grep]
- pattern: test_utils|mod tests
- path: /workspace/repo/src/lib.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 54
- limit: 100
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/visitor.rs
- offset: 170
- limit: 180

### Turn 28 (Function)
[tool_response]
170→///
/// let sql = "SELECT a FROM foo where x IN (SELECT y FROM bar)";
/// let statements = Parser::parse_sql(&GenericDialect{}, sql)
///    .unwrap();
///
/// // Drive the visitor through the AST
/// let mut visitor = V::default();
/// statements.visit(&mut visitor);
///
/// // The visitor has visited statements and expressions in pre-traversal order
180→/// let expected : Vec<_> = [
///   "PRE: EXPR: a",
///   "PRE: RELATION: foo",
///   "PRE: EXPR: x IN (SELECT y FROM bar)",
///   "PRE: EXPR: x",
///   "PRE: EXPR: y",
///   "PRE: RELATION: bar",
/// ]
///   .into_iter().map(|s| s.to_string()).collect();
///
190→/// assert_eq!(visitor.visited, expected);
/// ```
pub trait Visitor {
    /// Type returned when the recursion returns early.
    ///
    /// Important note: The `Break` type should be kept as small as possible to prevent
    /// stack overflow during recursion. If you need to return an error, consider
    /// boxing it with `Box` to minimize stack usage.
    type Break;

200→    /// Invoked for any queries that appear in the AST before visiting children
    fn pre_visit_query(&mut self, _query: &Query) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any queries that appear in the AST after visiting children
    fn post_visit_query(&mut self, _query: &Query) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

210→    /// Invoked for any relations (e.g. tables) that appear in the AST before visiting children
    fn pre_visit_relation(&mut self, _relation: &ObjectName) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any relations (e.g. tables) that appear in the AST after visiting children
    fn post_visit_relation(&mut self, _relation: &ObjectName) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

220→    /// Invoked for any table factors that appear in the AST before visiting children
    fn pre_visit_table_factor(&mut self, _table_factor: &TableFactor) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any table factors that appear in the AST after visiting children
    fn post_visit_table_factor(&mut self, _table_factor: &TableFactor) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

230→    /// Invoked for any expressions that appear in the AST before visiting children
    fn pre_visit_expr(&mut self, _expr: &Expr) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any expressions that appear in the AST
    fn post_visit_expr(&mut self, _expr: &Expr) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

240→    /// Invoked for any statements that appear in the AST before visiting children
    fn pre_visit_statement(&mut self, _statement: &Statement) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any statements that appear in the AST after visiting children
    fn post_visit_statement(&mut self, _statement: &Statement) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

250→    /// Invoked for any Value that appear in the AST before visiting children
    fn pre_visit_value(&mut self, _value: &Value) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any Value that appear in the AST after visiting children
    fn post_visit_value(&mut self, _value: &Value) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }
}
260→
/// A visitor that can be used to mutate an AST tree.
///
/// `pre_visit_` methods are invoked before visiting all children of the
/// node and `post_visit_` methods are invoked after visiting all
/// children of the node.
///
/// # See also
///
/// These methods provide a more concise way of visiting nodes of a certain type:
270→/// * [visit_relations_mut]
/// * [visit_expressions_mut]
/// * [visit_statements_mut]
///
/// # Example
/// ```
/// # use sqlparser::parser::Parser;
/// # use sqlparser::dialect::GenericDialect;
/// # use sqlparser::ast::{VisitMut, VisitorMut, ObjectName, Expr, Ident};
/// # use core::ops::ControlFlow;
280→///
/// // A visitor that replaces "to_replace" with "replaced" in all expressions
/// struct Replacer;
///
/// // Visit each expression after its children have been visited
/// impl VisitorMut for Replacer {
///   type Break = ();
///
///   fn post_visit_expr(&mut self, expr: &mut Expr) -> ControlFlow<Self::Break> {
///     if let Expr::Identifier(Ident{ value, ..}) = expr {
290→///         *value = value.replace("to_replace", "replaced")
///     }
///     ControlFlow::Continue(())
///   }
/// }
///
/// let sql = "SELECT to_replace FROM foo where to_replace IN (SELECT to_replace FROM bar)";
/// let mut statements = Parser::parse_sql(&GenericDialect{}, sql).unwrap();
///
/// // Drive the visitor through the AST
300→/// statements.visit(&mut Replacer);
///
/// assert_eq!(statements[0].to_string(), "SELECT replaced FROM foo WHERE replaced IN (SELECT replaced FROM bar)");
/// ```
pub trait VisitorMut {
    /// Type returned when the recursion returns early.
    ///
    /// Important note: The `Break` type should be kept as small as possible to prevent
    /// stack overflow during recursion. If you need to return an error, consider
    /// boxing it with `Box` to minimize stack usage.
310→    type Break;

    /// Invoked for any queries that appear in the AST before visiting children
    fn pre_visit_query(&mut self, _query: &mut Query) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any queries that appear in the AST after visiting children
    fn post_visit_query(&mut self, _query: &mut Query) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
320→    }

    /// Invoked for any relations (e.g. tables) that appear in the AST before visiting children
    fn pre_visit_relation(&mut self, _relation: &mut ObjectName) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any relations (e.g. tables) that appear in the AST after visiting children
    fn post_visit_relation(&mut self, _relation: &mut ObjectName) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
330→    }

    /// Invoked for any table factors that appear in the AST before visiting children
    fn pre_visit_table_factor(
        &mut self,
        _table_factor: &mut TableFactor,
    ) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

340→    /// Invoked for any table factors that appear in the AST after visiting children
    fn post_visit_table_factor(
        &mut self,
        _table_factor: &mut TableFactor,
    ) -> ControlFlow<Self::Break> {
        ControlFlow::Continue(())
    }

    /// Invoked for any expressions that appear in the AST before visiting children
    fn pre_visit_expr(&mut self, _expr: &mut Expr) -> ControlFlow<Self::Break> {

### Turn 29 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 1 matching lines
/workspace/repo/src/lib.rs
185:pub mod test_utils;
</workspace_result>

### Turn 30 (Function)
[tool_response]
54→pub use self::data_type::{
    ArrayElemTypeDef, BinaryLength, CharLengthUnits, CharacterLength, DataType, EnumMember,
    ExactNumberInfo, IntervalFields, StructBracketKind, TimezoneInfo,
};
pub use self::dcl::{
    AlterRoleOperation, CreateRole, Grant, ResetConfig, Revoke, RoleOption, SecondaryRoles,
60→    SetConfigValue, Use,
};
pub use self::ddl::{
    Alignment, AlterColumnOperation, AlterConnectorOwner, AlterIndexOperation, AlterOperator,
    AlterOperatorClass, AlterOperatorClassOperation, AlterOperatorFamily,
    AlterOperatorFamilyOperation, AlterOperatorOperation, AlterPolicy, AlterPolicyOperation,
    AlterSchema, AlterSchemaOperation, AlterTable, AlterTableAlgorithm, AlterTableLock,
    AlterTableOperation, AlterTableType, AlterType, AlterTypeAddValue, AlterTypeAddValuePosition,
    AlterTypeOperation, AlterTypeRename, AlterTypeRenameValue, ClusteredBy, ColumnDef,
    ColumnOption, ColumnOptionDef, ColumnOptions, ColumnPolicy, ColumnPolicyProperty,
70→    ConstraintCharacteristics, CreateConnector, CreateDomain, CreateExtension, CreateFunction,
    CreateIndex, CreateOperator, CreateOperatorClass, CreateOperatorFamily, CreatePolicy,
    CreatePolicyCommand, CreatePolicyType, CreateTable, CreateTrigger, CreateView, Deduplicate,
    DeferrableInitial, DropBehavior, DropExtension, DropFunction, DropOperator, DropOperatorClass,
    DropOperatorFamily, DropOperatorSignature, DropPolicy, DropTrigger, ForValues, GeneratedAs,
    GeneratedExpressionMode, IdentityParameters, IdentityProperty, IdentityPropertyFormatKind,
    IdentityPropertyKind, IdentityPropertyOrder, IndexColumn, IndexOption, IndexType,
    KeyOrIndexDisplay, Msck, NullsDistinctOption, OperatorArgTypes, OperatorClassItem,
    OperatorFamilyDropItem, OperatorFamilyItem, OperatorOption, OperatorPurpose, Owner, Partition,
    PartitionBoundValue, ProcedureParam, ReferentialAction, RenameTableNameKind, ReplicaIdentity,
80→    TagsColumnOption, TriggerObjectKind, Truncate, UserDefinedTypeCompositeAttributeDef,
    UserDefinedTypeInternalLength, UserDefinedTypeRangeOption, UserDefinedTypeRepresentation,
    UserDefinedTypeSqlDefinitionOption, UserDefinedTypeStorage, ViewColumnDef,
};
pub use self::dml::{
    Delete, Insert, Merge, MergeAction, MergeClause, MergeClauseKind, MergeInsertExpr,
    MergeInsertKind, MergeUpdateExpr, OutputClause, Update,
};
pub use self::operator::{BinaryOperator, UnaryOperator};
pub use self::query::{
90→    AfterMatchSkip, ConnectByKind, Cte, CteAsMaterialized, Distinct, EmptyMatchesMode,
    ExceptSelectItem, ExcludeSelectItem, ExprWithAlias, ExprWithAliasAndOrderBy, Fetch, ForClause,
    ForJson, ForXml, FormatClause, GroupByExpr, GroupByWithModifier, IdentWithAlias,
    IlikeSelectItem, InputFormatClause, Interpolate, InterpolateExpr, Join, JoinConstraint,
    JoinOperator, JsonTableColumn, JsonTableColumnErrorHandling, JsonTableNamedColumn,
    JsonTableNestedColumn, LateralView, LimitClause, LockClause, LockType, MatchRecognizePattern,
    MatchRecognizeSymbol, Measure, NamedWindowDefinition, NamedWindowExpr, NonBlock, Offset,
    OffsetRows, OpenJsonTableColumn, OrderBy, OrderByExpr, OrderByKind, OrderByOptions,
    PipeOperator, PivotValueSource, ProjectionSelect, Query, RenameSelectItem,
    RepetitionQuantifier, ReplaceSelectElement, ReplaceSelectItem, RowsPerMatch, Select,
100→    SelectFlavor, SelectInto, SelectItem, SelectItemQualifiedWildcardKind, SelectModifiers,
    SetExpr, SetOperator, SetQuantifier, Setting, SymbolDefinition, Table, TableAlias,
    TableAliasColumnDef, TableFactor, TableFunctionArgs, TableIndexHintForClause,
    TableIndexHintType, TableIndexHints, TableIndexType, TableSample, TableSampleBucket,
    TableSampleKind, TableSampleMethod, TableSampleModifier, TableSampleQuantity, TableSampleSeed,
    TableSampleSeedModifier, TableSampleUnit, TableVersion, TableWithJoins, Top, TopQuantity,
    UpdateTableFromKind, ValueTableMode, Values, WildcardAdditionalOptions, With, WithFill,
    XmlNamespaceDefinition, XmlPassingArgument, XmlPassingClause, XmlTableColumn,
    XmlTableColumnOption,
};
110→
pub use self::trigger::{
    TriggerEvent, TriggerExecBody, TriggerExecBodyType, TriggerObject, TriggerPeriod,
    TriggerReferencing, TriggerReferencingType,
};

pub use self::value::{
    escape_double_quote_string, escape_quoted_string, DateTimeField, DollarQuotedString,
    NormalizationForm, QuoteDelimitedString, TrimWhereField, Value, ValueWithSpan,
};
120→
use crate::ast::helpers::key_value_options::KeyValueOptions;
use crate::ast::helpers::stmt_data_loading::StageParamsObject;

#[cfg(feature = "visitor")]
pub use visitor::*;

pub use self::data_type::GeometricTypeKind;

mod data_type;
130→mod dcl;
mod ddl;
mod dml;
/// Helper modules for building and manipulating AST nodes.
pub mod helpers;
pub mod table_constraints;
pub use table_constraints::{
    CheckConstraint, ForeignKeyConstraint, FullTextOrSpatialConstraint, IndexConstraint,
    PrimaryKeyConstraint, TableConstraint, UniqueConstraint,
};
140→mod operator;
mod query;
mod spans;
pub use spans::Spanned;

pub mod comments;
mod trigger;
mod value;

#[cfg(feature = "visitor")]
150→mod visitor;

/// Helper used to format a slice using a separator string (e.g., `", "`).
pub struct DisplaySeparated<'a, T>

### Turn 31 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/test_utils.rs
- offset: 300
- limit: 200
[tool_request: grep]
- pattern: TableAlias \{|optimizer_hint|CreateTable \{|Insert \{|Select \{|FunctionDefinitionSetParam|KeyValueOptionKind|ValueWithSpan|ExcludeSelectItem
- path: /workspace/repo/src/test_utils.rs

### Turn 32 (Function)
[tool_response]
300→    TestedDialects::new_with_options(all_dialects().dialects, options)
}

/// Returns all dialects matching the given predicate.
pub fn all_dialects_where<F>(predicate: F) -> TestedDialects
where
    F: Fn(&dyn Dialect) -> bool,
{
    let mut dialects = all_dialects();
    dialects.dialects.retain(|d| predicate(&**d));
310→    dialects
}

/// Returns available dialects. The `except` predicate is used
/// to filter out specific dialects.
pub fn all_dialects_except<F>(except: F) -> TestedDialects
where
    F: Fn(&dyn Dialect) -> bool,
{
    all_dialects_where(|d| !except(d))
320→}

pub fn assert_eq_vec<T: ToString>(expected: &[&str], actual: &[T]) {
    assert_eq!(
        expected,
        actual.iter().map(ToString::to_string).collect::<Vec<_>>()
    );
}

pub fn only<T>(v: impl IntoIterator<Item = T>) -> T {
330→    let mut iter = v.into_iter();
    if let (Some(item), None) = (iter.next(), iter.next()) {
        item
    } else {
        panic!("only called on collection without exactly one item")
    }
}

pub fn expr_from_projection(item: &SelectItem) -> &Expr {
    match item {
340→        SelectItem::UnnamedExpr(expr) => expr,
        _ => panic!("Expected UnnamedExpr"),
    }
}

pub fn alter_table_op_with_name(stmt: Statement, expected_name: &str) -> AlterTableOperation {
    match stmt {
        Statement::AlterTable(alter_table) => {
            assert_eq!(alter_table.name.to_string(), expected_name);
            assert!(!alter_table.if_exists);
350→            assert!(!alter_table.only);
            assert_eq!(alter_table.table_type, None);
            only(alter_table.operations)
        }
        _ => panic!("Expected ALTER TABLE statement"),
    }
}

pub fn alter_table_op(stmt: Statement) -> AlterTableOperation {
    alter_table_op_with_name(stmt, "tab")
360→}

/// Creates a `Value::Number`, panic'ing if n is not a number
pub fn number(n: &str) -> Value {
    Value::Number(n.parse().unwrap(), false)
}

/// Creates a [Value::SingleQuotedString]
pub fn single_quoted_string(s: impl Into<String>) -> Value {
    Value::SingleQuotedString(s.into())
370→}

pub fn table_alias(explicit: bool, name: impl Into<String>) -> Option<TableAlias> {
    Some(TableAlias {
        explicit,
        name: Ident::new(name),
        columns: vec![],
    })
}

380→pub fn table(name: impl Into<String>) -> TableFactor {
    TableFactor::Table {
        name: ObjectName::from(vec![Ident::new(name.into())]),
        alias: None,
        args: None,
        with_hints: vec![],
        version: None,
        partitions: vec![],
        with_ordinality: false,
        json_path: None,
390→        sample: None,
        index_hints: vec![],
    }
}

pub fn table_from_name(name: ObjectName) -> TableFactor {
    TableFactor::Table {
        name,
        alias: None,
        args: None,
400→        with_hints: vec![],
        version: None,
        partitions: vec![],
        with_ordinality: false,
        json_path: None,
        sample: None,
        index_hints: vec![],
    }
}

410→pub fn table_with_alias(
    name: impl Into<String>,
    with_as_keyword: bool,
    alias: impl Into<String>,
) -> TableFactor {
    TableFactor::Table {
        name: ObjectName::from(vec![Ident::new(name)]),
        alias: table_alias(with_as_keyword, alias),
        args: None,
        with_hints: vec![],
420→        version: None,
        partitions: vec![],
        with_ordinality: false,
        json_path: None,
        sample: None,
        index_hints: vec![],
    }
}

pub fn join(relation: TableFactor) -> Join {
430→    Join {
        relation,
        global: false,
        join_operator: JoinOperator::Join(JoinConstraint::Natural),
    }
}

pub fn call(function: &str, args: impl IntoIterator<Item = Expr>) -> Expr {
    Expr::Function(Function {
        name: ObjectName::from(vec![Ident::new(function)]),
440→        uses_odbc_syntax: false,
        parameters: FunctionArguments::None,
        args: FunctionArguments::List(FunctionArgumentList {
            duplicate_treatment: None,
            args: args
                .into_iter()
                .map(|arg| FunctionArg::Unnamed(FunctionArgExpr::Expr(arg)))
                .collect(),
            clauses: vec![],
        }),
450→        filter: None,
        null_treatment: None,
        over: None,
        within_group: vec![],
    })
}

/// Gets the first index column (mysql calls it a key part) of the first index found in a
/// [`Statement::CreateIndex`], [`Statement::CreateTable`], or [`Statement::AlterTable`].
pub fn index_column(stmt: Statement) -> Expr {
460→    match stmt {
        Statement::CreateIndex(CreateIndex { columns, .. }) => {
            columns.first().unwrap().column.expr.clone()
        }
        Statement::CreateTable(CreateTable { constraints, .. }) => {
            match constraints.first().unwrap() {
                TableConstraint::Index(constraint) => {
                    constraint.columns.first().unwrap().column.expr.clone()
                }
                TableConstraint::Unique(constraint) => {
470→                    constraint.columns.first().unwrap().column.expr.clone()
                }
                TableConstraint::PrimaryKey(constraint) => {
                    constraint.columns.first().unwrap().column.expr.clone()
                }
                TableConstraint::FulltextOrSpatial(constraint) => {
                    constraint.columns.first().unwrap().column.expr.clone()
                }
                _ => panic!("Expected an index, unique, primary, full text, or spatial constraint (foreign key does not support general key part expressions)"),
            }
480→        }
        Statement::AlterTable(alter_table) => match alter_table.operations.first().unwrap() {
            AlterTableOperation::AddConstraint { constraint, .. } => {
                match constraint {
                    TableConstraint::Index(constraint) => {
                        constraint.columns.first().unwrap().column.expr.clone()
                    }
                    TableConstraint::Unique(constraint) => {
                        constraint.columns.first().unwrap().column.expr.clone()
                    }
490→                    TableConstraint::PrimaryKey(constraint) => {
                        constraint.columns.first().unwrap().column.expr.clone()
                    }
                    TableConstraint::FulltextOrSpatial(constraint) => {
                        constraint.columns.first().unwrap().column.expr.clone()
                    }
                    _ => panic!("Expected an index, unique, primary, full text, or spatial constraint (foreign key does not support general key part expressions)"),
                }
            }
            _ => panic!("Expected a constraint"),

### Turn 33 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 4 matching lines
/workspace/repo/src/test_utils.rs
229:    pub fn verified_only_select(&self, query: &str) -> Select {
243:    pub fn verified_only_select_with_canonical(&self, query: &str, canonical: &str) -> Select {
373:    Some(TableAlias {
464:        Statement::CreateTable(CreateTable { constraints, .. }) => {
</workspace_result>

### Turn 34 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/lib.rs
- offset: 160
- limit: 40
[tool_request: grep]
- pattern: fn all_dialects
- path: /workspace/repo/src/test_utils.rs
- -A: 40

### Turn 35 (Function)
[tool_response]
160→extern crate self as sqlparser;

#[cfg(not(feature = "std"))]
extern crate alloc;

#[macro_use]
#[cfg(test)]
extern crate pretty_assertions;

pub mod ast;
170→#[macro_use]
/// Submodules for SQL dialects.
pub mod dialect;

#[cfg(feature = "derive-dialect")]
pub use dialect::derive_dialect;
mod display_utils;
pub mod keywords;
pub mod parser;
pub mod tokenizer;
180→
#[doc(hidden)]
// This is required to make utilities accessible by both the crate-internal
// unit-tests and by the integration tests <https://stackoverflow.com/a/44541071/1026>
// External users are not supposed to rely on this module.
pub mod test_utils;


### Turn 36 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 4 matching lines
/workspace/repo/src/test_utils.rs
279:pub fn all_dialects() -> TestedDialects {
280-    TestedDialects::new(vec![
281-        Box::new(GenericDialect {}),
282-        Box::new(PostgreSqlDialect {}),
283-        Box::new(MsSqlDialect {}),
284-        Box::new(AnsiDialect {}),
285-        Box::new(SnowflakeDialect {}),
286-        Box::new(HiveDialect {}),
287-        Box::new(RedshiftSqlDialect {}),
288-        Box::new(MySqlDialect {}),
289-        Box::new(BigQueryDialect {}),
290-        Box::new(SQLiteDialect {}),
291-        Box::new(DuckDbDialect {}),
292-        Box::new(DatabricksDialect {}),
293-        Box::new(ClickHouseDialect {}),
294-        Box::new(OracleDialect {}),
295-    ])
296-}
297-
298-// Returns all available dialects with the specified parser options
299:pub fn all_dialects_with_options(options: ParserOptions) -> TestedDialects {
300-    TestedDialects::new_with_options(all_dialects().dialects, options)
301-}
302-
303-/// Returns all dialects matching the given predicate.
304:pub fn all_dialects_where<F>(predicate: F) -> TestedDialects
305-where
306-    F: Fn(&dyn Dialect) -> bool,
307-{
308-    let mut dialects = all_dialects();
309-    dialects.dialects.retain(|d| predicate(&**d));
310-    dialects
311-}
312-
313-/// Returns available dialects. The `except` predicate is used
314-/// to filter out specific dialects.
315:pub fn all_dialects_except<F>(except: F) -> TestedDialects
316-where
317-    F: Fn(&dyn Dialect) -> bool,
318-{
319-    all_dialects_where(|d| !except(d))
320-}
321-
322-pub fn assert_eq_vec<T: ToString>(expected: &[&str], actual: &[T]) {
323-    assert_eq!(
324-        expected,
325-        actual.iter().map(ToString::to_string).collect::<Vec<_>>()
326-    );
327-}
328-
329-pub fn only<T>(v: impl IntoIterator<Item = T>) -> T {
330-    let mut iter = v.into_iter();
331-    if let (Some(item), None) = (iter.next(), iter.next()) {
332-        item
333-    } else {
334-        panic!("only called on collection without exactly one item")
335-    }
336-}
337-
338-pub fn expr_from_projection(item: &SelectItem) -> &Expr {
339-    match item {
340-        SelectItem::UnnamedExpr(expr) => expr,
341-        _ => panic!("Expected UnnamedExpr"),
342-    }
343-}
344-
345-pub fn alter_table_op_with_name(stmt: Statement, expected_name: &str) -> AlterTableOperation {
346-    match stmt {
347-        Statement::AlterTable(alter_table) => {
348-            assert_eq!(alter_table.name.to_string(), expected_name);
349-            assert!(!alter_table.if_exists);
350-            assert!(!alter_table.only);
351-            assert_eq!(alter_table.table_type, None);
352-            only(alter_table.operations)
353-        }
354-        _ => panic!("Expected ALTER TABLE statement"),
355-    }
</workspace_result>

### Turn 37 (Assistant)
[tool_request: read_file]
- target_file: /workspace/spec/ast-and-api-changes.rs
- offset: 4887
- limit: 120
[tool_request: grep]
- pattern: ^pub enum Value|^pub struct ValueWithSpan|enum Value \{
- path: /workspace/repo/src/ast/value.rs
[tool_request: grep]
- pattern: pub enum TableConstraint|PrimaryKeyUsingIndex|struct ConstraintUsingIndex
- path: /workspace/repo/src/ast/table_constraints.rs
[tool_request: grep]
- pattern: enum CastFormat|enum CeilFloorKind|enum JsonPathElem|struct OptimizerHint|enum ObjectType|enum CommentObject|enum FunctionArgExpr|enum BeginTransactionKind|struct ShowStatementOptions|enum TableObject|struct FileSize|struct AlterUserAddMfaMethodOtp|struct VacuumStatement|enum FetchDirection|Separator\(
- path: /workspace/repo/src/ast/mod.rs

### Turn 38 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 1 matching lines
/workspace/repo/src/ast/table_constraints.rs
42:pub enum TableConstraint {
</workspace_result>

### Turn 39 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 2 matching lines
/workspace/repo/src/ast/value.rs
71:pub struct ValueWithSpan {
122:pub enum Value {
</workspace_result>

### Turn 40 (Function)
[tool_response]
4887→
/// PostgreSQL constraint that promotes an existing unique index to a table constraint.
///
4890→/// `[ CONSTRAINT constraint_name ] { UNIQUE | PRIMARY KEY } USING INDEX index_name
///   [ DEFERRABLE | NOT DEFERRABLE ] [ INITIALLY DEFERRED | INITIALLY IMMEDIATE ]`
///
/// See <https://www.postgresql.org/docs/current/sql-altertable.html>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ConstraintUsingIndex {
    /// Optional constraint name.
    pub name: Option<Ident>,
4900→    /// The name of the existing unique index to promote.
    pub index_name: Ident,
    /// Optional characteristics like `DEFERRABLE`.
    pub characteristics: Option<ConstraintCharacteristics>,
}

// ===== src/ast/value.rs =====
pub struct ValueWithSpan {
    /// The wrapped `Value`.
    pub value: Value,
4910→    /// The source `Span` covering the token(s) that produced the value.
    pub span: Span,
}

/// Primitive SQL values such as number and string
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum Value {
    /// Numeric literal
4920→    #[cfg(not(feature = "bigdecimal"))]
    Number(String, bool),
    #[cfg(feature = "bigdecimal")]
    /// HINT: use `test_utils::number` to make an instance of
    /// Value::Number This might help if you your tests pass locally
    /// but fail on CI with the `--all-features` flag enabled
    /// Numeric literal (uses `BigDecimal` when the `bigdecimal` feature is enabled).
    Number(BigDecimal, bool),
    /// 'string value'
    SingleQuotedString(String),
4930→    /// Dollar-quoted string literal, e.g. `$$...$$` or `$tag$...$tag$` (Postgres syntax).
    DollarQuotedString(DollarQuotedString),
    /// Triple single quoted strings: Example '''abc'''
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleSingleQuotedString(String),
    /// Triple double quoted strings: Example """abc"""
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleDoubleQuotedString(String),
    /// e'string value' (postgres extension)
    /// See [Postgres docs](https://www.postgresql.org/docs/8.3/sql-syntax-lexical.html#SQL-SYNTAX-STRINGS)
4940→    /// for more details.
    EscapedStringLiteral(String),
    /// u&'string value' (postgres extension)
    /// See [Postgres docs](https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-STRINGS-UESCAPE)
    /// for more details.
    UnicodeStringLiteral(String),
    /// B'string value'
    SingleQuotedByteStringLiteral(String),
    /// B"string value"
    DoubleQuotedByteStringLiteral(String),
4950→    /// Triple single quoted literal with byte string prefix. Example `B'''abc'''`
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleSingleQuotedByteStringLiteral(String),
    /// Triple double quoted literal with byte string prefix. Example `B"""abc"""`
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleDoubleQuotedByteStringLiteral(String),
    /// Single quoted literal with raw string prefix. Example `R'abc'`
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    SingleQuotedRawStringLiteral(String),
    /// Double quoted literal with raw string prefix. Example `R"abc"`
4960→    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    DoubleQuotedRawStringLiteral(String),
    /// Triple single quoted literal with raw string prefix. Example `R'''abc'''`
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleSingleQuotedRawStringLiteral(String),
    /// Triple double quoted literal with raw string prefix. Example `R"""abc"""`
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleDoubleQuotedRawStringLiteral(String),
    /// N'string value'
    NationalStringLiteral(String),
4970→    /// Quote delimited literal. Examples `Q'{ab'c}'`, `Q'|ab'c|'`, `Q'|ab|c|'`
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Literals.html#GUID-1824CBAA-6E16-4921-B2A6-112FB02248DA)
    QuoteDelimitedStringLiteral(QuoteDelimitedString),
    /// "National" quote delimited literal. Examples `Q'{ab'c}'`, `Q'|ab'c|'`, `Q'|ab|c|'`
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Literals.html#GUID-1824CBAA-6E16-4921-B2A6-112FB02248DA)
    NationalQuoteDelimitedStringLiteral(QuoteDelimitedString),
    /// X'hex value'
    HexStringLiteral(String),

    /// Double quoted string literal, e.g. `"abc"`.
4980→    DoubleQuotedString(String),
    /// Boolean value true or false
    Boolean(bool),
    /// `NULL` value
    Null,
    /// `?` or `$` Prepared statement arg placeholder
    Placeholder(String),
}

// ===== src/dialect/clickhouse.rs =====
4990→/// A [`Dialect`] for [ClickHouse](https://clickhouse.com/).
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
pub struct ClickHouseDialect {}

impl Dialect for ClickHouseDialect {
    fn is_identifier_start(&self, ch: char) -> bool {
        // See https://clickhouse.com/docs/en/sql-reference/syntax/#syntax-identifiers
        ch.is_ascii_lowercase() || ch.is_ascii_uppercase() || ch == '_'
    }
5000→
    fn is_identifier_part(&self, ch: char) -> bool {
        self.is_identifier_start(ch) || ch.is_ascii_digit()
    }

    fn supports_string_literal_backslash_escape(&self) -> bool {
        true

### Turn 41 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 16 matching lines
/workspace/repo/src/ast/mod.rs
622:pub enum CastFormat {
633:pub enum JsonPathElem {
763:pub enum CeilFloorKind {
2416:pub enum CommentObject {
6305:pub enum BeginTransactionKind {
6492:pub enum FetchDirection {
7485:pub enum FunctionArgExpr {
7855:    Separator(Value),
7880:            FunctionArgumentClause::Separator(sep) => write!(f, "SEPARATOR {sep}"),
8091:pub enum ObjectType {
9198:pub struct FileSize {
10361:pub struct ShowStatementOptions {
10584:pub enum TableObject {
11131:pub struct AlterUserAddMfaMethodOtp {
11440:pub struct VacuumStatement {
11515:pub struct OptimizerHint {
</workspace_result>

### Turn 42 (Assistant)
[tool_request: grep]
- pattern: XmlTable|SemanticView|enum TableFactor|enum TableVersion|enum JoinOperator|struct Values|struct TableAlias|enum SelectItem|struct WildcardAdditionalOptions|enum ExcludeSelectItem
- path: /workspace/repo/src/ast/query.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/table_constraints.rs
- offset: 1
- limit: 120
[tool_request: grep]
- pattern: fn fmt
- path: /workspace/repo/src/ast/table_constraints.rs

### Turn 43 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 22 matching lines
/workspace/repo/src/ast/query.rs
851:pub enum SelectItemQualifiedWildcardKind {
864:pub enum SelectItem {
918:pub struct WildcardAdditionalOptions {
1006:pub enum ExcludeSelectItem {
1440:pub enum TableFactor {
1671:    XmlTable {
1679:        columns: Vec<XmlTableColumn>,
1694:    SemanticView {
2428:            TableFactor::XmlTable {
2453:            TableFactor::SemanticView {
2495:pub struct TableAlias {
2524:pub struct TableAliasColumnDef {
2555:pub enum TableVersion {
2732:pub enum JoinOperator {
3574:pub struct Values {
4115:/// Defines the options for an XmlTable column: Named or ForOrdinality
4119:pub enum XmlTableColumnOption {
4150:pub struct XmlTableColumn {
4154:    pub option: XmlTableColumnOption,
4157:impl fmt::Display for XmlTableColumn {
4161:            XmlTableColumnOption::NamedInfo {
4179:            XmlTableColumnOption::ForOrdinality => {
</workspace_result>

### Turn 44 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 7 matching lines
/workspace/repo/src/ast/table_constraints.rs
143:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
170:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
225:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
303:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
363:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
435:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
500:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
</workspace_result>

### Turn 45 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

//! SQL Abstract Syntax Tree (AST) types for table constraints

20→use crate::ast::{
    display_comma_separated, display_separated, ConstraintCharacteristics,
    ConstraintReferenceMatchKind, Expr, Ident, IndexColumn, IndexOption, IndexType,
    KeyOrIndexDisplay, NullsDistinctOption, ObjectName, ReferentialAction,
};
use crate::tokenizer::Span;
use core::fmt;

#[cfg(not(feature = "std"))]
use alloc::{boxed::Box, vec::Vec};
30→
#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[cfg(feature = "visitor")]
use sqlparser_derive::{Visit, VisitMut};

/// A table-level constraint, specified in a `CREATE TABLE` or an
/// `ALTER TABLE ADD <constraint>` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
40→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum TableConstraint {
    /// MySQL [definition][1] for `UNIQUE` constraints statements:\
    /// * `[CONSTRAINT [<name>]] UNIQUE <index_type_display> [<index_name>] [index_type] (<columns>) <index_options>`
    ///
    /// where:
    /// * [index_type][2] is `USING {BTREE | HASH}`
    /// * [index_options][3] is `{index_type | COMMENT 'string' | ... %currently unsupported stmts% } ...`
    /// * [index_type_display][4] is `[INDEX | KEY]`
50→    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.3/en/create-table.html
    /// [2]: IndexType
    /// [3]: IndexOption
    /// [4]: KeyOrIndexDisplay
    Unique(UniqueConstraint),
    /// MySQL [definition][1] for `PRIMARY KEY` constraints statements:\
    /// * `[CONSTRAINT [<name>]] PRIMARY KEY [index_name] [index_type] (<columns>) <index_options>`
    ///
    /// Actually the specification have no `[index_name]` but the next query will complete successfully:
60→    /// ```sql
    /// CREATE TABLE unspec_table (
    ///   xid INT NOT NULL,
    ///   CONSTRAINT p_name PRIMARY KEY index_name USING BTREE (xid)
    /// );
    /// ```
    ///
    /// where:
    /// * [index_type][2] is `USING {BTREE | HASH}`
    /// * [index_options][3] is `{index_type | COMMENT 'string' | ... %currently unsupported stmts% } ...`
70→    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.3/en/create-table.html
    /// [2]: IndexType
    /// [3]: IndexOption
    PrimaryKey(PrimaryKeyConstraint),
    /// A referential integrity constraint (`[ CONSTRAINT <name> ] FOREIGN KEY (<columns>)
    /// REFERENCES <foreign_table> (<referred_columns>)
    /// { [ON DELETE <referential_action>] [ON UPDATE <referential_action>] |
    ///   [ON UPDATE <referential_action>] [ON DELETE <referential_action>]
    /// }`).
80→    ForeignKey(ForeignKeyConstraint),
    /// `[ CONSTRAINT <name> ] CHECK (<expr>) [[NOT] ENFORCED]`
    Check(CheckConstraint),
    /// MySQLs [index definition][1] for index creation. Not present on ANSI so, for now, the usage
    /// is restricted to MySQL, as no other dialects that support this syntax were found.
    ///
    /// `{INDEX | KEY} [index_name] [index_type] (key_part,...) [index_option]...`
    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.0/en/create-table.html
    Index(IndexConstraint),
90→    /// MySQLs [fulltext][1] definition. Since the [`SPATIAL`][2] definition is exactly the same,
    /// and MySQL displays both the same way, it is part of this definition as well.
    ///
    /// Supported syntax:
    ///
    /// ```markdown
    /// {FULLTEXT | SPATIAL} [INDEX | KEY] [index_name] (key_part,...)
    ///
    /// key_part: col_name
    /// ```
100→    ///
    /// [1]: https://dev.mysql.com/doc/refman/8.0/en/fulltext-natural-language.html
    /// [2]: https://dev.mysql.com/doc/refman/8.0/en/spatial-types.html
    FulltextOrSpatial(FullTextOrSpatialConstraint),
}

impl From<UniqueConstraint> for TableConstraint {
    fn from(constraint: UniqueConstraint) -> Self {
        TableConstraint::Unique(constraint)
    }
110→}

impl From<PrimaryKeyConstraint> for TableConstraint {
    fn from(constraint: PrimaryKeyConstraint) -> Self {
        TableConstraint::PrimaryKey(constraint)
    }
}

impl From<ForeignKeyConstraint> for TableConstraint {
    fn from(constraint: ForeignKeyConstraint) -> Self {
120→        TableConstraint::ForeignKey(constraint)

### Turn 46 (Assistant)
[tool_request: grep]
- pattern: pub struct CreateTable|pub struct CreateFunction|pub struct CreateView|pub enum AlterTableOperation|DropClusteringKey|pub enum HiveIOFormat|pub enum ArgMode|pub enum FunctionSetValue|pub struct FunctionDefinitionSetParam|pub enum CopyLegacyOption|fn fmt\(&self, f: &mut fmt::Formatter\) -> fmt::Result
- path: /workspace/repo/src/ast/ddl.rs
[tool_request: grep]
- pattern: RETURNS|COPY GRANTS|HiveIOFormat|ArgMode::|FunctionSetValue|FunctionDefinitionSetParam|CREDENTIALS|fn fmt
- path: /workspace/repo/src/ast/ddl.rs

### Turn 47 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 94 matching lines
/workspace/repo/src/ast/ddl.rs
46:    FileFormat, FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,
48:    HiveFormat, HiveIOFormat, HiveRowFormat, HiveSetLocation, Ident, InitializeKind,
87:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
113:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
557:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
601:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
630:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
656:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
678:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
699:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1042:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1120:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1209:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1221:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1240:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1293:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1370:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1423:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1455:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1479:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1504:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1533:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1596:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1642:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1682:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1745:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1788:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1814:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1870:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2020:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2177:        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2198:        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2276:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2317:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2342:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2387:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2419:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2461:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2502:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2546:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2592:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2673:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2729:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2754:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2779:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2833:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2978:    /// Snowflake "COPY GRANTS" clause
3038:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3167:                Some(HiveIOFormat::IOF {
3174:                Some(HiveIOFormat::FileFormat { format }) if !self.external => {
3252:            write!(f, " COPY GRANTS")?;
3370:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3411:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3449:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3504:    /// CALLED ON NULL INPUT | RETURNS NULL ON NULL INPUT | STRICT
3519:    pub set_params: Vec<FunctionDefinitionSetParam>,
3543:    /// RETURNS FLOAT64
3551:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3569:            write!(f, " RETURNS {return_type}")?;
3659:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3738:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3775:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3797:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3832:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
3959:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
4058:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4107:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4174:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4248:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4331:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4386:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4449:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4489:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4562:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4589:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4599:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4624:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4678:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4719:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4757:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4769:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4805:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4842:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4913:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4952:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5022:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5033:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5096:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5103:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5149:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5191:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5221:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5251:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5298:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
</workspace_result>

### Turn 48 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 88 matching lines
/workspace/repo/src/ast/ddl.rs
87:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
113:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
127:pub enum AlterTableOperation {
459:    DropClusteringKey,
557:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
601:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
630:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
656:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
678:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
699:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
992:            AlterTableOperation::DropClusteringKey => {
1042:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1120:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1209:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1221:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1240:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1293:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1370:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1423:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1455:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1479:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1504:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1533:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1596:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1642:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1682:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1745:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1788:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1814:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1870:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2020:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2177:        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2198:        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2276:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2317:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2342:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2387:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2419:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2461:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2502:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2546:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2592:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2673:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2729:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2754:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2779:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2833:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2887:pub struct CreateTable {
3038:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3370:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3411:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3449:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3473:pub struct CreateFunction {
3551:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3659:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3738:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3775:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3797:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4058:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4107:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4174:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4198:pub struct CreateView {
4248:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4331:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4386:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4449:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4489:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4562:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4589:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4599:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4624:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4678:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4719:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4757:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4769:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4805:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4842:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4913:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4952:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5022:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5033:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5096:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5103:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5149:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5191:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5221:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5251:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
5298:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
</workspace_result>

### Turn 49 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 440
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 970
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 2880
- limit: 450
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 3470
- limit: 200
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 4190
- limit: 180

### Turn 50 (Function)
[tool_response]
2880→    }
}

/// CREATE TABLE statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateTable {
    /// `OR REPLACE` clause
    pub or_replace: bool,
2890→    /// `TEMP` or `TEMPORARY` clause
    pub temporary: bool,
    /// `EXTERNAL` clause
    pub external: bool,
    /// `DYNAMIC` clause
    pub dynamic: bool,
    /// `GLOBAL` clause
    pub global: Option<bool>,
    /// `IF NOT EXISTS` clause
    pub if_not_exists: bool,
2900→    /// `TRANSIENT` clause
    pub transient: bool,
    /// `VOLATILE` clause
    pub volatile: bool,
    /// `ICEBERG` clause
    pub iceberg: bool,
    /// Table name
    #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
    pub name: ObjectName,
    /// Column definitions
2910→    pub columns: Vec<ColumnDef>,
    /// Table constraints
    pub constraints: Vec<TableConstraint>,
    /// Hive-specific distribution style
    pub hive_distribution: HiveDistributionStyle,
    /// Hive-specific formats like `ROW FORMAT DELIMITED` or `ROW FORMAT SERDE 'serde_class' WITH SERDEPROPERTIES (...)`
    pub hive_formats: Option<HiveFormat>,
    /// Table options
    pub table_options: CreateTableOptions,
    /// General comment for the table
2920→    pub file_format: Option<FileFormat>,
    /// Location of the table data
    pub location: Option<String>,
    /// Query used to populate the table
    pub query: Option<Box<Query>>,
    /// If the table should be created without a rowid (SQLite)
    pub without_rowid: bool,
    /// `LIKE` clause
    pub like: Option<CreateTableLikeKind>,
    /// `CLONE` clause
2930→    pub clone: Option<ObjectName>,
    /// Table version (for systems that support versioned tables)
    pub version: Option<TableVersion>,
    /// For Hive dialect, the table comment is after the column definitions without `=`,
    /// so the `comment` field is optional and different than the comment field in the general options list.
    /// [Hive](https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL#LanguageManualDDL-CreateTable)
    pub comment: Option<CommentDef>,
    /// ClickHouse "ON COMMIT" clause:
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/table/>
    pub on_commit: Option<OnCommit>,
2940→    /// ClickHouse "ON CLUSTER" clause:
    /// <https://clickhouse.com/docs/en/sql-reference/distributed-ddl/>
    pub on_cluster: Option<Ident>,
    /// ClickHouse "PRIMARY KEY " clause.
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/table/>
    pub primary_key: Option<Box<Expr>>,
    /// ClickHouse "ORDER BY " clause. Note that omitted ORDER BY is different
    /// than empty (represented as ()), the latter meaning "no sorting".
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/table/>
    pub order_by: Option<OneOrManyWithParens<Expr>>,
2950→    /// BigQuery: A partition expression for the table.
    /// <https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#partition_expression>
    pub partition_by: Option<Box<Expr>>,
    /// BigQuery: Table clustering column list.
    /// <https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#table_option_list>
    /// Snowflake: Table clustering list which contains base column, expressions on base columns.
    /// <https://docs.snowflake.com/en/user-guide/tables-clustering-keys#defining-a-clustering-key-for-a-table>
    pub cluster_by: Option<WrappedCollection<Vec<Expr>>>,
    /// Hive: Table clustering column list.
    /// <https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL#LanguageManualDDL-CreateTable>
2960→    pub clustered_by: Option<ClusteredBy>,
    /// Postgres `INHERITs` clause, which contains the list of tables from which
    /// the new table inherits.
    /// <https://www.postgresql.org/docs/current/ddl-inherit.html>
    /// <https://www.postgresql.org/docs/current/sql-createtable.html#SQL-CREATETABLE-PARMS-INHERITS>
    pub inherits: Option<Vec<ObjectName>>,
    /// PostgreSQL `PARTITION OF` clause to create a partition of a parent table.
    /// Contains the parent table name.
    /// <https://www.postgresql.org/docs/current/sql-createtable.html>
    #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
2970→    pub partition_of: Option<ObjectName>,
    /// PostgreSQL partition bound specification for PARTITION OF.
    /// <https://www.postgresql.org/docs/current/sql-createtable.html>
    pub for_values: Option<ForValues>,
    /// SQLite "STRICT" clause.
    /// if the "STRICT" table-option keyword is added to the end, after the closing ")",
    /// then strict typing rules apply to that table.
    pub strict: bool,
    /// Snowflake "COPY GRANTS" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
2980→    pub copy_grants: bool,
    /// Snowflake "ENABLE_SCHEMA_EVOLUTION" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub enable_schema_evolution: Option<bool>,
    /// Snowflake "CHANGE_TRACKING" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub change_tracking: Option<bool>,
    /// Snowflake "DATA_RETENTION_TIME_IN_DAYS" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub data_retention_time_in_days: Option<u64>,
2990→    /// Snowflake "MAX_DATA_EXTENSION_TIME_IN_DAYS" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub max_data_extension_time_in_days: Option<u64>,
    /// Snowflake "DEFAULT_DDL_COLLATION" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub default_ddl_collation: Option<String>,
    /// Snowflake "WITH AGGREGATION POLICY" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_aggregation_policy: Option<ObjectName>,
    /// Snowflake "WITH ROW ACCESS POLICY" clause
3000→    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Snowflake "WITH TAG" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_tags: Option<Vec<Tag>>,
    /// Snowflake "EXTERNAL_VOLUME" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub external_volume: Option<String>,
    /// Snowflake "BASE_LOCATION" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
3010→    pub base_location: Option<String>,
    /// Snowflake "CATALOG" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub catalog: Option<String>,
    /// Snowflake "CATALOG_SYNC" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub catalog_sync: Option<String>,
    /// Snowflake "STORAGE_SERIALIZATION_POLICY" clause for Iceberg tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table>
    pub storage_serialization_policy: Option<StorageSerializationPolicy>,
3020→    /// Snowflake "TARGET_LAG" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub target_lag: Option<String>,
    /// Snowflake "WAREHOUSE" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub warehouse: Option<Ident>,
    /// Snowflake "REFRESH_MODE" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub refresh_mode: Option<RefreshModeKind>,
    /// Snowflake "INITIALIZE" clause for dybamic tables
3030→    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub initialize: Option<InitializeKind>,
    /// Snowflake "REQUIRE USER" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub require_user: bool,
}

impl fmt::Display for CreateTable {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        // We want to allow the following options
3040→        // Empty column list, allowed by PostgreSQL:
        //   `CREATE TABLE t ()`
        // No columns provided for CREATE TABLE AS:
        //   `CREATE TABLE t AS SELECT a from t2`
        // Columns provided for CREATE TABLE AS:
        //   `CREATE TABLE t (a INT) AS SELECT a from t2`
        write!(
            f,
            "CREATE {or_replace}{external}{global}{temporary}{transient}{volatile}{dynamic}{iceberg}TABLE {if_not_exists}{name}",
            or_replace = if self.or_replace { "OR REPLACE " } else { "" },
3050→            external = if self.external { "EXTERNAL " } else { "" },
            global = self.global
                .map(|global| {
                    if global {
                        "GLOBAL "
                    } else {
                        "LOCAL "
                    }
                })
                .unwrap_or(""),
3060→            if_not_exists = if self.if_not_exists { "IF NOT EXISTS " } else { "" },
            temporary = if self.temporary { "TEMPORARY " } else { "" },
            transient = if self.transient { "TRANSIENT " } else { "" },
            volatile = if self.volatile { "VOLATILE " } else { "" },
            // Only for Snowflake
            iceberg = if self.iceberg { "ICEBERG " } else { "" },
            dynamic = if self.dynamic { "DYNAMIC " } else { "" },
            name = self.name,
        )?;
        if let Some(partition_of) = &self.partition_of {
3070→            write!(f, " PARTITION OF {partition_of}")?;
        }
        if let Some(on_cluster) = &self.on_cluster {
            write!(f, " ON CLUSTER {on_cluster}")?;
        }
        if !self.columns.is_empty() || !self.constraints.is_empty() {
            f.write_str(" (")?;
            NewLine.fmt(f)?;
            Indent(DisplayCommaSeparated(&self.columns)).fmt(f)?;
            if !self.columns.is_empty() && !self.constraints.is_empty() {
3080→                f.write_str(",")?;
                SpaceOrNewline.fmt(f)?;
            }
            Indent(DisplayCommaSeparated(&self.constraints)).fmt(f)?;
            NewLine.fmt(f)?;
            f.write_str(")")?;
        } else if self.query.is_none()
            && self.like.is_none()
            && self.clone.is_none()
            && self.partition_of.is_none()
3090→        {
            // PostgreSQL allows `CREATE TABLE t ();`, but requires empty parens
            f.write_str(" ()")?;
        } else if let Some(CreateTableLikeKind::Parenthesized(like_in_columns_list)) = &self.like {
            write!(f, " ({like_in_columns_list})")?;
        }
        if let Some(for_values) = &self.for_values {
            write!(f, " {for_values}")?;
        }

3100→        // Hive table comment should be after column definitions, please refer to:
        // [Hive](https://cwiki.apache.org/confluence/display/Hive/LanguageManual+DDL#LanguageManualDDL-CreateTable)
        if let Some(comment) = &self.comment {
            write!(f, " COMMENT '{comment}'")?;
        }

        // Only for SQLite
        if self.without_rowid {
            write!(f, " WITHOUT ROWID")?;
        }
3110→
        if let Some(CreateTableLikeKind::Plain(like)) = &self.like {
            write!(f, " {like}")?;
        }

        if let Some(c) = &self.clone {
            write!(f, " CLONE {c}")?;
        }

        if let Some(version) = &self.version {
3120→            write!(f, " {version}")?;
        }

        match &self.hive_distribution {
            HiveDistributionStyle::PARTITIONED { columns } => {
                write!(f, " PARTITIONED BY ({})", display_comma_separated(columns))?;
            }
            HiveDistributionStyle::SKEWED {
                columns,
                on,
3130→                stored_as_directories,
            } => {
                write!(
                    f,
                    " SKEWED BY ({})) ON ({})",
                    display_comma_separated(columns),
                    display_comma_separated(on)
                )?;
                if *stored_as_directories {
                    write!(f, " STORED AS DIRECTORIES")?;
3140→                }
            }
            _ => (),
        }

        if let Some(clustered_by) = &self.clustered_by {
            write!(f, " {clustered_by}")?;
        }

        if let Some(HiveFormat {
3150→            row_format,
            serde_properties,
            storage,
            location,
        }) = &self.hive_formats
        {
            match row_format {
                Some(HiveRowFormat::SERDE { class }) => write!(f, " ROW FORMAT SERDE '{class}'")?,
                Some(HiveRowFormat::DELIMITED { delimiters }) => {
                    write!(f, " ROW FORMAT DELIMITED")?;
3160→                    if !delimiters.is_empty() {
                        write!(f, " {}", display_separated(delimiters, " "))?;
                    }
                }
                None => (),
            }
            match storage {
                Some(HiveIOFormat::IOF {
                    input_format,
                    output_format,
3170→                }) => write!(
                    f,
                    " STORED AS INPUTFORMAT {input_format} OUTPUTFORMAT {output_format}"
                )?,
                Some(HiveIOFormat::FileFormat { format }) if !self.external => {
                    write!(f, " STORED AS {format}")?
                }
                _ => (),
            }
            if let Some(serde_properties) = serde_properties.as_ref() {
3180→                write!(
                    f,
                    " WITH SERDEPROPERTIES ({})",
                    display_comma_separated(serde_properties)
                )?;
            }
            if !self.external {
                if let Some(loc) = location {
                    write!(f, " LOCATION '{loc}'")?;
                }
3190→            }
        }
        if self.external {
            if let Some(file_format) = self.file_format {
                write!(f, " STORED AS {file_format}")?;
            }
            if let Some(location) = &self.location {
                write!(f, " LOCATION '{location}'")?;
            }
        }
3200→
        match &self.table_options {
            options @ CreateTableOptions::With(_)
            | options @ CreateTableOptions::Plain(_)
            | options @ CreateTableOptions::TableProperties(_) => write!(f, " {options}")?,
            _ => (),
        }

        if let Some(primary_key) = &self.primary_key {
            write!(f, " PRIMARY KEY {primary_key}")?;
3210→        }
        if let Some(order_by) = &self.order_by {
            write!(f, " ORDER BY {order_by}")?;
        }
        if let Some(inherits) = &self.inherits {
            write!(f, " INHERITS ({})", display_comma_separated(inherits))?;
        }
        if let Some(partition_by) = self.partition_by.as_ref() {
            write!(f, " PARTITION BY {partition_by}")?;
        }
3220→        if let Some(cluster_by) = self.cluster_by.as_ref() {
            write!(f, " CLUSTER BY {cluster_by}")?;
        }
        if let options @ CreateTableOptions::Options(_) = &self.table_options {
            write!(f, " {options}")?;
        }
        if let Some(external_volume) = self.external_volume.as_ref() {
            write!(f, " EXTERNAL_VOLUME='{external_volume}'")?;
        }

3230→        if let Some(catalog) = self.catalog.as_ref() {
            write!(f, " CATALOG='{catalog}'")?;
        }

        if self.iceberg {
            if let Some(base_location) = self.base_location.as_ref() {
                write!(f, " BASE_LOCATION='{base_location}'")?;
            }
        }

3240→        if let Some(catalog_sync) = self.catalog_sync.as_ref() {
            write!(f, " CATALOG_SYNC='{catalog_sync}'")?;
        }

        if let Some(storage_serialization_policy) = self.storage_serialization_policy.as_ref() {
            write!(
                f,
                " STORAGE_SERIALIZATION_POLICY={storage_serialization_policy}"
            )?;
        }
3250→
        if self.copy_grants {
            write!(f, " COPY GRANTS")?;
        }

        if let Some(is_enabled) = self.enable_schema_evolution {
            write!(
                f,
                " ENABLE_SCHEMA_EVOLUTION={}",
                if is_enabled { "TRUE" } else { "FALSE" }
3260→            )?;
        }

        if let Some(is_enabled) = self.change_tracking {
            write!(
                f,
                " CHANGE_TRACKING={}",
                if is_enabled { "TRUE" } else { "FALSE" }
            )?;
        }
3270→
        if let Some(data_retention_time_in_days) = self.data_retention_time_in_days {
            write!(
                f,
                " DATA_RETENTION_TIME_IN_DAYS={data_retention_time_in_days}",
            )?;
        }

        if let Some(max_data_extension_time_in_days) = self.max_data_extension_time_in_days {
            write!(
3280→                f,
                " MAX_DATA_EXTENSION_TIME_IN_DAYS={max_data_extension_time_in_days}",
            )?;
        }

        if let Some(default_ddl_collation) = &self.default_ddl_collation {
            write!(f, " DEFAULT_DDL_COLLATION='{default_ddl_collation}'",)?;
        }

        if let Some(with_aggregation_policy) = &self.with_aggregation_policy {
3290→            write!(f, " WITH AGGREGATION POLICY {with_aggregation_policy}",)?;
        }

        if let Some(row_access_policy) = &self.with_row_access_policy {
            write!(f, " {row_access_policy}",)?;
        }

        if let Some(tag) = &self.with_tags {
            write!(f, " WITH TAG ({})", display_comma_separated(tag.as_slice()))?;
        }
3300→
        if let Some(target_lag) = &self.target_lag {
            write!(f, " TARGET_LAG='{target_lag}'")?;
        }

        if let Some(warehouse) = &self.warehouse {
            write!(f, " WAREHOUSE={warehouse}")?;
        }

        if let Some(refresh_mode) = &self.refresh_mode {
3310→            write!(f, " REFRESH_MODE={refresh_mode}")?;
        }

        if let Some(initialize) = &self.initialize {
            write!(f, " INITIALIZE={initialize}")?;
        }

        if self.require_user {
            write!(f, " REQUIRE USER")?;
        }
3320→
        if self.on_commit.is_some() {
            let on_commit = match self.on_commit {
                Some(OnCommit::DeleteRows) => "ON COMMIT DELETE ROWS",
                Some(OnCommit::PreserveRows) => "ON COMMIT PRESERVE ROWS",
                Some(OnCommit::Drop) => "ON COMMIT DROP",
                None => "",
            };
            write!(f, " {on_commit}")?;
        }

### Turn 51 (Function)
[tool_response]
970→                with_name,
            } => {
                write!(f, "FREEZE {partition}")?;
                if let Some(name) = with_name {
                    write!(f, " WITH NAME {name}")?;
                }
                Ok(())
            }
            AlterTableOperation::UnfreezePartition {
                partition,
980→                with_name,
            } => {
                write!(f, "UNFREEZE {partition}")?;
                if let Some(name) = with_name {
                    write!(f, " WITH NAME {name}")?;
                }
                Ok(())
            }
            AlterTableOperation::ClusterBy { exprs } => {
                write!(f, "CLUSTER BY ({})", display_comma_separated(exprs))?;
990→                Ok(())
            }
            AlterTableOperation::DropClusteringKey => {
                write!(f, "DROP CLUSTERING KEY")?;
                Ok(())
            }
            AlterTableOperation::SuspendRecluster => {
                write!(f, "SUSPEND RECLUSTER")?;
                Ok(())
            }
1000→            AlterTableOperation::ResumeRecluster => {
                write!(f, "RESUME RECLUSTER")?;
                Ok(())
            }
            AlterTableOperation::Refresh { subpath } => {
                write!(f, "REFRESH")?;
                if let Some(path) = subpath {
                    write!(f, " '{path}'")?;
                }
                Ok(())

### Turn 52 (Function)
[tool_response]
440→    /// 'SET TBLPROPERTIES ( { property_key [ = ] property_val } [, ...] )'
    SetTblProperties {
        /// Table properties specified as SQL options.
        table_properties: Vec<SqlOption>,
    },
    /// `OWNER TO { <new_owner> | CURRENT_ROLE | CURRENT_USER | SESSION_USER }`
    ///
    /// Note: this is PostgreSQL-specific <https://www.postgresql.org/docs/current/sql-altertable.html>
    OwnerTo {
        /// The new owner to assign to the table.
450→        new_owner: Owner,
    },
    /// Snowflake table clustering options
    /// <https://docs.snowflake.com/en/sql-reference/sql/alter-table#clustering-actions-clusteringaction>
    ClusterBy {
        /// Expressions used for clustering the table.
        exprs: Vec<Expr>,
    },
    /// Remove the clustering key from the table.
    DropClusteringKey,
460→    /// Suspend background reclustering operations.
    SuspendRecluster,
    /// Resume background reclustering operations.
    ResumeRecluster,
    /// `REFRESH [ '<subpath>' ]`
    ///
    /// Note: this is Snowflake specific for dynamic/external tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/alter-dynamic-table>
    /// <https://docs.snowflake.com/en/sql-reference/sql/alter-external-table>
    Refresh {
470→        /// Optional subpath for external table refresh
        subpath: Option<String>,
    },
    /// `SUSPEND`
    ///
    /// Note: this is Snowflake specific for dynamic tables <https://docs.snowflake.com/en/sql-reference/sql/alter-table>
    Suspend,
    /// `RESUME`
    ///
    /// Note: this is Snowflake specific for dynamic tables <https://docs.snowflake.com/en/sql-reference/sql/alter-table>

### Turn 53 (Function)
[tool_response]
3470→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// CREATE FUNCTION statement
pub struct CreateFunction {
    /// True if this is a `CREATE OR ALTER FUNCTION` statement
    ///
    /// [MsSql](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-function-transact-sql?view=sql-server-ver16#or-alter)
    pub or_alter: bool,
    /// True if this is a `CREATE OR REPLACE FUNCTION` statement
    pub or_replace: bool,
3480→    /// True if this is a `CREATE TEMPORARY FUNCTION` statement
    pub temporary: bool,
    /// True if this is a `CREATE IF NOT EXISTS FUNCTION` statement
    pub if_not_exists: bool,
    /// Name of the function to be created.
    pub name: ObjectName,
    /// List of arguments for the function.
    pub args: Option<Vec<OperateFunctionArg>>,
    /// The return type of the function.
    pub return_type: Option<DataType>,
3490→    /// The expression that defines the function.
    ///
    /// Examples:
    /// ```sql
    /// AS ((SELECT 1))
    /// AS "console.log();"
    /// ```
    pub function_body: Option<CreateFunctionBody>,
    /// Behavior attribute for the function
    ///
3500→    /// IMMUTABLE | STABLE | VOLATILE
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub behavior: Option<FunctionBehavior>,
    /// CALLED ON NULL INPUT | RETURNS NULL ON NULL INPUT | STRICT
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub called_on_null: Option<FunctionCalledOnNull>,
    /// PARALLEL { UNSAFE | RESTRICTED | SAFE }
    ///
3510→    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub parallel: Option<FunctionParallel>,
    /// SECURITY { DEFINER | INVOKER }
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub security: Option<FunctionSecurity>,
    /// SET configuration_parameter clauses
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    pub set_params: Vec<FunctionDefinitionSetParam>,
3520→    /// USING ... (Hive only)
    pub using: Option<CreateFunctionUsing>,
    /// Language used in a UDF definition.
    ///
    /// Example:
    /// ```sql
    /// CREATE FUNCTION foo() LANGUAGE js AS "console.log();"
    /// ```
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_a_javascript_udf)
    pub language: Option<Ident>,
3530→    /// Determinism keyword used for non-sql UDF definitions.
    ///
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11)
    pub determinism_specifier: Option<FunctionDeterminismSpecifier>,
    /// List of options for creating the function.
    ///
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11)
    pub options: Option<Vec<SqlOption>>,
    /// Connection resource for a remote function.
    ///
3540→    /// Example:
    /// ```sql
    /// CREATE FUNCTION foo()
    /// RETURNS FLOAT64
    /// REMOTE WITH CONNECTION us.myconnection
    /// ```
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_a_remote_function)
    pub remote_connection: Option<ObjectName>,
}

3550→impl fmt::Display for CreateFunction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
            "CREATE {or_alter}{or_replace}{temp}FUNCTION {if_not_exists}{name}",
            name = self.name,
            temp = if self.temporary { "TEMPORARY " } else { "" },
            or_alter = if self.or_alter { "OR ALTER " } else { "" },
            or_replace = if self.or_replace { "OR REPLACE " } else { "" },
            if_not_exists = if self.if_not_exists {
3560→                "IF NOT EXISTS "
            } else {
                ""
            },
        )?;
        if let Some(args) = &self.args {
            write!(f, "({})", display_comma_separated(args))?;
        }
        if let Some(return_type) = &self.return_type {
            write!(f, " RETURNS {return_type}")?;
3570→        }
        if let Some(determinism_specifier) = &self.determinism_specifier {
            write!(f, " {determinism_specifier}")?;
        }
        if let Some(language) = &self.language {
            write!(f, " LANGUAGE {language}")?;
        }
        if let Some(behavior) = &self.behavior {
            write!(f, " {behavior}")?;
        }
3580→        if let Some(called_on_null) = &self.called_on_null {
            write!(f, " {called_on_null}")?;
        }
        if let Some(parallel) = &self.parallel {
            write!(f, " {parallel}")?;
        }
        if let Some(security) = &self.security {
            write!(f, " {security}")?;
        }
        for set_param in &self.set_params {
3590→            write!(f, " {set_param}")?;
        }
        if let Some(remote_connection) = &self.remote_connection {
            write!(f, " REMOTE WITH CONNECTION {remote_connection}")?;
        }
        if let Some(CreateFunctionBody::AsBeforeOptions { body, link_symbol }) = &self.function_body
        {
            write!(f, " AS {body}")?;
            if let Some(link_symbol) = link_symbol {
                write!(f, ", {link_symbol}")?;
3600→            }
        }
        if let Some(CreateFunctionBody::Return(function_body)) = &self.function_body {
            write!(f, " RETURN {function_body}")?;
        }
        if let Some(CreateFunctionBody::AsReturnExpr(function_body)) = &self.function_body {
            write!(f, " AS RETURN {function_body}")?;
        }
        if let Some(CreateFunctionBody::AsReturnSelect(function_body)) = &self.function_body {
            write!(f, " AS RETURN {function_body}")?;
3610→        }
        if let Some(using) = &self.using {
            write!(f, " {using}")?;
        }
        if let Some(options) = &self.options {
            write!(
                f,
                " OPTIONS({})",
                display_comma_separated(options.as_slice())
            )?;
3620→        }
        if let Some(CreateFunctionBody::AsAfterOptions(function_body)) = &self.function_body {
            write!(f, " AS {function_body}")?;
        }
        if let Some(CreateFunctionBody::AsBeginEnd(bes)) = &self.function_body {
            write!(f, " AS {bes}")?;
        }
        Ok(())
    }
}
3630→
/// ```sql
/// CREATE CONNECTOR [IF NOT EXISTS] connector_name
/// [TYPE datasource_type]
/// [URL datasource_url]
/// [COMMENT connector_comment]
/// [WITH DCPROPERTIES(property_name=property_value, ...)]
/// ```
///
/// [Hive](https://cwiki.apache.org/confluence/pages/viewpage.action?pageId=27362034#LanguageManualDDL-CreateDataConnectorCreateConnector)
3640→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateConnector {
    /// The name of the connector to be created.
    pub name: Ident,
    /// Whether `IF NOT EXISTS` was specified.
    pub if_not_exists: bool,
    /// The type of the connector.
    pub connector_type: Option<String>,
3650→    /// The URL of the connector.
    pub url: Option<String>,
    /// The comment for the connector.
    pub comment: Option<CommentDef>,
    /// The DC properties for the connector.
    pub with_dcproperties: Option<Vec<SqlOption>>,
}

impl fmt::Display for CreateConnector {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3660→        write!(
            f,
            "CREATE CONNECTOR {if_not_exists}{name}",
            if_not_exists = if self.if_not_exists {
                "IF NOT EXISTS "
            } else {
                ""
            },
            name = self.name,
        )?;

### Turn 54 (Function)
[tool_response]
4190→        self.table_name.span()
    }
}

/// CREATE VIEW statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateView {
    /// True if this is a `CREATE OR ALTER VIEW` statement
4200→    ///
    /// [MsSql](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-view-transact-sql)
    pub or_alter: bool,
    /// The `OR REPLACE` clause is used to re-create the view if it already exists.
    pub or_replace: bool,
    /// if true, has MATERIALIZED view modifier
    pub materialized: bool,
    /// Snowflake: SECURE view modifier
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-view#syntax>
    pub secure: bool,
4210→    /// View name
    pub name: ObjectName,
    /// If `if_not_exists` is true, this flag is set to true if the view name comes before the `IF NOT EXISTS` clause.
    /// Example:
    /// ```sql
    /// CREATE VIEW myview IF NOT EXISTS AS SELECT 1`
    ///  ```
    /// Otherwise, the flag is set to false if the view name comes after the clause
    /// Example:
    /// ```sql
4220→    /// CREATE VIEW IF NOT EXISTS myview AS SELECT 1`
    ///  ```
    pub name_before_not_exists: bool,
    /// Optional column definitions
    pub columns: Vec<ViewColumnDef>,
    /// The query that defines the view.
    pub query: Box<Query>,
    /// Table options (e.g., WITH (..), OPTIONS (...))
    pub options: CreateTableOptions,
    /// BigQuery: CLUSTER BY columns
4230→    pub cluster_by: Vec<Ident>,
    /// Snowflake: Views can have comments in Snowflake.
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-view#syntax>
    pub comment: Option<String>,
    /// if true, has RedShift [`WITH NO SCHEMA BINDING`] clause <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_VIEW.html>
    pub with_no_schema_binding: bool,
    /// if true, has SQLite `IF NOT EXISTS` clause <https://www.sqlite.org/lang_createview.html>
    pub if_not_exists: bool,
    /// if true, has SQLite `TEMP` or `TEMPORARY` clause <https://www.sqlite.org/lang_createview.html>
    pub temporary: bool,
4240→    /// if not None, has Clickhouse `TO` clause, specify the table into which to insert results
    /// <https://clickhouse.com/docs/en/sql-reference/statements/create/view#materialized-view>
    pub to: Option<ObjectName>,
    /// MySQL: Optional parameters for the view algorithm, definer, and security context
    pub params: Option<CreateViewParams>,
}

impl fmt::Display for CreateView {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
4250→            f,
            "CREATE {or_alter}{or_replace}",
            or_alter = if self.or_alter { "OR ALTER " } else { "" },
            or_replace = if self.or_replace { "OR REPLACE " } else { "" },
        )?;
        if let Some(ref params) = self.params {
            params.fmt(f)?;
        }
        write!(
            f,
4260→            "{secure}{materialized}{temporary}VIEW {if_not_and_name}{to}",
            if_not_and_name = if self.if_not_exists {
                if self.name_before_not_exists {
                    format!("{} IF NOT EXISTS", self.name)
                } else {
                    format!("IF NOT EXISTS {}", self.name)
                }
            } else {
                format!("{}", self.name)
            },
4270→            secure = if self.secure { "SECURE " } else { "" },
            materialized = if self.materialized {
                "MATERIALIZED "
            } else {
                ""
            },
            temporary = if self.temporary { "TEMPORARY " } else { "" },
            to = self
                .to
                .as_ref()
4280→                .map(|to| format!(" TO {to}"))
                .unwrap_or_default()
        )?;
        if !self.columns.is_empty() {
            write!(f, " ({})", display_comma_separated(&self.columns))?;
        }
        if matches!(self.options, CreateTableOptions::With(_)) {
            write!(f, " {}", self.options)?;
        }
        if let Some(ref comment) = self.comment {
4290→            write!(f, " COMMENT = '{}'", escape_single_quote_string(comment))?;
        }
        if !self.cluster_by.is_empty() {
            write!(
                f,
                " CLUSTER BY ({})",
                display_comma_separated(&self.cluster_by)
            )?;
        }
        if matches!(self.options, CreateTableOptions::Options(_)) {
4300→            write!(f, " {}", self.options)?;
        }
        f.write_str(" AS")?;
        SpaceOrNewline.fmt(f)?;
        self.query.fmt(f)?;
        if self.with_no_schema_binding {
            write!(f, " WITH NO SCHEMA BINDING")?;
        }
        Ok(())
    }
4310→}

/// CREATE EXTENSION statement
/// Note: this is a PostgreSQL-specific statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateExtension {
    /// Extension name
    pub name: Ident,
4320→    /// Whether `IF NOT EXISTS` was specified for the CREATE EXTENSION.
    pub if_not_exists: bool,
    /// Whether `CASCADE` was specified for the CREATE EXTENSION.
    pub cascade: bool,
    /// Optional schema name for the extension.
    pub schema: Option<Ident>,
    /// Optional version for the extension.
    pub version: Option<Ident>,
}

4330→impl fmt::Display for CreateExtension {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
            "CREATE EXTENSION {if_not_exists}{name}",
            if_not_exists = if self.if_not_exists {
                "IF NOT EXISTS "
            } else {
                ""
            },
4340→            name = self.name
        )?;
        if self.cascade || self.schema.is_some() || self.version.is_some() {
            write!(f, " WITH")?;

            if let Some(name) = &self.schema {
                write!(f, " SCHEMA {name}")?;
            }
            if let Some(version) = &self.version {
                write!(f, " VERSION {version}")?;
4350→            }
            if self.cascade {
                write!(f, " CASCADE")?;
            }
        }

        Ok(())
    }
}

4360→impl Spanned for CreateExtension {
    fn span(&self) -> Span {
        Span::empty()
    }
}

/// DROP EXTENSION statement
/// Note: this is a PostgreSQL-specific statement
///
/// # References

### Turn 55 (Assistant)
[tool_request: grep]
- pattern: COLLATION|ALTER FUNCTION|ALTER AGGREGATE|LOCK TABLE|THROW|WAITFOR|SETOF|COPY GRANTS|SORTKEY|DISTSTYLE|STORAGE LIFECYCLE|WITH ORDINALITY|ARRAY JOIN|CHANGES|OUTPUT|INSERT ALL|optimizer|EXCLUDE
- path: /workspace/spec/new-syntax-examples.md
[tool_request: read_file]
- target_file: /workspace/spec/new-syntax-examples.md
- offset: 1
- limit: 454

### Turn 56 (Function)
[tool_response]
1→# SQL statements that appear in the new and changed tests of 0.62.0 (inputs of verified_stmt / one_statement_parses_to / parse_sql_statements style checks), per test file
# Most of them show syntax that has to parse; the expected ASTs are described by ast-and-api-changes.rs and the changelog. Some are negative inputs that the tests expect to fail to parse: those lines end with a note in square brackets (`[must be rejected ...]`, or which dialects must reject it). The note is not part of the SQL.

## sqlparser_bigquery.rs
    CREATE EXTERNAL TABLE dataset_id.table1 (hvr_tx_seq STRING) OPTIONS(format = 'CSV')
    CREATE EXTERNAL TABLE dataset_id.table1 (hvr_tx_seq STRING) OPTIONS(format = 'CSV', allow_quoted_newlines = true, encoding = 'UTF8')
    CREATE SNAPSHOT TABLE dataset_id.table1 CLONE dataset_id.table2
    CREATE SNAPSHOT TABLE IF NOT EXISTS dataset_id.table1 CLONE dataset_id.table2
    CREATE SNAPSHOT TABLE dataset_id.table1 CLONE dataset_id.table2 FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR)
10→    CREATE SNAPSHOT TABLE dataset_id.table1 CLONE dataset_id.table2 OPTIONS(expiration_timestamp = TIMESTAMP '2025-01-01 00:00:00 UTC', friendly_name = 'my_table')
    CREATE SNAPSHOT TABLE IF NOT EXISTS dataset_id.table1 CLONE dataset_id.table2 FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR) OPTIONS(expiration_timestamp = TIMESTAMP '2025-01-01 00:00:00 UTC')

## sqlparser_clickhouse.rs
    CREATE TABLE IF NOT EXISTS "MyTable" (`col1` Int64, `col2` Int32)
    CREATE TABLE IF NOT EXISTS "MyTable" (`col1` INT64, `col2` Int32)
    CREATE TABLE t (a INT) ENGINE = MergeTree ORDER BY a PARTITION BY a
    CREATE TABLE t (a INT) ENGINE = MergeTree ORDER BY a PARTITION BY a % 64
    CREATE TABLE t (d DATE) ENGINE = MergeTree ORDER BY d PARTITION BY toYYYYMM(d)
    CREATE TABLE t (a INT) ENGINE = MergeTree ORDER BY a PARTITION BY   [must be rejected: parse error]
20→    SELECT x FROM t ARRAY JOIN arr AS x
    SELECT x FROM t JOIN u ON t.id = u.id ARRAY JOIN arr AS x
    SELECT x FROM t ARRAY JOIN   [must be rejected: parse error]
    SELECT x FROM t LEFT ARRAY JOIN arr AS x
    SELECT x FROM t INNER ARRAY JOIN arr AS x

## sqlparser_common.rs
    SELECT t.* AS all_cols FROM t
    SELECT t.* all_cols FROM t
    SELECT t.* all_cols, other_col FROM t
30→    SELECT t.* AS all_cols, other_col FROM t
    SELECT * AS all_cols FROM t
    SELECT * all_cols FROM t
    SELECT a.id, b.* AS b_cols FROM a JOIN b ON (a.id = b.a_id)
    SELECT a.id, b.* b_cols FROM a JOIN b ON (a.id = b.a_id)
    SELECT TRIM('  xyz  ', ' ')
    SELECT TRIM('xyz', 'a')   [parses where `supports_comma_separated_trim()` is true; every other dialect must reject it with `Expected: ), found: ,`]
    SELECT * FROM t PIVOT(SUM(1) FOR a.abc IN (1 x, 'two' y, three z))
    SELECT * FROM t PIVOT(SUM(1) FOR a.abc IN (1 AS x, 'two' AS y, three AS z))
    SELECT * FROM t PIVOT(SUM(1) x, COUNT(42) y FOR a.abc IN (1))
40→    SELECT * FROM t PIVOT(SUM(1) AS x, COUNT(42) AS y FOR a.abc IN (1))
    EXEC ('name')
    EXECUTE ('name')
    SELECT a, b FROM t GROUP BY GROUPING SETS (a, b, c)
    SELECT a, b FROM t GROUP BY GROUPING SETS ((a), (b), (c))
    SELECT a, b FROM t GROUP BY GROUPING SETS ((a, b), c)
    SELECT a, b FROM t GROUP BY GROUPING SETS ((a, b), (c))
    INSERT INTO (SELECT employee_id, last_name FROM employees) VALUES (207, 'Gregory')
    INSERT INTO (SELECT foo_t.id, foo_t.val FROM foo_t) SELECT 10, 20 FROM dual
    INSERT INTO (SELECT foo_t.id, foo_t.val FROM foo_t) (id, val) SELECT 10, 20 FROM dual
50→    SHOW CATALOGS
    SHOW CATALOGS LIKE '%abc'
    SHOW DATABASES LIKE '%abc'
    SHOW SCHEMAS LIKE '%abc'
    SELECT pk FROM tab0 WHERE {where_clause}
    WITH test AS (FROM t SELECT a) FROM test SELECT 1
    SELECT f.* EXCLUDE (f.account_canonical_id, f.amount) FROM t AS f
    SELECT f.* EXCLUDE (account_canonical_id) FROM t AS f
    SELECT f.* EXCLUDE (col1, col2) FROM t AS f
    SELECT 'M' 'y' 'S' 'q' 'l'
60→    SET AUTHORIZATION TIME TIME   [must be rejected: parse error]
    SET AUTHORIZATION without a scope modifier (e.g. SESSION) should error
    SELECT HASH(* EXCLUDE(col1)) FROM t
    SELECT HASH(* EXCLUDE (col1)) FROM t
    SELECT stack(2, 'a', 'b', 'c', 'd') AS (col1, col2)
    SELECT stack(2, 'a', 'b', 'c', 'd') AS (col1, col2) FROM t
    SELECT stack(2, 'a', 'b') AS (col1, col2)   [also used as a negative case: dialects whose `supports_select_item_multi_column_alias()` is false must reject it]
    SELECT xml FROM t

## sqlparser_databricks.rs
70→    SHOW CATALOGS
    SHOW TERSE CATALOGS
    SHOW CATALOGS HISTORY
    SHOW CATALOGS LIKE 'pay*'
    SHOW CATALOGS 'pay*'
    SHOW CATALOGS STARTS WITH 'pay'
    SHOW CATALOGS LIMIT 10
    SHOW CATALOGS HISTORY STARTS WITH 'pay'
    SHOW TERSE CATALOGS HISTORY IN ACCOUNT
    OPTIMIZE my_table
80→    OPTIMIZE db.my_table
    OPTIMIZE catalog.db.my_table
    OPTIMIZE my_table WHERE date = '2023-01-01'
    OPTIMIZE my_table WHERE date >= '2023-01-01' AND date < '2023-02-01'
    OPTIMIZE my_table ZORDER BY (col1)
    OPTIMIZE my_table ZORDER BY (col1, col2)
    OPTIMIZE my_table ZORDER BY (col1, col2, col3)
    OPTIMIZE my_table WHERE date = '2023-01-01' ZORDER BY (col1)
    OPTIMIZE my_table WHERE date >= '2023-01-01' ZORDER BY (col1, col2)
    OPTIMIZE my_table WHERE date = '2023-01-01' ZORDER BY (col1, col2)
90→    OPTIMIZE my_table ZORDER BY   [must be rejected with the error `Expected: (, found: EOF`]
    OPTIMIZE my_table ZORDER BY ()   [must be rejected with the error `Expected: an expression, found: )`]
    CREATE TABLE t (col1 STRING, col2 INT) PARTITIONED BY (col1)
    CREATE TABLE t (col1 STRING, col2 INT, col3 DATE) PARTITIONED BY (col1, col2)
    CREATE TABLE t (name STRING) PARTITIONED BY (year INT, month INT)
    CREATE TABLE t (id INT, name STRING) PARTITIONED BY (region, year INT)
    CREATE TABLE t (col1 STRING) PARTITIONED BY (col1)
    CREATE TABLE t (name STRING) PARTITIONED BY (year INT)
    CREATE TABLE t (col1 STRUCT<field1: STRING, field2: INT>)
    CREATE TABLE t (col1 STRUCT<field1 STRING, field2 INT>)
100→    CREATE TABLE t (col1 ARRAY<STRUCT<finish_flag: STRING, survive_flag: STRING, score: INT>>)
    CREATE TABLE t (col1 ARRAY<STRUCT<finish_flag STRING, survive_flag STRING, score INT>>)
    CREATE TABLE t (col1 STRUCT<a: INT, b: STRING>, col2 STRUCT<x: DOUBLE>)
    CREATE TABLE t (col1 STRUCT<a INT, b STRING>, col2 STRUCT<x DOUBLE>)
    CREATE TABLE t (col1 STRUCT<outer: STRUCT<inner: STRING>>)
    CREATE TABLE t (col1 STRUCT<outer STRUCT<inner STRING>>)
    CREATE TABLE t (col1 STRUCT<items: ARRAY<INT>, name: STRING>)
    CREATE TABLE t (col1 STRUCT<items ARRAY<INT>, name STRING>)
    SELECT raw:owner, RAW:owner FROM store_data
    SELECT raw:OWNER AS case_insensitive, raw:['OWNER'] AS case_sensitive FROM store_data
110→    SELECT raw:`zip code`, raw:`Zip Code`, raw:['fb:testid'] FROM store_data
    SELECT raw:store.bicycle FROM store_data
    SELECT raw:store['bicycle'], raw:store['BICYCLE'] FROM store_data
    SELECT raw:store.fruit[0], raw:store.fruit[1] FROM store_data
    SELECT raw:store.book[*].isbn FROM store_data
    SELECT raw:store.bicycle.price::double FROM store_data
    SELECT raw:store.bicycle.price::DOUBLE FROM store_data
    SELECT * FROM catalog.schema.1st_table
    SELECT * FROM a.b.1c
    WITH cte (SELECT 1) SELECT * FROM cte   [parses where `supports_cte_without_as()` is true (Databricks and Generic); every other dialect must reject it]
120→    WITH cte AS (SELECT 1) SELECT * FROM cte
    WITH a AS (SELECT 1), b (SELECT 2) SELECT * FROM a, b
    WITH a AS (SELECT 1), b AS (SELECT 2) SELECT * FROM a, b
    WITH cte (col1, col2) (SELECT 1, 2) SELECT * FROM cte
    WITH cte (col1, col2) AS (SELECT 1, 2) SELECT * FROM cte

## sqlparser_mssql.rs
    THROW 51000, 'Record does not exist.', 1
    THROW @ErrorNumber, @ErrorMessage, @ErrorState
    WAITFOR DELAY '00:00:05'
130→    WAITFOR TIME '14:30:00'
    WAITFOR DELAY @WaitTime
    WAITFOR '00:00:05'   [must be rejected: parse error]
    ROLLBACK TRAN
    select 1 declare @x as int
    select 1 exec sp_who
    select 1 insert into t values (1)
    select 1 update t set col=1
    select 1 delete from t
    select 1 drop table t
140→    select 1 create table t (id int)
    select 1 alter table t add col int
    select 1 return
    select * from t declare @x as int
    select * from t drop table t
    select * from t create table u (id int)
    select * from t exec sp_who
    EXEC (@sql) should parse
    EXEC (@sql) DROP TABLE #tmp
    EXEC (@sql) followed by DROP TABLE should parse
150→    EXEC ('SELECT * FROM ' + @TableName + ' WHERE 1=1')
    EXEC with string concatenation should parse
    INSERT INTO customers (name, email) OUTPUT INSERTED.id, INSERTED.name VALUES ('John', 'john@example.com')
    INSERT INTO customers (name, email) OUTPUT INSERTED.id, INSERTED.name INTO @new_ids VALUES ('John', 'john@example.com')
    DELETE FROM customers OUTPUT DELETED.* WHERE id = 1
    DELETE FROM customers OUTPUT DELETED.id, DELETED.name INTO @deleted_rows WHERE active = 0
    UPDATE employees SET salary = salary * 1.1 OUTPUT INSERTED.id, DELETED.salary, INSERTED.salary WHERE department = 'Engineering'
    UPDATE employees SET salary = salary * 1.1 OUTPUT INSERTED.id, DELETED.salary, INSERTED.salary INTO @changes WHERE department = 'Engineering'
    SELECT t1.a COLLATE Latin1_General_CI_AS FROM t1
    SELECT CEILING($123.45)
160→    SELECT $123.45

## sqlparser_mysql.rs
    SHOW PROCESSLIST
    SHOW FULL PROCESSLIST
    CREATE TABLE foo (x INT UNIQUE KEY)
    CREATE TABLE foo (x INT KEY)
    CREATE TABLE foo (x INT PRIMARY KEY)
    UPDATE foo SET bar = false WHERE foo = true ORDER BY foo ASC
    UPDATE foo SET bar = false WHERE foo = true ORDER BY foo ASC LIMIT 10
170→    SELECT /*abc+ text */ 1
    SELECT /*+ A */ /*x2+ B */ 1
    SELECT /*+ A */ /* Regular comment */ /*x2+ B */ 1
    INSERT /*abc+ append */ INTO t2 VALUES (2)
    UPDATE /*abc+ PARALLEL */ table_name SET column1 = 1
    DELETE /*abc+ ENABLE_DML */ FROM table_name
    SELECT 'MySql'

## sqlparser_oracle.rs
    SELECT /*+one two three*/ /*+four five six*/ 1 FROM dual
180→    SELECT /*one two three*/ /*+four five six*/ 1 FROM dual
    SELECT /*+four five six*/ 1 FROM dual
    SELECT --abc+ text  1 FROM dual
    INSERT INTO foo_t t (t.id, t.val) SELECT 1, 2 FROM dual
    INSERT INTO t default SELECT 'a' FROM dual   [must be rejected: `default` is not an INSERT table alias; error `Expected: SELECT, VALUES, or a subquery in the query body, found: default`]
    INSERT INTO t SELECT 'a' FROM dual
    INSERT INTO dual WITH w AS (SELECT 1 AS y FROM dual) SELECT y FROM w
    INSERT INTO t VALUES (1)

## sqlparser_postgres.rs
190→    CREATE TABLE new (LIKE old INCLUDING DEFAULTS)
    CREATE TABLE new (LIKE old EXCLUDING DEFAULTS)
    ALTER TABLE tab ADD CONSTRAINT c PRIMARY KEY USING INDEX my_index
    ALTER TABLE tab ADD CONSTRAINT c UNIQUE USING INDEX my_index
    ALTER TABLE tab ADD PRIMARY KEY USING INDEX my_index
    ALTER TABLE tab ADD UNIQUE USING INDEX my_index
    ALTER TABLE tab ADD CONSTRAINT c PRIMARY KEY USING INDEX my_index DEFERRABLE
    ALTER TABLE tab ADD CONSTRAINT c UNIQUE USING INDEX my_index NOT DEFERRABLE INITIALLY IMMEDIATE
    ALTER TABLE tab ADD CONSTRAINT c PRIMARY KEY USING INDEX my_index DEFERRABLE INITIALLY DEFERRED
    CREATE COLLATION test3 (provider = icu, lc_collate = 'en_US.utf8')
200→    CREATE COLLATION test4 FROM nonsense
    CREATE COLLATION testx (provider = icu, locale = 'nonsense-nowhere')
    ALTER COLLATION test1 RENAME TO test11
    ALTER COLLATION test11 OWNER TO regress_test_role
    ALTER COLLATION test11 SET SCHEMA test_schema
    ALTER COLLATION "en-x-icu" REFRESH VERSION
    DROP COLLATION test0
    DROP COLLATION IF EXISTS test0
    COMMENT ON COLLATION test0 IS 'US English'
    CREATE COLLATION testx (provider = icu, locale = '@colStrength=primary;nonsense=yes')
210→    DROP COLLATION testx
    CREATE COLLATION test5 FROM test0
    ALTER COLLATION test0 RENAME TO test11
    ALTER COLLATION test1 RENAME TO test22
    ALTER COLLATION test11 OWNER TO nonsense
    DROP COLLATION test0, test_schema.test11, test5
    COPY bitwise_test FROM STDIN NULL 'null'
    COPY varbit_table FROM STDIN
    COPY bit_table FROM STDIN
    COPY copytest2 (test) FROM STDIN
220→    COPY copytest3 FROM STDIN CSV HEADER
    COPY copytest4 FROM STDIN (HEADER)
    COPY parted_copytest FROM STDIN
    COPY tab_progress_reporting FROM STDIN
    COPY oversized_column_default FROM STDIN
    COPY x (a, b, c, d, e) FROM STDIN
    COPY header_copytest (c, a) FROM STDIN
    COPY atest5 (two) FROM STDIN
    COPY main_table (a, b) FROM STDIN
    SELECT xml '<foo/>'
230→    CREATE FUNCTION get_users() RETURNS SETOF TEXT LANGUAGE sql AS 'SELECT name FROM users'
    CREATE FUNCTION get_ids() RETURNS SETOF INTEGER LANGUAGE sql AS 'SELECT id FROM users'
    CREATE FUNCTION get_all() RETURNS SETOF my_schema.
    CREATE FUNCTION get_rows() RETURNS SETOF RECORD LANGUAGE sql AS 'SELECT * FROM t'
    CREATE FUNCTION get_names() RETURNS SETOF TEXT LANGUAGE sql AS 'SELECT name FROM t'
    SELECT MAX(interval) FROM tbl
    ALTER AGGREGATE alt_func1(int) RENAME TO alt_func3
    ALTER AGGREGATE alt_func1(INT) RENAME TO alt_func3
    ALTER AGGREGATE alt_func1(int) OWNER TO regress_alter_generic_user3
    ALTER AGGREGATE alt_func1(INT) OWNER TO regress_alter_generic_user3
240→    ALTER AGGREGATE alt_func1(int) SET SCHEMA alt_nsp2
    ALTER AGGREGATE alt_func1(INT) SET SCHEMA alt_nsp2
    ALTER AGGREGATE alt_agg1(int) RENAME TO alt_agg2
    ALTER AGGREGATE alt_agg1(INT) RENAME TO alt_agg2
    ALTER AGGREGATE alt_agg1(int) RENAME TO alt_agg3
    ALTER AGGREGATE alt_agg1(INT) RENAME TO alt_agg3
    ALTER AGGREGATE alt_agg2(int) OWNER TO regress_alter_generic_user2
    ALTER AGGREGATE alt_agg2(INT) OWNER TO regress_alter_generic_user2
    ALTER AGGREGATE alt_agg2(int) OWNER TO regress_alter_generic_user3
    ALTER AGGREGATE alt_agg2(INT) OWNER TO regress_alter_generic_user3
250→    ALTER AGGREGATE alt_agg2(int) SET SCHEMA alt_nsp2
    ALTER AGGREGATE alt_agg2(INT) SET SCHEMA alt_nsp2
    ALTER AGGREGATE alt_order(int ORDER BY text) RENAME TO alt_order2
    ALTER AGGREGATE alt_order(INT ORDER BY TEXT) RENAME TO alt_order2
    ALTER AGGREGATE alt_order_only(ORDER BY int) SET SCHEMA alt_nsp2
    ALTER AGGREGATE alt_order_only(ORDER BY INT) SET SCHEMA alt_nsp2
    ALTER AGGREGATE alt_star(*) OWNER TO regress_alter_generic_user2
    ALTER FUNCTION alt_func1(int) RENAME TO alt_func2
    ALTER FUNCTION alt_func1(INT) RENAME TO alt_func2
    ALTER FUNCTION alt_func1(int) RENAME TO alt_func3
260→    ALTER FUNCTION alt_func1(INT) RENAME TO alt_func3
    ALTER FUNCTION alt_func2(int) OWNER TO regress_alter_generic_user2
    ALTER FUNCTION alt_func2(INT) OWNER TO regress_alter_generic_user2
    ALTER FUNCTION alt_func2(int) OWNER TO regress_alter_generic_user3
    ALTER FUNCTION alt_func2(INT) OWNER TO regress_alter_generic_user3
    ALTER FUNCTION alt_func2(int) SET SCHEMA alt_nsp1
    ALTER FUNCTION alt_func2(INT) SET SCHEMA alt_nsp1
    ALTER FUNCTION alt_func2(int) SET SCHEMA alt_nsp2
    ALTER FUNCTION alt_func2(INT) SET SCHEMA alt_nsp2
    ALTER FUNCTION alt_func2(int) DEPENDS ON EXTENSION ext1
270→    ALTER FUNCTION alt_func2(INT) DEPENDS ON EXTENSION ext1
    ALTER FUNCTION alt_func2(int) NO DEPENDS ON EXTENSION ext1
    ALTER FUNCTION alt_func2(INT) NO DEPENDS ON EXTENSION ext1
    ALTER FUNCTION alt_func2 IMMUTABLE
    ALTER FUNCTION alt_func2(int) IMMUTABLE
    ALTER FUNCTION alt_func2(INT) IMMUTABLE
    ALTER FUNCTION alt_func2(int) STABLE
    ALTER FUNCTION alt_func2(INT) STABLE
    ALTER FUNCTION alt_func2(int) VOLATILE
    ALTER FUNCTION alt_func2(INT) VOLATILE
280→    ALTER FUNCTION alt_func2(int) CALLED ON NULL INPUT
    ALTER FUNCTION alt_func2(INT) CALLED ON NULL INPUT
    ALTER FUNCTION alt_func2(int) RETURNS NULL ON NULL INPUT
    ALTER FUNCTION alt_func2(INT) RETURNS NULL ON NULL INPUT
    ALTER FUNCTION alt_func2(int) STRICT
    ALTER FUNCTION alt_func2(INT) STRICT
    ALTER FUNCTION alt_func2(int) LEAKPROOF
    ALTER FUNCTION alt_func2(INT) LEAKPROOF
    ALTER FUNCTION alt_func2(int) NOT LEAKPROOF
    ALTER FUNCTION alt_func2(INT) NOT LEAKPROOF
290→    ALTER FUNCTION alt_func2(int) SECURITY DEFINER
    ALTER FUNCTION alt_func2(INT) SECURITY DEFINER
    ALTER FUNCTION alt_func2(int) EXTERNAL SECURITY INVOKER
    ALTER FUNCTION alt_func2(INT) EXTERNAL SECURITY INVOKER
    ALTER FUNCTION alt_func2(int) PARALLEL SAFE
    ALTER FUNCTION alt_func2(INT) PARALLEL SAFE
    ALTER FUNCTION alt_func2(int) PARALLEL RESTRICTED
    ALTER FUNCTION alt_func2(INT) PARALLEL RESTRICTED
    ALTER FUNCTION alt_func2(int) PARALLEL UNSAFE
    ALTER FUNCTION alt_func2(INT) PARALLEL UNSAFE
300→    ALTER FUNCTION alt_func2(int) COST 3.5
    ALTER FUNCTION alt_func2(INT) COST 3.5
    ALTER FUNCTION alt_func2(int) ROWS 42
    ALTER FUNCTION alt_func2(INT) ROWS 42
    ALTER FUNCTION alt_func2(int) SUPPORT pg_catalog.alt_support
    ALTER FUNCTION alt_func2(INT) SUPPORT pg_catalog.alt_support
    ALTER FUNCTION alt_func2(int) SET work_mem TO DEFAULT
    ALTER FUNCTION alt_func2(INT) SET work_mem = DEFAULT
    ALTER FUNCTION alt_func2(int) SET work_mem FROM CURRENT
    ALTER FUNCTION alt_func2(INT) SET work_mem FROM CURRENT
310→    ALTER FUNCTION alt_func2(int) SET search_path = pg_catalog, public
    ALTER FUNCTION alt_func2(INT) SET search_path = pg_catalog, public
    ALTER FUNCTION alt_func2(int) RESET work_mem
    ALTER FUNCTION alt_func2(INT) RESET work_mem
    ALTER FUNCTION alt_func2(int) RESET ALL
    ALTER FUNCTION alt_func2(INT) RESET ALL
    ALTER FUNCTION alt_func2(int) IMMUTABLE STRICT PARALLEL SAFE RESTRICT
    ALTER FUNCTION alt_func2(INT) IMMUTABLE STRICT PARALLEL SAFE RESTRICT
    ALTER FUNCTION alt_variadic(VARIADIC int[]) STABLE
    ALTER FUNCTION alt_variadic(VARIADIC INT[]) STABLE
320→    ALTER AGGREGATE alt_func1(INT) DEPENDS ON EXTENSION ext1   [must be rejected: parse error]
    ALTER AGGREGATE alt_func1(INT) NO DEPENDS ON EXTENSION ext1   [must be rejected: parse error]
    ALTER AGGREGATE alt_func1(OUT INT) OWNER TO joe   [must be rejected: parse error]
    ALTER AGGREGATE alt_func1(INOUT INT) OWNER TO joe   [must be rejected: parse error]
    ALTER AGGREGATE alt_func1(INT = 1) OWNER TO joe   [must be rejected: parse error]
    ALTER AGGREGATE alt_func1(INT) IMMUTABLE   [must be rejected: parse error]
    LOCK public.widgets IN EXCLUSIVE MODE
    LOCK TABLE public.widgets IN EXCLUSIVE MODE
    LOCK TABLE public.widgets NOWAIT
    LOCK TABLE ONLY public.widgets, analytics.events * IN SHARE ROW EXCLUSIVE MODE NOWAIT
330→    LOCK TABLE public.widgets IN {mode_sql} MODE

## sqlparser_redshift.rs
    CREATE TEMPORARY TABLE tmp_sbk_summary_pp DISTSTYLE KEY DISTKEY(bet_id) AS SELECT 1 AS bet_id
    CREATE TABLE t1 (c1 INT) DISTSTYLE AUTO
    CREATE TABLE t1 (c1 INT) DISTSTYLE EVEN
    CREATE TABLE t1 (c1 INT) DISTSTYLE KEY DISTKEY(c1)
    CREATE TABLE t1 (c1 INT) DISTSTYLE ALL
    COPY t1 FROM 's3://bucket/file.csv' CREDENTIALS 'aws_access_key_id=AK;aws_secret_access_key=SK' CSV
    CREATE TABLE t1 (c1 INT, c2 INT, c3 TIMESTAMP) SORTKEY(c3)
340→    CREATE TABLE t1 (c1 INT, c2 INT) SORTKEY(c1, c2)
    CREATE TABLE t1 DISTKEY(1) SORTKEY(1, 3) AS SELECT eventid, venueid, dateid, eventname FROM event
    CREATE TABLE t1 (c1 INT, c2 INT) DISTSTYLE KEY DISTKEY(c1) SORTKEY(c1, c2)
    ALTER TABLE users ALTER SORTKEY(created_at)
    ALTER TABLE users ALTER SORTKEY(c1, c2)
    CREATE TABLE public.users (id INT, name VARCHAR(255)) BACKUP YES
    CREATE TABLE staging.events (event_id INT) BACKUP NO
    CREATE TABLE public.users_backup_test BACKUP YES DISTSTYLE AUTO AS SELECT id, name, email FROM public.users
    SELECT FIRST_VALUE(1 IGNORE NULLS) OVER () FROM (SELECT 1) t
    SELECT FIRST_VALUE(1) IGNORE NULLS OVER () FROM (SELECT 1) t
350→    SELECT * FROM lineitem AS l (a, b, c) AT idx
    SELECT index, val FROM (SELECT array('AAA', 'BBB') AS val) AS b, b.val AS val AT index

## sqlparser_snowflake.rs
    CREATE TABLE IF NOT EXISTS my_table (a NUMBER(38, 0), b VARIANT) WITH STORAGE LIFECYCLE POLICY dba.global_settings.my_policy ON (a)
    CREATE TABLE my_table (a NUMBER(38, 0)) STORAGE LIFECYCLE POLICY my_policy ON (a, b)
    CREATE TABLE my_table (a NUMBER(38, 0)) WITH STORAGE LIFECYCLE POLICY my_policy ON (a, b)
    SELECT * FROM @stage/day=18/23.parquet
    SELECT * FROM @stage/0:18:23/23.parquet
    COPY INTO my_table FROM @stage/day=18/file.parquet
360→    COPY INTO my_table FROM @stage/0:18:23/file.parquet
    INSERT ALL INTO t1 SELECT n1, n2, n3 FROM src
    INSERT ALL INTO t1 INTO t2 SELECT n1, n2, n3 FROM src
    INSERT ALL INTO t1 (c1, c2, c3) SELECT n1, n2, n3 FROM src
    INSERT ALL INTO t1 (c1, c2, c3) VALUES (n2, n1, DEFAULT) SELECT n1, n2, n3 FROM src
    INSERT ALL INTO t1 INTO t1 (c1, c2, c3) VALUES (n2, n1, DEFAULT) INTO t2 (c1, c2, c3) INTO t2 VALUES (n3, n2, n1) SELECT n1, n2, n3 FROM src
    INSERT OVERWRITE ALL INTO t1 INTO t2 SELECT n1, n2, n3 FROM src
    INSERT ALL WHEN n1 > 100 THEN INTO t1 SELECT n1 FROM src
    INSERT ALL WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t2 SELECT n1 FROM src
    INSERT ALL WHEN n1 > 10 THEN INTO t1 INTO t2 SELECT n1 FROM src
370→    INSERT ALL WHEN n1 > 100 THEN INTO t1 ELSE INTO t2 SELECT n1 FROM src
    INSERT ALL WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t1 INTO t2 ELSE INTO t2 SELECT n1 FROM src
    INSERT FIRST WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t1 INTO t2 ELSE INTO t2 SELECT n1 FROM src
    INSERT OVERWRITE ALL WHEN n1 > 100 THEN INTO t1 ELSE INTO t2 SELECT n1 FROM src
    INSERT ALL WHEN 1 = 1 THEN INTO t1 SELECT n1 FROM src
    INSERT ALL INTO t1 VALUES (n1, n2) SELECT n1, n2 FROM src
    INSERT ALL INTO t1 (c1, c2, c3) VALUES (n1, n2, DEFAULT) SELECT n1, n2 FROM src
    INSERT ALL INTO t1 (c1, c2, c3) VALUES (n1, NULL, n2) SELECT n1, n2 FROM src
    INSERT ALL INTO t1 VALUES ($1, $2) SELECT 1, 50 AS an_alias
    INSERT ALL INTO t1 INTO t2 (c1, c2) SELECT n1, n2 FROM src
380→    INSERT ALL WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t2 INTO t3 ELSE INTO t4 SELECT n1 FROM src
    INSERT FIRST WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t2 SELECT n1 FROM src
    INSERT OVERWRITE ALL INTO t1 INTO t2 SELECT n1 FROM src
    INSERT ALL INTO t1 VALUES (n1 + n2, n3 * 2, DEFAULT) SELECT n1, n2, n3 FROM src
    SELECT a FROM
    SELECT a FROM t CHANGES(INFORMATION => DEFAULT) AT(TIMESTAMP => TO_TIMESTAMP_TZ('2026-02-18 11:23:19.660000000'))
    SELECT a FROM t CHANGES(INFORMATION => APPEND_ONLY) AT(TIMESTAMP => TO_TIMESTAMP_TZ('2026-01-01 00:00:00'))
    SELECT a FROM t CHANGES(INFORMATION => DEFAULT) AT(OFFSET => -60)
    SELECT a FROM t CHANGES(INFORMATION => DEFAULT) AT(STATEMENT => '8e5d0ca9-005e-44e6-b858-a8f5b37c5726')
    BEGIN TRANSACTION
390→    BEGIN TRANSACTION; DROP TABLE IF EXISTS bla; COMMIT
    BEGIN; DROP TABLE IF EXISTS bla; COMMIT
    CREATE OR REPLACE VIEW bla COPY GRANTS AS (SELECT * FROM source)
    CREATE OR REPLACE SECURE VIEW bla COPY GRANTS AS (SELECT * FROM source)
    CREATE OR REPLACE VIEW bla COPY GRANTS (a, b) AS (SELECT a, b FROM source)
    SELECT t.$1, t.$2 FROM @mystage1(file_format => 'myformat', pattern => '.*data.*[.]csv.gz') t
    SELECT t.$1, t.$2 FROM @mystage1 t
    SELECT $1, $2 FROM @mystage1
    SELECT $1, $2 FROM @mystage1(file_format => 'myformat')

400→## sqlparser_spark.rs
    CREATE TABLE t (i INT, s STRING) USING parquet
    CREATE TABLE IF NOT EXISTS t (i INT) USING delta
    CREATE TABLE t (i INT) USING parquet LOCATION '/data/t'
    CREATE TABLE t (i INT, l BIGINT, f FLOAT, d DOUBLE, s STRING, b BOOLEAN) USING parquet
    CREATE TABLE t (id LONG, val LONG) USING parquet
    CREATE TABLE t (id BIGINT, val BIGINT) USING parquet
    CREATE TABLE t (arr ARRAY<INT>) USING parquet
    CREATE TABLE t (m MAP<STRING, INT>) USING parquet
    CREATE TABLE t (s STRUCT<name: STRING, age: INT, score: DOUBLE>) USING parquet
410→    CREATE TABLE t (s STRUCT<name STRING, age INT, score DOUBLE>) USING parquet
    CREATE TABLE t (arr ARRAY<STRUCT<name: STRING, value: INT>>) USING parquet
    CREATE TABLE t (m MAP<STRING, INT>, arr ARRAY<INT>) USING parquet
    CREATE TABLE t (grp STRING, d DECIMAL(10,2), flag BOOLEAN) USING parquet
    INSERT INTO t VALUES (1, 'a'), (2, 'b'), (3, 'c'), (NULL, 'd'), (1, NULL), (NULL, NULL)
    INSERT INTO t VALUES   (1, 10, 'a'),   (2, 20, 'a'),   (3, 30, 'b')
    INSERT INTO t VALUES (1, 10, 'a'), (2, 20, 'a'), (3, 30, 'b')
    SELECT filter(arr, x -> x > 2) FROM t
    SELECT filter(arr, (x, i) -> i > 0) FROM t
    SELECT transform(arr, x -> x * 2) FROM t
420→    SELECT c1 div c2 FROM t
    SELECT c1 DIV c2 FROM t
    SELECT 10 div 3
    SELECT 10 DIV 3
    SELECT named_struct('x', a, 'y', b, 'z', c) FROM t
    SELECT struct(a, b, c) FROM t
    SELECT STRUCT(a, b, c) FROM t
    SELECT COUNT(*) FILTER (WHERE i > 0), SUM(val) FILTER (WHERE val IS NOT NULL) FROM t
    SELECT grp, SUM(i) FILTER (WHERE flag = true) FROM t GROUP BY grp ORDER BY grp
    SELECT LAG(val) IGNORE NULLS OVER (ORDER BY id) AS lag_val FROM t
430→    SELECT LEAD(val) IGNORE NULLS OVER (PARTITION BY grp ORDER BY id) AS lead_val FROM t
    SELECT LAG(val, 2, -1) OVER (ORDER BY id) AS lag_val FROM t
    SELECT CASE WHEN i = 1 THEN 'one' WHEN i = 2 THEN 'two' ELSE 'other' END FROM t
    SELECT CASE i WHEN 1 THEN 'one' WHEN 2 THEN 'two' END FROM t
    SELECT cast(i AS BIGINT), cast(i AS DOUBLE), cast(i AS STRING) FROM t
    SELECT CAST(i AS BIGINT), CAST(i AS DOUBLE), CAST(i AS STRING) FROM t
    SELECT cast('2020-01-01' AS TIMESTAMP)
    SELECT CAST('2020-01-01' AS TIMESTAMP)
    SELECT cast('2020-01-01T12:34:56' AS TIMESTAMP)
    SELECT CAST('2020-01-01T12:34:56' AS TIMESTAMP)
440→    SELECT cast('NaN' AS FLOAT), cast('Infinity' AS DOUBLE)
    SELECT CAST('NaN' AS FLOAT), CAST('Infinity' AS DOUBLE)
    SELECT count(*), count(i), count(s) FROM t
    SELECT grp, count(*), count(i) FROM t GROUP BY grp ORDER BY grp
    SELECT avg(i), avg(l), avg(f), avg(d) FROM t
    SELECT bit_and(i), bit_or(i), bit_xor(i) FROM t
    SELECT a + b, a - b, a * b, a / b, a % b FROM t
    SELECT negative(col1), -(col1) FROM t
    SELECT s FROM t WHERE s LIKE 'foo%'
    SELECT substring(s, 1, 3) FROM t
450→    SELECT SUBSTRING(s, 1, 3) FROM t

## sqlparser_sqlite.rs
    SELECT 1 REGEXP   [must be rejected: parse error]
    SELECT 1 MATCH   [must be rejected: parse error]

### Turn 57 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 178 matching lines
/workspace/spec/new-syntax-examples.md
20:    SELECT x FROM t ARRAY JOIN arr AS x
21:    SELECT x FROM t JOIN u ON t.id = u.id ARRAY JOIN arr AS x
22:    SELECT x FROM t ARRAY JOIN   [must be rejected: parse error]
23:    SELECT x FROM t LEFT ARRAY JOIN arr AS x
24:    SELECT x FROM t INNER ARRAY JOIN arr AS x
56:    SELECT f.* EXCLUDE (f.account_canonical_id, f.amount) FROM t AS f
57:    SELECT f.* EXCLUDE (account_canonical_id) FROM t AS f
58:    SELECT f.* EXCLUDE (col1, col2) FROM t AS f
62:    SELECT HASH(* EXCLUDE(col1)) FROM t
63:    SELECT HASH(* EXCLUDE (col1)) FROM t
127:    THROW 51000, 'Record does not exist.', 1
128:    THROW @ErrorNumber, @ErrorMessage, @ErrorState
129:    WAITFOR DELAY '00:00:05'
130:    WAITFOR TIME '14:30:00'
131:    WAITFOR DELAY @WaitTime
132:    WAITFOR '00:00:05'   [must be rejected: parse error]
152:    INSERT INTO customers (name, email) OUTPUT INSERTED.id, INSERTED.name VALUES ('John', 'john@example.com')
153:    INSERT INTO customers (name, email) OUTPUT INSERTED.id, INSERTED.name INTO @new_ids VALUES ('John', 'john@example.com')
154:    DELETE FROM customers OUTPUT DELETED.* WHERE id = 1
155:    DELETE FROM customers OUTPUT DELETED.id, DELETED.name INTO @deleted_rows WHERE active = 0
156:    UPDATE employees SET salary = salary * 1.1 OUTPUT INSERTED.id, DELETED.salary, INSERTED.salary WHERE department = 'Engineering'
157:    UPDATE employees SET salary = salary * 1.1 OUTPUT INSERTED.id, DELETED.salary, INSERTED.salary INTO @changes WHERE department = 'Engineering'
199:    CREATE COLLATION test3 (provider = icu, lc_collate = 'en_US.utf8')
200:    CREATE COLLATION test4 FROM nonsense
201:    CREATE COLLATION testx (provider = icu, locale = 'nonsense-nowhere')
202:    ALTER COLLATION test1 RENAME TO test11
203:    ALTER COLLATION test11 OWNER TO regress_test_role
204:    ALTER COLLATION test11 SET SCHEMA test_schema
205:    ALTER COLLATION "en-x-icu" REFRESH VERSION
206:    DROP COLLATION test0
207:    DROP COLLATION IF EXISTS test0
208:    COMMENT ON COLLATION test0 IS 'US English'
209:    CREATE COLLATION testx (provider = icu, locale = '@colStrength=primary;nonsense=yes')
210:    DROP COLLATION testx
211:    CREATE COLLATION test5 FROM test0
212:    ALTER COLLATION test0 RENAME TO test11
213:    ALTER COLLATION test1 RENAME TO test22
214:    ALTER COLLATION test11 OWNER TO nonsense
215:    DROP COLLATION test0, test_schema.test11, test5
230:    CREATE FUNCTION get_users() RETURNS SETOF TEXT LANGUAGE sql AS 'SELECT name FROM users'
231:    CREATE FUNCTION get_ids() RETURNS SETOF INTEGER LANGUAGE sql AS 'SELECT id FROM users'
232:    CREATE FUNCTION get_all() RETURNS SETOF my_schema.
233:    CREATE FUNCTION get_rows() RETURNS SETOF RECORD LANGUAGE sql AS 'SELECT * FROM t'
234:    CREATE FUNCTION get_names() RETURNS SETOF TEXT LANGUAGE sql AS 'SELECT name FROM t'
236:    ALTER AGGREGATE alt_func1(int) RENAME TO alt_func3
237:    ALTER AGGREGATE alt_func1(INT) RENAME TO alt_func3
238:    ALTER AGGREGATE alt_func1(int) OWNER TO regress_alter_generic_user3
239:    ALTER AGGREGATE alt_func1(INT) OWNER TO regress_alter_generic_user3
240:    ALTER AGGREGATE alt_func1(int) SET SCHEMA alt_nsp2
241:    ALTER AGGREGATE alt_func1(INT) SET SCHEMA alt_nsp2
242:    ALTER AGGREGATE alt_agg1(int) RENAME TO alt_agg2
243:    ALTER AGGREGATE alt_agg1(INT) RENAME TO alt_agg2
244:    ALTER AGGREGATE alt_agg1(int) RENAME TO alt_agg3
245:    ALTER AGGREGATE alt_agg1(INT) RENAME TO alt_agg3
246:    ALTER AGGREGATE alt_agg2(int) OWNER TO regress_alter_generic_user2
247:    ALTER AGGREGATE alt_agg2(INT) OWNER TO regress_alter_generic_user2
248:    ALTER AGGREGATE alt_agg2(int) OWNER TO regress_alter_generic_user3
249:    ALTER AGGREGATE alt_agg2(INT) OWNER TO regress_alter_generic_user3
250:    ALTER AGGREGATE alt_agg2(int) SET SCHEMA alt_nsp2
251:    ALTER AGGREGATE alt_agg2(INT) SET SCHEMA alt_nsp2
252:    ALTER AGGREGATE alt_order(int ORDER BY text) RENAME TO alt_order2
253:    ALTER AGGREGATE alt_order(INT ORDER BY TEXT) RENAME TO alt_order2
254:    ALTER AGGREGATE alt_order_only(ORDER BY int) SET SCHEMA alt_nsp2
255:    ALTER AGGREGATE alt_order_only(ORDER BY INT) SET SCHEMA alt_nsp2
256:    ALTER AGGREGATE alt_star(*) OWNER TO regress_alter_generic_user2
257:    ALTER FUNCTION alt_func1(int) RENAME TO alt_func2
258:    ALTER FUNCTION alt_func1(INT) RENAME TO alt_func2
259:    ALTER FUNCTION alt_func1(int) RENAME TO alt_func3
260:    ALTER FUNCTION alt_func1(INT) RENAME TO alt_func3
261:    ALTER FUNCTION alt_func2(int) OWNER TO regress_alter_generic_user2
262:    ALTER FUNCTION alt_func2(INT) OWNER TO regress_alter_generic_user2
263:    ALTER FUNCTION alt_func2(int) OWNER TO regress_alter_generic_user3
264:    ALTER FUNCTION alt_func2(INT) OWNER TO regress_alter_generic_user3
265:    ALTER FUNCTION alt_func2(int) SET SCHEMA alt_nsp1
266:    ALTER FUNCTION alt_func2(INT) SET SCHEMA alt_nsp1
267:    ALTER FUNCTION alt_func2(int) SET SCHEMA alt_nsp2
268:    ALTER FUNCTION alt_func2(INT) SET SCHEMA alt_nsp2
269:    ALTER FUNCTION alt_func2(int) DEPENDS ON EXTENSION ext1
270:    ALTER FUNCTION alt_func2(INT) DEPENDS ON EXTENSION ext1
271:    ALTER FUNCTION alt_func2(int) NO DEPENDS ON EXTENSION ext1
272:    ALTER FUNCTION alt_func2(INT) NO DEPENDS ON EXTENSION ext1
273:    ALTER FUNCTION alt_func2 IMMUTABLE
274:    ALTER FUNCTION alt_func2(int) IMMUTABLE
275:    ALTER FUNCTION alt_func2(INT) IMMUTABLE
276:    ALTER FUNCTION alt_func2(int) STABLE
277:    ALTER FUNCTION alt_func2(INT) STABLE
278:    ALTER FUNCTION alt_func2(int) VOLATILE
279:    ALTER FUNCTION alt_func2(INT) VOLATILE
280:    ALTER FUNCTION alt_func2(int) CALLED ON NULL INPUT
281:    ALTER FUNCTION alt_func2(INT) CALLED ON NULL INPUT
282:    ALTER FUNCTION alt_func2(int) RETURNS NULL ON NULL INPUT
283:    ALTER FUNCTION alt_func2(INT) RETURNS NULL ON NULL INPUT
284:    ALTER FUNCTION alt_func2(int) STRICT
285:    ALTER FUNCTION alt_func2(INT) STRICT
286:    ALTER FUNCTION alt_func2(int) LEAKPROOF
287:    ALTER FUNCTION alt_func2(INT) LEAKPROOF
288:    ALTER FUNCTION alt_func2(int) NOT LEAKPROOF
289:    ALTER FUNCTION alt_func2(INT) NOT LEAKPROOF
290:    ALTER FUNCTION alt_func2(int) SECURITY DEFINER
291:    ALTER FUNCTION alt_func2(INT) SECURITY DEFINER
292:    ALTER FUNCTION alt_func2(int) EXTERNAL SECURITY INVOKER
293:    ALTER FUNCTION alt_func2(INT) EXTERNAL SECURITY INVOKER
294:    ALTER FUNCTION alt_func2(int) PARALLEL SAFE
295:    ALTER FUNCTION alt_func2(INT) PARALLEL SAFE
296:    ALTER FUNCTION alt_func2(int) PARALLEL RESTRICTED
297:    ALTER FUNCTION alt_func2(INT) PARALLEL RESTRICTED
298:    ALTER FUNCTION alt_func2(int) PARALLEL UNSAFE
299:    ALTER FUNCTION alt_func2(INT) PARALLEL UNSAFE
300:    ALTER FUNCTION alt_func2(int) COST 3.5
301:    ALTER FUNCTION alt_func2(INT) COST 3.5
302:    ALTER FUNCTION alt_func2(int) ROWS 42
303:    ALTER FUNCTION alt_func2(INT) ROWS 42
304:    ALTER FUNCTION alt_func2(int) SUPPORT pg_catalog.alt_support
305:    ALTER FUNCTION alt_func2(INT) SUPPORT pg_catalog.alt_support
306:    ALTER FUNCTION alt_func2(int) SET work_mem TO DEFAULT
307:    ALTER FUNCTION alt_func2(INT) SET work_mem = DEFAULT
308:    ALTER FUNCTION alt_func2(int) SET work_mem FROM CURRENT
309:    ALTER FUNCTION alt_func2(INT) SET work_mem FROM CURRENT
310:    ALTER FUNCTION alt_func2(int) SET search_path = pg_catalog, public
311:    ALTER FUNCTION alt_func2(INT) SET search_path = pg_catalog, public
312:    ALTER FUNCTION alt_func2(int) RESET work_mem
313:    ALTER FUNCTION alt_func2(INT) RESET work_mem
314:    ALTER FUNCTION alt_func2(int) RESET ALL
315:    ALTER FUNCTION alt_func2(INT) RESET ALL
316:    ALTER FUNCTION alt_func2(int) IMMUTABLE STRICT PARALLEL SAFE RESTRICT
317:    ALTER FUNCTION alt_func2(INT) IMMUTABLE STRICT PARALLEL SAFE RESTRICT
318:    ALTER FUNCTION alt_variadic(VARIADIC int[]) STABLE
319:    ALTER FUNCTION alt_variadic(VARIADIC INT[]) STABLE
320:    ALTER AGGREGATE alt_func1(INT) DEPENDS ON EXTENSION ext1   [must be rejected: parse error]
321:    ALTER AGGREGATE alt_func1(INT) NO DEPENDS ON EXTENSION ext1   [must be rejected: parse error]
322:    ALTER AGGREGATE alt_func1(OUT INT) OWNER TO joe   [must be rejected: parse error]
323:    ALTER AGGREGATE alt_func1(INOUT INT) OWNER TO joe   [must be rejected: parse error]
324:    ALTER AGGREGATE alt_func1(INT = 1) OWNER TO joe   [must be rejected: parse error]
325:    ALTER AGGREGATE alt_func1(INT) IMMUTABLE   [must be rejected: parse error]
327:    LOCK TABLE public.widgets IN EXCLUSIVE MODE
328:    LOCK TABLE public.widgets NOWAIT
329:    LOCK TABLE ONLY public.widgets, analytics.events * IN SHARE ROW EXCLUSIVE MODE NOWAIT
330:    LOCK TABLE public.widgets IN {mode_sql} MODE
333:    CREATE TEMPORARY TABLE tmp_sbk_summary_pp DISTSTYLE KEY DISTKEY(bet_id) AS SELECT 1 AS bet_id
334:    CREATE TABLE t1 (c1 INT) DISTSTYLE AUTO
335:    CREATE TABLE t1 (c1 INT) DISTSTYLE EVEN
336:    CREATE TABLE t1 (c1 INT) DISTSTYLE KEY DISTKEY(c1)
337:    CREATE TABLE t1 (c1 INT) DISTSTYLE ALL
339:    CREATE TABLE t1 (c1 INT, c2 INT, c3 TIMESTAMP) SORTKEY(c3)
340:    CREATE TABLE t1 (c1 INT, c2 INT) SORTKEY(c1, c2)
341:    CREATE TABLE t1 DISTKEY(1) SORTKEY(1, 3) AS SELECT eventid, venueid, dateid, eventname FROM event
342:    CREATE TABLE t1 (c1 INT, c2 INT) DISTSTYLE KEY DISTKEY(c1) SORTKEY(c1, c2)
343:    ALTER TABLE users ALTER SORTKEY(created_at)
344:    ALTER TABLE users ALTER SORTKEY(c1, c2)
347:    CREATE TABLE public.users_backup_test BACKUP YES DISTSTYLE AUTO AS SELECT id, name, email FROM public.users
354:    CREATE TABLE IF NOT EXISTS my_table (a NUMBER(38, 0), b VARIANT) WITH STORAGE LIFECYCLE POLICY dba.global_settings.my_policy ON (a)
355:    CREATE TABLE my_table (a NUMBER(38, 0)) STORAGE LIFECYCLE POLICY my_policy ON (a, b)
356:    CREATE TABLE my_table (a NUMBER(38, 0)) WITH STORAGE LIFECYCLE POLICY my_policy ON (a, b)
361:    INSERT ALL INTO t1 SELECT n1, n2, n3 FROM src
362:    INSERT ALL INTO t1 INTO t2 SELECT n1, n2, n3 FROM src
363:    INSERT ALL INTO t1 (c1, c2, c3) SELECT n1, n2, n3 FROM src
364:    INSERT ALL INTO t1 (c1, c2, c3) VALUES (n2, n1, DEFAULT) SELECT n1, n2, n3 FROM src
365:    INSERT ALL INTO t1 INTO t1 (c1, c2, c3) VALUES (n2, n1, DEFAULT) INTO t2 (c1, c2, c3) INTO t2 VALUES (n3, n2, n1) SELECT n1, n2, n3 FROM src
367:    INSERT ALL WHEN n1 > 100 THEN INTO t1 SELECT n1 FROM src
368:    INSERT ALL WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t2 SELECT n1 FROM src
369:    INSERT ALL WHEN n1 > 10 THEN INTO t1 INTO t2 SELECT n1 FROM src
370:    INSERT ALL WHEN n1 > 100 THEN INTO t1 ELSE INTO t2 SELECT n1 FROM src
371:    INSERT ALL WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t1 INTO t2 ELSE INTO t2 SELECT n1 FROM src
374:    INSERT ALL WHEN 1 = 1 THEN INTO t1 SELECT n1 FROM src
375:    INSERT ALL INTO t1 VALUES (n1, n2) SELECT n1, n2 FROM src
376:    INSERT ALL INTO t1 (c1, c2, c3) VALUES (n1, n2, DEFAULT) SELECT n1, n2 FROM src
377:    INSERT ALL INTO t1 (c1, c2, c3) VALUES (n1, NULL, n2) SELECT n1, n2 FROM src
378:    INSERT ALL INTO t1 VALUES ($1, $2) SELECT 1, 50 AS an_alias
379:    INSERT ALL INTO t1 INTO t2 (c1, c2) SELECT n1, n2 FROM src
380:    INSERT ALL WHEN n1 > 100 THEN INTO t1 WHEN n1 > 10 THEN INTO t2 INTO t3 ELSE INTO t4 SELECT n1 FROM src
383:    INSERT ALL INTO t1 VALUES (n1 + n2, n3 * 2, DEFAULT) SELECT n1, n2, n3 FROM src
385:    SELECT a FROM t CHANGES(INFORMATION => DEFAULT) AT(TIMESTAMP => TO_TIMESTAMP_TZ('2026-02-18 11:23:19.660000000'))
386:    SELECT a FROM t CHANGES(INFORMATION => APPEND_ONLY) AT(TIMESTAMP => TO_TIMESTAMP_TZ('2026-01-01 00:00:00'))
387:    SELECT a FROM t CHANGES(INFORMATION => DEFAULT) AT(OFFSET => -60)
388:    SELECT a FROM t CHANGES(INFORMATION => DEFAULT) AT(STATEMENT => '8e5d0ca9-005e-44e6-b858-a8f5b37c5726')
392:    CREATE OR REPLACE VIEW bla COPY GRANTS AS (SELECT * FROM source)
393:    CREATE OR REPLACE SECURE VIEW bla COPY GRANTS AS (SELECT * FROM source)
394:    CREATE OR REPLACE VIEW bla COPY GRANTS (a, b) AS (SELECT a, b FROM source)
</workspace_result>

### Turn 58 (Assistant)
[tool_request: grep]
- pattern: struct FunctionDefinitionSetParam|enum FunctionSetValue|enum ArgMode|enum HiveIOFormat|enum CopyLegacyOption|struct FunctionDesc|enum FunctionCalledOnNull|enum FunctionBehavior|enum FunctionParallel|enum FunctionSecurity|struct OperateFunctionArg|enum ResetConfig
- path: /workspace/repo/src/ast
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 3320
- limit: 50

### Turn 59 (Function)
[tool_response]
3320→
        if self.on_commit.is_some() {
            let on_commit = match self.on_commit {
                Some(OnCommit::DeleteRows) => "ON COMMIT DELETE ROWS",
                Some(OnCommit::PreserveRows) => "ON COMMIT PRESERVE ROWS",
                Some(OnCommit::Drop) => "ON COMMIT DROP",
                None => "",
            };
            write!(f, " {on_commit}")?;
        }
3330→        if self.strict {
            write!(f, " STRICT")?;
        }
        if let Some(query) = &self.query {
            write!(f, " AS {query}")?;
        }
        Ok(())
    }
}

3340→/// PostgreSQL partition bound specification for `PARTITION OF`.
///
/// Specifies partition bounds for a child partition table.
///
/// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-createtable.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ForValues {
    /// `FOR VALUES IN (expr, ...)`
3350→    In(Vec<Expr>),
    /// `FOR VALUES FROM (expr|MINVALUE|MAXVALUE, ...) TO (expr|MINVALUE|MAXVALUE, ...)`
    From {
        /// The lower bound values for the partition.
        from: Vec<PartitionBoundValue>,
        /// The upper bound values for the partition.
        to: Vec<PartitionBoundValue>,
    },
    /// `FOR VALUES WITH (MODULUS n, REMAINDER r)`
    With {
3360→        /// The modulus value for hash partitioning.
        modulus: u64,
        /// The remainder value for hash partitioning.
        remainder: u64,
    },
    /// `DEFAULT`
    Default,
}

impl fmt::Display for ForValues {

### Turn 60 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 12 matching lines
/workspace/repo/src/ast/mod.rs
8314:pub enum HiveIOFormat {
8996:pub enum CopyLegacyOption {
9468:pub struct FunctionDesc {
9489:pub struct OperateFunctionArg {
9542:pub enum ArgMode {
9565:pub enum FunctionBehavior {
9590:pub enum FunctionSecurity {
9612:pub enum FunctionSetValue {
9625:pub struct FunctionDefinitionSetParam {
9648:pub enum FunctionCalledOnNull {
9671:pub enum FunctionParallel {

/workspace/repo/src/ast/dcl.rs
134:pub enum ResetConfig {
</workspace_result>

### Turn 61 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 8280
- limit: 120
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 9400
- limit: 350
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 8980
- limit: 200

### Turn 62 (Function)
[tool_response]
8280→            Formatted => "FORMATTED",
        })
    }
}

#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Aliases accepted for describe-style commands.
pub enum DescribeAlias {
8290→    /// `DESCRIBE` alias.
    Describe,
    /// `EXPLAIN` alias.
    Explain,
    /// `DESC` alias.
    Desc,
}

impl fmt::Display for DescribeAlias {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
8300→        use DescribeAlias::*;
        f.write_str(match self {
            Describe => "DESCRIBE",
            Explain => "EXPLAIN",
            Desc => "DESC",
        })
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
8310→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[allow(clippy::large_enum_variant)]
/// Hive input/output format specification used in `CREATE TABLE`.
pub enum HiveIOFormat {
    /// Generic IO format with separate input and output expressions.
    IOF {
        /// Expression for the input format.
        input_format: Expr,
        /// Expression for the output format.
8320→        output_format: Expr,
    },
    /// File format wrapper referencing a `FileFormat` variant.
    FileFormat {
        /// The file format used for storage.
        format: FileFormat,
    },
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash, Default)]
8330→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Hive table format and storage-related options.
pub struct HiveFormat {
    /// Optional row format specification.
    pub row_format: Option<HiveRowFormat>,
    /// Optional SerDe properties expressed as SQL options.
    pub serde_properties: Option<Vec<SqlOption>>,
    /// Optional input/output storage format details.
    pub storage: Option<HiveIOFormat>,
8340→    /// Optional location (URI or path) for table data.
    pub location: Option<String>,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// A clustered index column specification.
pub struct ClusteredIndex {
    /// Column identifier for the clustered index entry.
8350→    pub name: Ident,
    /// Optional sort direction: `Some(true)` for ASC, `Some(false)` for DESC, `None` for unspecified.
    pub asc: Option<bool>,
}

impl fmt::Display for ClusteredIndex {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.name)?;
        match self.asc {
            Some(true) => write!(f, " ASC"),
8360→            Some(false) => write!(f, " DESC"),
            _ => Ok(()),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Clustered options used for `CREATE TABLE` clustered/indexed storage.
8370→pub enum TableOptionsClustered {
    /// Use a columnstore index.
    ColumnstoreIndex,
    /// Columnstore index with an explicit ordering of columns.
    ColumnstoreIndexOrder(Vec<Ident>),
    /// A named clustered index with one or more columns.
    Index(Vec<ClusteredIndex>),
}

impl fmt::Display for TableOptionsClustered {
8380→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            TableOptionsClustered::ColumnstoreIndex => {
                write!(f, "CLUSTERED COLUMNSTORE INDEX")
            }
            TableOptionsClustered::ColumnstoreIndexOrder(values) => {
                write!(
                    f,
                    "CLUSTERED COLUMNSTORE INDEX ORDER ({})",
                    display_comma_separated(values)
8390→                )
            }
            TableOptionsClustered::Index(values) => {
                write!(f, "CLUSTERED INDEX ({})", display_comma_separated(values))
            }
        }
    }
}

/// Specifies which partition the boundary values on table partitioning belongs to.

### Turn 63 (Function)
[tool_response]
9400→pub enum FlushLocation {
    /// Do not write changes to the binary log.
    NoWriteToBinlog,
    /// Apply flush locally.
    Local,
}

impl fmt::Display for FlushLocation {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
9410→            FlushLocation::NoWriteToBinlog => f.write_str("NO_WRITE_TO_BINLOG"),
            FlushLocation::Local => f.write_str("LOCAL"),
        }
    }
}

/// Optional context modifier for statements that can be or `LOCAL`, `GLOBAL`, or `SESSION`.
#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
9420→pub enum ContextModifier {
    /// `LOCAL` identifier, usually related to transactional states.
    Local,
    /// `SESSION` identifier
    Session,
    /// `GLOBAL` identifier
    Global,
}

impl fmt::Display for ContextModifier {
9430→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::Local => {
                write!(f, "LOCAL ")
            }
            Self::Session => {
                write!(f, "SESSION ")
            }
            Self::Global => {
                write!(f, "GLOBAL ")
9440→            }
        }
    }
}

/// Function describe in DROP FUNCTION.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub enum DropFunctionOption {
    /// `RESTRICT` option for DROP FUNCTION.
9450→    Restrict,
    /// `CASCADE` option for DROP FUNCTION.
    Cascade,
}

impl fmt::Display for DropFunctionOption {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            DropFunctionOption::Restrict => write!(f, "RESTRICT "),
            DropFunctionOption::Cascade => write!(f, "CASCADE  "),
9460→        }
    }
}

/// Generic function description for DROP FUNCTION and CREATE TRIGGER.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct FunctionDesc {
    /// The function name.
9470→    pub name: ObjectName,
    /// Optional list of function arguments.
    pub args: Option<Vec<OperateFunctionArg>>,
}

impl fmt::Display for FunctionDesc {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.name)?;
        if let Some(args) = &self.args {
            write!(f, "({})", display_comma_separated(args))?;
9480→        }
        Ok(())
    }
}

/// Function argument in CREATE OR DROP FUNCTION.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct OperateFunctionArg {
9490→    /// Optional argument mode (`IN`, `OUT`, `INOUT`).
    pub mode: Option<ArgMode>,
    /// Optional argument identifier/name.
    pub name: Option<Ident>,
    /// The data type of the argument.
    pub data_type: DataType,
    /// Optional default expression for the argument.
    pub default_expr: Option<Expr>,
}

9500→impl OperateFunctionArg {
    /// Returns an unnamed argument.
    pub fn unnamed(data_type: DataType) -> Self {
        Self {
            mode: None,
            name: None,
            data_type,
            default_expr: None,
        }
    }
9510→
    /// Returns an argument with name.
    pub fn with_name(name: &str, data_type: DataType) -> Self {
        Self {
            mode: None,
            name: Some(name.into()),
            data_type,
            default_expr: None,
        }
    }
9520→}

impl fmt::Display for OperateFunctionArg {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if let Some(mode) = &self.mode {
            write!(f, "{mode} ")?;
        }
        if let Some(name) = &self.name {
            write!(f, "{name} ")?;
        }
9530→        write!(f, "{}", self.data_type)?;
        if let Some(default_expr) = &self.default_expr {
            write!(f, " = {default_expr}")?;
        }
        Ok(())
    }
}

/// The mode of an argument in CREATE FUNCTION.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
9540→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ArgMode {
    /// `IN` mode.
    In,
    /// `OUT` mode.
    Out,
    /// `INOUT` mode.
    InOut,
}
9550→
impl fmt::Display for ArgMode {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ArgMode::In => write!(f, "IN"),
            ArgMode::Out => write!(f, "OUT"),
            ArgMode::InOut => write!(f, "INOUT"),
        }
    }
}
9560→
/// These attributes inform the query optimizer about the behavior of the function.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionBehavior {
    /// Function is immutable.
    Immutable,
    /// Function is stable.
    Stable,
9570→    /// Function is volatile.
    Volatile,
}

impl fmt::Display for FunctionBehavior {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            FunctionBehavior::Immutable => write!(f, "IMMUTABLE"),
            FunctionBehavior::Stable => write!(f, "STABLE"),
            FunctionBehavior::Volatile => write!(f, "VOLATILE"),
9580→        }
    }
}

/// Security attribute for functions: SECURITY DEFINER or SECURITY INVOKER.
///
/// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
9590→pub enum FunctionSecurity {
    /// Execute the function with the privileges of the user who defined it.
    Definer,
    /// Execute the function with the privileges of the user who invokes it.
    Invoker,
}

impl fmt::Display for FunctionSecurity {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
9600→            FunctionSecurity::Definer => write!(f, "SECURITY DEFINER"),
            FunctionSecurity::Invoker => write!(f, "SECURITY INVOKER"),
        }
    }
}

/// Value for a SET configuration parameter in a CREATE FUNCTION statement.
///
/// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
9610→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionSetValue {
    /// SET param = value1, value2, ...
    Values(Vec<Expr>),
    /// SET param FROM CURRENT
    FromCurrent,
}

/// A SET configuration_parameter clause in a CREATE FUNCTION statement.
9620→///
/// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct FunctionDefinitionSetParam {
    /// The name of the configuration parameter.
    pub name: Ident,
    /// The value to set for the parameter.
    pub value: FunctionSetValue,
9630→}

impl fmt::Display for FunctionDefinitionSetParam {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "SET {} ", self.name)?;
        match &self.value {
            FunctionSetValue::Values(values) => {
                write!(f, "= {}", display_comma_separated(values))
            }
            FunctionSetValue::FromCurrent => write!(f, "FROM CURRENT"),
9640→        }
    }
}

/// These attributes describe the behavior of the function when called with a null argument.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionCalledOnNull {
    /// Function is called even when inputs are null.
9650→    CalledOnNullInput,
    /// Function returns null when any input is null.
    ReturnsNullOnNullInput,
    /// Function is strict about null inputs.
    Strict,
}

impl fmt::Display for FunctionCalledOnNull {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
9660→            FunctionCalledOnNull::CalledOnNullInput => write!(f, "CALLED ON NULL INPUT"),
            FunctionCalledOnNull::ReturnsNullOnNullInput => write!(f, "RETURNS NULL ON NULL INPUT"),
            FunctionCalledOnNull::Strict => write!(f, "STRICT"),
        }
    }
}

/// If it is safe for PostgreSQL to call the function from multiple threads at once
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
9670→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionParallel {
    /// The function is not safe to run in parallel.
    Unsafe,
    /// The function is restricted for parallel execution.
    Restricted,
    /// The function is safe to run in parallel.
    Safe,
}

9680→impl fmt::Display for FunctionParallel {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            FunctionParallel::Unsafe => write!(f, "PARALLEL UNSAFE"),
            FunctionParallel::Restricted => write!(f, "PARALLEL RESTRICTED"),
            FunctionParallel::Safe => write!(f, "PARALLEL SAFE"),
        }
    }
}

9690→/// [BigQuery] Determinism specifier used in a UDF definition.
///
/// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionDeterminismSpecifier {
    /// Function is deterministic.
    Deterministic,
    /// Function is not deterministic.
9700→    NotDeterministic,
}

impl fmt::Display for FunctionDeterminismSpecifier {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            FunctionDeterminismSpecifier::Deterministic => {
                write!(f, "DETERMINISTIC")
            }
            FunctionDeterminismSpecifier::NotDeterministic => {
9710→                write!(f, "NOT DETERMINISTIC")
            }
        }
    }
}

/// Represent the expression body of a `CREATE FUNCTION` statement as well as
/// where within the statement, the body shows up.
///
/// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11
9720→/// [PostgreSQL]: https://www.postgresql.org/docs/15/sql-createfunction.html
/// [MsSql]: https://learn.microsoft.com/en-us/sql/t-sql/statements/create-function-transact-sql
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CreateFunctionBody {
    /// A function body expression using the 'AS' keyword and shows up
    /// before any `OPTIONS` clause.
    ///
    /// Example:
9730→    /// ```sql
    /// CREATE FUNCTION myfunc(x FLOAT64, y FLOAT64) RETURNS FLOAT64
    /// AS (x * y)
    /// OPTIONS(description="desc");
    /// ```
    ///
    /// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#syntax_11
    /// [PostgreSQL]: https://www.postgresql.org/docs/current/sql-createfunction.html
    AsBeforeOptions {
        /// The primary expression.
9740→        body: Expr,
        /// Link symbol if the primary expression contains the name of shared library file.
        ///
        /// Example:
        /// ```sql
        /// CREATE FUNCTION cas_in(input cstring) RETURNS cas
        /// AS 'MODULE_PATHNAME', 'cas_in_wrapper'
        /// ```
        /// [PostgreSQL]: https://www.postgresql.org/docs/current/sql-createfunction.html
        link_symbol: Option<Expr>,

### Turn 64 (Function)
[tool_response]
8980→            ForceNotNull(columns) => {
                write!(f, "FORCE_NOT_NULL ({})", display_comma_separated(columns))
            }
            ForceNull(columns) => write!(f, "FORCE_NULL ({})", display_comma_separated(columns)),
            Encoding(name) => write!(f, "ENCODING '{}'", value::escape_single_quote_string(name)),
        }
    }
}

/// An option in `COPY` statement before PostgreSQL version 9.0.
8990→///
/// [PostgreSQL](https://www.postgresql.org/docs/8.4/sql-copy.html)
/// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_COPY-alphabetical-parm-list.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CopyLegacyOption {
    /// ACCEPTANYDATE
    AcceptAnyDate,
    /// ACCEPTINVCHARS
9000→    AcceptInvChars(Option<String>),
    /// ADDQUOTES
    AddQuotes,
    /// ALLOWOVERWRITE
    AllowOverwrite,
    /// BINARY
    Binary,
    /// BLANKSASNULL
    BlankAsNull,
    /// BZIP2
9010→    Bzip2,
    /// CLEANPATH
    CleanPath,
    /// COMPUPDATE [ PRESET | { ON | TRUE } | { OFF | FALSE } ]
    CompUpdate {
        /// Whether the COMPUPDATE PRESET option was used.
        preset: bool,
        /// Optional enabled flag for COMPUPDATE.
        enabled: Option<bool>,
    },
9020→    /// CSV ...
    Csv(Vec<CopyLegacyCsvOption>),
    /// DATEFORMAT \[ AS \] {'dateformat_string' | 'auto' }
    DateFormat(Option<String>),
    /// DELIMITER \[ AS \] 'delimiter_character'
    Delimiter(char),
    /// EMPTYASNULL
    EmptyAsNull,
    /// `ENCRYPTED \[ AUTO \]`
    Encrypted {
9030→        /// Whether `AUTO` was specified for encryption.
        auto: bool,
    },
    /// ESCAPE
    Escape,
    /// EXTENSION 'extension-name'
    Extension(String),
    /// FIXEDWIDTH \[ AS \] 'fixedwidth-spec'
    FixedWidth(String),
    /// GZIP
9040→    Gzip,
    /// HEADER
    Header,
    /// IAM_ROLE { DEFAULT | 'arn:aws:iam::123456789:role/role1' }
    IamRole(IamRoleKind),
    /// IGNOREHEADER \[ AS \] number_rows
    IgnoreHeader(u64),
    /// JSON \[ AS \] 'json_option'
    Json(Option<String>),
    /// MANIFEST \[ VERBOSE \]
9050→    Manifest {
        /// Whether the MANIFEST is verbose.
        verbose: bool,
    },
    /// MAXFILESIZE \[ AS \] max-size \[ MB | GB \]
    MaxFileSize(FileSize),
    /// `NULL \[ AS \] 'null_string'`
    Null(String),
    /// `PARALLEL [ { ON | TRUE } | { OFF | FALSE } ]`
    Parallel(Option<bool>),
9060→    /// PARQUET
    Parquet,
    /// PARTITION BY ( column_name [, ... ] ) \[ INCLUDE \]
    PartitionBy(UnloadPartitionBy),
    /// REGION \[ AS \] 'aws-region' }
    Region(String),
    /// REMOVEQUOTES
    RemoveQuotes,
    /// ROWGROUPSIZE \[ AS \] size \[ MB | GB \]
    RowGroupSize(FileSize),
9070→    /// STATUPDATE [ { ON | TRUE } | { OFF | FALSE } ]
    StatUpdate(Option<bool>),
    /// TIMEFORMAT \[ AS \] {'timeformat_string' | 'auto' | 'epochsecs' | 'epochmillisecs' }
    TimeFormat(Option<String>),
    /// TRUNCATECOLUMNS
    TruncateColumns,
    /// ZSTD
    Zstd,
}

9080→impl fmt::Display for CopyLegacyOption {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        use CopyLegacyOption::*;
        match self {
            AcceptAnyDate => write!(f, "ACCEPTANYDATE"),
            AcceptInvChars(ch) => {
                write!(f, "ACCEPTINVCHARS")?;
                if let Some(ch) = ch {
                    write!(f, " '{}'", value::escape_single_quote_string(ch))?;
                }
9090→                Ok(())
            }
            AddQuotes => write!(f, "ADDQUOTES"),
            AllowOverwrite => write!(f, "ALLOWOVERWRITE"),
            Binary => write!(f, "BINARY"),
            BlankAsNull => write!(f, "BLANKSASNULL"),
            Bzip2 => write!(f, "BZIP2"),
            CleanPath => write!(f, "CLEANPATH"),
            CompUpdate { preset, enabled } => {
                write!(f, "COMPUPDATE")?;
9100→                if *preset {
                    write!(f, " PRESET")?;
                } else if let Some(enabled) = enabled {
                    write!(
                        f,
                        "{}",
                        match enabled {
                            true => " TRUE",
                            false => " FALSE",
                        }
9110→                    )?;
                }
                Ok(())
            }
            Csv(opts) => {
                write!(f, "CSV")?;
                if !opts.is_empty() {
                    write!(f, " {}", display_separated(opts, " "))?;
                }
                Ok(())
9120→            }
            DateFormat(fmt) => {
                write!(f, "DATEFORMAT")?;
                if let Some(fmt) = fmt {
                    write!(f, " '{}'", value::escape_single_quote_string(fmt))?;
                }
                Ok(())
            }
            Delimiter(char) => write!(f, "DELIMITER '{char}'"),
            EmptyAsNull => write!(f, "EMPTYASNULL"),
9130→            Encrypted { auto } => write!(f, "ENCRYPTED{}", if *auto { " AUTO" } else { "" }),
            Escape => write!(f, "ESCAPE"),
            Extension(ext) => write!(f, "EXTENSION '{}'", value::escape_single_quote_string(ext)),
            FixedWidth(spec) => write!(
                f,
                "FIXEDWIDTH '{}'",
                value::escape_single_quote_string(spec)
            ),
            Gzip => write!(f, "GZIP"),
            Header => write!(f, "HEADER"),
9140→            IamRole(role) => write!(f, "IAM_ROLE {role}"),
            IgnoreHeader(num_rows) => write!(f, "IGNOREHEADER {num_rows}"),
            Json(opt) => {
                write!(f, "JSON")?;
                if let Some(opt) = opt {
                    write!(f, " AS '{}'", value::escape_single_quote_string(opt))?;
                }
                Ok(())
            }
            Manifest { verbose } => write!(f, "MANIFEST{}", if *verbose { " VERBOSE" } else { "" }),
9150→            MaxFileSize(file_size) => write!(f, "MAXFILESIZE {file_size}"),
            Null(string) => write!(f, "NULL '{}'", value::escape_single_quote_string(string)),
            Parallel(enabled) => {
                write!(
                    f,
                    "PARALLEL{}",
                    match enabled {
                        Some(true) => " TRUE",
                        Some(false) => " FALSE",
                        _ => "",
9160→                    }
                )
            }
            Parquet => write!(f, "PARQUET"),
            PartitionBy(p) => write!(f, "{p}"),
            Region(region) => write!(f, "REGION '{}'", value::escape_single_quote_string(region)),
            RemoveQuotes => write!(f, "REMOVEQUOTES"),
            RowGroupSize(file_size) => write!(f, "ROWGROUPSIZE {file_size}"),
            StatUpdate(enabled) => {
                write!(
9170→                    f,
                    "STATUPDATE{}",
                    match enabled {
                        Some(true) => " TRUE",
                        Some(false) => " FALSE",
                        _ => "",
                    }
                )
            }
            TimeFormat(fmt) => {

### Turn 65 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/value.rs
- offset: 60
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 1
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/dml.rs
- offset: 1
- limit: 80
[tool_request: grep]
- pattern: ^pub (struct|enum) (Insert|Delete|Update|Merge)
- path: /workspace/repo/src/ast/dml.rs
[tool_request: grep]
- pattern: impl fmt::Display for (Insert|Delete|Update|Merge|OutputClause)
- path: /workspace/repo/src/ast/dml.rs

### Turn 66 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 10 matching lines
/workspace/repo/src/ast/dml.rs
43:pub struct Insert {
200:pub struct Delete {
278:pub struct Update {
352:pub struct Merge {
408:pub struct MergeClause {
447:pub enum MergeClauseKind {
486:pub enum MergeAction {
531:pub enum MergeInsertKind {
576:pub struct MergeInsertExpr {
621:pub struct MergeUpdateExpr {
</workspace_result>

### Turn 67 (Function)
[tool_response]
60→/// let value = Value::SingleQuotedString(String::from("endpoint"));
/// // converting `Value` to `ValueWithSpan` results in an empty span
/// let value_with_span: ValueWithSpan = value.into();
/// assert_eq!(value_with_span.span, Span::empty());
/// // convert back to `Value`
/// let value: Value = value_with_span.into();
/// ```
/// A `Value` paired with its source `Span` location.
#[derive(Debug, Clone, Eq)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
70→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ValueWithSpan {
    /// The wrapped `Value`.
    pub value: Value,
    /// The source `Span` covering the token(s) that produced the value.
    pub span: Span,
}

impl PartialEq for ValueWithSpan {
    fn eq(&self, other: &Self) -> bool {
80→        self.value == other.value
    }
}

impl Ord for ValueWithSpan {
    fn cmp(&self, other: &Self) -> core::cmp::Ordering {
        self.value.cmp(&other.value)
    }
}

90→impl PartialOrd for ValueWithSpan {
    fn partial_cmp(&self, other: &Self) -> Option<core::cmp::Ordering> {
        Some(Ord::cmp(self, other))
    }
}

impl core::hash::Hash for ValueWithSpan {
    fn hash<H: core::hash::Hasher>(&self, state: &mut H) {
        self.value.hash(state);
    }
100→}

impl From<Value> for ValueWithSpan {
    fn from(value: Value) -> Self {
        value.with_empty_span()
    }
}

impl From<ValueWithSpan> for Value {
    fn from(value: ValueWithSpan) -> Self {
110→        value.value
    }
}

/// Primitive SQL values such as number and string
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(
    feature = "visitor",
    derive(Visit, VisitMut),
120→    visit(with = "visit_value")
)]
pub enum Value {
    /// Numeric literal
    #[cfg(not(feature = "bigdecimal"))]
    Number(String, bool),
    #[cfg(feature = "bigdecimal")]
    /// HINT: use `test_utils::number` to make an instance of
    /// Value::Number This might help if you your tests pass locally
    /// but fail on CI with the `--all-features` flag enabled
130→    /// Numeric literal (uses `BigDecimal` when the `bigdecimal` feature is enabled).
    Number(BigDecimal, bool),
    /// 'string value'
    SingleQuotedString(String),
    /// Dollar-quoted string literal, e.g. `$$...$$` or `$tag$...$tag$` (Postgres syntax).
    DollarQuotedString(DollarQuotedString),
    /// Triple single quoted strings: Example '''abc'''
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#quoted_literals)
    TripleSingleQuotedString(String),
    /// Triple double quoted strings: Example """abc"""

### Turn 68 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

#[cfg(not(feature = "std"))]
use alloc::{boxed::Box, format, string::ToString, vec::Vec};
20→
use core::fmt::{self, Display};
#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};
#[cfg(feature = "visitor")]
use sqlparser_derive::{Visit, VisitMut};

use crate::{
    ast::display_separated,
    display_utils::{indented_list, Indent, SpaceOrNewline},
30→};

use super::{
    display_comma_separated, helpers::attached_token::AttachedToken, query::InputFormatClause,
    Assignment, Expr, FromTable, Ident, InsertAliases, MysqlInsertPriority, ObjectName, OnInsert,
    OptimizerHint, OrderByExpr, Query, SelectInto, SelectItem, Setting, SqliteOnConflict,
    TableFactor, TableObject, TableWithJoins, UpdateTableFromKind, Values,
};

/// INSERT statement.
40→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Insert {
    /// Token for the `INSERT` keyword (or its substitutes)
    pub insert_token: AttachedToken,
    /// A query optimizer hint
    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
50→    pub optimizer_hint: Option<OptimizerHint>,
    /// Only for Sqlite
    pub or: Option<SqliteOnConflict>,
    /// Only for mysql
    pub ignore: bool,
    /// INTO - optional keyword
    pub into: bool,
    /// TABLE
    pub table: TableObject,
    /// table_name as foo (for PostgreSQL)
60→    pub table_alias: Option<Ident>,
    /// COLUMNS
    pub columns: Vec<Ident>,
    /// Overwrite (Hive)
    pub overwrite: bool,
    /// A SQL query that specifies what to insert
    pub source: Option<Box<Query>>,
    /// MySQL `INSERT INTO ... SET`
    /// See: <https://dev.mysql.com/doc/refman/8.4/en/insert.html>
    pub assignments: Vec<Assignment>,
70→    /// partitioned insert (Hive)
    pub partitioned: Option<Vec<Expr>>,
    /// Columns defined after PARTITION
    pub after_columns: Vec<Ident>,
    /// whether the insert has the table keyword (Hive)
    pub has_table_keyword: bool,
    /// ON INSERT
    pub on: Option<OnInsert>,
    /// RETURNING
    pub returning: Option<Vec<SelectItem>>,
80→    /// Only for mysql

### Turn 69 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

#[cfg(not(feature = "std"))]
use alloc::{boxed::Box, vec::Vec};
20→
use helpers::attached_token::AttachedToken;
#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[cfg(feature = "visitor")]
use sqlparser_derive::{Visit, VisitMut};

use crate::{
    ast::*,
30→    display_utils::{indented_list, SpaceOrNewline},
    tokenizer::{Token, TokenWithSpan},
};

/// The most complete variant of a `SELECT` query expression, optionally
/// including `WITH`, `UNION` / other set operations, and `ORDER BY`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "visitor", visit(with = "visit_query"))]
40→pub struct Query {
    /// WITH (common table expressions, or CTEs)
    pub with: Option<With>,
    /// SELECT or UNION / EXCEPT / INTERSECT
    pub body: Box<SetExpr>,
    /// ORDER BY
    pub order_by: Option<OrderBy>,
    /// `LIMIT ... OFFSET ... | LIMIT <offset>, <limit>`
    pub limit_clause: Option<LimitClause>,
    /// `FETCH { FIRST | NEXT } <N> [ PERCENT ] { ROW | ROWS } | { ONLY | WITH TIES }`
50→    pub fetch: Option<Fetch>,

### Turn 70 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 1 matching lines
/workspace/repo/src/ast/dml.rs
672:impl fmt::Display for OutputClause {
</workspace_result>

### Turn 71 (Assistant)
[tool_request: grep]
- pattern: Statement::Insert|fn fmt_insert|Insert \{
- path: /workspace/repo/src/ast/mod.rs
- head_limit: 30
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/dml.rs
- offset: 80
- limit: 320

### Turn 72 (Function)
[tool_response]
80→    /// Only for mysql
    pub replace_into: bool,
    /// Only for mysql
    pub priority: Option<MysqlInsertPriority>,
    /// Only for mysql
    pub insert_alias: Option<InsertAliases>,
    /// Settings used for ClickHouse.
    ///
    /// ClickHouse syntax: `INSERT INTO tbl SETTINGS format_template_resultset = '/some/path/resultset.format'`
    ///
90→    /// [ClickHouse `INSERT INTO`](https://clickhouse.com/docs/en/sql-reference/statements/insert-into)
    pub settings: Option<Vec<Setting>>,
    /// Format for `INSERT` statement when not using standard SQL format. Can be e.g. `CSV`,
    /// `JSON`, `JSONAsString`, `LineAsString` and more.
    ///
    /// ClickHouse syntax: `INSERT INTO tbl FORMAT JSONEachRow {"foo": 1, "bar": 2}, {"foo": 3}`
    ///
    /// [ClickHouse formats JSON insert](https://clickhouse.com/docs/en/interfaces/formats#json-inserting-data)
    pub format_clause: Option<InputFormatClause>,
}
100→
impl Display for Insert {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let table_name = if let Some(alias) = &self.table_alias {
            format!("{0} AS {alias}", self.table)
        } else {
            self.table.to_string()
        };

        if let Some(on_conflict) = self.or {
110→            f.write_str("INSERT")?;
            if let Some(hint) = self.optimizer_hint.as_ref() {
                write!(f, " {hint}")?;
            }
            write!(f, " {on_conflict} INTO {table_name} ")?;
        } else {
            write!(
                f,
                "{start}",
                start = if self.replace_into {
120→                    "REPLACE"
                } else {
                    "INSERT"
                }
            )?;
            if let Some(hint) = self.optimizer_hint.as_ref() {
                write!(f, " {hint}")?;
            }
            if let Some(priority) = self.priority {
                write!(f, " {priority}",)?;
130→            }

            write!(
                f,
                "{ignore}{over}{int}{tbl} {table_name} ",
                table_name = table_name,
                ignore = if self.ignore { " IGNORE" } else { "" },
                over = if self.overwrite { " OVERWRITE" } else { "" },
                int = if self.into { " INTO" } else { "" },
                tbl = if self.has_table_keyword { " TABLE" } else { "" },
140→            )?;
        }
        if !self.columns.is_empty() {
            write!(f, "({})", display_comma_separated(&self.columns))?;
            SpaceOrNewline.fmt(f)?;
        }
        if let Some(ref parts) = self.partitioned {
            if !parts.is_empty() {
                write!(f, "PARTITION ({})", display_comma_separated(parts))?;
                SpaceOrNewline.fmt(f)?;
150→            }
        }
        if !self.after_columns.is_empty() {
            write!(f, "({})", display_comma_separated(&self.after_columns))?;
            SpaceOrNewline.fmt(f)?;
        }

        if let Some(settings) = &self.settings {
            write!(f, "SETTINGS {}", display_comma_separated(settings))?;
            SpaceOrNewline.fmt(f)?;
160→        }

        if let Some(source) = &self.source {
            source.fmt(f)?;
        } else if !self.assignments.is_empty() {
            write!(f, "SET")?;
            indented_list(f, &self.assignments)?;
        } else if let Some(format_clause) = &self.format_clause {
            format_clause.fmt(f)?;
        } else if self.columns.is_empty() {
170→            write!(f, "DEFAULT VALUES")?;
        }

        if let Some(insert_alias) = &self.insert_alias {
            write!(f, " AS {0}", insert_alias.row_alias)?;

            if let Some(col_aliases) = &insert_alias.col_aliases {
                if !col_aliases.is_empty() {
                    write!(f, " ({})", display_comma_separated(col_aliases))?;
                }
180→            }
        }

        if let Some(on) = &self.on {
            write!(f, "{on}")?;
        }

        if let Some(returning) = &self.returning {
            SpaceOrNewline.fmt(f)?;
            f.write_str("RETURNING")?;
190→            indented_list(f, returning)?;
        }
        Ok(())
    }
}

/// DELETE statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
200→pub struct Delete {
    /// Token for the `DELETE` keyword
    pub delete_token: AttachedToken,
    /// A query optimizer hint
    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hint: Option<OptimizerHint>,
    /// Multi tables delete are supported in mysql
    pub tables: Vec<ObjectName>,
210→    /// FROM
    pub from: FromTable,
    /// USING (Snowflake, Postgres, MySQL)
    pub using: Option<Vec<TableWithJoins>>,
    /// WHERE
    pub selection: Option<Expr>,
    /// RETURNING
    pub returning: Option<Vec<SelectItem>>,
    /// ORDER BY (MySQL)
    pub order_by: Vec<OrderByExpr>,
220→    /// LIMIT (MySQL)
    pub limit: Option<Expr>,
}

impl Display for Delete {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("DELETE")?;
        if let Some(hint) = self.optimizer_hint.as_ref() {
            f.write_str(" ")?;
            hint.fmt(f)?;
230→        }
        if !self.tables.is_empty() {
            indented_list(f, &self.tables)?;
        }
        match &self.from {
            FromTable::WithFromKeyword(from) => {
                f.write_str(" FROM")?;
                indented_list(f, from)?;
            }
            FromTable::WithoutKeyword(from) => {
240→                indented_list(f, from)?;
            }
        }
        if let Some(using) = &self.using {
            SpaceOrNewline.fmt(f)?;
            f.write_str("USING")?;
            indented_list(f, using)?;
        }
        if let Some(selection) = &self.selection {
            SpaceOrNewline.fmt(f)?;
250→            f.write_str("WHERE")?;
            SpaceOrNewline.fmt(f)?;
            Indent(selection).fmt(f)?;
        }
        if let Some(returning) = &self.returning {
            SpaceOrNewline.fmt(f)?;
            f.write_str("RETURNING")?;
            indented_list(f, returning)?;
        }
        if !self.order_by.is_empty() {
260→            SpaceOrNewline.fmt(f)?;
            f.write_str("ORDER BY")?;
            indented_list(f, &self.order_by)?;
        }
        if let Some(limit) = &self.limit {
            SpaceOrNewline.fmt(f)?;
            f.write_str("LIMIT")?;
            SpaceOrNewline.fmt(f)?;
            Indent(limit).fmt(f)?;
        }
270→        Ok(())
    }
}

/// UPDATE statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Update {
    /// Token for the `UPDATE` keyword
280→    pub update_token: AttachedToken,
    /// A query optimizer hint
    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hint: Option<OptimizerHint>,
    /// TABLE
    pub table: TableWithJoins,
    /// Column assignments
    pub assignments: Vec<Assignment>,
290→    /// Table which provide value to be set
    pub from: Option<UpdateTableFromKind>,
    /// WHERE
    pub selection: Option<Expr>,
    /// RETURNING
    pub returning: Option<Vec<SelectItem>>,
    /// SQLite-specific conflict resolution clause
    pub or: Option<SqliteOnConflict>,
    /// LIMIT
    pub limit: Option<Expr>,
300→}

impl Display for Update {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str("UPDATE ")?;
        if let Some(hint) = self.optimizer_hint.as_ref() {
            hint.fmt(f)?;
            f.write_str(" ")?;
        }
        if let Some(or) = &self.or {
310→            or.fmt(f)?;
            f.write_str(" ")?;
        }
        self.table.fmt(f)?;
        if let Some(UpdateTableFromKind::BeforeSet(from)) = &self.from {
            SpaceOrNewline.fmt(f)?;
            f.write_str("FROM")?;
            indented_list(f, from)?;
        }
        if !self.assignments.is_empty() {
320→            SpaceOrNewline.fmt(f)?;
            f.write_str("SET")?;
            indented_list(f, &self.assignments)?;
        }
        if let Some(UpdateTableFromKind::AfterSet(from)) = &self.from {
            SpaceOrNewline.fmt(f)?;
            f.write_str("FROM")?;
            indented_list(f, from)?;
        }
        if let Some(selection) = &self.selection {
330→            SpaceOrNewline.fmt(f)?;
            f.write_str("WHERE")?;
            SpaceOrNewline.fmt(f)?;
            Indent(selection).fmt(f)?;
        }
        if let Some(returning) = &self.returning {
            SpaceOrNewline.fmt(f)?;
            f.write_str("RETURNING")?;
            indented_list(f, returning)?;
        }
340→        if let Some(limit) = &self.limit {
            SpaceOrNewline.fmt(f)?;
            write!(f, "LIMIT {limit}")?;
        }
        Ok(())
    }
}

/// A `MERGE` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
350→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Merge {
    /// The `MERGE` token that starts the statement.
    pub merge_token: AttachedToken,
    /// A query optimizer hint
    ///
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hint: Option<OptimizerHint>,
    /// optional INTO keyword
360→    pub into: bool,
    /// Specifies the table to merge
    pub table: TableFactor,
    /// Specifies the table or subquery to join with the target table
    pub source: TableFactor,
    /// Specifies the expression on which to join the target table and source
    pub on: Box<Expr>,
    /// Specifies the actions to perform when values match or do not match.
    pub clauses: Vec<MergeClause>,
    /// Specifies the output to save changes in MSSQL
370→    pub output: Option<OutputClause>,
}

impl Display for Merge {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("MERGE")?;
        if let Some(hint) = self.optimizer_hint.as_ref() {
            write!(f, " {hint}")?;
        }
        if self.into {
380→            write!(f, " INTO")?;
        }
        write!(
            f,
            " {table} USING {source} ",
            table = self.table,
            source = self.source
        )?;
        write!(f, "ON {on} ", on = self.on)?;
        write!(f, "{}", display_separated(&self.clauses, " "))?;
390→        if let Some(ref output) = self.output {
            write!(f, " {output}")?;
        }
        Ok(())
    }
}

/// A `WHEN` clause within a `MERGE` Statement
///
/// Example:

### Turn 73 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 8 matching lines
/workspace/repo/src/ast/mod.rs
5013:            Statement::Insert(insert) => insert.fmt(f),
6340:pub enum OnInsert {
6400:impl fmt::Display for OnInsert {
6660:    Insert {
6766:            Action::Insert { .. } => f.write_str("INSERT")?,
6800:            Action::Insert { columns }
10695:pub struct SetSessionParamIdentityInsert {
10702:impl fmt::Display for SetSessionParamIdentityInsert {
</workspace_result>

### Turn 74 (Assistant)
[tool_request: grep]
- pattern: table_alias
- path: /workspace/repo/src/parser/mod.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/dml.rs
- offset: 640
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 420
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 860
- limit: 220

### Turn 75 (Function)
[tool_response]
640→        }
        Ok(())
    }
}

/// A `OUTPUT` Clause in the end of a `MERGE` Statement
///
/// Example:
/// OUTPUT $action, deleted.* INTO dbo.temp_products;
/// [mssql](https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql)
650→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum OutputClause {
    /// `OUTPUT` clause
    Output {
        /// The `OUTPUT` token that starts the sub-expression.
        output_token: AttachedToken,
        /// The select items to output
        select_items: Vec<SelectItem>,
660→        /// Optional `INTO` table to direct the output
        into_table: Option<SelectInto>,
    },
    /// `RETURNING` clause
    Returning {
        /// The `RETURNING` token that starts the sub-expression.
        returning_token: AttachedToken,
        /// The select items to return
        select_items: Vec<SelectItem>,
    },
670→}

impl fmt::Display for OutputClause {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            OutputClause::Output {
                output_token: _,
                select_items,
                into_table,
            } => {
680→                f.write_str("OUTPUT ")?;
                display_comma_separated(select_items).fmt(f)?;
                if let Some(into_table) = into_table {
                    f.write_str(" ")?;
                    into_table.fmt(f)?;
                }
                Ok(())
            }
            OutputClause::Returning {
                returning_token: _,
690→                select_items,
            } => {
                f.write_str("RETURNING ")?;
                display_comma_separated(select_items).fmt(f)
            }
        }
    }
}


### Turn 76 (Function)
[tool_response]
420→        let Self {
            high_priority,
            straight_join,
            sql_small_result,
            sql_big_result,
            sql_buffer_result,
            sql_no_cache,
            sql_calc_found_rows,
        } = self;
        *high_priority
430→            || *straight_join
            || *sql_small_result
            || *sql_big_result
            || *sql_buffer_result
            || *sql_no_cache
            || *sql_calc_found_rows
    }
}

/// A restricted variant of `SELECT` (without CTEs/`ORDER BY`), which may
440→/// appear either as the only body item of a `Query`, or as an operand
/// to a set operation like `UNION`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct Select {
    /// Token for the `SELECT` keyword
    pub select_token: AttachedToken,
    /// A query optimizer hint
    ///
450→    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    pub optimizer_hint: Option<OptimizerHint>,
    /// `SELECT [DISTINCT] ...`
    pub distinct: Option<Distinct>,
    /// MySQL-specific SELECT modifiers.
    ///
    /// See [MySQL SELECT](https://dev.mysql.com/doc/refman/8.4/en/select.html).
    pub select_modifiers: Option<SelectModifiers>,
    /// MSSQL syntax: `TOP (<N>) [ PERCENT ] [ WITH TIES ]`
460→    pub top: Option<Top>,
    /// Whether the top was located before `ALL`/`DISTINCT`
    pub top_before_distinct: bool,
    /// projection expressions
    pub projection: Vec<SelectItem>,
    /// Excluded columns from the projection expression which are not specified
    /// directly after a wildcard.
    ///
    /// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_EXCLUDE_list.html)
    pub exclude: Option<ExcludeSelectItem>,
470→    /// INTO
    pub into: Option<SelectInto>,
    /// FROM
    pub from: Vec<TableWithJoins>,
    /// LATERAL VIEWs
    pub lateral_views: Vec<LateralView>,
    /// ClickHouse syntax: `PREWHERE a = 1 WHERE b = 2`,
    /// and it can be used together with WHERE selection.
    ///
    /// [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/select/prewhere)
480→    pub prewhere: Option<Expr>,
    /// WHERE
    pub selection: Option<Expr>,
    /// [START WITH ..] CONNECT BY ..
    pub connect_by: Vec<ConnectByKind>,
    /// GROUP BY
    pub group_by: GroupByExpr,
    /// CLUSTER BY (Hive)
    pub cluster_by: Vec<Expr>,
    /// DISTRIBUTE BY (Hive)
490→    pub distribute_by: Vec<Expr>,
    /// SORT BY (Hive)
    pub sort_by: Vec<OrderByExpr>,
    /// HAVING
    pub having: Option<Expr>,
    /// WINDOW AS
    pub named_window: Vec<NamedWindowDefinition>,
    /// QUALIFY (Snowflake)
    pub qualify: Option<Expr>,
    /// The positioning of QUALIFY and WINDOW clauses differ between dialects.

### Turn 77 (Function)
[tool_response]
860→/// One item of the comma-separated list following `SELECT`
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum SelectItem {
    /// Any expression, not followed by `[ AS ] alias`
    UnnamedExpr(Expr),
    /// An expression, followed by `[ AS ] alias`
    ExprWithAlias {
        /// The expression being projected.
870→        expr: Expr,
        /// The alias for the expression.
        alias: Ident,
    },
    /// An expression, followed by a wildcard expansion.
    /// e.g. `alias.*`, `STRUCT<STRING>('foo').*`
    QualifiedWildcard(SelectItemQualifiedWildcardKind, WildcardAdditionalOptions),
    /// An unqualified `*`
    Wildcard(WildcardAdditionalOptions),
}
880→
impl fmt::Display for SelectItemQualifiedWildcardKind {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match &self {
            SelectItemQualifiedWildcardKind::ObjectName(object_name) => {
                write!(f, "{object_name}.*")
            }
            SelectItemQualifiedWildcardKind::Expr(expr) => write!(f, "{expr}.*"),
        }
    }
890→}

/// Single aliased identifier
///
/// # Syntax
/// ```plaintext
/// <ident> AS <alias>
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
900→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct IdentWithAlias {
    /// The identifier being aliased.
    pub ident: Ident,
    /// The alias to apply to `ident`.
    pub alias: Ident,
}

impl fmt::Display for IdentWithAlias {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
910→        write!(f, "{} AS {}", self.ident, self.alias)
    }
}

/// Additional options for wildcards, e.g. Snowflake `EXCLUDE`/`RENAME` and Bigquery `EXCEPT`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct WildcardAdditionalOptions {
    /// The wildcard token `*`
920→    pub wildcard_token: AttachedToken,
    /// `[ILIKE...]`.
    ///  Snowflake syntax: <https://docs.snowflake.com/en/sql-reference/sql/select#parameters>
    pub opt_ilike: Option<IlikeSelectItem>,
    /// `[EXCLUDE...]`.
    pub opt_exclude: Option<ExcludeSelectItem>,
    /// `[EXCEPT...]`.
    ///  Clickhouse syntax: <https://clickhouse.com/docs/en/sql-reference/statements/select#except>
    pub opt_except: Option<ExceptSelectItem>,
    /// `[REPLACE]`
930→    ///  BigQuery syntax: <https://cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax#select_replace>
    ///  Clickhouse syntax: <https://clickhouse.com/docs/en/sql-reference/statements/select#replace>
    ///  Snowflake syntax: <https://docs.snowflake.com/en/sql-reference/sql/select#parameters>
    pub opt_replace: Option<ReplaceSelectItem>,
    /// `[RENAME ...]`.
    pub opt_rename: Option<RenameSelectItem>,
}

impl Default for WildcardAdditionalOptions {
    fn default() -> Self {
940→        Self {
            wildcard_token: TokenWithSpan::wrap(Token::Mul).into(),
            opt_ilike: None,
            opt_exclude: None,
            opt_except: None,
            opt_replace: None,
            opt_rename: None,
        }
    }
}
950→
impl fmt::Display for WildcardAdditionalOptions {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if let Some(ilike) = &self.opt_ilike {
            write!(f, " {ilike}")?;
        }
        if let Some(exclude) = &self.opt_exclude {
            write!(f, " {exclude}")?;
        }
        if let Some(except) = &self.opt_except {
960→            write!(f, " {except}")?;
        }
        if let Some(replace) = &self.opt_replace {
            write!(f, " {replace}")?;
        }
        if let Some(rename) = &self.opt_rename {
            write!(f, " {rename}")?;
        }
        Ok(())
    }
970→}

/// Snowflake `ILIKE` information.
///
/// # Syntax
/// ```plaintext
/// ILIKE <value>
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
980→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct IlikeSelectItem {
    /// The pattern expression used with `ILIKE`.
    pub pattern: String,
}

impl fmt::Display for IlikeSelectItem {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
990→            "ILIKE '{}'",
            value::escape_single_quote_string(&self.pattern)
        )?;
        Ok(())
    }
}
/// Snowflake `EXCLUDE` information.
///
/// # Syntax
/// ```plaintext
1000→/// <col_name>
/// | (<col_name>, <col_name>, ...)
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ExcludeSelectItem {
    /// Single column name without parenthesis.
    ///
    /// # Syntax
1010→    /// ```plaintext
    /// <col_name>
    /// ```
    Single(Ident),
    /// Multiple column names inside parenthesis.
    /// # Syntax
    /// ```plaintext
    /// (<col_name>, <col_name>, ...)
    /// ```
    Multiple(Vec<Ident>),
1020→}

impl fmt::Display for ExcludeSelectItem {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "EXCLUDE")?;
        match self {
            Self::Single(column) => {
                write!(f, " {column}")?;
            }
            Self::Multiple(columns) => {
1030→                write!(f, " ({})", display_comma_separated(columns))?;
            }
        }
        Ok(())
    }
}

/// Snowflake `RENAME` information.
///
/// # Syntax
1040→/// ```plaintext
/// <col_name> AS <col_alias>
/// | (<col_name> AS <col_alias>, <col_name> AS <col_alias>, ...)
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum RenameSelectItem {
    /// Single column name with alias without parenthesis.
    ///
1050→    /// # Syntax
    /// ```plaintext
    /// <col_name> AS <col_alias>
    /// ```
    Single(IdentWithAlias),
    /// Multiple column names with aliases inside parenthesis.
    /// # Syntax
    /// ```plaintext
    /// (<col_name> AS <col_alias>, <col_name> AS <col_alias>, ...)
    /// ```
1060→    Multiple(Vec<IdentWithAlias>),
}

impl fmt::Display for RenameSelectItem {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "RENAME")?;
        match self {
            Self::Single(column) => {
                write!(f, " {column}")?;
            }
1070→            Self::Multiple(columns) => {
                write!(f, " ({})", display_comma_separated(columns))?;
            }
        }
        Ok(())
    }
}

/// Bigquery `EXCEPT` information, with at least one column.
///

### Turn 78 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 23 matching lines
/workspace/repo/src/parser/mod.rs
12111:    pub fn maybe_parse_table_alias(&mut self) -> Result<Option<TableAlias>, ParserError> {
12118:                let columns = self.parse_table_alias_column_defs()?;
12189:    /// and `maybe_parse_table_alias`.
12825:    fn parse_table_alias_column_defs(&mut self) -> Result<Vec<TableAliasColumnDef>, ParserError> {
13775:            let columns = self.parse_table_alias_column_defs()?;
15141:                let alias = self.maybe_parse_table_alias()?;
15154:            let alias = self.maybe_parse_table_alias()?;
15205:                let alias = self.maybe_parse_table_alias()?;
15218:                let alias = self.maybe_parse_table_alias()?;
15232:                if let Some(outer_alias) = self.maybe_parse_table_alias()? {
15287:            let alias = self.maybe_parse_table_alias()?;
15313:            let alias = match self.maybe_parse_table_alias() {
15350:            let alias = self.maybe_parse_table_alias()?;
15402:            let alias = self.maybe_parse_table_alias()?;
15598:        let alias = self.maybe_parse_table_alias()?;
15623:        let alias = self.maybe_parse_table_alias()?;
15755:        let alias = self.maybe_parse_table_alias()?;
15857:        let alias = self.maybe_parse_table_alias()?;
16110:        let alias = self.maybe_parse_table_alias()?;
16218:        let alias = self.maybe_parse_table_alias()?;
16252:        let alias = self.maybe_parse_table_alias()?;
17004:            let table_alias =
17133:                table_alias,
</workspace_result>

### Turn 79 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 16940
- limit: 220
[tool_request: grep]
- pattern: fn fmt
- path: /workspace/repo/src/ast/query.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 1780
- limit: 80

### Turn 80 (Function)
[tool_response]
1780→        if let Some(unit) = &self.unit {
            write!(f, " {unit}")?;
        }
        if self.parenthesized {
            write!(f, ")")?;
        }
        Ok(())
    }
}

1790→/// The table sample method names
#[derive(Debug, Clone, Copy, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Sampling method used by `TABLESAMPLE`.
pub enum TableSampleMethod {
    /// `ROW` sampling method.
    Row,
    /// `BERNOULLI` sampling method.
    Bernoulli,
1800→    /// `SYSTEM` sampling method.
    System,
    /// `BLOCK` sampling method.
    Block,
}

impl fmt::Display for TableSampleMethod {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TableSampleMethod::Bernoulli => write!(f, "BERNOULLI"),
1810→            TableSampleMethod::Row => write!(f, "ROW"),
            TableSampleMethod::System => write!(f, "SYSTEM"),
            TableSampleMethod::Block => write!(f, "BLOCK"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
1820→/// `SEED` or `REPEATABLE` clause used with sampling.
pub struct TableSampleSeed {
    /// Seed modifier (e.g. `REPEATABLE` or `SEED`).
    pub modifier: TableSampleSeedModifier,
    /// The seed value expression.
    pub value: Value,
}

impl fmt::Display for TableSampleSeed {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1830→        write!(f, "{} ({})", self.modifier, self.value)?;
        Ok(())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Modifier specifying how the sample seed is applied.
pub enum TableSampleSeedModifier {
1840→    /// `REPEATABLE` modifier.
    Repeatable,
    /// `SEED` modifier.
    Seed,
}

impl fmt::Display for TableSampleSeedModifier {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TableSampleSeedModifier::Repeatable => write!(f, "REPEATABLE"),
1850→            TableSampleSeedModifier::Seed => write!(f, "SEED"),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Unit used with a `TABLESAMPLE` quantity (rows or percent).
pub enum TableSampleUnit {

### Turn 81 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 92 matching lines
/workspace/repo/src/ast/query.rs
72:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
132:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
194:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
252:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
284:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
309:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
390:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
511:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
675:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
723:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
743:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
762:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
784:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
818:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
882:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
909:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
952:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
987:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1023:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1064:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1095:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1127:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1151:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1161:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1194:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1240:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1276:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1298:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1325:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1358:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1379:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1401:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1426:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
1752:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1775:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1807:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1829:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1847:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1867:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1889:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1898:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1939:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1969:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1988:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2020:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2045:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2069:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2088:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2121:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2158:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
2173:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2507:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2542:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2573:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2599:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2609:                fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2823:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2869:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2896:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2936:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2957:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2998:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3036:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3055:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3268:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3376:    fn fmt_optional_alias(f: &mut fmt::Formatter<'_>, alias: &Option<Ident>) -> fmt::Result {
3384:    fn fmt_set_operation(
3418:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3443:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3467:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3488:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3516:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3554:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3586:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3619:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3650:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3683:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3719:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3741:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3786:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3851:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3885:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3926:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
3954:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
3990:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4025:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4058:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4092:    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
4158:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
4201:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
4224:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
4246:    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
</workspace_result>

### Turn 82 (Function)
[tool_response]
16940→        let mut insert = self.parse_insert(replace_token)?;
        if let Statement::Insert(Insert { replace_into, .. }) = &mut insert {
            *replace_into = true;
        }

        Ok(insert)
    }

    /// Parse an INSERT statement, returning a `Box`ed SetExpr
    ///
16950→    /// This is used to reduce the size of the stack frames in debug builds
    fn parse_insert_setexpr_boxed(
        &mut self,
        insert_token: TokenWithSpan,
    ) -> Result<Box<SetExpr>, ParserError> {
        Ok(Box::new(SetExpr::Insert(self.parse_insert(insert_token)?)))
    }

    /// Parse an INSERT statement
    pub fn parse_insert(&mut self, insert_token: TokenWithSpan) -> Result<Statement, ParserError> {
16960→        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
        let or = self.parse_conflict_clause();
        let priority = if !dialect_of!(self is MySqlDialect | GenericDialect) {
            None
        } else if self.parse_keyword(Keyword::LOW_PRIORITY) {
            Some(MysqlInsertPriority::LowPriority)
        } else if self.parse_keyword(Keyword::DELAYED) {
            Some(MysqlInsertPriority::Delayed)
        } else if self.parse_keyword(Keyword::HIGH_PRIORITY) {
            Some(MysqlInsertPriority::HighPriority)
16970→        } else {
            None
        };

        let ignore = dialect_of!(self is MySqlDialect | GenericDialect)
            && self.parse_keyword(Keyword::IGNORE);

        let replace_into = false;

        let overwrite = self.parse_keyword(Keyword::OVERWRITE);
16980→        let into = self.parse_keyword(Keyword::INTO);

        let local = self.parse_keyword(Keyword::LOCAL);

        if self.parse_keyword(Keyword::DIRECTORY) {
            let path = self.parse_literal_string()?;
            let file_format = if self.parse_keywords(&[Keyword::STORED, Keyword::AS]) {
                Some(self.parse_file_format()?)
            } else {
                None
16990→            };
            let source = self.parse_query()?;
            Ok(Statement::Directory {
                local,
                path,
                overwrite,
                file_format,
                source,
            })
        } else {
17000→            // Hive lets you put table here regardless
            let table = self.parse_keyword(Keyword::TABLE);
            let table_object = self.parse_table_object()?;

            let table_alias =
                if dialect_of!(self is PostgreSqlDialect) && self.parse_keyword(Keyword::AS) {
                    Some(self.parse_identifier()?)
                } else {
                    None
                };
17010→
            let is_mysql = dialect_of!(self is MySqlDialect);

            let (columns, partitioned, after_columns, source, assignments) = if self
                .parse_keywords(&[Keyword::DEFAULT, Keyword::VALUES])
            {
                (vec![], None, vec![], None, vec![])
            } else {
                let (columns, partitioned, after_columns) = if !self.peek_subquery_start() {
                    let columns = self.parse_parenthesized_column_list(Optional, is_mysql)?;
17020→
                    let partitioned = self.parse_insert_partition()?;
                    // Hive allows you to specify columns after partitions as well if you want.
                    let after_columns = if dialect_of!(self is HiveDialect) {
                        self.parse_parenthesized_column_list(Optional, false)?
                    } else {
                        vec![]
                    };
                    (columns, partitioned, after_columns)
                } else {
17030→                    Default::default()
                };

                let (source, assignments) = if self.peek_keyword(Keyword::FORMAT)
                    || self.peek_keyword(Keyword::SETTINGS)
                {
                    (None, vec![])
                } else if self.dialect.supports_insert_set() && self.parse_keyword(Keyword::SET) {
                    (None, self.parse_comma_separated(Parser::parse_assignment)?)
                } else {
17040→                    (Some(self.parse_query()?), vec![])
                };

                (columns, partitioned, after_columns, source, assignments)
            };

            let (format_clause, settings) = if self.dialect.supports_insert_format() {
                // Settings always comes before `FORMAT` for ClickHouse:
                // <https://clickhouse.com/docs/en/sql-reference/statements/insert-into>
                let settings = self.parse_settings()?;
17050→
                let format = if self.parse_keyword(Keyword::FORMAT) {
                    Some(self.parse_input_format_clause()?)
                } else {
                    None
                };

                (format, settings)
            } else {
                Default::default()
17060→            };

            let insert_alias = if dialect_of!(self is MySqlDialect | GenericDialect)
                && self.parse_keyword(Keyword::AS)
            {
                let row_alias = self.parse_object_name(false)?;
                let col_aliases = Some(self.parse_parenthesized_column_list(Optional, false)?);
                Some(InsertAliases {
                    row_alias,
                    col_aliases,
17070→                })
            } else {
                None
            };

            let on = if self.parse_keyword(Keyword::ON) {
                if self.parse_keyword(Keyword::CONFLICT) {
                    let conflict_target =
                        if self.parse_keywords(&[Keyword::ON, Keyword::CONSTRAINT]) {
                            Some(ConflictTarget::OnConstraint(self.parse_object_name(false)?))
17080→                        } else if self.peek_token() == Token::LParen {
                            Some(ConflictTarget::Columns(
                                self.parse_parenthesized_column_list(IsOptional::Mandatory, false)?,
                            ))
                        } else {
                            None
                        };

                    self.expect_keyword_is(Keyword::DO)?;
                    let action = if self.parse_keyword(Keyword::NOTHING) {
17090→                        OnConflictAction::DoNothing
                    } else {
                        self.expect_keyword_is(Keyword::UPDATE)?;
                        self.expect_keyword_is(Keyword::SET)?;
                        let assignments = self.parse_comma_separated(Parser::parse_assignment)?;
                        let selection = if self.parse_keyword(Keyword::WHERE) {
                            Some(self.parse_expr()?)
                        } else {
                            None
                        };
17100→                        OnConflictAction::DoUpdate(DoUpdate {
                            assignments,
                            selection,
                        })
                    };

                    Some(OnInsert::OnConflict(OnConflict {
                        conflict_target,
                        action,
                    }))
17110→                } else {
                    self.expect_keyword_is(Keyword::DUPLICATE)?;
                    self.expect_keyword_is(Keyword::KEY)?;
                    self.expect_keyword_is(Keyword::UPDATE)?;
                    let l = self.parse_comma_separated(Parser::parse_assignment)?;

                    Some(OnInsert::DuplicateKeyUpdate(l))
                }
            } else {
                None
17120→            };

            let returning = if self.parse_keyword(Keyword::RETURNING) {
                Some(self.parse_comma_separated(Parser::parse_select_item)?)
            } else {
                None
            };

            Ok(Insert {
                insert_token: insert_token.into(),
17130→                optimizer_hint,
                or,
                table: table_object,
                table_alias,
                ignore,
                into,
                overwrite,
                partitioned,
                columns,
                after_columns,
17140→                source,
                assignments,
                has_table_keyword: table,
                on,
                returning,
                replace_into,
                priority,
                insert_alias,
                settings,
                format_clause,
17150→            }
            .into())
        }
    }

    /// Parses input format clause used for ClickHouse.
    ///
    /// <https://clickhouse.com/docs/en/interfaces/formats>
    pub fn parse_input_format_clause(&mut self) -> Result<InputFormatClause, ParserError> {
        let ident = self.parse_identifier()?;

### Turn 83 (Assistant)
[tool_request: grep]
- pattern: ^\s+(AlterFunction|AlterType|AlterCollation|CreateExtension|CreateCollation|DropExtension|ShowDatabases|ShowSchemas|LockTables|Lock\(|RaisError|Print\(|Throw)
- path: /workspace/repo/src/ast/mod.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 11490
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 620
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 740
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 2380
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 6280
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 7460
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 8060
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 9170
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 10340
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 10560
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 11110
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 11420
- limit: 130

### Turn 84 (Function)
[tool_response]
8060→
impl fmt::Display for HavingBound {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "HAVING {} {}", self.0, self.1)
    }
}

#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
8070→/// Which bound is used in a HAVING clause for ANY_VALUE on BigQuery.
pub enum HavingBoundKind {
    /// The minimum bound.
    Min,
    /// The maximum bound.
    Max,
}

impl fmt::Display for HavingBoundKind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
8080→        match self {
            HavingBoundKind::Min => write!(f, "MIN"),
            HavingBoundKind::Max => write!(f, "MAX"),
        }
    }
}

#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
8090→/// Types of database objects referenced by DDL statements.
pub enum ObjectType {
    /// A table.
    Table,
    /// A view.
    View,
    /// A materialized view.
    MaterializedView,
    /// An index.
    Index,
8100→    /// A schema.
    Schema,
    /// A database.
    Database,
    /// A role.
    Role,
    /// A sequence.
    Sequence,
    /// A stage.
    Stage,

### Turn 85 (Function)
[tool_response]
740→///
/// See <https://docs.snowflake.com/en/sql-reference/functions/extract>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ExtractSyntax {
    /// `EXTRACT( <date_or_time_part> FROM <date_or_time_expr> )`
    From,
    /// `EXTRACT( <date_or_time_part> , <date_or_timestamp_expr> )`
    Comma,
750→}

/// The syntax used in a CEIL or FLOOR expression.
///
/// The `CEIL/FLOOR(<datetime value expression> TO <time unit>)` is an Amazon Kinesis Data Analytics extension.
/// See <https://docs.aws.amazon.com/kinesisanalytics/latest/sqlref/sql-reference-ceil.html> for
/// details.
///
/// Other dialects either support `CEIL/FLOOR( <expr> [, <scale>])` format or just
/// `CEIL/FLOOR(<expr>)`.
760→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CeilFloorKind {
    /// `CEIL( <expr> TO <DateTimeField>)`
    DateTimeField(DateTimeField),
    /// `CEIL( <expr> [, <scale>])`
    Scale(Value),
}

770→/// A WHEN clause in a CASE expression containing both
/// the condition and its corresponding result
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CaseWhen {
    /// The `WHEN` condition expression.
    pub condition: Expr,
    /// The expression returned when `condition` matches.
    pub result: Expr,
780→}

impl fmt::Display for CaseWhen {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str("WHEN ")?;
        self.condition.fmt(f)?;
        f.write_str(" THEN")?;
        SpaceOrNewline.fmt(f)?;
        Indent(&self.result).fmt(f)?;
        Ok(())

### Turn 86 (Function)
[tool_response]
620→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CastFormat {
    /// A simple cast format specified by a `Value`.
    Value(Value),
    /// A cast format with an explicit time zone: `(format, timezone)`.
    ValueAtTimeZone(Value, Value),
}

/// An element of a JSON path.
630→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum JsonPathElem {
    /// Accesses an object field using dot notation, e.g. `obj:foo.bar.baz`.
    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#dot-notation>.
    Dot {
        /// The object key text (without quotes).
        key: String,
640→        /// `true` when the key was quoted in the source.
        quoted: bool,
    },
    /// Accesses an object field or array element using bracket notation,
    /// e.g. `obj['foo']`.
    ///
    /// See <https://docs.snowflake.com/en/user-guide/querying-semistructured#bracket-notation>.
    Bracket {
        /// The expression used as the bracket key (string or numeric expression).
        key: Expr,
650→    },
}

/// A JSON path.
///
/// See <https://docs.snowflake.com/en/user-guide/querying-semistructured>.
/// See <https://docs.databricks.com/en/sql/language-manual/sql-ref-json-path-expression.html>.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
660→pub struct JsonPath {
    /// Sequence of path elements that form the JSON path.
    pub path: Vec<JsonPathElem>,
}

impl fmt::Display for JsonPath {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for (i, elem) in self.path.iter().enumerate() {
            match elem {
                JsonPathElem::Dot { key, quoted } => {

### Turn 87 (Function)
[tool_response]
11490→
    /// Resets a specific session parameter to its default value.
    ConfigurationParameter(ObjectName),
}

/// Resets a session parameter to its default value.
/// ```sql
/// RESET { ALL | <configuration_parameter> }
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
11500→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ResetStatement {
    /// The reset action to perform (either `ALL` or a specific configuration parameter).
    pub reset: Reset,
}

/// Query optimizer hints are optionally supported comments after the
/// `SELECT`, `INSERT`, `UPDATE`, `REPLACE`, `MERGE`, and `DELETE` keywords in
/// the corresponding statements.
11510→///
/// See [Select::optimizer_hint]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct OptimizerHint {
    /// the raw test of the optimizer hint without its markers
    pub text: String,
    /// the style of the comment which `text` was extracted from,
    /// e.g. `/*+...*/` or `--+...`
11520→    ///
    /// Not all dialects support all styles, though.
    pub style: OptimizerHintStyle,
}

/// The commentary style of an [optimizer hint](OptimizerHint)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum OptimizerHintStyle {
11530→    /// A hint corresponding to a single line comment,
    /// e.g. `--+ LEADING(v.e v.d t)`
    SingleLine {
        /// the comment prefix, e.g. `--`
        prefix: String,
    },
    /// A hint corresponding to a multi line comment,
    /// e.g. `/*+ LEADING(v.e v.d t) */`
    MultiLine,
}
11540→
impl fmt::Display for OptimizerHint {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match &self.style {
            OptimizerHintStyle::SingleLine { prefix } => {
                f.write_str(prefix)?;
                f.write_str("+")?;
                f.write_str(&self.text)
            }
            OptimizerHintStyle::MultiLine => {
11550→                f.write_str("/*+")?;
                f.write_str(&self.text)?;
                f.write_str("*/")
            }
        }
    }
}

impl fmt::Display for ResetStatement {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
11560→        match &self.reset {
            Reset::ALL => write!(f, "RESET ALL"),
            Reset::ConfigurationParameter(param) => write!(f, "RESET {}", param),
        }
    }
}

impl From<Set> for Statement {
    fn from(s: Set) -> Self {
        Self::Set(s)

### Turn 88 (Function)
[tool_response]
2380→#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Object kinds supported by `SHOW CREATE` statements.
pub enum ShowCreateObject {
    /// An event object for `SHOW CREATE EVENT`.
    Event,
    /// A function object for `SHOW CREATE FUNCTION`.
    Function,
    /// A procedure object for `SHOW CREATE PROCEDURE`.
2390→    Procedure,
    /// A table object for `SHOW CREATE TABLE`.
    Table,
    /// A trigger object for `SHOW CREATE TRIGGER`.
    Trigger,
    /// A view object for `SHOW CREATE VIEW`.
    View,
}

impl fmt::Display for ShowCreateObject {
2400→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ShowCreateObject::Event => f.write_str("EVENT"),
            ShowCreateObject::Function => f.write_str("FUNCTION"),
            ShowCreateObject::Procedure => f.write_str("PROCEDURE"),
            ShowCreateObject::Table => f.write_str("TABLE"),
            ShowCreateObject::Trigger => f.write_str("TRIGGER"),
            ShowCreateObject::View => f.write_str("VIEW"),
        }
    }
2410→}

#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Objects that can be targeted by a `COMMENT` statement.
pub enum CommentObject {
    /// A table column.
    Column,
    /// A table.
2420→    Table,
    /// An extension.
    Extension,
    /// A schema.
    Schema,
    /// A database.
    Database,
    /// A user.
    User,
    /// A role.
2430→    Role,
}

impl fmt::Display for CommentObject {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            CommentObject::Column => f.write_str("COLUMN"),
            CommentObject::Table => f.write_str("TABLE"),
            CommentObject::Extension => f.write_str("EXTENSION"),
            CommentObject::Schema => f.write_str("SCHEMA"),
2440→            CommentObject::Database => f.write_str("DATABASE"),
            CommentObject::User => f.write_str("USER"),
            CommentObject::Role => f.write_str("ROLE"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
2450→/// Password specification variants used in user-related statements.
pub enum Password {
    /// A concrete password expression.
    Password(Expr),
    /// Represents a `NULL` password.
    NullPassword,
}

/// A `CASE` statement.
///

### Turn 89 (Function)
[tool_response]
6280→/// Cascade/restrict option for Postgres TRUNCATE table, MySQL GRANT/REVOKE, etc.
/// [ CASCADE | RESTRICT ]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CascadeOption {
    /// Apply cascading action (e.g., CASCADE).
    Cascade,
    /// Restrict the action (e.g., RESTRICT).
    Restrict,
6290→}

impl Display for CascadeOption {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            CascadeOption::Cascade => write!(f, "CASCADE"),
            CascadeOption::Restrict => write!(f, "RESTRICT"),
        }
    }
}
6300→
/// Transaction started with [ TRANSACTION | WORK ]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum BeginTransactionKind {
    /// Standard `TRANSACTION` keyword.
    Transaction,
    /// Alternate `WORK` keyword.
    Work,
6310→}

impl Display for BeginTransactionKind {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            BeginTransactionKind::Transaction => write!(f, "TRANSACTION"),
            BeginTransactionKind::Work => write!(f, "WORK"),
        }
    }
}
6320→
/// Can use to describe options in  create sequence or table column type identity
/// [ MINVALUE minvalue | NO MINVALUE ] [ MAXVALUE maxvalue | NO MAXVALUE ]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum MinMaxValue {
    /// Clause is not specified.
    Empty,
    /// NO MINVALUE / NO MAXVALUE.

### Turn 90 (Function)
[tool_response]
10560→}

/// rename object definition
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct RenameTable {
    /// The current name of the object to rename.
    pub old_name: ObjectName,
    /// The new name for the object.
10570→    pub new_name: ObjectName,
}

impl fmt::Display for RenameTable {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{} TO {}", self.old_name, self.new_name)?;
        Ok(())
    }
}

10580→/// Represents the referenced table in an `INSERT INTO` statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum TableObject {
    /// Table specified by name.
    /// Example:
    /// ```sql
    /// INSERT INTO my_table
    /// ```
10590→    TableName(#[cfg_attr(feature = "visitor", visit(with = "visit_relation"))] ObjectName),

    /// Table specified as a function.
    /// Example:
    /// ```sql
    /// INSERT INTO TABLE FUNCTION remote('localhost', default.simple_table)
    /// ```
    /// [Clickhouse](https://clickhouse.com/docs/en/sql-reference/table-functions)
    TableFunction(Function),
}
10600→
impl fmt::Display for TableObject {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::TableName(table_name) => write!(f, "{table_name}"),
            Self::TableFunction(func) => write!(f, "FUNCTION {func}"),
        }
    }
}

10610→/// Represents a SET SESSION AUTHORIZATION statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct SetSessionAuthorizationParam {
    /// The scope for the `SET SESSION AUTHORIZATION` (e.g., GLOBAL/SESSION).
    pub scope: ContextModifier,
    /// The specific authorization parameter kind.
    pub kind: SetSessionAuthorizationParamKind,
}
10620→
impl fmt::Display for SetSessionAuthorizationParam {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.kind)
    }
}

/// Represents the parameter kind for SET SESSION AUTHORIZATION
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
10630→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum SetSessionAuthorizationParamKind {
    /// Default authorization
    Default,

    /// User name
    User(Ident),
}

impl fmt::Display for SetSessionAuthorizationParamKind {

### Turn 91 (Function)
[tool_response]
9170→                    f,
                    "STATUPDATE{}",
                    match enabled {
                        Some(true) => " TRUE",
                        Some(false) => " FALSE",
                        _ => "",
                    }
                )
            }
            TimeFormat(fmt) => {
9180→                write!(f, "TIMEFORMAT")?;
                if let Some(fmt) = fmt {
                    write!(f, " '{}'", value::escape_single_quote_string(fmt))?;
                }
                Ok(())
            }
            TruncateColumns => write!(f, "TRUNCATECOLUMNS"),
            Zstd => write!(f, "ZSTD"),
        }
    }
9190→}

/// ```sql
/// SIZE \[ MB | GB \]
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct FileSize {
    /// Numeric size value.
9200→    pub size: Value,
    /// Optional unit for the size (MB or GB).
    pub unit: Option<FileSizeUnit>,
}

impl fmt::Display for FileSize {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.size)?;
        if let Some(unit) = &self.unit {
            write!(f, " {unit}")?;
9210→        }
        Ok(())
    }
}

/// Units for `FileSize` (MB or GB).
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FileSizeUnit {

### Turn 92 (Function)
[tool_response]
11420→}

impl fmt::Display for InitializeKind {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            InitializeKind::OnCreate => write!(f, "ON_CREATE"),
            InitializeKind::OnSchedule => write!(f, "ON_SCHEDULE"),
        }
    }
}
11430→
/// Re-sorts rows and reclaims space in either a specified table or all tables in the current database
///
/// '''sql
/// VACUUM [ FULL | SORT ONLY | DELETE ONLY | REINDEX | RECLUSTER ] [ \[ table_name \] [ TO threshold PERCENT ] \[ BOOST \] ]
/// '''
/// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_VACUUM_command.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
11440→pub struct VacuumStatement {
    /// Whether `FULL` was specified.
    pub full: bool,
    /// Whether `SORT ONLY` was specified.
    pub sort_only: bool,
    /// Whether `DELETE ONLY` was specified.
    pub delete_only: bool,
    /// Whether `REINDEX` was specified.
    pub reindex: bool,
    /// Whether `RECLUSTER` was specified.
11450→    pub recluster: bool,
    /// Optional table to run `VACUUM` on.
    pub table_name: Option<ObjectName>,
    /// Optional threshold value (percent) for `TO threshold PERCENT`.
    pub threshold: Option<Value>,
    /// Whether `BOOST` was specified.
    pub boost: bool,
}

impl fmt::Display for VacuumStatement {
11460→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
            "VACUUM{}{}{}{}{}",
            if self.full { " FULL" } else { "" },
            if self.sort_only { " SORT ONLY" } else { "" },
            if self.delete_only { " DELETE ONLY" } else { "" },
            if self.reindex { " REINDEX" } else { "" },
            if self.recluster { " RECLUSTER" } else { "" },
        )?;
11470→        if let Some(table_name) = &self.table_name {
            write!(f, " {table_name}")?;
        }
        if let Some(threshold) = &self.threshold {
            write!(f, " TO {threshold} PERCENT")?;
        }
        if self.boost {
            write!(f, " BOOST")?;
        }
        Ok(())
11480→    }
}

/// Variants of the RESET statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum Reset {
    /// Resets all session parameters to their default values.
    ALL,
11490→
    /// Resets a specific session parameter to its default value.
    ConfigurationParameter(ObjectName),
}

/// Resets a session parameter to its default value.
/// ```sql
/// RESET { ALL | <configuration_parameter> }
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
11500→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ResetStatement {
    /// The reset action to perform (either `ALL` or a specific configuration parameter).
    pub reset: Reset,
}

/// Query optimizer hints are optionally supported comments after the
/// `SELECT`, `INSERT`, `UPDATE`, `REPLACE`, `MERGE`, and `DELETE` keywords in
/// the corresponding statements.
11510→///
/// See [Select::optimizer_hint]
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct OptimizerHint {
    /// the raw test of the optimizer hint without its markers
    pub text: String,
    /// the style of the comment which `text` was extracted from,
    /// e.g. `/*+...*/` or `--+...`
11520→    ///
    /// Not all dialects support all styles, though.
    pub style: OptimizerHintStyle,
}

/// The commentary style of an [optimizer hint](OptimizerHint)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum OptimizerHintStyle {
11530→    /// A hint corresponding to a single line comment,
    /// e.g. `--+ LEADING(v.e v.d t)`
    SingleLine {
        /// the comment prefix, e.g. `--`
        prefix: String,
    },
    /// A hint corresponding to a multi line comment,
    /// e.g. `/*+ LEADING(v.e v.d t) */`
    MultiLine,
}
11540→
impl fmt::Display for OptimizerHint {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match &self.style {
            OptimizerHintStyle::SingleLine { prefix } => {
                f.write_str(prefix)?;
                f.write_str("+")?;
                f.write_str(&self.text)
            }
            OptimizerHintStyle::MultiLine => {

### Turn 93 (Function)
[tool_response]
7460→/// e.g. `foo` in `foo = 5` (ColumnName assignment) or
/// `(a, b)` in `(a, b) = (1, 2)` (Tuple assignment).
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AssignmentTarget {
    /// A single column
    ColumnName(ObjectName),
    /// A tuple of columns
    Tuple(Vec<ObjectName>),
7470→}

impl fmt::Display for AssignmentTarget {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AssignmentTarget::ColumnName(column) => write!(f, "{column}"),
            AssignmentTarget::Tuple(columns) => write!(f, "({})", display_comma_separated(columns)),
        }
    }
}
7480→
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Expression forms allowed as a function argument.
pub enum FunctionArgExpr {
    /// A normal expression argument.
    Expr(Expr),
    /// Qualified wildcard, e.g. `alias.*` or `schema.table.*`.
    QualifiedWildcard(ObjectName),
7490→    /// An unqualified `*` wildcard.
    Wildcard,
}

impl From<Expr> for FunctionArgExpr {
    fn from(wildcard_expr: Expr) -> Self {
        match wildcard_expr {
            Expr::QualifiedWildcard(prefix, _) => Self::QualifiedWildcard(prefix),
            Expr::Wildcard(_) => Self::Wildcard,
            expr => Self::Expr(expr),
7500→        }
    }
}

impl fmt::Display for FunctionArgExpr {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            FunctionArgExpr::Expr(expr) => write!(f, "{expr}"),
            FunctionArgExpr::QualifiedWildcard(prefix) => write!(f, "{prefix}.*"),
            FunctionArgExpr::Wildcard => f.write_str("*"),

### Turn 94 (Function)
[tool_response]
10340→    pub name: Ident,
    /// Optional argument for the option (number, string, keyword, etc.).
    pub arg: Option<Expr>,
}

impl Display for UtilityOption {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if let Some(ref arg) = self.arg {
            write!(f, "{} {}", self.name, arg)
        } else {
10350→            write!(f, "{}", self.name)
        }
    }
}

/// Represents the different options available for `SHOW`
/// statements to filter the results. Example from Snowflake:
/// <https://docs.snowflake.com/en/sql-reference/sql/show-tables>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
10360→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ShowStatementOptions {
    /// Optional scope to show in (for example: TABLE, SCHEMA).
    pub show_in: Option<ShowStatementIn>,
    /// Optional `STARTS WITH` filter value.
    pub starts_with: Option<Value>,
    /// Optional `LIMIT` expression.
    pub limit: Option<Expr>,
    /// Optional `FROM` value used with `LIMIT`.
    pub limit_from: Option<Value>,
10370→    /// Optional filter position (infix or suffix) for `LIKE`/`FILTER`.
    pub filter_position: Option<ShowStatementFilterPosition>,
}

impl Display for ShowStatementOptions {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let (like_in_infix, like_in_suffix) = match &self.filter_position {
            Some(ShowStatementFilterPosition::Infix(filter)) => {
                (format!(" {filter}"), "".to_string())
            }
10380→            Some(ShowStatementFilterPosition::Suffix(filter)) => {
                ("".to_string(), format!(" {filter}"))
            }
            None => ("".to_string(), "".to_string()),
        };
        write!(
            f,
            "{like_in_infix}{show_in}{starts_with}{limit}{from}{like_in_suffix}",
            show_in = match &self.show_in {
                Some(i) => format!(" {i}"),
10390→                None => String::new(),
            },
            starts_with = match &self.starts_with {
                Some(s) => format!(" STARTS WITH {s}"),
                None => String::new(),
            },
            limit = match &self.limit {
                Some(l) => format!(" LIMIT {l}"),
                None => String::new(),
            },
10400→            from = match &self.limit_from {
                Some(f) => format!(" FROM {f}"),
                None => String::new(),
            }
        )?;
        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
10410→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Where a `SHOW` filter appears relative to the main clause.
pub enum ShowStatementFilterPosition {
    /// Put the filter in an infix position (e.g. `SHOW COLUMNS LIKE '%name%' IN TABLE tbl`).
    Infix(ShowStatementFilter), // For example: SHOW COLUMNS LIKE '%name%' IN TABLE tbl
    /// Put the filter in a suffix position (e.g. `SHOW COLUMNS IN tbl LIKE '%name%'`).
    Suffix(ShowStatementFilter), // For example: SHOW COLUMNS IN tbl LIKE '%name%'
}


### Turn 95 (Function)
[tool_response]
11110→}

/// ```sql
/// ALTER USER [ IF EXISTS ] [ <name> ] REMOVE DELEGATED { AUTHORIZATION OF ROLE <role_name> | AUTHORIZATIONS } FROM SECURITY INTEGRATION <integration_name>
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterUserRemoveRoleDelegation {
    /// Optional role name to remove delegation for.
11120→    pub role: Option<Ident>,
    /// Security integration from which to remove delegation.
    pub integration: Ident,
}

/// ```sql
/// ADD MFA METHOD OTP [ COUNT = number ]
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
11130→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterUserAddMfaMethodOtp {
    /// Optional OTP count parameter.
    pub count: Option<Value>,
}

/// ```sql
/// ALTER USER [ IF EXISTS ] [ <name> ] MODIFY MFA METHOD <mfa_method> SET COMMENT = '<string>'
/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
11140→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterUserModifyMfaMethod {
    /// The MFA method being modified.
    pub method: MfaMethodKind,
    /// The new comment for the MFA method.
    pub comment: String,
}

/// Types of MFA methods

### Turn 96 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 12 matching lines
/workspace/repo/src/ast/mod.rs
68:    AlterTypeOperation, AlterTypeRename, AlterTypeRenameValue, ClusteredBy, ColumnDef,
3663:    AlterType(AlterType),
3859:    CreateExtension(CreateExtension),
3865:    DropExtension(DropExtension),
3998:    ShowDatabases {
4009:    ShowSchemas {
4547:    LockTables {
4671:    RaisError {
4688:    Print(PrintStatement),
4790:            RaisErrorOption::Log => write!(f, "LOG"),
4791:            RaisErrorOption::NoWait => write!(f, "NOWAIT"),
4792:            RaisErrorOption::SetError => write!(f, "SETERROR"),
</workspace_result>

### Turn 97 (Assistant)
[tool_request: grep]
- pattern: Statement::(AlterType|CreateExtension|DropExtension|ShowDatabases|ShowSchemas|LockTables|RaisError|Print)
- path: /workspace/repo/src/ast/mod.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 3620
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 3830
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 3960
- limit: 70
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 4500
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 4640
- limit: 70
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 6460
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 8105
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 665
- limit: 70

### Turn 98 (Function)
[tool_response]
8105→    Role,
    /// A sequence.
    Sequence,
    /// A stage.
    Stage,
8110→    /// A type definition.
    Type,
    /// A user.
    User,
    /// A stream.
    Stream,
}

impl fmt::Display for ObjectType {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
8120→        f.write_str(match self {
            ObjectType::Table => "TABLE",
            ObjectType::View => "VIEW",
            ObjectType::MaterializedView => "MATERIALIZED VIEW",
            ObjectType::Index => "INDEX",
            ObjectType::Schema => "SCHEMA",
            ObjectType::Database => "DATABASE",
            ObjectType::Role => "ROLE",
            ObjectType::Sequence => "SEQUENCE",
            ObjectType::Stage => "STAGE",
8130→            ObjectType::Type => "TYPE",
            ObjectType::User => "USER",
            ObjectType::Stream => "STREAM",
        })
    }
}

#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
8140→/// Types supported by `KILL` statements.
pub enum KillType {
    /// Kill a connection.
    Connection,
    /// Kill a running query.

### Turn 99 (Function)
[tool_response]
6460→    },
    /// Specific privileges (e.g. `SELECT`, `INSERT`)
    Actions(Vec<Action>),
}

impl fmt::Display for Privileges {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Privileges::All {
                with_privileges_keyword,
6470→            } => {
                write!(
                    f,
                    "ALL{}",
                    if *with_privileges_keyword {
                        " PRIVILEGES"
                    } else {
                        ""
                    }
                )
6480→            }
            Privileges::Actions(actions) => {
                write!(f, "{}", display_comma_separated(actions))
            }
        }
    }
}

/// Specific direction for FETCH statement
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
6490→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FetchDirection {
    /// Fetch a specific count of rows.
    Count {
        /// The limit value for the count.
        limit: Value,
    },
    /// Fetch the next row.
    Next,
6500→    /// Fetch the prior row.
    Prior,
    /// Fetch the first row.
    First,
    /// Fetch the last row.
    Last,
    /// Fetch an absolute row by index.
    Absolute {
        /// The absolute index value.
        limit: Value,

### Turn 100 (Function)
[tool_response]
4640→        local: bool,
        /// Input path for files to load.
        inpath: String,
        /// Whether `OVERWRITE` was specified.
        overwrite: bool,
        /// Target table name to load into.
        table_name: ObjectName,
        /// Optional partition specification.
        partitioned: Option<Vec<Expr>>,
        /// Optional table format information.
4650→        table_format: Option<HiveLoadDataFormat>,
    },
    /// ```sql
    /// Rename TABLE tbl_name TO new_tbl_name[, tbl_name2 TO new_tbl_name2] ...
    /// ```
    /// Renames one or more tables
    ///
    /// See Mysql <https://dev.mysql.com/doc/refman/9.1/en/rename-table.html>
    RenameTable(Vec<RenameTable>),
    /// Snowflake `LIST`
4660→    /// See: <https://docs.snowflake.com/en/sql-reference/sql/list>
    List(FileStagingCommand),
    /// Snowflake `REMOVE`
    /// See: <https://docs.snowflake.com/en/sql-reference/sql/remove>
    Remove(FileStagingCommand),
    /// RaiseError (MSSQL)
    /// RAISERROR ( { msg_id | msg_str | @local_variable }
    /// { , severity , state }
    /// [ , argument [ , ...n ] ] )
    /// [ WITH option [ , ...n ] ]
4670→    /// See <https://learn.microsoft.com/en-us/sql/t-sql/language-elements/raiserror-transact-sql?view=sql-server-ver16>
    RaisError {
        /// Error message expression or identifier.
        message: Box<Expr>,
        /// Severity expression.
        severity: Box<Expr>,
        /// State expression.
        state: Box<Expr>,
        /// Substitution arguments for the message.
        arguments: Vec<Expr>,
4680→        /// Additional `WITH` options for RAISERROR.
        options: Vec<RaisErrorOption>,
    },
    /// ```sql
    /// PRINT msg_str | @local_variable | string_expr
    /// ```
    ///
    /// See: <https://learn.microsoft.com/en-us/sql/t-sql/statements/print-transact-sql>
    Print(PrintStatement),
    /// ```sql
4690→    /// RETURN [ expression ]
    /// ```
    ///
    /// See [ReturnStatement]
    Return(ReturnStatement),
    /// Export data statement
    ///
    /// Example:
    /// ```sql
    /// EXPORT DATA OPTIONS(uri='gs://bucket/folder/*', format='PARQUET', overwrite=true) AS
4700→    /// SELECT field1, field2 FROM mydataset.table1 ORDER BY field1 LIMIT 10
    /// ```
    /// [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/export-statements)
    ExportData(ExportData),
    /// ```sql
    /// CREATE [OR REPLACE] USER <user> [IF NOT EXISTS]
    /// ```
    /// [Snowflake](https://docs.snowflake.com/en/sql-reference/sql/create-user)
    CreateUser(CreateUser),
    /// ```sql

### Turn 101 (Function)
[tool_response]
3830→    /// ```sql
    /// DROP CONNECTOR
    /// ```
    /// See [Hive](https://cwiki.apache.org/confluence/pages/viewpage.action?pageId=27362034#LanguageManualDDL-DropConnector)
    DropConnector {
        /// `true` when `IF EXISTS` was present.
        if_exists: bool,
        /// Name of the connector to drop.
        name: Ident,
    },
3840→    /// ```sql
    /// DECLARE
    /// ```
    /// Declare Cursor Variables
    ///
    /// Note: this is a PostgreSQL-specific statement,
    /// but may also compatible with other SQL.
    Declare {
        /// Cursor declaration statements collected by `DECLARE`.
        stmts: Vec<Declare>,
3850→    },
    /// ```sql
    /// CREATE EXTENSION [ IF NOT EXISTS ] extension_name
    ///     [ WITH ] [ SCHEMA schema_name ]
    ///              [ VERSION version ]
    ///              [ CASCADE ]
    /// ```
    ///
    /// Note: this is a PostgreSQL-specific statement,
    CreateExtension(CreateExtension),
3860→    /// ```sql
    /// DROP EXTENSION [ IF EXISTS ] name [, ...] [ CASCADE | RESTRICT ]
    /// ```
    /// Note: this is a PostgreSQL-specific statement.
    /// <https://www.postgresql.org/docs/current/sql-dropextension.html>
    DropExtension(DropExtension),
    /// ```sql
    /// DROP OPERATOR [ IF EXISTS ] name ( { left_type | NONE } , right_type ) [, ...] [ CASCADE | RESTRICT ]
    /// ```
    /// Note: this is a PostgreSQL-specific statement.
3870→    /// <https://www.postgresql.org/docs/current/sql-dropoperator.html>
    DropOperator(DropOperator),
    /// ```sql
    /// DROP OPERATOR FAMILY [ IF EXISTS ] name USING index_method [ CASCADE | RESTRICT ]
    /// ```
    /// Note: this is a PostgreSQL-specific statement.
    /// <https://www.postgresql.org/docs/current/sql-dropopfamily.html>
    DropOperatorFamily(DropOperatorFamily),
    /// ```sql
    /// DROP OPERATOR CLASS [ IF EXISTS ] name USING index_method [ CASCADE | RESTRICT ]

### Turn 102 (Function)
[tool_response]
3960→    /// ```sql
    /// SHOW VARIABLES
    /// ```
    ///
    /// Note: this is a MySQL-specific statement.
    ShowVariables {
        /// Optional filter for which variables to display.
        filter: Option<ShowStatementFilter>,
        /// `true` when `GLOBAL` scope was requested.
        global: bool,
3970→        /// `true` when `SESSION` scope was requested.
        session: bool,
    },
    /// ```sql
    /// SHOW CREATE TABLE
    /// ```
    ///
    /// Note: this is a MySQL-specific statement.
    ShowCreate {
        /// The kind of object being shown (TABLE, VIEW, etc.).
3980→        obj_type: ShowCreateObject,
        /// The name of the object to show create statement for.
        obj_name: ObjectName,
    },
    /// ```sql
    /// SHOW COLUMNS
    /// ```
    ShowColumns {
        /// `true` when extended column information was requested.
        extended: bool,
3990→        /// `true` when full column details were requested.
        full: bool,
        /// Additional options for `SHOW COLUMNS`.
        show_options: ShowStatementOptions,
    },
    /// ```sql
    /// SHOW DATABASES
    /// ```
    ShowDatabases {
        /// `true` when terse output format was requested.
4000→        terse: bool,
        /// `true` when history information was requested.
        history: bool,
        /// Additional options for `SHOW DATABASES`.
        show_options: ShowStatementOptions,
    },
    /// ```sql
    /// SHOW SCHEMAS
    /// ```
    ShowSchemas {
4010→        /// `true` when terse (compact) output was requested.
        terse: bool,
        /// `true` when history information was requested.
        history: bool,
        /// Additional options for `SHOW SCHEMAS`.
        show_options: ShowStatementOptions,
    },
    // ```sql
    // SHOW {CHARACTER SET | CHARSET}
    // ```
4020→    // [MySQL]:
    // <https://dev.mysql.com/doc/refman/8.4/en/show.html#:~:text=SHOW%20%7BCHARACTER%20SET%20%7C%20CHARSET%7D%20%5Blike_or_where%5D>
    /// Show the available character sets (alias `CHARSET`).
    ShowCharset(ShowCharset),
    /// ```sql
    /// SHOW OBJECTS LIKE 'line%' IN mydb.public
    /// ```
    /// Snowflake-specific statement
    /// <https://docs.snowflake.com/en/sql-reference/sql/show-objects>
    ShowObjects(ShowObjects),

### Turn 103 (Function)
[tool_response]
3620→    /// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-createopfamily.html)
    CreateOperatorFamily(CreateOperatorFamily),
    /// ```sql
    /// CREATE OPERATOR CLASS
    /// ```
    /// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-createopclass.html)
    CreateOperatorClass(CreateOperatorClass),
    /// ```sql
    /// ALTER TABLE
    /// ```
3630→    AlterTable(AlterTable),
    /// ```sql
    /// ALTER SCHEMA
    /// ```
    /// See [BigQuery](https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#alter_schema_collate_statement)
    AlterSchema(AlterSchema),
    /// ```sql
    /// ALTER INDEX
    /// ```
    AlterIndex {
3640→        /// Name of the index to alter.
        name: ObjectName,
        /// The operation to perform on the index.
        operation: AlterIndexOperation,
    },
    /// ```sql
    /// ALTER VIEW
    /// ```
    AlterView {
        /// View name being altered.
3650→        #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
        name: ObjectName,
        /// Optional new column list for the view.
        columns: Vec<Ident>,
        /// Replacement query for the view definition.
        query: Box<Query>,
        /// Additional WITH options for the view.
        with_options: Vec<SqlOption>,
    },
    /// ```sql
3660→    /// ALTER TYPE
    /// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-altertype.html)
    /// ```
    AlterType(AlterType),
    /// ```sql
    /// ALTER OPERATOR
    /// ```
    /// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-alteroperator.html)
    AlterOperator(AlterOperator),
    /// ```sql
3670→    /// ALTER OPERATOR FAMILY
    /// ```
    /// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-alteropfamily.html)
    AlterOperatorFamily(AlterOperatorFamily),
    /// ```sql
    /// ALTER OPERATOR CLASS
    /// ```
    /// See [PostgreSQL](https://www.postgresql.org/docs/current/sql-alteropclass.html)
    AlterOperatorClass(AlterOperatorClass),
    /// ```sql
3680→    /// ALTER ROLE
    /// ```
    AlterRole {
        /// Role name being altered.
        name: Ident,
        /// Operation to perform on the role.
        operation: AlterRoleOperation,
    },
    /// ```sql
    /// ALTER POLICY <NAME> ON <TABLE NAME> [<OPERATION>]
3690→    /// ```
    /// (Postgresql-specific)
    AlterPolicy(AlterPolicy),
    /// ```sql
    /// ALTER CONNECTOR connector_name SET DCPROPERTIES(property_name=property_value, ...);
    /// or
    /// ALTER CONNECTOR connector_name SET URL new_url;
    /// or
    /// ALTER CONNECTOR connector_name SET OWNER [USER|ROLE] user_or_role;
    /// ```

### Turn 104 (Function)
[tool_response]
4500→        /// `true` when `IF EXISTS` was present.
        if_exists: bool,
    },
    /// ```sql
    /// CREATE [ { TEMPORARY | TEMP } ] SEQUENCE [ IF NOT EXISTS ] <sequence_name>
    /// ```
    /// Define a new sequence:
    CreateSequence {
        /// Whether the sequence is temporary.
        temporary: bool,
4510→        /// `IF NOT EXISTS` flag.
        if_not_exists: bool,
        /// Sequence name.
        name: ObjectName,
        /// Optional data type for the sequence.
        data_type: Option<DataType>,
        /// Sequence options (INCREMENT, MINVALUE, etc.).
        sequence_options: Vec<SequenceOptions>,
        /// Optional `OWNED BY` target.
        owned_by: Option<ObjectName>,
4520→    },
    /// A `CREATE DOMAIN` statement.
    CreateDomain(CreateDomain),
    /// ```sql
    /// CREATE TYPE <name>
    /// ```
    CreateType {
        /// Type name to create.
        name: ObjectName,
        /// Optional type representation details.
4530→        representation: Option<UserDefinedTypeRepresentation>,
    },
    /// ```sql
    /// PRAGMA <schema-name>.<pragma-name> = <pragma-value>
    /// ```
    Pragma {
        /// Pragma name (possibly qualified).
        name: ObjectName,
        /// Optional pragma value.
        value: Option<Value>,
4540→        /// Whether the pragma used `=`.
        is_eq: bool,
    },
    /// ```sql
    /// LOCK TABLES <table_name> [READ [LOCAL] | [LOW_PRIORITY] WRITE]
    /// ```
    /// Note: this is a MySQL-specific statement. See <https://dev.mysql.com/doc/refman/8.0/en/lock-tables.html>
    LockTables {
        /// List of tables to lock with modes.
        tables: Vec<LockTable>,
4550→    },
    /// ```sql
    /// UNLOCK TABLES
    /// ```
    /// Note: this is a MySQL-specific statement. See <https://dev.mysql.com/doc/refman/8.0/en/lock-tables.html>
    UnlockTables,
    /// Unloads the result of a query to file
    ///
    /// [Athena](https://docs.aws.amazon.com/athena/latest/ug/unload.html):
    /// ```sql
4560→    /// UNLOAD(statement) TO <destination> [ WITH options ]
    /// ```
    ///
    /// [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_UNLOAD.html):
    /// ```sql
    /// UNLOAD('statement') TO <destination> [ OPTIONS ]
    /// ```
    Unload {
        /// Optional query AST to unload.
        query: Option<Box<Query>>,
4570→        /// Optional original query text.
        query_text: Option<String>,
        /// Destination identifier.
        to: Ident,
        /// Optional IAM role/auth information.
        auth: Option<IamRoleKind>,
        /// Additional `WITH` options.
        with: Vec<SqlOption>,
        /// Legacy copy-style options.
        options: Vec<CopyLegacyOption>,

### Turn 105 (Function)
[tool_response]
665→impl fmt::Display for JsonPath {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for (i, elem) in self.path.iter().enumerate() {
            match elem {
                JsonPathElem::Dot { key, quoted } => {
670→                    if i == 0 {
                        write!(f, ":")?;
                    } else {
                        write!(f, ".")?;
                    }

                    if *quoted {
                        write!(f, "\"{}\"", escape_double_quote_string(key))?;
                    } else {
                        write!(f, "{key}")?;
680→                    }
                }
                JsonPathElem::Bracket { key } => {
                    write!(f, "[{key}]")?;
                }
            }
        }
        Ok(())
    }
}
690→
/// The syntax used for in a cast expression.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CastKind {
    /// The standard SQL cast syntax, e.g. `CAST(<expr> as <datatype>)`
    Cast,
    /// A cast that returns `NULL` on failure, e.g. `TRY_CAST(<expr> as <datatype>)`.
    ///
700→    /// See <https://docs.snowflake.com/en/sql-reference/functions/try_cast>.
    /// See <https://learn.microsoft.com/en-us/sql/t-sql/functions/try-cast-transact-sql>.
    TryCast,
    /// A cast that returns `NULL` on failure, bigQuery-specific ,  e.g. `SAFE_CAST(<expr> as <datatype>)`.
    ///
    /// See <https://cloud.google.com/bigquery/docs/reference/standard-sql/functions-and-operators#safe_casting>.
    SafeCast,
    /// `<expr> :: <datatype>`
    DoubleColon,
}
710→
/// `MATCH` type for constraint references
///
/// See: <https://www.postgresql.org/docs/current/sql-createtable.html#SQL-CREATETABLE-PARMS-REFERENCES>
#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ConstraintReferenceMatchKind {
    /// `MATCH FULL`
    Full,
720→    /// `MATCH PARTIAL`
    Partial,
    /// `MATCH SIMPLE`
    Simple,
}

impl fmt::Display for ConstraintReferenceMatchKind {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::Full => write!(f, "MATCH FULL"),
730→            Self::Partial => write!(f, "MATCH PARTIAL"),
            Self::Simple => write!(f, "MATCH SIMPLE"),
        }
    }
}

### Turn 106 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 8 matching lines
/workspace/repo/src/ast/mod.rs
5285:            Statement::CreateExtension(create_extension) => write!(f, "{create_extension}"),
5286:            Statement::DropExtension(drop_extension) => write!(f, "{drop_extension}"),
5359:            Statement::AlterType(AlterType { name, operation }) => {
5570:            Statement::ShowDatabases {
5583:            Statement::ShowSchemas {
6037:            Statement::LockTables { tables } => {
6110:            Statement::RaisError {
6127:            Statement::Print(s) => write!(f, "{s}"),
</workspace_result>

### Turn 107 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 500
- limit: 40
[tool_request: grep]
- pattern: impl fmt::Display for SelectItem|impl fmt::Display for TableFactor|impl fmt::Display for TableAlias|impl fmt::Display for TableVersion|impl fmt::Display for JoinOperator|impl fmt::Display for Values|optimizer_hint|WITH ORDINALITY|TableFactor::Function
- path: /workspace/repo/src/ast/query.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 2160
- limit: 120
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 2485
- limit: 150
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 2780
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 3560
- limit: 80

### Turn 108 (Function)
[tool_response]
2485→                Ok(())
            }
        }
    }
}
2490→
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// An alias for a table reference, optionally including an explicit `AS` and column names.
pub struct TableAlias {
    /// Tells whether the alias was introduced with an explicit, preceding "AS"
    /// keyword, e.g. `AS name`. Typically, the keyword is preceding the name
    /// (e.g. `.. FROM table AS t ..`).
    pub explicit: bool,
2500→    /// Alias identifier for the table.
    pub name: Ident,
    /// Optional column aliases declared in parentheses after the table alias.
    pub columns: Vec<TableAliasColumnDef>,
}

impl fmt::Display for TableAlias {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}{}", if self.explicit { "AS " } else { "" }, self.name)?;
        if !self.columns.is_empty() {
2510→            write!(f, " ({})", display_comma_separated(&self.columns))?;
        }
        Ok(())
    }
}

/// SQL column definition in a table expression alias.
/// Most of the time, the data type is not specified.
/// But some table-valued functions do require specifying the data type.
///
2520→/// See <https://www.postgresql.org/docs/17/queries-table-expressions.html#QUERIES-TABLEFUNCTIONS>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct TableAliasColumnDef {
    /// Column name alias
    pub name: Ident,
    /// Some table-valued functions require specifying the data type in the alias.
    pub data_type: Option<DataType>,
}
2530→
impl TableAliasColumnDef {
    /// Create a new table alias column definition with only a name and no type
    pub fn from_name<S: Into<String>>(name: S) -> Self {
        TableAliasColumnDef {
            name: Ident::new(name),
            data_type: None,
        }
    }
}
2540→
impl fmt::Display for TableAliasColumnDef {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.name)?;
        if let Some(ref data_type) = self.data_type {
            write!(f, " {data_type}")?;
        }
        Ok(())
    }
}
2550→
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Specifies a table version selection, e.g. `FOR SYSTEM_TIME AS OF` or `AT(...)`.
pub enum TableVersion {
    /// When the table version is defined using `FOR SYSTEM_TIME AS OF`.
    /// For example: `SELECT * FROM tbl FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR)`
    ForSystemTimeAsOf(Expr),
    /// When the table version is defined using `TIMESTAMP AS OF`.
2560→    /// Databricks supports this syntax.
    /// For example: `SELECT * FROM tbl TIMESTAMP AS OF CURRENT_TIMESTAMP() - INTERVAL 1 HOUR`
    TimestampAsOf(Expr),
    /// When the table version is defined using `VERSION AS OF`.
    /// Databricks supports this syntax.
    /// For example: `SELECT * FROM tbl VERSION AS OF 2`
    VersionAsOf(Expr),
    /// When the table version is defined using a function.
    /// For example: `SELECT * FROM tbl AT(TIMESTAMP => '2020-08-14 09:30:00')`
    Function(Expr),
2570→}

impl Display for TableVersion {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            TableVersion::ForSystemTimeAsOf(e) => write!(f, "FOR SYSTEM_TIME AS OF {e}")?,
            TableVersion::TimestampAsOf(e) => write!(f, "TIMESTAMP AS OF {e}")?,
            TableVersion::VersionAsOf(e) => write!(f, "VERSION AS OF {e}")?,
            TableVersion::Function(func) => write!(f, "{func}")?,
        }
2580→        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// A single `JOIN` clause including relation and join operator/options.
pub struct Join {
    /// The joined table factor (table reference or derived table).
2590→    pub relation: TableFactor,
    /// ClickHouse supports the optional `GLOBAL` keyword before the join operator.
    /// See [ClickHouse](https://clickhouse.com/docs/en/sql-reference/statements/select/join)
    pub global: bool,
    /// The join operator and its constraint (INNER/LEFT/RIGHT/CROSS/ASOF/etc.).
    pub join_operator: JoinOperator,
}

impl fmt::Display for Join {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2600→        fn prefix(constraint: &JoinConstraint) -> &'static str {
            match constraint {
                JoinConstraint::Natural => "NATURAL ",
                _ => "",
            }
        }
        fn suffix(constraint: &'_ JoinConstraint) -> impl fmt::Display + '_ {
            struct Suffix<'a>(&'a JoinConstraint);
            impl fmt::Display for Suffix<'_> {
                fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
2610→                    match self.0 {
                        JoinConstraint::On(expr) => write!(f, " ON {expr}"),
                        JoinConstraint::Using(attrs) => {
                            write!(f, " USING({})", display_comma_separated(attrs))
                        }
                        _ => Ok(()),
                    }
                }
            }
            Suffix(constraint)
2620→        }
        if self.global {
            write!(f, "GLOBAL ")?;
        }

        match &self.join_operator {
            JoinOperator::Join(constraint) => f.write_fmt(format_args!(
                "{}JOIN {}{}",
                prefix(constraint),
                self.relation,
2630→                suffix(constraint)
            )),
            JoinOperator::Inner(constraint) => f.write_fmt(format_args!(
                "{}INNER JOIN {}{}",
                prefix(constraint),

### Turn 109 (Function)
[tool_response]
2780→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Represents how two tables are constrained in a join: `ON`, `USING`, `NATURAL`, or none.
pub enum JoinConstraint {
    /// `ON <expr>` join condition.
    On(Expr),
    /// `USING(...)` list of column names.
    Using(Vec<ObjectName>),
    /// `NATURAL` join (columns matched automatically).
2790→    Natural,
    /// No constraint specified (e.g. `CROSS JOIN`).
    None,
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The kind of `ORDER BY` clause: either `ALL` with modifiers or a list of expressions.
pub enum OrderByKind {
2800→    /// `GROUP BY ALL`/`ORDER BY ALL` syntax with optional modifiers.
    ///
    /// [DuckDB]:  <https://duckdb.org/docs/sql/query_syntax/orderby>
    /// [ClickHouse]: <https://clickhouse.com/docs/en/sql-reference/statements/select/order-by>
    All(OrderByOptions),

    /// A standard list of ordering expressions.
    Expressions(Vec<OrderByExpr>),
}

2810→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Represents an `ORDER BY` clause with its kind and optional `INTERPOLATE`.
pub struct OrderBy {
    /// The kind of ordering (expressions or `ALL`).
    pub kind: OrderByKind,

    /// Optional `INTERPOLATE` clause (ClickHouse extension).
    pub interpolate: Option<Interpolate>,
2820→}

impl fmt::Display for OrderBy {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "ORDER BY")?;
        match &self.kind {
            OrderByKind::Expressions(exprs) => {
                write!(f, " {}", display_comma_separated(exprs))?;
            }
            OrderByKind::All(all) => {
2830→                write!(f, " ALL{all}")?;
            }
        }

        if let Some(ref interpolate) = self.interpolate {
            match &interpolate.exprs {
                Some(exprs) => write!(f, " INTERPOLATE ({})", display_comma_separated(exprs))?,
                None => write!(f, " INTERPOLATE")?,
            }
        }
2840→
        Ok(())
    }
}

/// An `ORDER BY` expression
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct OrderByExpr {
2850→    /// The expression to order by.
    pub expr: Expr,
    /// Ordering options such as `ASC`/`DESC` and `NULLS` behavior.
    pub options: OrderByOptions,
    /// Optional `WITH FILL` clause (ClickHouse extension) which specifies how to fill gaps.
    pub with_fill: Option<WithFill>,
}

impl From<Ident> for OrderByExpr {
    fn from(ident: Ident) -> Self {

### Turn 110 (Function)
[tool_response]
500→    /// e.g. BigQuery requires that WINDOW comes after QUALIFY, while DUCKDB accepts
    /// WINDOW before QUALIFY.
    /// We accept either positioning and flag the accepted variant.
    pub window_before_qualify: bool,
    /// BigQuery syntax: `SELECT AS VALUE | SELECT AS STRUCT`
    pub value_table_mode: Option<ValueTableMode>,
    /// Was this a FROM-first query?
    pub flavor: SelectFlavor,
}

510→impl fmt::Display for Select {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self.flavor {
            SelectFlavor::Standard => {
                write!(f, "SELECT")?;
            }
            SelectFlavor::FromFirst => {
                write!(f, "FROM {} SELECT", display_comma_separated(&self.from))?;
            }
            SelectFlavor::FromFirstNoSelect => {
520→                write!(f, "FROM {}", display_comma_separated(&self.from))?;
            }
        }

        if let Some(hint) = self.optimizer_hint.as_ref() {
            f.write_str(" ")?;
            hint.fmt(f)?;
        }

        if let Some(value_table_mode) = self.value_table_mode {
530→            f.write_str(" ")?;
            value_table_mode.fmt(f)?;
        }

        if let Some(ref top) = self.top {
            if self.top_before_distinct {
                f.write_str(" ")?;
                top.fmt(f)?;
            }
        }

### Turn 111 (Function)
[tool_response]
2160→        match self {
            ZeroOrMore => write!(f, "*"),
            OneOrMore => write!(f, "+"),
            AtMostOne => write!(f, "?"),
            Exactly(n) => write!(f, "{{{n}}}"),
            AtLeast(n) => write!(f, "{{{n},}}"),
            AtMost(n) => write!(f, "{{,{n}}}"),
            Range(n, m) => write!(f, "{{{n},{m}}}"),
        }
    }
2170→}

impl fmt::Display for TableFactor {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            TableFactor::Table {
                name,
                alias,
                args,
                with_hints,
2180→                version,
                partitions,
                with_ordinality,
                json_path,
                sample,
                index_hints,
            } => {
                name.fmt(f)?;
                if let Some(json_path) = json_path {
                    json_path.fmt(f)?;
2190→                }
                if !partitions.is_empty() {
                    write!(f, "PARTITION ({})", display_comma_separated(partitions))?;
                }
                if let Some(args) = args {
                    write!(f, "(")?;
                    write!(f, "{}", display_comma_separated(&args.args))?;
                    if let Some(ref settings) = args.settings {
                        if !args.args.is_empty() {
                            write!(f, ", ")?;
2200→                        }
                        write!(f, "SETTINGS {}", display_comma_separated(settings))?;
                    }
                    write!(f, ")")?;
                }
                if *with_ordinality {
                    write!(f, " WITH ORDINALITY")?;
                }
                if let Some(TableSampleKind::BeforeTableAlias(sample)) = sample {
                    write!(f, " {sample}")?;
2210→                }
                if let Some(alias) = alias {
                    write!(f, " {alias}")?;
                }
                if !index_hints.is_empty() {
                    write!(f, " {}", display_separated(index_hints, " "))?;
                }
                if !with_hints.is_empty() {
                    write!(f, " WITH ({})", display_comma_separated(with_hints))?;
                }
2220→                if let Some(version) = version {
                    write!(f, " {version}")?;
                }
                if let Some(TableSampleKind::AfterTableAlias(sample)) = sample {
                    write!(f, " {sample}")?;
                }
                Ok(())
            }
            TableFactor::Derived {
                lateral,
2230→                subquery,
                alias,
                sample,
            } => {
                if *lateral {
                    write!(f, "LATERAL ")?;
                }
                f.write_str("(")?;
                NewLine.fmt(f)?;
                Indent(subquery).fmt(f)?;
2240→                NewLine.fmt(f)?;
                f.write_str(")")?;
                if let Some(alias) = alias {
                    write!(f, " {alias}")?;
                }
                if let Some(TableSampleKind::AfterTableAlias(sample)) = sample {
                    write!(f, " {sample}")?;
                }
                Ok(())
            }
2250→            TableFactor::Function {
                lateral,
                name,
                args,
                alias,
            } => {
                if *lateral {
                    write!(f, "LATERAL ")?;
                }
                write!(f, "{name}")?;
2260→                write!(f, "({})", display_comma_separated(args))?;
                if let Some(alias) = alias {
                    write!(f, " {alias}")?;
                }
                Ok(())
            }
            TableFactor::TableFunction { expr, alias } => {
                write!(f, "TABLE({expr})")?;
                if let Some(alias) = alias {
                    write!(f, " {alias}")?;
2270→                }
                Ok(())
            }
            TableFactor::UNNEST {
                alias,
                array_exprs,
                with_offset,
                with_offset_alias,
                with_ordinality,
            } => {

### Turn 112 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 14 matching lines
/workspace/repo/src/ast/query.rs
452:    pub optimizer_hint: Option<OptimizerHint>,
524:        if let Some(hint) = self.optimizer_hint.as_ref() {
881:impl fmt::Display for SelectItemQualifiedWildcardKind {
1160:impl fmt::Display for SelectItem {
1462:        /// For example, `SELECT * FROM generate_series(1, 10) WITH ORDINALITY AS t(a, b);`
1463:        /// [WITH ORDINALITY](https://www.postgresql.org/docs/current/functions-srf.html), supported by Postgres.
1524:        /// Whether `WITH ORDINALITY` was specified to include ordinality.
2172:impl fmt::Display for TableFactor {
2206:                    write!(f, " WITH ORDINALITY")?;
2250:            TableFactor::Function {
2283:                    write!(f, " WITH ORDINALITY")?;
2506:impl fmt::Display for TableAlias {
2541:impl fmt::Display for TableAliasColumnDef {
3585:impl fmt::Display for Values {
</workspace_result>

### Turn 113 (Function)
[tool_response]
3560→                TopQuantity::Constant(quantity) => {
                    write!(f, "TOP {quantity}{percent}{extension}")
                }
            }
        } else {
            write!(f, "TOP{extension}")
        }
    }
}

3570→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// An explicit `VALUES` clause and its rows.
pub struct Values {
    /// Was there an explicit `ROW` keyword (MySQL)?
    /// <https://dev.mysql.com/doc/refman/8.0/en/values.html>
    pub explicit_row: bool,
    /// `true` if `VALUE` (singular) keyword was used instead of `VALUES`.
    /// <https://dev.mysql.com/doc/refman/9.2/en/insert.html>
3580→    pub value_keyword: bool,
    /// The list of rows, each row is a list of expressions.
    pub rows: Vec<Vec<Expr>>,
}

impl fmt::Display for Values {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self.value_keyword {
            true => f.write_str("VALUE")?,
            false => f.write_str("VALUES")?,
3590→        };
        let prefix = if self.explicit_row { "ROW" } else { "" };
        let mut delim = "";
        for row in &self.rows {
            f.write_str(delim)?;
            delim = ",";
            SpaceOrNewline.fmt(f)?;
            Indent(format_args!("{prefix}({})", display_comma_separated(row))).fmt(f)?;
        }
        Ok(())
3600→    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// `SELECT INTO` clause options.
pub struct SelectInto {
    /// `TEMPORARY` modifier.
    pub temporary: bool,
3610→    /// `UNLOGGED` modifier.
    pub unlogged: bool,
    /// `TABLE` keyword present.
    pub table: bool,
    /// Name of the target table.
    pub name: ObjectName,
}

impl fmt::Display for SelectInto {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
3620→        let temporary = if self.temporary { " TEMPORARY" } else { "" };
        let unlogged = if self.unlogged { " UNLOGGED" } else { "" };
        let table = if self.table { " TABLE" } else { "" };

        write!(f, "INTO{}{}{} {}", temporary, unlogged, table, self.name)
    }
}

/// ClickHouse supports GROUP BY WITH modifiers(includes ROLLUP|CUBE|TOTALS).
/// e.g. GROUP BY year WITH ROLLUP WITH TOTALS
3630→///
/// [ClickHouse]: <https://clickhouse.com/docs/en/sql-reference/statements/select/group-by#rollup-modifier>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Modifiers used with `GROUP BY` such as `WITH ROLLUP` or `WITH CUBE`.
pub enum GroupByWithModifier {
    /// `WITH ROLLUP` modifier.
    Rollup,
    /// `WITH CUBE` modifier.

### Turn 114 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 2630
- limit: 150
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 1145
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 1488
- limit: 50
[tool_request: grep]
- pattern: struct LambdaFunction|struct JsonTableNamedColumn|struct JsonTableNestedColumn|enum JsonTableColumnErrorHandling|struct TableSampleBucket
- path: /workspace/repo/src/ast
[tool_request: grep]
- pattern: enum KeyValueOptionKind|struct CreateTableBuilder
- path: /workspace/repo/src/ast/helpers

### Turn 115 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 2 matching lines
/workspace/repo/src/ast/helpers/key_value_options.rs
76:pub enum KeyValueOptionKind {

/workspace/repo/src/ast/helpers/stmt_create_table.rs
66:pub struct CreateTableBuilder {
</workspace_result>

### Turn 116 (Function)
[tool_response]
1145→    pub column_name: Ident,
    /// Whether the `AS` keyword was present in the original syntax.
    pub as_keyword: bool,
}

1150→impl fmt::Display for ReplaceSelectElement {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if self.as_keyword {
            write!(f, "{} AS {}", self.expr, self.column_name)
        } else {
            write!(f, "{} {}", self.expr, self.column_name)
        }
    }
}

1160→impl fmt::Display for SelectItem {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        use core::fmt::Write;
        match &self {
            SelectItem::UnnamedExpr(expr) => expr.fmt(f),
            SelectItem::ExprWithAlias { expr, alias } => {
                expr.fmt(f)?;
                f.write_str(" AS ")?;
                alias.fmt(f)
            }
1170→            SelectItem::QualifiedWildcard(kind, additional_options) => {
                kind.fmt(f)?;
                additional_options.fmt(f)
            }
            SelectItem::Wildcard(additional_options) => {
                f.write_char('*')?;
                additional_options.fmt(f)
            }
        }
    }
1180→}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]

### Turn 117 (Function)
[tool_response]
1488→    TableFunction {
        /// Expression representing the table function call.
1490→        expr: Expr,
        /// Optional alias for the table function result.
        alias: Option<TableAlias>,
    },
    /// `e.g. LATERAL FLATTEN(<args>)[ AS <alias> ]`
    Function {
        /// Whether the function is LATERAL.
        lateral: bool,
        /// Name of the table function.
        name: ObjectName,
1500→        /// Arguments passed to the function.
        args: Vec<FunctionArg>,
        /// Optional alias for the result of the function.
        alias: Option<TableAlias>,
    },
    /// ```sql
    /// SELECT * FROM UNNEST ([10,20,30]) as numbers WITH OFFSET;
    /// +---------+--------+
    /// | numbers | offset |
    /// +---------+--------+
1510→    /// | 10      | 0      |
    /// | 20      | 1      |
    /// | 30      | 2      |
    /// +---------+--------+
    /// ```
    UNNEST {
        /// Optional alias for the UNNEST table (e.g. `UNNEST(...) AS t`).
        alias: Option<TableAlias>,
        /// Expressions producing the arrays to be unnested.
        array_exprs: Vec<Expr>,
1520→        /// Whether `WITH OFFSET` was specified to include element offsets.
        with_offset: bool,
        /// Optional alias for the offset column when `WITH OFFSET` is used.
        with_offset_alias: Option<Ident>,
        /// Whether `WITH ORDINALITY` was specified to include ordinality.
        with_ordinality: bool,
    },
    /// The `JSON_TABLE` table-valued function.
    /// Part of the SQL standard, but implemented only by MySQL, Oracle, and DB2.
    ///
1530→    /// <https://modern-sql.com/blog/2017-06/whats-new-in-sql-2016#json_table>
    /// <https://dev.mysql.com/doc/refman/8.0/en/json-table-functions.html#function_json-table>
    ///
    /// ```sql
    /// SELECT * FROM JSON_TABLE(
    ///    '[{"a": 1, "b": 2}, {"a": 3, "b": 4}]',
    ///    '$[*]' COLUMNS(
    ///        a INT PATH '$.a' DEFAULT '0' ON EMPTY,

### Turn 118 (Function)
[tool_response]
2630→                suffix(constraint)
            )),
            JoinOperator::Inner(constraint) => f.write_fmt(format_args!(
                "{}INNER JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::Left(constraint) => f.write_fmt(format_args!(
                "{}LEFT JOIN {}{}",
2640→                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::LeftOuter(constraint) => f.write_fmt(format_args!(
                "{}LEFT OUTER JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
2650→            JoinOperator::Right(constraint) => f.write_fmt(format_args!(
                "{}RIGHT JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::RightOuter(constraint) => f.write_fmt(format_args!(
                "{}RIGHT OUTER JOIN {}{}",
                prefix(constraint),
                self.relation,
2660→                suffix(constraint)
            )),
            JoinOperator::FullOuter(constraint) => f.write_fmt(format_args!(
                "{}FULL JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::CrossJoin(constraint) => f.write_fmt(format_args!(
                "CROSS JOIN {}{}",
2670→                self.relation,
                suffix(constraint)
            )),
            JoinOperator::Semi(constraint) => f.write_fmt(format_args!(
                "{}SEMI JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::LeftSemi(constraint) => f.write_fmt(format_args!(
2680→                "{}LEFT SEMI JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::RightSemi(constraint) => f.write_fmt(format_args!(
                "{}RIGHT SEMI JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
2690→            )),
            JoinOperator::Anti(constraint) => f.write_fmt(format_args!(
                "{}ANTI JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::LeftAnti(constraint) => f.write_fmt(format_args!(
                "{}LEFT ANTI JOIN {}{}",
                prefix(constraint),
2700→                self.relation,
                suffix(constraint)
            )),
            JoinOperator::RightAnti(constraint) => f.write_fmt(format_args!(
                "{}RIGHT ANTI JOIN {}{}",
                prefix(constraint),
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::CrossApply => f.write_fmt(format_args!("CROSS APPLY {}", self.relation)),
2710→            JoinOperator::OuterApply => f.write_fmt(format_args!("OUTER APPLY {}", self.relation)),
            JoinOperator::AsOf {
                match_condition,
                constraint,
            } => f.write_fmt(format_args!(
                "ASOF JOIN {} MATCH_CONDITION ({match_condition}){}",
                self.relation,
                suffix(constraint)
            )),
            JoinOperator::StraightJoin(constraint) => f.write_fmt(format_args!(
2720→                "STRAIGHT_JOIN {}{}",
                self.relation,
                suffix(constraint)
            )),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
2730→#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The operator used for joining two tables, e.g. `INNER`, `LEFT`, `CROSS`, `ASOF`, etc.
pub enum JoinOperator {
    /// Generic `JOIN` with an optional constraint.
    Join(JoinConstraint),
    /// `INNER JOIN` with an optional constraint.
    Inner(JoinConstraint),
    /// `LEFT JOIN` with an optional constraint.
    Left(JoinConstraint),
    /// `LEFT OUTER JOIN` with an optional constraint.
2740→    LeftOuter(JoinConstraint),
    /// `RIGHT JOIN` with an optional constraint.
    Right(JoinConstraint),
    /// `RIGHT OUTER JOIN` with an optional constraint.
    RightOuter(JoinConstraint),
    /// `FULL OUTER JOIN` with an optional constraint.
    FullOuter(JoinConstraint),
    /// `CROSS JOIN` (constraint usage is non-standard).
    CrossJoin(JoinConstraint),
    /// `SEMI JOIN` (non-standard)
2750→    Semi(JoinConstraint),
    /// `LEFT SEMI JOIN` (non-standard)
    LeftSemi(JoinConstraint),
    /// `RIGHT SEMI JOIN` (non-standard)
    RightSemi(JoinConstraint),
    /// `ANTI JOIN` (non-standard)
    Anti(JoinConstraint),
    /// `LEFT ANTI JOIN` (non-standard)
    LeftAnti(JoinConstraint),
    /// `RIGHT ANTI JOIN` (non-standard)
2760→    RightAnti(JoinConstraint),
    /// `CROSS APPLY` (non-standard)
    CrossApply,
    /// `OUTER APPLY` (non-standard)
    OuterApply,
    /// `ASOF` joins are used for joining time-series tables whose timestamp columns do not match exactly.
    ///
    /// See <https://docs.snowflake.com/en/sql-reference/constructs/asof-join>.
    AsOf {
        /// Condition used to match records in the `ASOF` join.
2770→        match_condition: Expr,
        /// Additional constraint applied to the `ASOF` join.
        constraint: JoinConstraint,
    },
    /// `STRAIGHT_JOIN` (MySQL non-standard behavior)
    ///
    /// See <https://dev.mysql.com/doc/refman/8.4/en/join.html>.
    StraightJoin(JoinConstraint),
}


### Turn 119 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 5 matching lines
/workspace/repo/src/ast/query.rs
1879:pub struct TableSampleBucket {
3946:pub struct JsonTableNestedColumn {
3974:pub struct JsonTableNamedColumn {
4015:pub enum JsonTableColumnErrorHandling {

/workspace/repo/src/ast/mod.rs
1422:pub struct LambdaFunction {
</workspace_result>

### Turn 120 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/dcl.rs
- offset: 120
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 1400
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 1870
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/query.rs
- offset: 3930
- limit: 120
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/helpers/key_value_options.rs
- offset: 1
- limit: 180
[tool_request: grep]
- pattern: fn build|fn new\(|pub fn 
- path: /workspace/repo/src/ast/helpers/stmt_create_table.rs

### Turn 121 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

//! Key-value options for SQL statements.
//! See [this page](https://docs.snowflake.com/en/sql-reference/commands-data-loading) for more details.
20→
#[cfg(not(feature = "std"))]
use alloc::{boxed::Box, string::String, vec::Vec};
use core::fmt;
use core::fmt::Formatter;

#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[cfg(feature = "visitor")]
30→use sqlparser_derive::{Visit, VisitMut};

use crate::ast::{display_comma_separated, display_separated, Value};

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// A collection of key-value options.
pub struct KeyValueOptions {
    /// The list of key-value options.
40→    pub options: Vec<KeyValueOption>,
    /// The delimiter used between options.
    pub delimiter: KeyValueOptionsDelimiter,
}

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The delimiter used between key-value options.
pub enum KeyValueOptionsDelimiter {
50→    /// Options are separated by spaces.
    Space,
    /// Options are separated by commas.
    Comma,
}

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// A single key-value option.
60→pub struct KeyValueOption {
    /// The name of the option.
    pub option_name: String,
    /// The value of the option.
    pub option_value: KeyValueOptionKind,
}

/// An option can have a single value, multiple values or a nested list of values.
///
/// A value can be numeric, boolean, etc. Enum-style values are represented
70→/// as Value::Placeholder. For example: MFA_METHOD=SMS will be represented as
/// `Value::Placeholder("SMS".to_string)`.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// The kind of value for a key-value option.
pub enum KeyValueOptionKind {
    /// A single value.
    Single(Value),
    /// Multiple values.
80→    Multi(Vec<Value>),
    /// A nested list of key-value options.
    KeyValueOptions(Box<KeyValueOptions>),
}

impl fmt::Display for KeyValueOptions {
    fn fmt(&self, f: &mut Formatter<'_>) -> fmt::Result {
        let sep = match self.delimiter {
            KeyValueOptionsDelimiter::Space => " ",
            KeyValueOptionsDelimiter::Comma => ", ",
90→        };
        write!(f, "{}", display_separated(&self.options, sep))
    }
}

impl fmt::Display for KeyValueOption {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match &self.option_value {
            KeyValueOptionKind::Single(value) => {
                write!(f, "{}={value}", self.option_name)?;
100→            }
            KeyValueOptionKind::Multi(values) => {
                write!(
                    f,
                    "{}=({})",
                    self.option_name,
                    display_comma_separated(values)
                )?;
            }
            KeyValueOptionKind::KeyValueOptions(options) => {
110→                write!(f, "{}=({options})", self.option_name)?;
            }
        }
        Ok(())
    }
}


### Turn 122 (Function)
[tool_response]
120→    /// Use the default value.
    Default,
    /// Use the current value (`FROM CURRENT`).
    FromCurrent,
    /// Set to the provided expression value.
    Value(Expr),
}

/// RESET config option:
/// * RESET `configuration_parameter`
130→/// * RESET ALL
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum ResetConfig {
    /// Reset all configuration parameters.
    ALL,
    /// Reset the named configuration parameter.
    ConfigName(ObjectName),
}
140→
/// An `ALTER ROLE` (`Statement::AlterRole`) operation
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterRoleOperation {
    /// Generic
    RenameRole {
        /// Role name to rename.
        role_name: Ident,
150→    },
    /// MS SQL Server
    /// <https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-role-transact-sql>
    AddMember {
        /// Member name to add to the role.
        member_name: Ident,
    },
    /// MS SQL Server
    ///
    /// <https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-role-transact-sql>
160→    DropMember {
        /// Member name to remove from the role.
        member_name: Ident,
    },
    /// PostgreSQL
    /// <https://www.postgresql.org/docs/current/sql-alterrole.html>
    WithOptions {
        /// Role options to apply.
        options: Vec<RoleOption>,
    },
170→    /// PostgreSQL
    /// <https://www.postgresql.org/docs/current/sql-alterrole.html>
    ///
    /// `SET configuration_parameter { TO | = } { value | DEFAULT }`
    Set {
        /// Configuration name to set.
        config_name: ObjectName,
        /// Value to assign to the configuration.
        config_value: SetConfigValue,
        /// Optional database scope for the setting.
180→        in_database: Option<ObjectName>,
    },
    /// PostgreSQL
    /// <https://www.postgresql.org/docs/current/sql-alterrole.html>
    ///
    /// `RESET configuration_parameter` | `RESET ALL`
    Reset {
        /// Configuration to reset.
        config_name: ResetConfig,
        /// Optional database scope for the reset.
190→        in_database: Option<ObjectName>,
    },
}

impl fmt::Display for AlterRoleOperation {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AlterRoleOperation::RenameRole { role_name } => {
                write!(f, "RENAME TO {role_name}")
            }

### Turn 123 (Function)
[tool_response]
3930→            }
            JsonTableColumn::ForOrdinality(ident) => write!(f, "{ident} FOR ORDINALITY"),
            JsonTableColumn::Nested(json_table_nested_column) => {
                write!(f, "{json_table_nested_column}")
            }
        }
    }
}

/// A nested column in a JSON_TABLE column list
3940→///
/// See <https://mariadb.com/kb/en/json_table/#nested-paths>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
/// A nested column in a `JSON_TABLE` column list.
pub struct JsonTableNestedColumn {
    /// JSON path expression (must be a literal `Value`).
    pub path: Value,
    /// Columns extracted from the matched nested array.
3950→    pub columns: Vec<JsonTableColumn>,
}

impl fmt::Display for JsonTableNestedColumn {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            f,
            "NESTED PATH {} COLUMNS ({})",
            self.path,
            display_comma_separated(&self.columns)
3960→        )
    }
}

/// A single column definition in MySQL's `JSON_TABLE` table valued function.
///
/// See <https://mariadb.com/kb/en/json_table/#path-columns>
///
/// ```sql
///         value VARCHAR(20) PATH '$'
3970→/// ```
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub struct JsonTableNamedColumn {
    /// The name of the column to be extracted.
    pub name: Ident,
    /// The type of the column to be extracted.
    pub r#type: DataType,
    /// The path to the column to be extracted. Must be a literal string.
3980→    pub path: Value,
    /// true if the column is a boolean set to true if the given path exists
    pub exists: bool,
    /// The empty handling clause of the column
    pub on_empty: Option<JsonTableColumnErrorHandling>,
    /// The error handling clause of the column
    pub on_error: Option<JsonTableColumnErrorHandling>,
}

impl fmt::Display for JsonTableNamedColumn {
3990→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
            "{} {}{} PATH {}",
            self.name,
            self.r#type,
            if self.exists { " EXISTS" } else { "" },
            self.path
        )?;
        if let Some(on_empty) = &self.on_empty {
4000→            write!(f, " {on_empty} ON EMPTY")?;
        }
        if let Some(on_error) = &self.on_error {
            write!(f, " {on_error} ON ERROR")?;
        }
        Ok(())
    }
}

/// Stores the error handling clause of a `JSON_TABLE` table valued function:
4010→/// {NULL | DEFAULT json_string | ERROR} ON {ERROR | EMPTY }
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
/// Error/empty-value handling for `JSON_TABLE` columns.
pub enum JsonTableColumnErrorHandling {
    /// `NULL` — return NULL when the path does not match.
    Null,
    /// `DEFAULT <value>` — use the provided `Value` as a default.
    Default(Value),
4020→    /// `ERROR` — raise an error.
    Error,
}

impl fmt::Display for JsonTableColumnErrorHandling {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            JsonTableColumnErrorHandling::Null => write!(f, "NULL"),
            JsonTableColumnErrorHandling::Default(json_string) => {
                write!(f, "DEFAULT {json_string}")
4030→            }
            JsonTableColumnErrorHandling::Error => write!(f, "ERROR"),
        }
    }
}

/// A single column definition in MSSQL's `OPENJSON WITH` clause.
///
/// ```sql
/// colName type [ column_path ] [ AS JSON ]
4040→/// ```
///
/// Reference: <https://learn.microsoft.com/en-us/sql/t-sql/functions/openjson-transact-sql?view=sql-server-ver16#syntax>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub struct OpenJsonTableColumn {
    /// The name of the column to be extracted.
    pub name: Ident,
    /// The type of the column to be extracted.

### Turn 124 (Function)
[tool_response]
1870→            TableSampleUnit::Rows => write!(f, "ROWS"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Bucket-based sampling clause: `BUCKET <bucket> OUT OF <total> [ON <expr>]`.
pub struct TableSampleBucket {
1880→    /// The bucket index expression.
    pub bucket: Value,
    /// The total number of buckets expression.
    pub total: Value,
    /// Optional `ON <expr>` specification.
    pub on: Option<Expr>,
}

impl fmt::Display for TableSampleBucket {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
1890→        write!(f, "BUCKET {} OUT OF {}", self.bucket, self.total)?;
        if let Some(on) = &self.on {
            write!(f, " ON {on}")?;
        }
        Ok(())
    }
}
impl fmt::Display for TableSample {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.modifier)?;
1900→        if let Some(name) = &self.name {
            write!(f, " {name}")?;
        }
        if let Some(quantity) = &self.quantity {
            write!(f, " {quantity}")?;
        }
        if let Some(seed) = &self.seed {
            write!(f, " {seed}")?;
        }
        if let Some(bucket) = &self.bucket {

### Turn 125 (Function)
[tool_response]
1400→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AccessExpr {
    /// Accesses a field using dot notation, e.g. `foo.bar.baz`.
    Dot(Expr),
    /// Accesses a field or array element using bracket notation, e.g. `foo['bar']`.
    Subscript(Subscript),
}

impl fmt::Display for AccessExpr {
1410→    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AccessExpr::Dot(expr) => write!(f, ".{expr}"),
            AccessExpr::Subscript(subscript) => write!(f, "[{subscript}]"),
        }
    }
}

/// A lambda function.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
1420→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct LambdaFunction {
    /// The parameters to the lambda function.
    pub params: OneOrManyWithParens<Ident>,
    /// The body of the lambda function.
    pub body: Box<Expr>,
    /// The syntax style used to write the lambda function.
    pub syntax: LambdaSyntax,
}
1430→
impl fmt::Display for LambdaFunction {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.syntax {
            LambdaSyntax::Arrow => write!(f, "{} -> {}", self.params, self.body),
            LambdaSyntax::LambdaKeyword => {
                // For lambda keyword syntax, display params without parentheses
                // e.g., `lambda x, y : expr` not `lambda (x, y) : expr`
                write!(f, "lambda ")?;
                match &self.params {
1440→                    OneOrManyWithParens::One(p) => write!(f, "{p}")?,
                    OneOrManyWithParens::Many(ps) => write!(f, "{}", display_comma_separated(ps))?,
                };
                write!(f, " : {}", self.body)
            }
        }
    }
}

/// The syntax style for a lambda function.
1450→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash, Copy)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum LambdaSyntax {
    /// Arrow syntax: `param -> expr` or `(param1, param2) -> expr`
    ///
    /// <https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-lambda-functions>
    ///
    /// Supported, but deprecated in DuckDB:
    /// <https://duckdb.org/docs/stable/sql/functions/lambda>
1460→    Arrow,
    /// Lambda keyword syntax: `lambda param : expr` or `lambda param1, param2 : expr`
    ///
    /// Recommended in DuckDB:
    /// <https://duckdb.org/docs/stable/sql/functions/lambda>
    LambdaKeyword,
}

/// Encapsulates the common pattern in SQL where either one unparenthesized item
/// such as an identifier or expression is permitted, or multiple of the same
1470→/// item in a parenthesized list. For accessing items regardless of the form,
/// `OneOrManyWithParens` implements `Deref<Target = [T]>` and `IntoIterator`,
/// so you can call slice methods on it and iterate over items
/// # Examples
/// Accessing as a slice:
/// ```
/// # use sqlparser::ast::OneOrManyWithParens;
/// let one = OneOrManyWithParens::One("a");
///
/// assert_eq!(one[0], "a");

### Turn 126 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 56 matching lines
/workspace/repo/src/ast/helpers/stmt_create_table.rs
177:    pub fn new(name: ObjectName) -> Self {
235:    pub fn or_replace(mut self, or_replace: bool) -> Self {
240:    pub fn temporary(mut self, temporary: bool) -> Self {
245:    pub fn external(mut self, external: bool) -> Self {
250:    pub fn global(mut self, global: Option<bool>) -> Self {
255:    pub fn if_not_exists(mut self, if_not_exists: bool) -> Self {
260:    pub fn transient(mut self, transient: bool) -> Self {
265:    pub fn volatile(mut self, volatile: bool) -> Self {
270:    pub fn iceberg(mut self, iceberg: bool) -> Self {
275:    pub fn dynamic(mut self, dynamic: bool) -> Self {
280:    pub fn columns(mut self, columns: Vec<ColumnDef>) -> Self {
285:    pub fn constraints(mut self, constraints: Vec<TableConstraint>) -> Self {
290:    pub fn hive_distribution(mut self, hive_distribution: HiveDistributionStyle) -> Self {
295:    pub fn hive_formats(mut self, hive_formats: Option<HiveFormat>) -> Self {
300:    pub fn file_format(mut self, file_format: Option<FileFormat>) -> Self {
305:    pub fn location(mut self, location: Option<String>) -> Self {
310:    pub fn query(mut self, query: Option<Box<Query>>) -> Self {
315:    pub fn without_rowid(mut self, without_rowid: bool) -> Self {
320:    pub fn like(mut self, like: Option<CreateTableLikeKind>) -> Self {
326:    pub fn clone_clause(mut self, clone: Option<ObjectName>) -> Self {
331:    pub fn version(mut self, version: Option<TableVersion>) -> Self {
336:    pub fn comment_after_column_def(mut self, comment: Option<CommentDef>) -> Self {
341:    pub fn on_commit(mut self, on_commit: Option<OnCommit>) -> Self {
346:    pub fn on_cluster(mut self, on_cluster: Option<Ident>) -> Self {
351:    pub fn primary_key(mut self, primary_key: Option<Box<Expr>>) -> Self {
356:    pub fn order_by(mut self, order_by: Option<OneOrManyWithParens<Expr>>) -> Self {
361:    pub fn partition_by(mut self, partition_by: Option<Box<Expr>>) -> Self {
366:    pub fn cluster_by(mut self, cluster_by: Option<WrappedCollection<Vec<Expr>>>) -> Self {
371:    pub fn clustered_by(mut self, clustered_by: Option<ClusteredBy>) -> Self {
376:    pub fn inherits(mut self, inherits: Option<Vec<ObjectName>>) -> Self {
382:    pub fn partition_of(mut self, partition_of: Option<ObjectName>) -> Self {
388:    pub fn for_values(mut self, for_values: Option<ForValues>) -> Self {
394:    pub fn strict(mut self, strict: bool) -> Self {
399:    pub fn copy_grants(mut self, copy_grants: bool) -> Self {
404:    pub fn enable_schema_evolution(mut self, enable_schema_evolution: Option<bool>) -> Self {
409:    pub fn change_tracking(mut self, change_tracking: Option<bool>) -> Self {
414:    pub fn data_retention_time_in_days(mut self, data_retention_time_in_days: Option<u64>) -> Self {
419:    pub fn max_data_extension_time_in_days(
427:    pub fn default_ddl_collation(mut self, default_ddl_collation: Option<String>) -> Self {
432:    pub fn with_aggregation_policy(mut self, with_aggregation_policy: Option<ObjectName>) -> Self {
437:    pub fn with_row_access_policy(
445:    pub fn with_tags(mut self, with_tags: Option<Vec<Tag>>) -> Self {
450:    pub fn base_location(mut self, base_location: Option<String>) -> Self {
455:    pub fn external_volume(mut self, external_volume: Option<String>) -> Self {
460:    pub fn catalog(mut self, catalog: Option<String>) -> Self {
465:    pub fn catalog_sync(mut self, catalog_sync: Option<String>) -> Self {
470:    pub fn storage_serialization_policy(
478:    pub fn table_options(mut self, table_options: CreateTableOptions) -> Self {
483:    pub fn target_lag(mut self, target_lag: Option<String>) -> Self {
488:    pub fn warehouse(mut self, warehouse: Option<Ident>) -> Self {
493:    pub fn refresh_mode(mut self, refresh_mode: Option<RefreshModeKind>) -> Self {
498:    pub fn initialize(mut self, initialize: Option<InitializeKind>) -> Self {
503:    pub fn require_user(mut self, require_user: bool) -> Self {
508:    pub fn build(self) -> CreateTable {
658:    pub fn test_from_valid_statement() {
668:    pub fn test_from_invalid_statement() {
</workspace_result>

### Turn 127 (Assistant)
[tool_request: grep]
- pattern: impl fmt::Display for ResetConfig|impl fmt::Display for Owner|impl fmt::Display for SqlOption
- path: /workspace/repo/src/ast
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/helpers/stmt_create_table.rs
- offset: 66
- limit: 180
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/helpers/stmt_create_table.rs
- offset: 500
- limit: 160
[tool_request: grep]
- pattern: impl fmt::Display for ResetConfig|ResetConfig::
- path: /workspace/repo/src

### Turn 128 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 2 matching lines
/workspace/repo/src/ast/mod.rs
8460:impl fmt::Display for SqlOption {

/workspace/repo/src/ast/ddl.rs
655:impl fmt::Display for Owner {
</workspace_result>

### Turn 129 (Function)
[tool_response]
66→pub struct CreateTableBuilder {
    /// Whether the statement uses `OR REPLACE`.
    pub or_replace: bool,
    /// Whether the table is `TEMPORARY`.
70→    pub temporary: bool,
    /// Whether the table is `EXTERNAL`.
    pub external: bool,
    /// Optional `GLOBAL` flag for dialects that support it.
    pub global: Option<bool>,
    /// Whether `IF NOT EXISTS` was specified.
    pub if_not_exists: bool,
    /// Whether `TRANSIENT` was specified.
    pub transient: bool,
    /// Whether `VOLATILE` was specified.
80→    pub volatile: bool,
    /// Iceberg-specific table flag.
    pub iceberg: bool,
    /// Whether `DYNAMIC` table option is set.
    pub dynamic: bool,
    /// The table name.
    pub name: ObjectName,
    /// Column definitions for the table.
    pub columns: Vec<ColumnDef>,
    /// Table-level constraints.
90→    pub constraints: Vec<TableConstraint>,
    /// Hive distribution style.
    pub hive_distribution: HiveDistributionStyle,
    /// Optional Hive format settings.
    pub hive_formats: Option<HiveFormat>,
    /// Optional file format for storage.
    pub file_format: Option<FileFormat>,
    /// Optional storage location.
    pub location: Option<String>,
    /// Optional `AS SELECT` query for the table.
100→    pub query: Option<Box<Query>>,
    /// Whether `WITHOUT ROWID` is set.
    pub without_rowid: bool,
    /// Optional `LIKE` clause kind.
    pub like: Option<CreateTableLikeKind>,
    /// Optional `CLONE` source object name.
    pub clone: Option<ObjectName>,
    /// Optional table version.
    pub version: Option<TableVersion>,
    /// Optional table comment.
110→    pub comment: Option<CommentDef>,
    /// Optional `ON COMMIT` behavior.
    pub on_commit: Option<OnCommit>,
    /// Optional cluster identifier.
    pub on_cluster: Option<Ident>,
    /// Optional primary key expression.
    pub primary_key: Option<Box<Expr>>,
    /// Optional `ORDER BY` for clustering/sorting.
    pub order_by: Option<OneOrManyWithParens<Expr>>,
    /// Optional `PARTITION BY` expression.
120→    pub partition_by: Option<Box<Expr>>,
    /// Optional `CLUSTER BY` expressions.
    pub cluster_by: Option<WrappedCollection<Vec<Expr>>>,
    /// Optional `CLUSTERED BY` clause.
    pub clustered_by: Option<ClusteredBy>,
    /// Optional parent tables (`INHERITS`).
    pub inherits: Option<Vec<ObjectName>>,
    /// Optional partitioned table (`PARTITION OF`)
    pub partition_of: Option<ObjectName>,
    /// Range of values associated with the partition (`FOR VALUES`)
130→    pub for_values: Option<ForValues>,
    /// `STRICT` table flag.
    pub strict: bool,
    /// Whether to copy grants from the source.
    pub copy_grants: bool,
    /// Optional flag for schema evolution support.
    pub enable_schema_evolution: Option<bool>,
    /// Optional change tracking flag.
    pub change_tracking: Option<bool>,
    /// Optional data retention time in days.
140→    pub data_retention_time_in_days: Option<u64>,
    /// Optional max data extension time in days.
    pub max_data_extension_time_in_days: Option<u64>,
    /// Optional default DDL collation.
    pub default_ddl_collation: Option<String>,
    /// Optional aggregation policy object name.
    pub with_aggregation_policy: Option<ObjectName>,
    /// Optional row access policy applied to the table.
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Optional tags/labels attached to the table metadata.
150→    pub with_tags: Option<Vec<Tag>>,
    /// Optional base location for staged data.
    pub base_location: Option<String>,
    /// Optional external volume identifier.
    pub external_volume: Option<String>,
    /// Optional catalog name.
    pub catalog: Option<String>,
    /// Optional catalog synchronization option.
    pub catalog_sync: Option<String>,
    /// Optional storage serialization policy.
160→    pub storage_serialization_policy: Option<StorageSerializationPolicy>,
    /// Parsed table options from the statement.
    pub table_options: CreateTableOptions,
    /// Optional target lag configuration.
    pub target_lag: Option<String>,
    /// Optional warehouse identifier.
    pub warehouse: Option<Ident>,
    /// Optional refresh mode for materialized tables.
    pub refresh_mode: Option<RefreshModeKind>,
    /// Optional initialization kind for the table.
170→    pub initialize: Option<InitializeKind>,
    /// Whether operations require a user identity.
    pub require_user: bool,
}

impl CreateTableBuilder {
    /// Create a new `CreateTableBuilder` for the given table name.
    pub fn new(name: ObjectName) -> Self {
        Self {
            or_replace: false,
180→            temporary: false,
            external: false,
            global: None,
            if_not_exists: false,
            transient: false,
            volatile: false,
            iceberg: false,
            dynamic: false,
            name,
            columns: vec![],
190→            constraints: vec![],
            hive_distribution: HiveDistributionStyle::NONE,
            hive_formats: None,
            file_format: None,
            location: None,
            query: None,
            without_rowid: false,
            like: None,
            clone: None,
            version: None,
200→            comment: None,
            on_commit: None,
            on_cluster: None,
            primary_key: None,
            order_by: None,
            partition_by: None,
            cluster_by: None,
            clustered_by: None,
            inherits: None,
            partition_of: None,
210→            for_values: None,
            strict: false,
            copy_grants: false,
            enable_schema_evolution: None,
            change_tracking: None,
            data_retention_time_in_days: None,
            max_data_extension_time_in_days: None,
            default_ddl_collation: None,
            with_aggregation_policy: None,
            with_row_access_policy: None,
220→            with_tags: None,
            base_location: None,
            external_volume: None,
            catalog: None,
            catalog_sync: None,
            storage_serialization_policy: None,
            table_options: CreateTableOptions::None,
            target_lag: None,
            warehouse: None,
            refresh_mode: None,
230→            initialize: None,
            require_user: false,
        }
    }
    /// Set `OR REPLACE` for the CREATE TABLE statement.
    pub fn or_replace(mut self, or_replace: bool) -> Self {
        self.or_replace = or_replace;
        self
    }
    /// Mark the table as `TEMPORARY`.
240→    pub fn temporary(mut self, temporary: bool) -> Self {
        self.temporary = temporary;
        self
    }
    /// Mark the table as `EXTERNAL`.
    pub fn external(mut self, external: bool) -> Self {

### Turn 130 (Function)
[tool_response]
500→        self
    }
    /// Require a user identity for table operations.
    pub fn require_user(mut self, require_user: bool) -> Self {
        self.require_user = require_user;
        self
    }
    /// Consume the builder and produce a `CreateTable`.
    pub fn build(self) -> CreateTable {
        CreateTable {
510→            or_replace: self.or_replace,
            temporary: self.temporary,
            external: self.external,
            global: self.global,
            if_not_exists: self.if_not_exists,
            transient: self.transient,
            volatile: self.volatile,
            iceberg: self.iceberg,
            dynamic: self.dynamic,
            name: self.name,
520→            columns: self.columns,
            constraints: self.constraints,
            hive_distribution: self.hive_distribution,
            hive_formats: self.hive_formats,
            file_format: self.file_format,
            location: self.location,
            query: self.query,
            without_rowid: self.without_rowid,
            like: self.like,
            clone: self.clone,
530→            version: self.version,
            comment: self.comment,
            on_commit: self.on_commit,
            on_cluster: self.on_cluster,
            primary_key: self.primary_key,
            order_by: self.order_by,
            partition_by: self.partition_by,
            cluster_by: self.cluster_by,
            clustered_by: self.clustered_by,
            inherits: self.inherits,
540→            partition_of: self.partition_of,
            for_values: self.for_values,
            strict: self.strict,
            copy_grants: self.copy_grants,
            enable_schema_evolution: self.enable_schema_evolution,
            change_tracking: self.change_tracking,
            data_retention_time_in_days: self.data_retention_time_in_days,
            max_data_extension_time_in_days: self.max_data_extension_time_in_days,
            default_ddl_collation: self.default_ddl_collation,
            with_aggregation_policy: self.with_aggregation_policy,
550→            with_row_access_policy: self.with_row_access_policy,
            with_tags: self.with_tags,
            base_location: self.base_location,
            external_volume: self.external_volume,
            catalog: self.catalog,
            catalog_sync: self.catalog_sync,
            storage_serialization_policy: self.storage_serialization_policy,
            table_options: self.table_options,
            target_lag: self.target_lag,
            warehouse: self.warehouse,
560→            refresh_mode: self.refresh_mode,
            initialize: self.initialize,
            require_user: self.require_user,
        }
    }
}

impl TryFrom<Statement> for CreateTableBuilder {
    type Error = ParserError;

570→    // As the builder can be transformed back to a statement, it shouldn't be a problem to take the
    // ownership.
    fn try_from(stmt: Statement) -> Result<Self, Self::Error> {
        match stmt {
            Statement::CreateTable(create_table) => Ok(create_table.into()),
            _ => Err(ParserError::ParserError(format!(
                "Expected create table statement, but received: {stmt}"
            ))),
        }
    }
580→}

impl From<CreateTable> for CreateTableBuilder {
    fn from(table: CreateTable) -> Self {
        Self {
            or_replace: table.or_replace,
            temporary: table.temporary,
            external: table.external,
            global: table.global,
            if_not_exists: table.if_not_exists,
590→            transient: table.transient,
            volatile: table.volatile,
            iceberg: table.iceberg,
            dynamic: table.dynamic,
            name: table.name,
            columns: table.columns,
            constraints: table.constraints,
            hive_distribution: table.hive_distribution,
            hive_formats: table.hive_formats,
            file_format: table.file_format,
600→            location: table.location,
            query: table.query,
            without_rowid: table.without_rowid,
            like: table.like,
            clone: table.clone,
            version: table.version,
            comment: table.comment,
            on_commit: table.on_commit,
            on_cluster: table.on_cluster,
            primary_key: table.primary_key,
610→            order_by: table.order_by,
            partition_by: table.partition_by,
            cluster_by: table.cluster_by,
            clustered_by: table.clustered_by,
            inherits: table.inherits,
            partition_of: table.partition_of,
            for_values: table.for_values,
            strict: table.strict,
            copy_grants: table.copy_grants,
            enable_schema_evolution: table.enable_schema_evolution,
620→            change_tracking: table.change_tracking,
            data_retention_time_in_days: table.data_retention_time_in_days,
            max_data_extension_time_in_days: table.max_data_extension_time_in_days,
            default_ddl_collation: table.default_ddl_collation,
            with_aggregation_policy: table.with_aggregation_policy,
            with_row_access_policy: table.with_row_access_policy,
            with_tags: table.with_tags,
            base_location: table.base_location,
            external_volume: table.external_volume,
            catalog: table.catalog,
630→            catalog_sync: table.catalog_sync,
            storage_serialization_policy: table.storage_serialization_policy,
            table_options: table.table_options,
            target_lag: table.target_lag,
            warehouse: table.warehouse,
            refresh_mode: table.refresh_mode,
            initialize: table.initialize,
            require_user: table.require_user,
        }
    }
640→}

/// Helper return type when parsing configuration for a `CREATE TABLE` statement.
#[derive(Default)]
pub(crate) struct CreateTableConfiguration {
    pub partition_by: Option<Box<Expr>>,
    pub cluster_by: Option<WrappedCollection<Vec<Expr>>>,
    pub inherits: Option<Vec<ObjectName>>,
    pub table_options: CreateTableOptions,
}
650→
#[cfg(test)]
mod tests {
    use crate::ast::helpers::stmt_create_table::CreateTableBuilder;
    use crate::ast::{Ident, ObjectName, Statement};
    use crate::parser::ParserError;

    #[test]
    pub fn test_from_valid_statement() {
        let builder = CreateTableBuilder::new(ObjectName::from(vec![Ident::new("table_name")]));

### Turn 131 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 4 matching lines
/workspace/repo/src/parser/alter.rs
424:                    config_name: ResetConfig::ALL,
430:                    config_name: ResetConfig::ConfigName(config_name),

/workspace/repo/src/ast/dcl.rs
233:                    ResetConfig::ALL => write!(f, "RESET ALL"),
234:                    ResetConfig::ConfigName(name) => write!(f, "RESET {name}"),
</workspace_result>

### Turn 132 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 620
- limit: 70
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 8440
- limit: 50
[tool_request: grep]
- pattern: snapshot:
- path: /workspace/repo/src/ast/mod.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 6500
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 500
- limit: 80
[tool_request: grep]
- pattern: optimizer_hint|CreateTable \{|Function \{|TableAlias \{|ExcludeSelectItem|rows:|return_type|KeyValueOptionKind|CeilFloorKind|CastFormat|FunctionDefinitionSetParam|LambdaFunction|ShowStatementOptions|FileSize \{|threshold:|count:|starts_with|limit_from|Separator\(
- path: /workspace/repo/src/ast/spans.rs

### Turn 133 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 1 matching lines
/workspace/repo/src/ast/mod.rs
3204:        snapshot: Option<Value>,
</workspace_result>

### Turn 134 (Function)
[tool_response]
500→            Statement::Vacuum(..) => Span::empty(),
            Statement::AlterUser(..) => Span::empty(),
            Statement::Reset(..) => Span::empty(),
        }
    }
}

impl Spanned for Use {
    fn span(&self) -> Span {
        match self {
510→            Use::Catalog(object_name) => object_name.span(),
            Use::Schema(object_name) => object_name.span(),
            Use::Database(object_name) => object_name.span(),
            Use::Warehouse(object_name) => object_name.span(),
            Use::Role(object_name) => object_name.span(),
            Use::SecondaryRoles(secondary_roles) => {
                if let SecondaryRoles::List(roles) = secondary_roles {
                    return union_spans(roles.iter().map(|i| i.span));
                }
                Span::empty()
520→            }
            Use::Object(object_name) => object_name.span(),
            Use::Default => Span::empty(),
        }
    }
}

impl Spanned for CreateTable {
    fn span(&self) -> Span {
        let CreateTable {
530→            or_replace: _,    // bool
            temporary: _,     // bool
            external: _,      // bool
            global: _,        // bool
            dynamic: _,       // bool
            if_not_exists: _, // bool
            transient: _,     // bool
            volatile: _,      // bool
            iceberg: _,       // bool, Snowflake specific
            name,
540→            columns,
            constraints,
            hive_distribution: _, // hive specific
            hive_formats: _,      // hive specific
            file_format: _,       // enum
            location: _,          // string, no span
            query,
            without_rowid: _, // bool
            like: _,
            clone,
550→            comment: _, // todo, no span
            on_commit: _,
            on_cluster: _,   // todo, clickhouse specific
            primary_key: _,  // todo, clickhouse specific
            order_by: _,     // todo, clickhouse specific
            partition_by: _, // todo, BigQuery specific
            cluster_by: _,   // todo, BigQuery specific
            clustered_by: _, // todo, Hive specific
            inherits: _,     // todo, PostgreSQL specific
            partition_of,
560→            for_values,
            strict: _,                          // bool
            copy_grants: _,                     // bool
            enable_schema_evolution: _,         // bool
            change_tracking: _,                 // bool
            data_retention_time_in_days: _,     // u64, no span
            max_data_extension_time_in_days: _, // u64, no span
            default_ddl_collation: _,           // string, no span
            with_aggregation_policy: _,         // todo, Snowflake specific
            with_row_access_policy: _,          // todo, Snowflake specific
570→            with_tags: _,                       // todo, Snowflake specific
            external_volume: _,                 // todo, Snowflake specific
            base_location: _,                   // todo, Snowflake specific
            catalog: _,                         // todo, Snowflake specific
            catalog_sync: _,                    // todo, Snowflake specific
            storage_serialization_policy: _,
            table_options,
            target_lag: _,
            warehouse: _,
            version: _,

### Turn 135 (Function)
[tool_response]
620→    Default,
    /// `NONE` lock.
    None,
    /// `SHARED` lock.
    Shared,
    /// `EXCLUSIVE` lock.
    Exclusive,
}

impl fmt::Display for AlterTableLock {
630→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str(match self {
            Self::Default => "DEFAULT",
            Self::None => "NONE",
            Self::Shared => "SHARED",
            Self::Exclusive => "EXCLUSIVE",
        })
    }
}

640→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// New owner specification for `ALTER TABLE ... OWNER TO ...`
pub enum Owner {
    /// A specific user/role identifier.
    Ident(Ident),
    /// `CURRENT_ROLE` keyword.
    CurrentRole,
    /// `CURRENT_USER` keyword.
650→    CurrentUser,
    /// `SESSION_USER` keyword.
    SessionUser,
}

impl fmt::Display for Owner {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Owner::Ident(ident) => write!(f, "{ident}"),
            Owner::CurrentRole => write!(f, "CURRENT_ROLE"),
660→            Owner::CurrentUser => write!(f, "CURRENT_USER"),
            Owner::SessionUser => write!(f, "SESSION_USER"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// New connector owner specification for `ALTER CONNECTOR ... OWNER TO ...`
670→pub enum AlterConnectorOwner {
    /// `USER <ident>` connector owner.
    User(Ident),
    /// `ROLE <ident>` connector owner.
    Role(Ident),
}

impl fmt::Display for AlterConnectorOwner {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
680→            AlterConnectorOwner::User(ident) => write!(f, "USER {ident}"),
            AlterConnectorOwner::Role(ident) => write!(f, "ROLE {ident}"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Alterations that can be applied to an index.

### Turn 136 (Function)
[tool_response]
6500→    /// Fetch the prior row.
    Prior,
    /// Fetch the first row.
    First,
    /// Fetch the last row.
    Last,
    /// Fetch an absolute row by index.
    Absolute {
        /// The absolute index value.
        limit: Value,
6510→    },
    /// Fetch a row relative to the current position.
    Relative {
        /// The relative offset value.
        limit: Value,
    },
    /// Fetch all rows.
    All,
    // FORWARD
    // FORWARD count
6520→    /// Fetch forward by an optional limit.
    Forward {
        /// Optional forward limit.
        limit: Option<Value>,
    },
    /// Fetch all forward rows.
    ForwardAll,
    // BACKWARD
    // BACKWARD count
    /// Fetch backward by an optional limit.
6530→    Backward {
        /// Optional backward limit.
        limit: Option<Value>,
    },
    /// Fetch all backward rows.
    BackwardAll,
}

impl fmt::Display for FetchDirection {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
6540→        match self {
            FetchDirection::Count { limit } => f.write_str(&limit.to_string())?,
            FetchDirection::Next => f.write_str("NEXT")?,
            FetchDirection::Prior => f.write_str("PRIOR")?,
            FetchDirection::First => f.write_str("FIRST")?,
            FetchDirection::Last => f.write_str("LAST")?,
            FetchDirection::Absolute { limit } => {
                f.write_str("ABSOLUTE ")?;
                f.write_str(&limit.to_string())?;
            }

### Turn 137 (Function)
[tool_response]
8440→        column_name: Ident,
        /// Optional direction for the partition range (LEFT/RIGHT).
        range_direction: Option<PartitionRangeDirection>,
        /// Values that define the partition boundaries.
        for_values: Vec<Expr>,
    },
    /// Comment parameter (supports `=` and no `=` syntax)
    Comment(CommentDef),
    /// MySQL TableSpace option
    /// <https://dev.mysql.com/doc/refman/8.4/en/create-table.html>
8450→    TableSpace(TablespaceOption),
    /// An option representing a key value pair, where the value is a parenthesized list and with an optional name
    /// e.g.
    ///
    ///   UNION  = (tbl_name\[,tbl_name\]...) <https://dev.mysql.com/doc/refman/8.4/en/create-table.html>
    ///   ENGINE = ReplicatedMergeTree('/table_name','{replica}', ver) <https://clickhouse.com/docs/engines/table-engines/mergetree-family/replication>
    ///   ENGINE = SummingMergeTree(\[columns\]) <https://clickhouse.com/docs/engines/table-engines/mergetree-family/summingmergetree>
    NamedParenthesizedList(NamedParenthesizedList),
}

8460→impl fmt::Display for SqlOption {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            SqlOption::Clustered(c) => write!(f, "{c}"),
            SqlOption::Ident(ident) => {
                write!(f, "{ident}")
            }
            SqlOption::KeyValue { key: name, value } => {
                write!(f, "{name} = {value}")
            }
8470→            SqlOption::Partition {
                column_name,
                range_direction,
                for_values,
            } => {
                let direction = match range_direction {
                    Some(PartitionRangeDirection::Left) => " LEFT",
                    Some(PartitionRangeDirection::Right) => " RIGHT",
                    None => "",
                };
8480→
                write!(
                    f,
                    "PARTITION ({} RANGE{} FOR VALUES ({}))",
                    column_name,
                    direction,
                    display_comma_separated(for_values)
                )
            }
            SqlOption::TableSpace(tablespace_option) => {

### Turn 138 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 20 matching lines
/workspace/repo/src/ast/spans.rs
36:    CreateTableOptions, Cte, Delete, DoUpdate, ExceptSelectItem, ExcludeSelectItem, Expr,
158:            rows: _, // enum
440:            Statement::CreateFunction { .. } => Span::empty(),
527:impl Spanned for CreateTable {
529:        let CreateTable {
899:            optimizer_hint: _,
933:            optimizer_hint: _,
1297:            optimizer_hint: _,
1692:impl Spanned for Function {
1694:        let Function {
1755:            FunctionArgumentClause::Separator(value) => value.span(),
1839:impl Spanned for ExcludeSelectItem {
1842:            ExcludeSelectItem::Single(ident) => ident.span,
1843:            ExcludeSelectItem::Multiple(vec) => union_spans(vec.iter().map(|i| i.span)),
1929:            TableFactor::TableFunction { expr, alias } => expr
1951:            TableFactor::Function {
2135:impl Spanned for TableAlias {
2137:        let TableAlias {
2241:            optimizer_hint: _,
2835:            optimizer_hint: _,
</workspace_result>

### Turn 139 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 14150
- limit: 120
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 860
- limit: 90
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 1260
- limit: 60
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 1920
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 2120
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 2200
- limit: 60
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 2800
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 380
- limit: 80

### Turn 140 (Function)
[tool_response]
2800→        assert_eq!(stmt_span.start, (2, 7).into());
        assert_eq!(stmt_span.end, (4, 24).into());
    }

    #[test]
    fn test_merge_statement_spans() {
        let sql = r#"
        -- plain merge statement; no RETURNING, no OUTPUT

        MERGE INTO target_table USING source_table
2810→                ON target_table.id = source_table.oooid

        /* an inline comment */ WHEN NOT MATCHED THEN
            INSERT (ID, description)
               VALUES (source_table.id, source_table.description)

            -- another one
                WHEN MATCHED AND target_table.x = 'X' THEN
            UPDATE SET target_table.description = source_table.description

2820→              WHEN MATCHED AND target_table.x != 'X' THEN   DELETE
        WHEN NOT MATCHED AND 1 THEN INSERT (product, quantity) ROW
        "#;

        let r = Parser::parse_sql(&crate::dialect::GenericDialect, sql).unwrap();
        assert_eq!(1, r.len());

        // ~ assert the span of the whole statement
        let stmt_span = r[0].span();
        assert_eq!(stmt_span.start, (4, 9).into());
2830→        assert_eq!(stmt_span.end, (16, 67).into());

        // ~ individual tokens within the statement
        let Statement::Merge(Merge {
            merge_token,
            optimizer_hint: _,
            into: _,
            table: _,
            source: _,
            on: _,
2840→            clauses,
            output,
        }) = &r[0]
        else {
            panic!("not a MERGE statement");
        };
        assert_eq!(
            merge_token.0.span,
            Span::new(Location::new(4, 9), Location::new(4, 14))
        );

### Turn 141 (Function)
[tool_response]
380→            Statement::DropOperator(drop_operator) => drop_operator.span(),
            Statement::DropOperatorFamily(drop_operator_family) => drop_operator_family.span(),
            Statement::DropOperatorClass(drop_operator_class) => drop_operator_class.span(),
            Statement::CreateSecret { .. } => Span::empty(),
            Statement::CreateServer { .. } => Span::empty(),
            Statement::CreateConnector { .. } => Span::empty(),
            Statement::CreateOperator(create_operator) => create_operator.span(),
            Statement::CreateOperatorFamily(create_operator_family) => {
                create_operator_family.span()
            }
390→            Statement::CreateOperatorClass(create_operator_class) => create_operator_class.span(),
            Statement::AlterTable(alter_table) => alter_table.span(),
            Statement::AlterIndex { name, operation } => name.span().union(&operation.span()),
            Statement::AlterView {
                name,
                columns,
                query,
                with_options,
            } => union_spans(
                core::iter::once(name.span())
400→                    .chain(columns.iter().map(|i| i.span))
                    .chain(core::iter::once(query.span()))
                    .chain(with_options.iter().map(|i| i.span())),
            ),
            // These statements need to be implemented
            Statement::AlterType { .. } => Span::empty(),
            Statement::AlterOperator { .. } => Span::empty(),
            Statement::AlterOperatorFamily { .. } => Span::empty(),
            Statement::AlterOperatorClass { .. } => Span::empty(),
            Statement::AlterRole { .. } => Span::empty(),
410→            Statement::AlterSession { .. } => Span::empty(),
            Statement::AttachDatabase { .. } => Span::empty(),
            Statement::AttachDuckDBDatabase { .. } => Span::empty(),
            Statement::DetachDuckDBDatabase { .. } => Span::empty(),
            Statement::Drop { .. } => Span::empty(),
            Statement::DropFunction(drop_function) => drop_function.span(),
            Statement::DropDomain { .. } => Span::empty(),
            Statement::DropProcedure { .. } => Span::empty(),
            Statement::DropSecret { .. } => Span::empty(),
            Statement::Declare { .. } => Span::empty(),
420→            Statement::Fetch { .. } => Span::empty(),
            Statement::Flush { .. } => Span::empty(),
            Statement::Discard { .. } => Span::empty(),
            Statement::Set(_) => Span::empty(),
            Statement::ShowFunctions { .. } => Span::empty(),
            Statement::ShowVariable { .. } => Span::empty(),
            Statement::ShowStatus { .. } => Span::empty(),
            Statement::ShowVariables { .. } => Span::empty(),
            Statement::ShowCreate { .. } => Span::empty(),
            Statement::ShowColumns { .. } => Span::empty(),
430→            Statement::ShowTables { .. } => Span::empty(),
            Statement::ShowCollation { .. } => Span::empty(),
            Statement::ShowCharset { .. } => Span::empty(),
            Statement::Use(u) => u.span(),
            Statement::StartTransaction { .. } => Span::empty(),
            Statement::Comment { .. } => Span::empty(),
            Statement::Commit { .. } => Span::empty(),
            Statement::Rollback { .. } => Span::empty(),
            Statement::CreateSchema { .. } => Span::empty(),
            Statement::CreateDatabase { .. } => Span::empty(),
440→            Statement::CreateFunction { .. } => Span::empty(),
            Statement::CreateDomain { .. } => Span::empty(),
            Statement::CreateTrigger { .. } => Span::empty(),
            Statement::DropTrigger { .. } => Span::empty(),
            Statement::CreateProcedure { .. } => Span::empty(),
            Statement::CreateMacro { .. } => Span::empty(),
            Statement::CreateStage { .. } => Span::empty(),
            Statement::Assert { .. } => Span::empty(),
            Statement::Grant { .. } => Span::empty(),
            Statement::Deny { .. } => Span::empty(),
450→            Statement::Revoke { .. } => Span::empty(),
            Statement::Deallocate { .. } => Span::empty(),
            Statement::Execute { .. } => Span::empty(),
            Statement::Prepare { .. } => Span::empty(),
            Statement::Kill { .. } => Span::empty(),
            Statement::ExplainTable { .. } => Span::empty(),
            Statement::Explain { .. } => Span::empty(),
            Statement::Savepoint { .. } => Span::empty(),
            Statement::ReleaseSavepoint { .. } => Span::empty(),
            Statement::Merge(merge) => merge.span(),

### Turn 142 (Function)
[tool_response]
2120→///
/// Missing spans:
/// - [FunctionArgExpr::Wildcard]
impl Spanned for FunctionArgExpr {
    fn span(&self) -> Span {
        match self {
            FunctionArgExpr::Expr(expr) => expr.span(),
            FunctionArgExpr::QualifiedWildcard(object_name) => {
                union_spans(object_name.0.iter().map(|i| i.span()))
            }
2130→            FunctionArgExpr::Wildcard => Span::empty(),
        }
    }
}

impl Spanned for TableAlias {
    fn span(&self) -> Span {
        let TableAlias {
            explicit: _,
            name,
2140→            columns,
        } = self;
        union_spans(core::iter::once(name.span).chain(columns.iter().map(Spanned::span)))
    }
}

impl Spanned for TableAliasColumnDef {
    fn span(&self) -> Span {
        let TableAliasColumnDef { name, data_type: _ } = self;

2150→        name.span
    }
}

impl Spanned for ValueWithSpan {
    fn span(&self) -> Span {
        self.span
    }
}


### Turn 143 (Function)
[tool_response]
1260→            }
        }
    }
}

impl Spanned for Interpolate {
    fn span(&self) -> Span {
        let Interpolate { exprs } = self;

        union_spans(exprs.iter().flat_map(|i| i.iter().map(|e| e.span())))
1270→    }
}

impl Spanned for InterpolateExpr {
    fn span(&self) -> Span {
        let InterpolateExpr { column, expr } = self;

        column.span.union_opt(&expr.as_ref().map(|e| e.span()))
    }
}
1280→
impl Spanned for AlterIndexOperation {
    fn span(&self) -> Span {
        match self {
            AlterIndexOperation::RenameIndex { index_name } => index_name.span(),
        }
    }
}

/// # partial span
1290→///
/// Missing spans:ever
/// - [Insert::insert_alias]
impl Spanned for Insert {
    fn span(&self) -> Span {
        let Insert {
            insert_token,
            optimizer_hint: _,
            or: _,     // enum, sqlite specific
            ignore: _, // bool
1300→            into: _,   // bool
            table,
            table_alias,
            columns,
            overwrite: _, // bool
            source,
            partitioned,
            after_columns,
            has_table_keyword: _, // bool
            on,
1310→            returning,
            replace_into: _, // bool
            priority: _,     // todo, mysql specific
            insert_alias: _, // todo, mysql specific
            assignments,
            settings: _,      // todo, clickhouse specific
            format_clause: _, // todo, clickhouse specific
        } = self;

        union_spans(

### Turn 144 (Function)
[tool_response]
860→/// - [AlterColumnOperation::SetNotNull]
/// - [AlterColumnOperation::DropNotNull]
/// - [AlterColumnOperation::DropDefault]
/// - [AlterColumnOperation::AddGenerated]
impl Spanned for AlterColumnOperation {
    fn span(&self) -> Span {
        match self {
            AlterColumnOperation::SetNotNull => Span::empty(),
            AlterColumnOperation::DropNotNull => Span::empty(),
            AlterColumnOperation::SetDefault { value } => value.span(),
870→            AlterColumnOperation::DropDefault => Span::empty(),
            AlterColumnOperation::SetDataType {
                data_type: _,
                using,
                had_set: _,
            } => using.as_ref().map_or(Span::empty(), |u| u.span()),
            AlterColumnOperation::AddGenerated { .. } => Span::empty(),
        }
    }
}
880→
impl Spanned for CopySource {
    fn span(&self) -> Span {
        match self {
            CopySource::Table {
                table_name,
                columns,
            } => union_spans(
                core::iter::once(table_name.span()).chain(columns.iter().map(|i| i.span)),
            ),
890→            CopySource::Query(query) => query.span(),
        }
    }
}

impl Spanned for Delete {
    fn span(&self) -> Span {
        let Delete {
            delete_token,
            optimizer_hint: _,
900→            tables,
            from,
            using,
            selection,
            returning,
            order_by,
            limit,
        } = self;

        union_spans(
910→            core::iter::once(delete_token.0.span).chain(
                tables
                    .iter()
                    .map(|i| i.span())
                    .chain(core::iter::once(from.span()))
                    .chain(
                        using
                            .iter()
                            .map(|u| union_spans(u.iter().map(|i| i.span()))),
                    )
920→                    .chain(selection.iter().map(|i| i.span()))
                    .chain(returning.iter().flat_map(|i| i.iter().map(|k| k.span())))
                    .chain(order_by.iter().map(|i| i.span()))
                    .chain(limit.iter().map(|i| i.span())),
            ),
        )
    }
}

impl Spanned for Update {
930→    fn span(&self) -> Span {
        let Update {
            update_token,
            optimizer_hint: _,
            table,
            assignments,
            from,
            selection,
            returning,
            or: _,
940→            limit,
        } = self;

        union_spans(
            core::iter::once(table.span())
                .chain(core::iter::once(update_token.0.span))
                .chain(assignments.iter().map(|i| i.span()))
                .chain(from.iter().map(|i| i.span()))
                .chain(selection.iter().map(|i| i.span()))
                .chain(returning.iter().flat_map(|i| i.iter().map(|k| k.span())))

### Turn 145 (Function)
[tool_response]
1920→            ),
            TableFactor::Derived {
                lateral: _,
                subquery,
                alias,
                sample: _,
            } => subquery
                .span()
                .union_opt(&alias.as_ref().map(|alias| alias.span())),
            TableFactor::TableFunction { expr, alias } => expr
1930→                .span()
                .union_opt(&alias.as_ref().map(|alias| alias.span())),
            TableFactor::UNNEST {
                alias,
                with_offset: _,
                with_offset_alias,
                array_exprs,
                with_ordinality: _,
            } => union_spans(
                alias
1940→                    .iter()
                    .map(|i| i.span())
                    .chain(array_exprs.iter().map(|i| i.span()))
                    .chain(with_offset_alias.as_ref().map(|i| i.span)),
            ),
            TableFactor::NestedJoin {
                table_with_joins,
                alias,
            } => table_with_joins
                .span()
1950→                .union_opt(&alias.as_ref().map(|alias| alias.span())),
            TableFactor::Function {
                lateral: _,
                name,
                args,
                alias,
            } => union_spans(
                name.0
                    .iter()
                    .map(|i| i.span())
1960→                    .chain(args.iter().map(|i| i.span()))
                    .chain(alias.as_ref().map(|alias| alias.span())),
            ),
            TableFactor::JsonTable { .. } => Span::empty(),
            TableFactor::XmlTable { .. } => Span::empty(),
            TableFactor::Pivot {
                table,
                aggregate_functions,
                value_column,
                value_source,

### Turn 146 (Function)
[tool_response]
2200→            JoinOperator::CrossApply => Span::empty(),
            JoinOperator::OuterApply => Span::empty(),
            JoinOperator::AsOf {
                match_condition,
                constraint,
            } => match_condition.span().union(&constraint.span()),
            JoinOperator::Anti(join_constraint) => join_constraint.span(),
            JoinOperator::Semi(join_constraint) => join_constraint.span(),
            JoinOperator::StraightJoin(join_constraint) => join_constraint.span(),
        }
2210→    }
}

/// # partial span
///
/// Missing spans:
/// - [JoinConstraint::Natural]
/// - [JoinConstraint::None]
impl Spanned for JoinConstraint {
    fn span(&self) -> Span {
2220→        match self {
            JoinConstraint::On(expr) => expr.span(),
            JoinConstraint::Using(vec) => union_spans(vec.iter().map(|i| i.span())),
            JoinConstraint::Natural => Span::empty(),
            JoinConstraint::None => Span::empty(),
        }
    }
}

impl Spanned for TableWithJoins {
2230→    fn span(&self) -> Span {
        let TableWithJoins { relation, joins } = self;

        union_spans(core::iter::once(relation.span()).chain(joins.iter().map(|item| item.span())))
    }
}

impl Spanned for Select {
    fn span(&self) -> Span {
        let Select {
2240→            select_token,
            optimizer_hint: _,
            distinct: _, // todo
            select_modifiers: _,
            top: _, // todo, mysql specific
            projection,
            exclude: _,
            into,
            from,
            lateral_views,
2250→            prewhere,
            selection,
            group_by,
            cluster_by,
            distribute_by,
            sort_by,
            having,
            named_window,
            qualify,
            window_before_qualify: _, // bool

### Turn 147 (Function)
[tool_response]
14150→    }

    /// Parses an optional optimizer hint at the current token position
    ///
    /// [MySQL](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html#optimizer-hints-overview)
    /// [Oracle](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Comments.html#GUID-D316D545-89E2-4D54-977F-FC97815CD62E)
    fn maybe_parse_optimizer_hint(&mut self) -> Result<Option<OptimizerHint>, ParserError> {
        let supports_hints = self.dialect.supports_comment_optimizer_hint();
        if !supports_hints {
            return Ok(None);
14160→        }
        loop {
            let t = self.peek_nth_token_no_skip_ref(0);
            match &t.token {
                Token::Whitespace(ws) => {
                    match ws {
                        Whitespace::SingleLineComment { comment, .. }
                        | Whitespace::MultiLineComment(comment) => {
                            return Ok(match comment.strip_prefix("+") {
                                None => None,
14170→                                Some(text) => {
                                    let hint = OptimizerHint {
                                        text: text.into(),
                                        style: if let Whitespace::SingleLineComment {
                                            prefix, ..
                                        } = ws
                                        {
                                            OptimizerHintStyle::SingleLine {
                                                prefix: prefix.clone(),
                                            }
14180→                                        } else {
                                            OptimizerHintStyle::MultiLine
                                        },
                                    };
                                    // Consume the comment token
                                    self.next_token_no_skip();
                                    Some(hint)
                                }
                            });
                        }
14190→                        Whitespace::Space | Whitespace::Tab | Whitespace::Newline => {
                            // Consume the token and try with the next whitespace or comment
                            self.next_token_no_skip();
                        }
                    }
                }
                _ => return Ok(None),
            }
        }
    }
14200→
    /// Parses MySQL SELECT modifiers and DISTINCT/ALL in any order.
    ///
    /// Manual testing shows odifiers can appear in any order, and modifiers other than DISTINCT/ALL
    /// can be repeated.
    ///
    /// <https://dev.mysql.com/doc/refman/8.4/en/select.html>
    fn parse_select_modifiers(
        &mut self,
    ) -> Result<(Option<SelectModifiers>, Option<Distinct>), ParserError> {
14210→        let mut modifiers = SelectModifiers::default();
        let mut distinct = None;

        let keywords = &[
            Keyword::ALL,
            Keyword::DISTINCT,
            Keyword::DISTINCTROW,
            Keyword::HIGH_PRIORITY,
            Keyword::STRAIGHT_JOIN,
            Keyword::SQL_SMALL_RESULT,
14220→            Keyword::SQL_BIG_RESULT,
            Keyword::SQL_BUFFER_RESULT,
            Keyword::SQL_NO_CACHE,
            Keyword::SQL_CALC_FOUND_ROWS,
        ];

        while let Some(keyword) = self.parse_one_of_keywords(keywords) {
            match keyword {
                Keyword::ALL | Keyword::DISTINCT if distinct.is_none() => {
                    self.prev_token();
14230→                    distinct = self.parse_all_or_distinct()?;
                }
                // DISTINCTROW is a MySQL-specific legacy (but not deprecated) alias for DISTINCT
                Keyword::DISTINCTROW if distinct.is_none() => {
                    distinct = Some(Distinct::Distinct);
                }
                Keyword::HIGH_PRIORITY => modifiers.high_priority = true,
                Keyword::STRAIGHT_JOIN => modifiers.straight_join = true,
                Keyword::SQL_SMALL_RESULT => modifiers.sql_small_result = true,
                Keyword::SQL_BIG_RESULT => modifiers.sql_big_result = true,
14240→                Keyword::SQL_BUFFER_RESULT => modifiers.sql_buffer_result = true,
                Keyword::SQL_NO_CACHE => modifiers.sql_no_cache = true,
                Keyword::SQL_CALC_FOUND_ROWS => modifiers.sql_calc_found_rows = true,
                _ => {
                    self.prev_token();
                    return self.expected(
                        "HIGH_PRIORITY, STRAIGHT_JOIN, or other MySQL select modifier",
                        self.peek_token(),
                    );
                }
14250→            }
        }

        // Avoid polluting the AST with `Some(SelectModifiers::default())` empty value unless there
        // actually were some modifiers set.
        let select_modifiers = if modifiers.is_any_set() {
            Some(modifiers)
        } else {
            None
        };
14260→        Ok((select_modifiers, distinct))
    }

    fn parse_value_table_mode(&mut self) -> Result<Option<ValueTableMode>, ParserError> {
        if !dialect_of!(self is BigQueryDialect) {
            return Ok(None);
        }

        let mode = if self.parse_keywords(&[Keyword::DISTINCT, Keyword::AS, Keyword::VALUE]) {
            Some(ValueTableMode::DistinctAsValue)

### Turn 148 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/table_constraints.rs
- offset: 120
- limit: 80
[tool_request: grep]
- pattern: TableConstraint::
- path: /workspace/repo/src/ast/spans.rs
[tool_request: grep]
- pattern: match.*TableConstraint|TableConstraint::
- path: /workspace/repo/src/ast
- glob: *.rs
- head_limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 1
- limit: 85

### Turn 149 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 6 matching lines
/workspace/repo/src/ast/spans.rs
621:            TableConstraint::Unique(constraint) => constraint.span(),
622:            TableConstraint::PrimaryKey(constraint) => constraint.span(),
623:            TableConstraint::ForeignKey(constraint) => constraint.span(),
624:            TableConstraint::Check(constraint) => constraint.span(),
625:            TableConstraint::Index(constraint) => constraint.span(),
626:            TableConstraint::FulltextOrSpatial(constraint) => constraint.span(),
</workspace_result>

### Turn 150 (Function)
[tool_response]
120→        TableConstraint::ForeignKey(constraint)
    }
}

impl From<CheckConstraint> for TableConstraint {
    fn from(constraint: CheckConstraint) -> Self {
        TableConstraint::Check(constraint)
    }
}

130→impl From<IndexConstraint> for TableConstraint {
    fn from(constraint: IndexConstraint) -> Self {
        TableConstraint::Index(constraint)
    }
}

impl From<FullTextOrSpatialConstraint> for TableConstraint {
    fn from(constraint: FullTextOrSpatialConstraint) -> Self {
        TableConstraint::FulltextOrSpatial(constraint)
    }
140→}

impl fmt::Display for TableConstraint {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            TableConstraint::Unique(constraint) => constraint.fmt(f),
            TableConstraint::PrimaryKey(constraint) => constraint.fmt(f),
            TableConstraint::ForeignKey(constraint) => constraint.fmt(f),
            TableConstraint::Check(constraint) => constraint.fmt(f),
            TableConstraint::Index(constraint) => constraint.fmt(f),
150→            TableConstraint::FulltextOrSpatial(constraint) => constraint.fmt(f),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// A `CHECK` constraint (`[ CONSTRAINT <name> ] CHECK (<expr>) [[NOT] ENFORCED]`).
pub struct CheckConstraint {
160→    /// Optional constraint name.
    pub name: Option<Ident>,
    /// The boolean expression the CHECK constraint enforces.
    pub expr: Box<Expr>,
    /// MySQL-specific `ENFORCED` / `NOT ENFORCED` flag.
    /// <https://dev.mysql.com/doc/refman/8.4/en/create-table.html>
    pub enforced: Option<bool>,
}

impl fmt::Display for CheckConstraint {
170→    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        use crate::ast::ddl::display_constraint_name;
        write!(
            f,
            "{}CHECK ({})",
            display_constraint_name(&self.name),
            self.expr
        )?;
        if let Some(b) = self.enforced {
            write!(f, " {}", if b { "ENFORCED" } else { "NOT ENFORCED" })
180→        } else {
            Ok(())
        }
    }
}

impl crate::ast::Spanned for CheckConstraint {
    fn span(&self) -> Span {
        self.expr
            .span()
190→            .union_opt(&self.name.as_ref().map(|i| i.span))
    }
}

/// A referential integrity constraint (`[ CONSTRAINT <name> ] FOREIGN KEY (<columns>)
/// REFERENCES <foreign_table> (<referred_columns>) [ MATCH { FULL | PARTIAL | SIMPLE } ]
/// { [ON DELETE <referential_action>] [ON UPDATE <referential_action>] |
///   [ON UPDATE <referential_action>] [ON DELETE <referential_action>]
/// }`).
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]

### Turn 151 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

//! AST types specific to CREATE/ALTER variants of [`Statement`](crate::ast::Statement)
//! (commonly referred to as Data Definition Language, or DDL)
20→
#[cfg(not(feature = "std"))]
use alloc::{
    boxed::Box,
    format,
    string::{String, ToString},
    vec,
    vec::Vec,
};
use core::fmt::{self, Display, Write};
30→
#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[cfg(feature = "visitor")]
use sqlparser_derive::{Visit, VisitMut};

use crate::ast::value::escape_single_quote_string;
use crate::ast::{
    display_comma_separated, display_separated,
40→    table_constraints::{
        CheckConstraint, ForeignKeyConstraint, PrimaryKeyConstraint, TableConstraint,
        UniqueConstraint,
    },
    ArgMode, AttachedToken, CommentDef, ConditionalStatements, CreateFunctionBody,
    CreateFunctionUsing, CreateTableLikeKind, CreateTableOptions, CreateViewParams, DataType, Expr,
    FileFormat, FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,
    FunctionDeterminismSpecifier, FunctionParallel, FunctionSecurity, HiveDistributionStyle,
    HiveFormat, HiveIOFormat, HiveRowFormat, HiveSetLocation, Ident, InitializeKind,
    MySQLColumnPosition, ObjectName, OnCommit, OneOrManyWithParens, OperateFunctionArg,
50→    OrderByExpr, ProjectionSelect, Query, RefreshModeKind, RowAccessPolicy, SequenceOptions,
    Spanned, SqlOption, StorageSerializationPolicy, TableVersion, Tag, TriggerEvent,
    TriggerExecBody, TriggerObject, TriggerPeriod, TriggerReferencing, Value, ValueWithSpan,
    WrappedCollection,
};
use crate::display_utils::{DisplayCommaSeparated, Indent, NewLine, SpaceOrNewline};
use crate::keywords::Keyword;
use crate::tokenizer::{Span, Token};

/// Index column type.
60→#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct IndexColumn {
    /// The indexed column expression.
    pub column: OrderByExpr,
    /// Optional operator class (index operator name).
    pub operator_class: Option<ObjectName>,
}

70→impl From<Ident> for IndexColumn {
    fn from(c: Ident) -> Self {
        Self {
            column: OrderByExpr::from(c),
            operator_class: None,
        }
    }
}

impl<'a> From<&'a str> for IndexColumn {
80→    fn from(c: &'a str) -> Self {
        let ident = Ident::new(c);
        ident.into()
    }
}


### Turn 152 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 18 matching lines
/workspace/repo/src/ast/spans.rs
621:            TableConstraint::Unique(constraint) => constraint.span(),
622:            TableConstraint::PrimaryKey(constraint) => constraint.span(),
623:            TableConstraint::ForeignKey(constraint) => constraint.span(),
624:            TableConstraint::Check(constraint) => constraint.span(),
625:            TableConstraint::Index(constraint) => constraint.span(),
626:            TableConstraint::FulltextOrSpatial(constraint) => constraint.span(),

/workspace/repo/src/ast/table_constraints.rs
108:        TableConstraint::Unique(constraint)
114:        TableConstraint::PrimaryKey(constraint)
120:        TableConstraint::ForeignKey(constraint)
126:        TableConstraint::Check(constraint)
132:        TableConstraint::Index(constraint)
138:        TableConstraint::FulltextOrSpatial(constraint)
145:            TableConstraint::Unique(constraint) => constraint.fmt(f),
146:            TableConstraint::PrimaryKey(constraint) => constraint.fmt(f),
147:            TableConstraint::ForeignKey(constraint) => constraint.fmt(f),
148:            TableConstraint::Check(constraint) => constraint.fmt(f),
149:            TableConstraint::Index(constraint) => constraint.fmt(f),
150:            TableConstraint::FulltextOrSpatial(constraint) => constraint.fmt(f),
</workspace_result>

### Turn 153 (Assistant)
[tool_request: grep]
- pattern: fn display_constraint_name|struct ConstraintCharacteristics|impl fmt::Display for ConstraintCharacteristics
- path: /workspace/repo/src/ast/ddl.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 5280
- limit: 20
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 5345
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 5555
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 6020
- limit: 30
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 6095
- limit: 45
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 140
- limit: 30
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 1825
- limit: 30
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 1735
- limit: 30
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 3185
- limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 7820
- limit: 70

### Turn 154 (Function)
[tool_response]
1825→                .chain(opt_rename.as_ref().map(|i| i.span()))
                .chain(opt_replace.as_ref().map(|i| i.span()))
                .chain(opt_except.as_ref().map(|i| i.span())),
        )
    }
1830→}

/// # missing span
impl Spanned for IlikeSelectItem {
    fn span(&self) -> Span {
        Span::empty()
    }
}

impl Spanned for ExcludeSelectItem {
1840→    fn span(&self) -> Span {
        match self {
            ExcludeSelectItem::Single(ident) => ident.span,
            ExcludeSelectItem::Multiple(vec) => union_spans(vec.iter().map(|i| i.span)),
        }
    }
}

impl Spanned for RenameSelectItem {
    fn span(&self) -> Span {
1850→        match self {
            RenameSelectItem::Single(ident) => ident.ident.span.union(&ident.alias.span),
            RenameSelectItem::Multiple(vec) => {
                union_spans(vec.iter().map(|i| i.ident.span.union(&i.alias.span)))
            }

### Turn 155 (Function)
[tool_response]
140→                offset,
                limit_by,
            } => union_spans(
                limit
                    .iter()
                    .map(|i| i.span())
                    .chain(offset.as_ref().map(|i| i.span()))
                    .chain(limit_by.iter().map(|i| i.span())),
            ),
            LimitClause::OffsetCommaLimit { offset, limit } => offset.span().union(&limit.span()),
150→        }
    }
}

impl Spanned for Offset {
    fn span(&self) -> Span {
        let Offset {
            value,
            rows: _, // enum
        } = self;
160→
        value.span()
    }
}

impl Spanned for Fetch {
    fn span(&self) -> Span {
        let Fetch {
            with_ties: _, // bool
            percent: _,   // bool

### Turn 156 (Function)
[tool_response]
1735→            clauses,
        } = self;

        union_spans(
            // # todo: duplicate-treatment span
1740→            args.iter()
                .map(|i| i.span())
                .chain(clauses.iter().map(|i| i.span())),
        )
    }
}

impl Spanned for FunctionArgumentClause {
    fn span(&self) -> Span {
        match self {
1750→            FunctionArgumentClause::IgnoreOrRespectNulls(_) => Span::empty(),
            FunctionArgumentClause::OrderBy(vec) => union_spans(vec.iter().map(|i| i.expr.span())),
            FunctionArgumentClause::Limit(expr) => expr.span(),
            FunctionArgumentClause::OnOverflow(_) => Span::empty(),
            FunctionArgumentClause::Having(HavingBound(_kind, expr)) => expr.span(),
            FunctionArgumentClause::Separator(value) => value.span(),
            FunctionArgumentClause::JsonNullClause(_) => Span::empty(),
            FunctionArgumentClause::JsonReturningClause(_) => Span::empty(),
        }
    }
1760→}

/// # partial span
///
/// see Spanned impl for JsonPathElem for more information

### Turn 157 (Function)
[tool_response]
6095→            }
            Statement::UNLISTEN { channel } => {
                write!(f, "UNLISTEN {channel}")?;
                Ok(())
            }
6100→            Statement::NOTIFY { channel, payload } => {
                write!(f, "NOTIFY {channel}")?;
                if let Some(payload) = payload {
                    write!(f, ", '{payload}'")?;
                }
                Ok(())
            }
            Statement::RenameTable(rename_tables) => {
                write!(f, "RENAME TABLE {}", display_comma_separated(rename_tables))
            }
6110→            Statement::RaisError {
                message,
                severity,
                state,
                arguments,
                options,
            } => {
                write!(f, "RAISERROR({message}, {severity}, {state}")?;
                if !arguments.is_empty() {
                    write!(f, ", {}", display_comma_separated(arguments))?;
6120→                }
                write!(f, ")")?;
                if !options.is_empty() {
                    write!(f, " WITH {}", display_comma_separated(options))?;
                }
                Ok(())
            }
            Statement::Print(s) => write!(f, "{s}"),
            Statement::Return(r) => write!(f, "{r}"),
            Statement::List(command) => write!(f, "LIST {command}"),
6130→            Statement::Remove(command) => write!(f, "REMOVE {command}"),
            Statement::ExportData(e) => write!(f, "{e}"),
            Statement::CreateUser(s) => write!(f, "{s}"),
            Statement::AlterSchema(s) => write!(f, "{s}"),
            Statement::Vacuum(s) => write!(f, "{s}"),
            Statement::AlterUser(s) => write!(f, "{s}"),
            Statement::Reset(s) => write!(f, "{s}"),
        }
    }
}

### Turn 158 (Function)
[tool_response]
6020→                if let Some(repr) = representation {
                    write!(f, " {repr}")?;
                }
                Ok(())
            }
            Statement::Pragma { name, value, is_eq } => {
                write!(f, "PRAGMA {name}")?;
                if value.is_some() {
                    let val = value.as_ref().unwrap();
                    if *is_eq {
6030→                        write!(f, " = {val}")?;
                    } else {
                        write!(f, "({val})")?;
                    }
                }
                Ok(())
            }
            Statement::LockTables { tables } => {
                write!(f, "LOCK TABLES {}", display_comma_separated(tables))
            }
6040→            Statement::UnlockTables => {
                write!(f, "UNLOCK TABLES")
            }
            Statement::Unload {
                query,
                query_text,
                to,
                auth,
                with,
                options,

### Turn 159 (Function)
[tool_response]
5280→                    write!(f, " ({})", display_comma_separated(module_args))?;
                }
                Ok(())
            }
            Statement::CreateIndex(create_index) => create_index.fmt(f),
            Statement::CreateExtension(create_extension) => write!(f, "{create_extension}"),
            Statement::DropExtension(drop_extension) => write!(f, "{drop_extension}"),
            Statement::DropOperator(drop_operator) => write!(f, "{drop_operator}"),
            Statement::DropOperatorFamily(drop_operator_family) => {
                write!(f, "{drop_operator_family}")
5290→            }
            Statement::DropOperatorClass(drop_operator_class) => {
                write!(f, "{drop_operator_class}")
            }
            Statement::CreateRole(create_role) => write!(f, "{create_role}"),
            Statement::CreateSecret {
                or_replace,
                temporary,
                if_not_exists,
                name,

### Turn 160 (Function)
[tool_response]
5345→                name,
                columns,
                query,
                with_options,
            } => {
5350→                write!(f, "ALTER VIEW {name}")?;
                if !with_options.is_empty() {
                    write!(f, " WITH ({})", display_comma_separated(with_options))?;
                }
                if !columns.is_empty() {
                    write!(f, " ({})", display_comma_separated(columns))?;
                }
                write!(f, " AS {query}")
            }
            Statement::AlterType(AlterType { name, operation }) => {
5360→                write!(f, "ALTER TYPE {name} {operation}")
            }
            Statement::AlterOperator(alter_operator) => write!(f, "{alter_operator}"),
            Statement::AlterOperatorFamily(alter_operator_family) => {
                write!(f, "{alter_operator_family}")
            }
            Statement::AlterOperatorClass(alter_operator_class) => {
                write!(f, "{alter_operator_class}")
            }
            Statement::AlterRole { name, operation } => {
5370→                write!(f, "ALTER ROLE {name} {operation}")
            }
            Statement::AlterPolicy(alter_policy) => write!(f, "{alter_policy}"),
            Statement::AlterConnector {
                name,
                properties,
                url,
                owner,
            } => {
                write!(f, "ALTER CONNECTOR {name}")?;
5380→                if let Some(properties) = properties {
                    write!(
                        f,
                        " SET DCPROPERTIES({})",
                        display_comma_separated(properties)

### Turn 161 (Function)
[tool_response]
3185→    SetNames {
        /// Character set name to set.
        charset_name: Ident,
        /// Optional collation name.
        collation_name: Option<String>,
3190→    },
    /// ```sql
    /// SET NAMES DEFAULT
    /// ```
    ///
    /// Note: this is a MySQL-specific statement.
    SetNamesDefault {},
    /// ```sql
    /// SET TRANSACTION ...
    /// ```
3200→    SetTransaction {
        /// Transaction modes (e.g., ISOLATION LEVEL, READ ONLY).
        modes: Vec<TransactionMode>,
        /// Optional snapshot value for transaction snapshot control.
        snapshot: Option<Value>,
        /// `true` when the `SESSION` keyword was used.
        session: bool,
    },
}

3210→impl Display for Set {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::ParenthesizedAssignments { variables, values } => write!(
                f,
                "SET ({}) = ({})",
                display_comma_separated(variables),
                display_comma_separated(values)
            ),
            Self::MultipleAssignments { assignments } => {
3220→                write!(f, "SET {}", display_comma_separated(assignments))
            }
            Self::SetRole {
                context_modifier,
                role_name,

### Turn 162 (Function)
[tool_response]
5555→                Ok(())
            }
            Statement::ShowColumns {
                extended,
                full,
5560→                show_options,
            } => {
                write!(
                    f,
                    "SHOW {extended}{full}COLUMNS{show_options}",
                    extended = if *extended { "EXTENDED " } else { "" },
                    full = if *full { "FULL " } else { "" },
                )?;
                Ok(())
            }
5570→            Statement::ShowDatabases {
                terse,
                history,
                show_options,
            } => {
                write!(
                    f,
                    "SHOW {terse}DATABASES{history}{show_options}",
                    terse = if *terse { "TERSE " } else { "" },
                    history = if *history { " HISTORY" } else { "" },
5580→                )?;
                Ok(())
            }
            Statement::ShowSchemas {
                terse,
                history,
                show_options,
            } => {
                write!(
                    f,
5590→                    "SHOW {terse}SCHEMAS{history}{show_options}",
                    terse = if *terse { "TERSE " } else { "" },
                    history = if *history { " HISTORY" } else { "" },
                )?;
                Ok(())
            }
            Statement::ShowObjects(ShowObjects {
                terse,
                show_options,
            }) => {
5600→                write!(
                    f,
                    "SHOW {terse}OBJECTS{show_options}",
                    terse = if *terse { "TERSE " } else { "" },
                )?;

### Turn 163 (Function)
[tool_response]
7820→#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// Clauses that can appear inside a function argument list.
pub enum FunctionArgumentClause {
    /// Indicates how `NULL`s should be handled in the calculation, e.g. in `FIRST_VALUE` on [BigQuery].
    ///
    /// Syntax:
    /// ```plaintext
    /// { IGNORE | RESPECT } NULLS ]
    /// ```
7830→    ///
    /// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/navigation_functions#first_value
    IgnoreOrRespectNulls(NullTreatment),
    /// Specifies the the ordering for some ordered set aggregates, e.g. `ARRAY_AGG` on [BigQuery].
    ///
    /// [BigQuery]: https://cloud.google.com/bigquery/docs/reference/standard-sql/aggregate_functions#array_agg
    OrderBy(Vec<OrderByExpr>),
    /// Specifies a limit for the `ARRAY_AGG` and `ARRAY_CONCAT_AGG` functions on BigQuery.
    Limit(Expr),
    /// Specifies the behavior on overflow of the `LISTAGG` function.
7840→    ///
    /// See <https://trino.io/docs/current/functions/aggregate.html>.
    OnOverflow(ListAggOnOverflow),
    /// Specifies a minimum or maximum bound on the input to [`ANY_VALUE`] on BigQuery.
    ///
    /// Syntax:
    /// ```plaintext
    /// HAVING { MAX | MIN } expression
    /// ```
    ///
7850→    /// [`ANY_VALUE`]: https://cloud.google.com/bigquery/docs/reference/standard-sql/aggregate_functions#any_value
    Having(HavingBound),
    /// The `SEPARATOR` clause to the [`GROUP_CONCAT`] function in MySQL.
    ///
    /// [`GROUP_CONCAT`]: https://dev.mysql.com/doc/refman/8.0/en/aggregate-functions.html#function_group-concat
    Separator(Value),
    /// The `ON NULL` clause for some JSON functions.
    ///
    /// [MSSQL `JSON_ARRAY`](https://learn.microsoft.com/en-us/sql/t-sql/functions/json-array-transact-sql?view=sql-server-ver16)
    /// [MSSQL `JSON_OBJECT`](https://learn.microsoft.com/en-us/sql/t-sql/functions/json-object-transact-sql?view=sql-server-ver16>)
7860→    /// [PostgreSQL JSON functions](https://www.postgresql.org/docs/current/functions-json.html#FUNCTIONS-JSON-PROCESSING)
    JsonNullClause(JsonNullClause),
    /// The `RETURNING` clause for some JSON functions in PostgreSQL
    ///
    /// [`JSON_OBJECT`](https://www.postgresql.org/docs/current/functions-json.html#:~:text=json_object)
    JsonReturningClause(JsonReturningClause),
}

impl fmt::Display for FunctionArgumentClause {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
7870→        match self {
            FunctionArgumentClause::IgnoreOrRespectNulls(null_treatment) => {
                write!(f, "{null_treatment}")
            }
            FunctionArgumentClause::OrderBy(order_by) => {
                write!(f, "ORDER BY {}", display_comma_separated(order_by))
            }
            FunctionArgumentClause::Limit(limit) => write!(f, "LIMIT {limit}"),
            FunctionArgumentClause::OnOverflow(on_overflow) => write!(f, "{on_overflow}"),
            FunctionArgumentClause::Having(bound) => write!(f, "{bound}"),
7880→            FunctionArgumentClause::Separator(sep) => write!(f, "SEPARATOR {sep}"),
            FunctionArgumentClause::JsonNullClause(null_clause) => write!(f, "{null_clause}"),
            FunctionArgumentClause::JsonReturningClause(returning_clause) => {
                write!(f, "{returning_clause}")
            }
        }
    }
}

/// A method call

### Turn 164 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 3 matching lines
/workspace/repo/src/ast/ddl.rs
2174:pub(crate) fn display_constraint_name(name: &'_ Option<Ident>) -> impl fmt::Display + '_ {
2223:pub struct ConstraintCharacteristics {
2275:impl fmt::Display for ConstraintCharacteristics {
</workspace_result>

### Turn 165 (Assistant)
[tool_request: grep]
- pattern: impl Spanned for Value|fn span\(
- path: /workspace/repo/src/ast/value.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 2170
- limit: 120
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 1785
- limit: 50
[tool_request: grep]
- pattern: Values \{|rows
- path: /workspace/repo/src/ast/spans.rs

### Turn 166 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
No matches found
</workspace_result>

### Turn 167 (Function)
[tool_response]
1785→
impl Spanned for SelectItemQualifiedWildcardKind {
    fn span(&self) -> Span {
        match self {
            SelectItemQualifiedWildcardKind::ObjectName(object_name) => object_name.span(),
1790→            SelectItemQualifiedWildcardKind::Expr(expr) => expr.span(),
        }
    }
}

impl Spanned for SelectItem {
    fn span(&self) -> Span {
        match self {
            SelectItem::UnnamedExpr(expr) => expr.span(),
            SelectItem::ExprWithAlias { expr, alias } => expr.span().union(&alias.span),
1800→            SelectItem::QualifiedWildcard(kind, wildcard_additional_options) => union_spans(
                [kind.span()]
                    .into_iter()
                    .chain(iter::once(wildcard_additional_options.span())),
            ),
            SelectItem::Wildcard(wildcard_additional_options) => wildcard_additional_options.span(),
        }
    }
}

1810→impl Spanned for WildcardAdditionalOptions {
    fn span(&self) -> Span {
        let WildcardAdditionalOptions {
            wildcard_token,
            opt_ilike,
            opt_exclude,
            opt_except,
            opt_replace,
            opt_rename,
        } = self;
1820→
        union_spans(
            core::iter::once(wildcard_token.0.span)
                .chain(opt_ilike.as_ref().map(|i| i.span()))
                .chain(opt_exclude.as_ref().map(|i| i.span()))
                .chain(opt_rename.as_ref().map(|i| i.span()))
                .chain(opt_replace.as_ref().map(|i| i.span()))
                .chain(opt_except.as_ref().map(|i| i.span())),
        )
    }
1830→}

/// # missing span
impl Spanned for IlikeSelectItem {
    fn span(&self) -> Span {

### Turn 168 (Function)
[tool_response]
2170→    Stored,
}

#[must_use]
pub(crate) fn display_constraint_name(name: &'_ Option<Ident>) -> impl fmt::Display + '_ {
    struct ConstraintName<'a>(&'a Option<Ident>);
    impl fmt::Display for ConstraintName<'_> {
        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
            if let Some(name) = self.0 {
                write!(f, "CONSTRAINT {name} ")?;
2180→            }
            Ok(())
        }
    }
    ConstraintName(name)
}

/// If `option` is
/// * `Some(inner)` => create display struct for `"{prefix}{inner}{postfix}"`
/// * `_` => do nothing
2190→#[must_use]
pub(crate) fn display_option<'a, T: fmt::Display>(
    prefix: &'a str,
    postfix: &'a str,
    option: &'a Option<T>,
) -> impl fmt::Display + 'a {
    struct OptionDisplay<'a, T>(&'a str, &'a str, &'a Option<T>);
    impl<T: fmt::Display> fmt::Display for OptionDisplay<'_, T> {
        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
            if let Some(inner) = self.2 {
2200→                let (prefix, postfix) = (self.0, self.1);
                write!(f, "{prefix}{inner}{postfix}")?;
            }
            Ok(())
        }
    }
    OptionDisplay(prefix, postfix, option)
}

/// If `option` is
2210→/// * `Some(inner)` => create display struct for `" {inner}"`
/// * `_` => do nothing
#[must_use]
pub(crate) fn display_option_spaced<T: fmt::Display>(option: &Option<T>) -> impl fmt::Display + '_ {
    display_option(" ", "", option)
}

/// `<constraint_characteristics> = [ DEFERRABLE | NOT DEFERRABLE ] [ INITIALLY DEFERRED | INITIALLY IMMEDIATE ] [ ENFORCED | NOT ENFORCED ]`
///
/// Used in UNIQUE and foreign key constraints. The individual settings may occur in any order.
2220→#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Default, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct ConstraintCharacteristics {
    /// `[ DEFERRABLE | NOT DEFERRABLE ]`
    pub deferrable: Option<bool>,
    /// `[ INITIALLY DEFERRED | INITIALLY IMMEDIATE ]`
    pub initially: Option<DeferrableInitial>,
    /// `[ ENFORCED | NOT ENFORCED ]`
    pub enforced: Option<bool>,
2230→}

/// Initial setting for deferrable constraints (`INITIALLY IMMEDIATE` or `INITIALLY DEFERRED`).
#[derive(Debug, Copy, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum DeferrableInitial {
    /// `INITIALLY IMMEDIATE`
    Immediate,
    /// `INITIALLY DEFERRED`
2240→    Deferred,
}

impl ConstraintCharacteristics {
    fn deferrable_text(&self) -> Option<&'static str> {
        self.deferrable.map(|deferrable| {
            if deferrable {
                "DEFERRABLE"
            } else {
                "NOT DEFERRABLE"
2250→            }
        })
    }

    fn initially_immediate_text(&self) -> Option<&'static str> {
        self.initially
            .map(|initially_immediate| match initially_immediate {
                DeferrableInitial::Immediate => "INITIALLY IMMEDIATE",
                DeferrableInitial::Deferred => "INITIALLY DEFERRED",
            })
2260→    }

    fn enforced_text(&self) -> Option<&'static str> {
        self.enforced.map(
            |enforced| {
                if enforced {
                    "ENFORCED"
                } else {
                    "NOT ENFORCED"
                }
2270→            },
        )
    }
}

impl fmt::Display for ConstraintCharacteristics {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let deferrable = self.deferrable_text();
        let initially_immediate = self.initially_immediate_text();
        let enforced = self.enforced_text();
2280→
        match (deferrable, initially_immediate, enforced) {
            (None, None, None) => Ok(()),
            (None, None, Some(enforced)) => write!(f, "{enforced}"),
            (None, Some(initial), None) => write!(f, "{initial}"),
            (None, Some(initial), Some(enforced)) => write!(f, "{initial} {enforced}"),
            (Some(deferrable), None, None) => write!(f, "{deferrable}"),
            (Some(deferrable), None, Some(enforced)) => write!(f, "{deferrable} {enforced}"),
            (Some(deferrable), Some(initial), None) => write!(f, "{deferrable} {initial}"),
            (Some(deferrable), Some(initial), Some(enforced)) => {

### Turn 169 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 7 matching lines
/workspace/repo/src/ast/spans.rs
158:            rows: _, // enum
234:impl Spanned for Values {
236:        let Values {
239:            rows,
243:            rows.iter()
642:impl Spanned for ForValues {
1999:                rows_per_match: _,
</workspace_result>

### Turn 170 (Assistant)
[tool_request: grep]
- pattern: fn span
- path: /workspace/repo/src/ast
- glob: *.rs
- head_limit: 40
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 220
- limit: 40
[tool_request: grep]
- pattern: MatchAgainst
- path: /workspace/repo/src/ast/mod.rs

### Turn 171 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found at least 40 matching lines
/workspace/repo/src/ast/spans.rs
100:    fn span(&self) -> Span;
104:    fn span(&self) -> Span {
110:    fn span(&self) -> Span {
136:    fn span(&self) -> Span {
155:    fn span(&self) -> Span {
166:    fn span(&self) -> Span {
178:    fn span(&self) -> Span {
192:    fn span(&self) -> Span {
214:    fn span(&self) -> Span {
235:    fn span(&self) -> Span {
312:    fn span(&self) -> Span {
508:    fn span(&self) -> Span {
528:    fn span(&self) -> Span {
599:    fn span(&self) -> Span {
611:    fn span(&self) -> Span {
619:    fn span(&self) -> Span {
632:    fn span(&self) -> Span {
643:    fn span(&self) -> Span {
659:    fn span(&self) -> Span {
690:    fn span(&self) -> Span {
696:    fn span(&self) -> Span {
710:    fn span(&self) -> Span {
728:    fn span(&self) -> Span {
736:    fn span(&self) -> Span {
747:    fn span(&self) -> Span {
765:    fn span(&self) -> Span {
773:    fn span(&self) -> Span {
792:    fn span(&self) -> Span {
823:    fn span(&self) -> Span {
830:    fn span(&self) -> Span {
842:    fn span(&self) -> Span {
865:    fn span(&self) -> Span {
882:    fn span(&self) -> Span {
896:    fn span(&self) -> Span {
930:    fn span(&self) -> Span {
956:    fn span(&self) -> Span {
967:    fn span(&self) -> Span {
976:    fn span(&self) -> Span {
988:    fn span(&self) -> Span {
994:    fn span(&self) -> Span {
</workspace_result>

### Turn 172 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 2 matching lines
/workspace/repo/src/ast/mod.rs
1277:    MatchAgainst {
2128:            Expr::MatchAgainst {
</workspace_result>

### Turn 173 (Function)
[tool_response]
220→                set_quantifier: _,
                left,
                right,
            } => left.span().union(&right.span()),
            SetExpr::Values(values) => values.span(),
            SetExpr::Insert(statement) => statement.span(),
            SetExpr::Table(_) => Span::empty(),
            SetExpr::Update(statement) => statement.span(),
            SetExpr::Delete(statement) => statement.span(),
            SetExpr::Merge(statement) => statement.span(),
230→        }
    }
}

impl Spanned for Values {
    fn span(&self) -> Span {
        let Values {
            explicit_row: _, // bool,
            value_keyword: _,
            rows,
240→        } = self;

        union_spans(
            rows.iter()
                .map(|row| union_spans(row.iter().map(|expr| expr.span()))),
        )
    }
}

/// # partial span
250→///
/// Missing spans:
/// - [Statement::CopyIntoSnowflake]
/// - [Statement::CreateSecret]
/// - [Statement::CreateRole]
/// - [Statement::AlterType]
/// - [Statement::AlterOperator]
/// - [Statement::AlterRole]
/// - [Statement::AttachDatabase]
/// - [Statement::AttachDuckDBDatabase]

### Turn 174 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/helpers/attached_token.rs
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 1265
- limit: 30
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 2110
- limit: 40
[tool_request: grep]
- pattern: pub use
- path: /workspace/repo/src/ast/helpers/mod.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/visitor.rs
- offset: 680
- limit: 60

### Turn 175 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

use core::cmp::{Eq, Ord, Ordering, PartialEq, PartialOrd};
use core::fmt::{self, Debug, Formatter};
20→use core::hash::{Hash, Hasher};

use crate::tokenizer::TokenWithSpan;

#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[cfg(feature = "visitor")]
use sqlparser_derive::{Visit, VisitMut};

30→/// A wrapper over [`TokenWithSpan`]s that ignores the token and source
/// location in comparisons and hashing.
///
/// This type is used when the token and location is not relevant for semantics,
/// but is still needed for accurate source location tracking, for example, in
/// the nodes in the [ast](crate::ast) module.
///
/// Note: **All** `AttachedTokens` are equal.
///
/// # Examples
40→///
/// Same token, different location are equal
/// ```
/// # use sqlparser::ast::helpers::attached_token::AttachedToken;
/// # use sqlparser::tokenizer::{Location, Span, Token, TokenWithLocation};
/// // commas @ line 1, column 10
/// let tok1 = TokenWithLocation::new(
///   Token::Comma,
///   Span::new(Location::new(1, 10), Location::new(1, 11)),
/// );
50→/// // commas @ line 2, column 20
/// let tok2 = TokenWithLocation::new(
///   Token::Comma,
///   Span::new(Location::new(2, 20), Location::new(2, 21)),
/// );
///
/// assert_ne!(tok1, tok2); // token with locations are *not* equal
/// assert_eq!(AttachedToken(tok1), AttachedToken(tok2)); // attached tokens are
/// ```
///
60→/// Different token, different location are equal 🤯
///
/// ```
/// # use sqlparser::ast::helpers::attached_token::AttachedToken;
/// # use sqlparser::tokenizer::{Location, Span, Token, TokenWithLocation};
/// // commas @ line 1, column 10
/// let tok1 = TokenWithLocation::new(
///   Token::Comma,
///   Span::new(Location::new(1, 10), Location::new(1, 11)),
/// );
70→/// // period @ line 2, column 20
/// let tok2 = TokenWithLocation::new(
///  Token::Period,
///   Span::new(Location::new(2, 10), Location::new(2, 21)),
/// );
///
/// assert_ne!(tok1, tok2); // token with locations are *not* equal
/// assert_eq!(AttachedToken(tok1), AttachedToken(tok2)); // attached tokens are
/// ```
/// // period @ line 2, column 20
80→#[derive(Clone)]

### Turn 176 (Function)
[tool_response]
680→    v.visit(&mut StatementVisitor(f))?;
    ControlFlow::Continue(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ast::Statement;
    use crate::dialect::GenericDialect;
    use crate::parser::Parser;
690→    use crate::tokenizer::Tokenizer;

    #[derive(Default)]
    struct TestVisitor {
        visited: Vec<String>,
    }

    impl Visitor for TestVisitor {
        type Break = ();

700→        /// Invoked for any queries that appear in the AST before visiting children
        fn pre_visit_query(&mut self, query: &Query) -> ControlFlow<Self::Break> {
            self.visited.push(format!("PRE: QUERY: {query}"));
            ControlFlow::Continue(())
        }

        /// Invoked for any queries that appear in the AST after visiting children
        fn post_visit_query(&mut self, query: &Query) -> ControlFlow<Self::Break> {
            self.visited.push(format!("POST: QUERY: {query}"));
            ControlFlow::Continue(())
710→        }

        fn pre_visit_relation(&mut self, relation: &ObjectName) -> ControlFlow<Self::Break> {
            self.visited.push(format!("PRE: RELATION: {relation}"));
            ControlFlow::Continue(())
        }

        fn post_visit_relation(&mut self, relation: &ObjectName) -> ControlFlow<Self::Break> {
            self.visited.push(format!("POST: RELATION: {relation}"));
            ControlFlow::Continue(())
720→        }

        fn pre_visit_table_factor(
            &mut self,
            table_factor: &TableFactor,
        ) -> ControlFlow<Self::Break> {
            self.visited
                .push(format!("PRE: TABLE FACTOR: {table_factor}"));
            ControlFlow::Continue(())
        }
730→
        fn post_visit_table_factor(
            &mut self,
            table_factor: &TableFactor,
        ) -> ControlFlow<Self::Break> {
            self.visited
                .push(format!("POST: TABLE FACTOR: {table_factor}"));
            ControlFlow::Continue(())
        }


### Turn 177 (Function)
[tool_response]
2110→            Expr::Map(map) => {
                write!(f, "{map}")
            }
            Expr::Array(set) => {
                write!(f, "{set}")
            }
            Expr::JsonAccess { value, path } => {
                write!(f, "{value}{path}")
            }
            Expr::AtTimeZone {
2120→                timestamp,
                time_zone,
            } => {
                write!(f, "{timestamp} AT TIME ZONE {time_zone}")
            }
            Expr::Interval(interval) => {
                write!(f, "{interval}")
            }
            Expr::MatchAgainst {
                columns,
2130→                match_value: match_expr,
                opt_search_modifier,
            } => {
                write!(f, "MATCH ({}) AGAINST ", display_comma_separated(columns),)?;

                if let Some(search_modifier) = opt_search_modifier {
                    write!(f, "({match_expr} {search_modifier})")?;
                } else {
                    write!(f, "({match_expr})")?;
                }
2140→
                Ok(())
            }
            Expr::OuterJoin(expr) => {
                write!(f, "{expr} (+)")
            }
            Expr::Prior(expr) => write!(f, "PRIOR {expr}"),
            Expr::Lambda(lambda) => write!(f, "{lambda}"),
            Expr::MemberOf(member_of) => write!(f, "{member_of}"),
        }

### Turn 178 (Function)
[tool_response]
1265→    /// An interval expression e.g. `INTERVAL '1' YEAR`
    Interval(Interval),
    /// `MySQL` specific text search function [(1)].
    ///
    /// Syntax:
1270→    /// ```sql
    /// MATCH (<col>, <col>, ...) AGAINST (<expr> [<search modifier>])
    ///
    /// <col> = CompoundIdentifier
    /// <expr> = String literal
    /// ```
    /// [(1)]: https://dev.mysql.com/doc/refman/8.0/en/fulltext-search.html#function_match
    MatchAgainst {
        /// `(<col>, <col>, ...)`.
        columns: Vec<ObjectName>,
1280→        /// `<expr>`.
        match_value: Value,
        /// `<search modifier>`
        opt_search_modifier: Option<SearchModifier>,
    },
    /// An unqualified `*` wildcard token (e.g. `*`).
    Wildcard(AttachedToken),
    /// Qualified wildcard, e.g. `alias.*` or `schema.table.*`.
    /// (Same caveats apply to `QualifiedWildcard` as to `Wildcard`.)
    QualifiedWildcard(ObjectName, AttachedToken),
1290→    /// Some dialects support an older syntax for outer joins where columns are
    /// marked with the `(+)` operator in the WHERE clause, for example:
    ///
    /// ```sql
    /// SELECT t1.c1, t2.c2 FROM t1, t2 WHERE t1.c1 = t2.c2 (+)

### Turn 179 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
No matches found
</workspace_result>

### Turn 180 (Assistant)
[tool_request: grep]
- pattern: fn empty|pub struct AttachedToken|impl AttachedToken
- path: /workspace/repo/src/ast/helpers/attached_token.rs
[tool_request: grep]
- pattern: pub use.*AttachedToken|mod helpers
- path: /workspace/repo/src/ast/mod.rs
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/helpers/mod.rs
- limit: 40

### Turn 181 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 1 matching lines
/workspace/repo/src/ast/mod.rs
134:pub mod helpers;
</workspace_result>

### Turn 182 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

/// Helper utilities for attached tokens used by AST helpers.
pub mod attached_token;
20→/// Utilities for parsing key/value style options in helper statements.
pub mod key_value_options;
/// Helpers for `CREATE DATABASE` statement construction/parsing.
pub mod stmt_create_database;
/// Helpers for `CREATE TABLE` statement construction/parsing.
pub mod stmt_create_table;
/// Helpers for data loading/unloading related statements (stages, PUT, COPY INTO).
pub mod stmt_data_loading;


### Turn 183 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 3 matching lines
/workspace/repo/src/ast/helpers/attached_token.rs
83:pub struct AttachedToken(pub TokenWithSpan);
85:impl AttachedToken {
87:    pub fn empty() -> Self {
</workspace_result>

### Turn 184 (Assistant)
[tool_request: grep]
- pattern: AttachedToken
- path: /workspace/repo/src/ast/mod.rs
- head_limit: 15
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/helpers/attached_token.rs
- offset: 80
- limit: 30

### Turn 185 (Function)
[tool_response]
80→#[derive(Clone)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AttachedToken(pub TokenWithSpan);

impl AttachedToken {
    /// Return a new Empty AttachedToken
    pub fn empty() -> Self {
        AttachedToken(TokenWithSpan::new_eof())
    }
90→}

// Conditional Implementations
impl Debug for AttachedToken {
    fn fmt(&self, f: &mut Formatter<'_>) -> fmt::Result {
        self.0.fmt(f)
    }
}

// Blanket Implementations
100→impl PartialEq for AttachedToken {
    fn eq(&self, _: &Self) -> bool {
        true
    }
}

impl Eq for AttachedToken {}

impl PartialOrd for AttachedToken {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {

### Turn 186 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found at least 15 matching lines
/workspace/repo/src/ast/mod.rs
28:    attached_token::AttachedToken,
1191:        case_token: AttachedToken,
1193:        end_token: AttachedToken,
1286:    Wildcard(AttachedToken),
1289:    QualifiedWildcard(ObjectName, AttachedToken),
2479:    pub case_token: AttachedToken,
2487:    pub end_case_token: AttachedToken,
2497:            end_case_token: AttachedToken(end),
2558:    pub end_token: Option<AttachedToken>,
2580:        if let Some(AttachedToken(end_token)) = end_token {
2644:    pub start_token: AttachedToken,
2648:    pub then_token: Option<AttachedToken>,
2663:            start_token: AttachedToken(start_token),
2739:    pub begin_token: AttachedToken,
2743:    pub end_token: AttachedToken,
</workspace_result>

### Turn 187 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 1
- limit: 50

### Turn 188 (Function)
[tool_response]
1→// Licensed to the Apache Software Foundation (ASF) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The ASF licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
10→//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

//! SQL Abstract Syntax Tree (AST) types
#[cfg(not(feature = "std"))]
20→use alloc::{
    boxed::Box,
    format,
    string::{String, ToString},
    vec,
    vec::Vec,
};
use helpers::{
    attached_token::AttachedToken,
    stmt_data_loading::{FileStagingCommand, StageLoadSelectItemKind},
30→};

use core::cmp::Ordering;
use core::ops::Deref;
use core::{
    fmt::{self, Display},
    hash,
};

#[cfg(feature = "serde")]
40→use serde::{Deserialize, Serialize};

#[cfg(feature = "visitor")]
use sqlparser_derive::{Visit, VisitMut};

use crate::{
    display_utils::SpaceOrNewline,
    tokenizer::{Span, Token},
};
use crate::{
50→    display_utils::{Indent, NewLine},

### Turn 189 (Assistant)
[tool_request: grep]
- pattern: AlterTableOperation::
- path: /workspace/repo/src/ast/spans.rs
[tool_request: grep]
- pattern: DropClusteringKey|HiveIOFormat::
- path: /workspace/repo/src
- glob: *.rs

### Turn 190 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 53 matching lines
/workspace/repo/src/ast/spans.rs
1062:/// - [AlterTableOperation::OwnerTo]
1066:            AlterTableOperation::AddConstraint {
1070:            AlterTableOperation::AddColumn {
1076:            AlterTableOperation::AddProjection {
1081:            AlterTableOperation::DropProjection { if_exists: _, name } => name.span,
1082:            AlterTableOperation::MaterializeProjection {
1087:            AlterTableOperation::ClearProjection {
1092:            AlterTableOperation::DisableRowLevelSecurity => Span::empty(),
1093:            AlterTableOperation::DisableRule { name } => name.span,
1094:            AlterTableOperation::DisableTrigger { name } => name.span,
1095:            AlterTableOperation::DropConstraint {
1100:            AlterTableOperation::DropColumn {
1106:            AlterTableOperation::AttachPartition { partition } => partition.span(),
1107:            AlterTableOperation::DetachPartition { partition } => partition.span(),
1108:            AlterTableOperation::FreezePartition {
1114:            AlterTableOperation::UnfreezePartition {
1120:            AlterTableOperation::DropPrimaryKey { .. } => Span::empty(),
1121:            AlterTableOperation::DropForeignKey { name, .. } => name.span,
1122:            AlterTableOperation::DropIndex { name } => name.span,
1123:            AlterTableOperation::EnableAlwaysRule { name } => name.span,
1124:            AlterTableOperation::EnableAlwaysTrigger { name } => name.span,
1125:            AlterTableOperation::EnableReplicaRule { name } => name.span,
1126:            AlterTableOperation::EnableReplicaTrigger { name } => name.span,
1127:            AlterTableOperation::EnableRowLevelSecurity => Span::empty(),
1128:            AlterTableOperation::ForceRowLevelSecurity => Span::empty(),
1129:            AlterTableOperation::NoForceRowLevelSecurity => Span::empty(),
1130:            AlterTableOperation::EnableRule { name } => name.span,
1131:            AlterTableOperation::EnableTrigger { name } => name.span,
1132:            AlterTableOperation::RenamePartitions {
1141:            AlterTableOperation::AddPartitions {
1145:            AlterTableOperation::DropPartitions {
1149:            AlterTableOperation::RenameColumn {
1153:            AlterTableOperation::RenameTable { table_name } => table_name.span(),
1154:            AlterTableOperation::ChangeColumn {
1165:            AlterTableOperation::ModifyColumn {
1173:            AlterTableOperation::RenameConstraint { old_name, new_name } => {
1176:            AlterTableOperation::AlterColumn { column_name, op } => {
1179:            AlterTableOperation::SwapWith { table_name } => table_name.span(),
1180:            AlterTableOperation::SetTblProperties { table_properties } => {
1183:            AlterTableOperation::OwnerTo { .. } => Span::empty(),
1184:            AlterTableOperation::ClusterBy { exprs } => union_spans(exprs.iter().map(|e| e.span())),
1185:            AlterTableOperation::DropClusteringKey => Span::empty(),
1186:            AlterTableOperation::SuspendRecluster => Span::empty(),
1187:            AlterTableOperation::ResumeRecluster => Span::empty(),
1188:            AlterTableOperation::Refresh { .. } => Span::empty(),
1189:            AlterTableOperation::Suspend => Span::empty(),
1190:            AlterTableOperation::Resume => Span::empty(),
1191:            AlterTableOperation::Algorithm { .. } => Span::empty(),
1192:            AlterTableOperation::AutoIncrement { value, .. } => value.span(),
1193:            AlterTableOperation::Lock { .. } => Span::empty(),
1194:            AlterTableOperation::ReplicaIdentity { .. } => Span::empty(),
1195:            AlterTableOperation::ValidateConstraint { name } => name.span,
1196:            AlterTableOperation::SetOptionsParens { options } => {
</workspace_result>

### Turn 191 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 9 matching lines
/workspace/repo/src/parser/mod.rs
6186:                    HiveIOFormat::FileFormat { format } => Some(*format),
8018:                            Some(HiveIOFormat::IOF {
8025:                            Some(HiveIOFormat::FileFormat { format });
9984:                AlterTableOperation::DropClusteringKey

/workspace/repo/src/ast/spans.rs
1185:            AlterTableOperation::DropClusteringKey => Span::empty(),

/workspace/repo/src/ast/ddl.rs
459:    DropClusteringKey,
992:            AlterTableOperation::DropClusteringKey => {
3167:                Some(HiveIOFormat::IOF {
3174:                Some(HiveIOFormat::FileFormat { format }) if !self.external => {
</workspace_result>

### Turn 192 (Assistant)
[tool_request: grep]
- pattern: impl fmt::Display for RowAccessPolicy
- path: /workspace/repo/src/ast
- -A: 15

### Turn 193 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
No matches found
</workspace_result>

### Turn 194 (Assistant)
[tool_request: grep]
- pattern: struct RowAccessPolicy
- path: /workspace/repo/src
- -A: 25

### Turn 195 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 1 matching lines
/workspace/repo/src/ast/mod.rs
10182:pub struct RowAccessPolicy {
10183-    /// The fully-qualified policy object name.
10184-    pub policy: ObjectName,
10185-    /// Identifiers for the columns or objects the policy applies to.
10186-    pub on: Vec<Ident>,
10187-}
10188-
10189-impl RowAccessPolicy {
10190-    /// Create a new `RowAccessPolicy` for the given `policy` and `on` identifiers.
10191-    pub fn new(policy: ObjectName, on: Vec<Ident>) -> Self {
10192-        Self { policy, on }
10193-    }
10194-}
10195-
10196-impl Display for RowAccessPolicy {
10197-    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
10198-        write!(
10199-            f,
10200-            "WITH ROW ACCESS POLICY {} ON ({})",
10201-            self.policy,
10202-            display_comma_separated(self.on.as_slice())
10203-        )
10204-    }
10205-}
10206-
10207-/// Snowflake `WITH TAG ( tag_name = '<tag_value>', ...)`
</workspace_result>

### Turn 196 (Assistant)
[tool_request: grep]
- pattern: fn parse_values|Values \{
- path: /workspace/repo/src/parser/mod.rs
[tool_request: grep]
- pattern: optimizer_hint:
- path: /workspace/repo/src
- glob: *.rs

### Turn 197 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 2 matching lines
/workspace/repo/src/parser/mod.rs
18005:    pub fn parse_values(
18027:        Ok(Values {
</workspace_result>

### Turn 198 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 11 matching lines
/workspace/repo/src/parser/mod.rs
13934:                    optimizer_hint: None,

/workspace/repo/src/ast/spans.rs
899:            optimizer_hint: _,
933:            optimizer_hint: _,
1297:            optimizer_hint: _,
2241:            optimizer_hint: _,
2835:            optimizer_hint: _,

/workspace/repo/src/ast/query.rs
452:    pub optimizer_hint: Option<OptimizerHint>,

/workspace/repo/src/ast/dml.rs
50:    pub optimizer_hint: Option<OptimizerHint>,
207:    pub optimizer_hint: Option<OptimizerHint>,
285:    pub optimizer_hint: Option<OptimizerHint>,
358:    pub optimizer_hint: Option<OptimizerHint>,
</workspace_result>

### Turn 199 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 17990
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 13090
- limit: 90
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/merge.rs
- offset: 30
- limit: 50
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 17220
- limit: 70

### Turn 200 (Function)
[tool_response]
30→
impl Parser<'_> {
    /// Parse a `MERGE` statement, returning a `Box`ed SetExpr
    ///
    /// This is used to reduce the size of the stack frames in debug builds
    pub(super) fn parse_merge_setexpr_boxed(
        &mut self,
        merge_token: TokenWithSpan,
    ) -> Result<Box<SetExpr>, ParserError> {
        Ok(Box::new(SetExpr::Merge(
40→            self.parse_merge(merge_token)?.into(),
        )))
    }

    /// Parse a `MERGE` statement
    pub fn parse_merge(&mut self, merge_token: TokenWithSpan) -> Result<Merge, ParserError> {
        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
        let into = self.parse_keyword(Keyword::INTO);

        let table = self.parse_table_factor()?;
50→
        self.expect_keyword_is(Keyword::USING)?;
        let source = self.parse_table_factor()?;
        self.expect_keyword_is(Keyword::ON)?;
        let on = self.parse_expr()?;
        let clauses = self.parse_merge_clauses()?;
        let output = match self.parse_one_of_keywords(&[Keyword::OUTPUT, Keyword::RETURNING]) {
            Some(keyword) => Some(self.parse_output(keyword, self.get_current_token().clone())?),
            None => None,
        };
60→
        Ok(Merge {
            merge_token: merge_token.into(),
            optimizer_hint,
            into,
            table,
            source,
            on: Box::new(on),
            clauses,
            output,
70→        })
    }

    fn parse_merge_clauses(&mut self) -> Result<Vec<MergeClause>, ParserError> {
        let mut clauses = vec![];
        loop {
            if !(self.parse_keyword(Keyword::WHEN)) {
                break;
            }
            let when_token = self.get_current_token().clone();

### Turn 201 (Function)
[tool_response]
13090→        } else {
            Ok(None)
        }
    }

    /// Parse a parenthesized sub data type
    fn parse_sub_type<F>(&mut self, parent_type: F) -> Result<DataType, ParserError>
    where
        F: FnOnce(Box<DataType>) -> DataType,
    {
13100→        self.expect_token(&Token::LParen)?;
        let inside_type = self.parse_data_type()?;
        self.expect_token(&Token::RParen)?;
        Ok(parent_type(inside_type.into()))
    }

    /// Parse a DELETE statement, returning a `Box`ed SetExpr
    ///
    /// This is used to reduce the size of the stack frames in debug builds
    fn parse_delete_setexpr_boxed(
13110→        &mut self,
        delete_token: TokenWithSpan,
    ) -> Result<Box<SetExpr>, ParserError> {
        Ok(Box::new(SetExpr::Delete(self.parse_delete(delete_token)?)))
    }

    /// Parse a `DELETE` statement and return `Statement::Delete`.
    pub fn parse_delete(&mut self, delete_token: TokenWithSpan) -> Result<Statement, ParserError> {
        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
        let (tables, with_from_keyword) = if !self.parse_keyword(Keyword::FROM) {
13120→            // `FROM` keyword is optional in BigQuery SQL.
            // https://cloud.google.com/bigquery/docs/reference/standard-sql/dml-syntax#delete_statement
            if dialect_of!(self is BigQueryDialect | OracleDialect | GenericDialect) {
                (vec![], false)
            } else {
                let tables = self.parse_comma_separated(|p| p.parse_object_name(false))?;
                self.expect_keyword_is(Keyword::FROM)?;
                (tables, true)
            }
        } else {
13130→            (vec![], true)
        };

        let from = self.parse_comma_separated(Parser::parse_table_and_joins)?;
        let using = if self.parse_keyword(Keyword::USING) {
            Some(self.parse_comma_separated(Parser::parse_table_and_joins)?)
        } else {
            None
        };
        let selection = if self.parse_keyword(Keyword::WHERE) {
13140→            Some(self.parse_expr()?)
        } else {
            None
        };
        let returning = if self.parse_keyword(Keyword::RETURNING) {
            Some(self.parse_comma_separated(Parser::parse_select_item)?)
        } else {
            None
        };
        let order_by = if self.parse_keywords(&[Keyword::ORDER, Keyword::BY]) {
13150→            self.parse_comma_separated(Parser::parse_order_by_expr)?
        } else {
            vec![]
        };
        let limit = if self.parse_keyword(Keyword::LIMIT) {
            self.parse_limit()?
        } else {
            None
        };

13160→        Ok(Statement::Delete(Delete {
            delete_token: delete_token.into(),
            optimizer_hint,
            tables,
            from: if with_from_keyword {
                FromTable::WithFromKeyword(from)
            } else {
                FromTable::WithoutKeyword(from)
            },
            using,
13170→            selection,
            returning,
            order_by,
            limit,
        }))
    }

    /// Parse a `KILL` statement, optionally specifying `CONNECTION`, `QUERY`, or `MUTATION`.
    /// KILL [CONNECTION | QUERY | MUTATION] processlist_id
    pub fn parse_kill(&mut self) -> Result<Statement, ParserError> {

### Turn 202 (Function)
[tool_response]
17220→    }

    /// Parse an UPDATE statement, returning a `Box`ed SetExpr
    ///
    /// This is used to reduce the size of the stack frames in debug builds
    fn parse_update_setexpr_boxed(
        &mut self,
        update_token: TokenWithSpan,
    ) -> Result<Box<SetExpr>, ParserError> {
        Ok(Box::new(SetExpr::Update(self.parse_update(update_token)?)))
17230→    }

    /// Parse an `UPDATE` statement and return `Statement::Update`.
    pub fn parse_update(&mut self, update_token: TokenWithSpan) -> Result<Statement, ParserError> {
        let optimizer_hint = self.maybe_parse_optimizer_hint()?;
        let or = self.parse_conflict_clause();
        let table = self.parse_table_and_joins()?;
        let from_before_set = if self.parse_keyword(Keyword::FROM) {
            Some(UpdateTableFromKind::BeforeSet(
                self.parse_table_with_joins()?,
17240→            ))
        } else {
            None
        };
        self.expect_keyword(Keyword::SET)?;
        let assignments = self.parse_comma_separated(Parser::parse_assignment)?;
        let from = if from_before_set.is_none() && self.parse_keyword(Keyword::FROM) {
            Some(UpdateTableFromKind::AfterSet(
                self.parse_table_with_joins()?,
            ))
17250→        } else {
            from_before_set
        };
        let selection = if self.parse_keyword(Keyword::WHERE) {
            Some(self.parse_expr()?)
        } else {
            None
        };
        let returning = if self.parse_keyword(Keyword::RETURNING) {
            Some(self.parse_comma_separated(Parser::parse_select_item)?)
17260→        } else {
            None
        };
        let limit = if self.parse_keyword(Keyword::LIMIT) {
            Some(self.parse_expr()?)
        } else {
            None
        };
        Ok(Update {
            update_token: update_token.into(),
17270→            optimizer_hint,
            table,
            assignments,
            from,
            selection,
            returning,
            or,
            limit,
        }
        .into())
17280→    }

    /// Parse a `var = expr` assignment, used in an UPDATE statement
    pub fn parse_assignment(&mut self) -> Result<Assignment, ParserError> {
        let target = self.parse_assignment_target()?;
        self.expect_token(&Token::Eq)?;
        let value = self.parse_expr()?;
        Ok(Assignment { target, value })
    }


### Turn 203 (Function)
[tool_response]
17990→        let nonblock = if self.parse_keyword(Keyword::NOWAIT) {
            Some(NonBlock::Nowait)
        } else if self.parse_keywords(&[Keyword::SKIP, Keyword::LOCKED]) {
            Some(NonBlock::SkipLocked)
        } else {
            None
        };
        Ok(LockClause {
            lock_type,
            of,
18000→            nonblock,
        })
    }

    /// Parse a VALUES clause
    pub fn parse_values(
        &mut self,
        allow_empty: bool,
        value_keyword: bool,
    ) -> Result<Values, ParserError> {
18010→        let mut explicit_row = false;

        let rows = self.parse_comma_separated(|parser| {
            if parser.parse_keyword(Keyword::ROW) {
                explicit_row = true;
            }

            parser.expect_token(&Token::LParen)?;
            if allow_empty && parser.peek_token().token == Token::RParen {
                parser.next_token();
18020→                Ok(vec![])
            } else {
                let exprs = parser.parse_comma_separated(Parser::parse_expr)?;
                parser.expect_token(&Token::RParen)?;
                Ok(exprs)
            }
        })?;
        Ok(Values {
            explicit_row,
            rows,
18030→            value_keyword,
        })
    }

    /// Parse a 'START TRANSACTION' statement
    pub fn parse_start_transaction(&mut self) -> Result<Statement, ParserError> {
        self.expect_keyword_is(Keyword::TRANSACTION)?;
        Ok(Statement::StartTransaction {
            modes: self.parse_transaction_modes()?,
            begin: false,

### Turn 204 (Assistant)
[tool_request: grep]
- pattern: fn expect_token|get_current_token|fn next_token
- path: /workspace/repo/src/parser/mod.rs
- head_limit: 30
[tool_request: grep]
- pattern: AttachedToken\(
- path: /workspace/repo/src/parser/mod.rs
- head_limit: 20

### Turn 205 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 21 matching lines
/workspace/repo/src/parser/mod.rs
821:        let start_token = self.get_current_token().clone(); // self.expect_keyword(keyword)?;
1682:        let next_token = self.get_current_token();
2556:        let case_token = AttachedToken(self.get_current_token().clone());
3215:    pub fn next_token_is_temporal_unit(&mut self) -> bool {
3608:        let tok = self.get_current_token();
3750:                        idents.push(self.get_current_token().to_string());
4363:    /// Please use [`Self::advance_token`] and [`Self::get_current_token`] to
4365:    pub fn next_token(&mut self) -> TokenWithSpan {
4367:        self.get_current_token().clone()
4379:    pub fn next_token_no_skip(&mut self) -> Option<&TokenWithSpan> {
4386:    /// See [`Self::get_current_token`] to get the current token after advancing
4403:    pub fn get_current_token(&self) -> &TokenWithSpan {
4604:            Ok(self.get_current_token().clone())
4661:    pub fn expect_token(&mut self, expected: &Token) -> Result<TokenWithSpan, ParserError> {
10364:            self.get_current_token().clone()
11600:        let next_token = self.get_current_token();
13283:            let with_token = self.get_current_token();
13295:                body: self.parse_insert_setexpr_boxed(self.get_current_token().clone())?,
13309:                body: self.parse_update_setexpr_boxed(self.get_current_token().clone())?,
13323:                body: self.parse_delete_setexpr_boxed(self.get_current_token().clone())?,
13337:                body: self.parse_merge_setexpr_boxed(self.get_current_token().clone())?,
</workspace_result>

### Turn 206 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 18 matching lines
/workspace/repo/src/parser/mod.rs
752:            case_token: AttachedToken(case_token),
756:            end_case_token: AttachedToken(end_case_token),
796:            end_token: Some(AttachedToken(end_token)),
832:                then_token = Some(AttachedToken(self.expect_keyword(Keyword::THEN)?));
840:            start_token: AttachedToken(start_token),
859:                begin_token: AttachedToken(begin_token),
861:                end_token: AttachedToken(end_token),
1287:                                    AttachedToken(next_token),
1299:                return Ok(Expr::Wildcard(AttachedToken(next_token)));
1307:                    return Ok(Expr::Wildcard(AttachedToken(mul_token)));
1986:                AttachedToken(wildcard_token),
2556:        let case_token = AttachedToken(self.get_current_token().clone());
2577:        let end_token = AttachedToken(self.expect_keyword(Keyword::END)?);
5780:                begin_token: AttachedToken(begin_token),
5782:                end_token: AttachedToken(end_token),
10379:            end_token: AttachedToken(end_token),
13933:                    select_token: AttachedToken(from_token),
14121:            select_token: AttachedToken(select_token),
</workspace_result>

### Turn 207 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 1
- limit: 80
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 13880
- limit: 70
[tool_request: read_file]
- target_file: /workspace/repo/src/parser/mod.rs
- offset: 17090
- limit: 40

### Turn 208 (Function)
[tool_response]
13880→
        Ok(expr.into())
    }

    /// Parse a set operator token into its `SetOperator` variant.
    pub fn parse_set_operator(&mut self, token: &Token) -> Option<SetOperator> {
        match token {
            Token::Word(w) if w.keyword == Keyword::UNION => Some(SetOperator::Union),
            Token::Word(w) if w.keyword == Keyword::EXCEPT => Some(SetOperator::Except),
            Token::Word(w) if w.keyword == Keyword::INTERSECT => Some(SetOperator::Intersect),
13890→            Token::Word(w) if w.keyword == Keyword::MINUS => Some(SetOperator::Minus),
            _ => None,
        }
    }

    /// Parse a set quantifier (e.g., `ALL`, `DISTINCT BY NAME`) for the given set operator.
    pub fn parse_set_quantifier(&mut self, op: &Option<SetOperator>) -> SetQuantifier {
        match op {
            Some(
                SetOperator::Except
13900→                | SetOperator::Intersect
                | SetOperator::Union
                | SetOperator::Minus,
            ) => {
                if self.parse_keywords(&[Keyword::DISTINCT, Keyword::BY, Keyword::NAME]) {
                    SetQuantifier::DistinctByName
                } else if self.parse_keywords(&[Keyword::BY, Keyword::NAME]) {
                    SetQuantifier::ByName
                } else if self.parse_keyword(Keyword::ALL) {
                    if self.parse_keywords(&[Keyword::BY, Keyword::NAME]) {
13910→                        SetQuantifier::AllByName
                    } else {
                        SetQuantifier::All
                    }
                } else if self.parse_keyword(Keyword::DISTINCT) {
                    SetQuantifier::Distinct
                } else {
                    SetQuantifier::None
                }
            }
13920→            _ => SetQuantifier::None,
        }
    }

    /// Parse a restricted `SELECT` statement (no CTEs / `UNION` / `ORDER BY`)
    pub fn parse_select(&mut self) -> Result<Select, ParserError> {
        let mut from_first = None;

        if self.dialect.supports_from_first_select() && self.peek_keyword(Keyword::FROM) {
            let from_token = self.expect_keyword(Keyword::FROM)?;
13930→            let from = self.parse_table_with_joins()?;
            if !self.peek_keyword(Keyword::SELECT) {
                return Ok(Select {
                    select_token: AttachedToken(from_token),
                    optimizer_hint: None,
                    distinct: None,
                    select_modifiers: None,
                    top: None,
                    top_before_distinct: false,
                    projection: vec![],
13940→                    exclude: None,
                    into: None,
                    from,
                    lateral_views: vec![],
                    prewhere: None,
                    selection: None,
                    group_by: GroupByExpr::Expressions(vec![], vec![]),
                    cluster_by: vec![],
                    distribute_by: vec![],
                    sort_by: vec![],

### Turn 209 (Function)
[tool_response]
1→// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
10→// See the License for the specific language governing permissions and
// limitations under the License.

//! SQL Parser

#[cfg(not(feature = "std"))]
use alloc::{
    boxed::Box,
    format,
    string::{String, ToString},
20→    vec,
    vec::Vec,
};
use core::{
    fmt::{self, Display},
    str::FromStr,
};
use helpers::attached_token::AttachedToken;

use log::debug;
30→
use recursion::RecursionCounter;
use IsLateral::*;
use IsOptional::*;

use crate::ast::*;
use crate::ast::{
    comments,
    helpers::{
        key_value_options::{
40→            KeyValueOption, KeyValueOptionKind, KeyValueOptions, KeyValueOptionsDelimiter,
        },
        stmt_create_table::{CreateTableBuilder, CreateTableConfiguration},
    },
};
use crate::dialect::*;
use crate::keywords::{Keyword, ALL_KEYWORDS};
use crate::tokenizer::*;
use sqlparser::parser::ParserState::ColumnDefinition;

50→/// Errors produced by the SQL parser.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ParserError {
    /// Error originating from the tokenizer with a message.
    TokenizerError(String),
    /// Generic parser error with a message.
    ParserError(String),
    /// Raised when a recursion depth limit is exceeded.
    RecursionLimitExceeded,
}
60→
// Use `Parser::expected` instead, if possible
macro_rules! parser_err {
    ($MSG:expr, $loc:expr) => {
        Err(ParserError::ParserError(format!("{}{}", $MSG, $loc)))
    };
}

mod alter;
mod merge;
70→
#[cfg(feature = "std")]
/// Implementation [`RecursionCounter`] if std is available
mod recursion {
    use std::cell::Cell;
    use std::rc::Rc;

    use super::ParserError;

    /// Tracks remaining recursion depth. This value is decremented on
80→    /// each call to [`RecursionCounter::try_decrease()`], when it reaches 0 an error will

### Turn 210 (Function)
[tool_response]
17090→                        OnConflictAction::DoNothing
                    } else {
                        self.expect_keyword_is(Keyword::UPDATE)?;
                        self.expect_keyword_is(Keyword::SET)?;
                        let assignments = self.parse_comma_separated(Parser::parse_assignment)?;
                        let selection = if self.parse_keyword(Keyword::WHERE) {
                            Some(self.parse_expr()?)
                        } else {
                            None
                        };
17100→                        OnConflictAction::DoUpdate(DoUpdate {
                            assignments,
                            selection,
                        })
                    };

                    Some(OnInsert::OnConflict(OnConflict {
                        conflict_target,
                        action,
                    }))
17110→                } else {
                    self.expect_keyword_is(Keyword::DUPLICATE)?;
                    self.expect_keyword_is(Keyword::KEY)?;
                    self.expect_keyword_is(Keyword::UPDATE)?;
                    let l = self.parse_comma_separated(Parser::parse_assignment)?;

                    Some(OnInsert::DuplicateKeyUpdate(l))
                }
            } else {
                None
17120→            };

            let returning = if self.parse_keyword(Keyword::RETURNING) {
                Some(self.parse_comma_separated(Parser::parse_select_item)?)
            } else {
                None
            };

            Ok(Insert {
                insert_token: insert_token.into(),

### Turn 211 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/ddl.rs
- offset: 5280
- limit: 40

### Turn 212 (Function)
[tool_response]
5280→/// ```sql
/// ALTER POLICY <NAME> ON <TABLE NAME> [<OPERATION>]
/// ```
/// (Postgresql-specific)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterPolicy {
    /// Policy name to alter.
    pub name: Ident,
5290→    /// Target table name the policy is defined on.
    #[cfg_attr(feature = "visitor", visit(with = "visit_relation"))]
    pub table_name: ObjectName,
    /// Optional operation specific to the policy alteration.
    pub operation: AlterPolicyOperation,
}

impl fmt::Display for AlterPolicy {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
5300→            f,
            "ALTER POLICY {name} ON {table_name}{operation}",
            name = self.name,
            table_name = self.table_name,
            operation = self.operation
        )
    }
}

impl From<AlterPolicy> for crate::ast::Statement {
5310→    fn from(v: AlterPolicy) -> Self {
        crate::ast::Statement::AlterPolicy(v)
    }
}


### Turn 213 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/mod.rs
- offset: 1495
- limit: 80

### Turn 214 (Function)
[tool_response]
1495→    One(T),
    /// One or more `T`s, parenthesized.
    Many(Vec<T>),
}

1500→impl<T> Deref for OneOrManyWithParens<T> {
    type Target = [T];

    fn deref(&self) -> &[T] {
        match self {
            OneOrManyWithParens::One(one) => core::slice::from_ref(one),
            OneOrManyWithParens::Many(many) => many,
        }
    }
}
1510→
impl<T> AsRef<[T]> for OneOrManyWithParens<T> {
    fn as_ref(&self) -> &[T] {
        self
    }
}

impl<'a, T> IntoIterator for &'a OneOrManyWithParens<T> {
    type Item = &'a T;
    type IntoIter = core::slice::Iter<'a, T>;
1520→
    fn into_iter(self) -> Self::IntoIter {
        self.iter()
    }
}

/// Owned iterator implementation of `OneOrManyWithParens`
#[derive(Debug, Clone)]
pub struct OneOrManyWithParensIntoIter<T> {
    inner: OneOrManyWithParensIntoIterInner<T>,
1530→}

#[derive(Debug, Clone)]
enum OneOrManyWithParensIntoIterInner<T> {
    One(core::iter::Once<T>),
    Many(<Vec<T> as IntoIterator>::IntoIter),
}

impl<T> core::iter::FusedIterator for OneOrManyWithParensIntoIter<T>
where
1540→    core::iter::Once<T>: core::iter::FusedIterator,
    <Vec<T> as IntoIterator>::IntoIter: core::iter::FusedIterator,
{
}

impl<T> core::iter::ExactSizeIterator for OneOrManyWithParensIntoIter<T>
where
    core::iter::Once<T>: core::iter::ExactSizeIterator,
    <Vec<T> as IntoIterator>::IntoIter: core::iter::ExactSizeIterator,
{
1550→}

impl<T> core::iter::Iterator for OneOrManyWithParensIntoIter<T> {
    type Item = T;

    fn next(&mut self) -> Option<Self::Item> {
        match &mut self.inner {
            OneOrManyWithParensIntoIterInner::One(one) => one.next(),
            OneOrManyWithParensIntoIterInner::Many(many) => many.next(),
        }
1560→    }

    fn size_hint(&self) -> (usize, Option<usize>) {
        match &self.inner {
            OneOrManyWithParensIntoIterInner::One(one) => one.size_hint(),
            OneOrManyWithParensIntoIterInner::Many(many) => many.size_hint(),
        }
    }

    fn count(self) -> usize
1570→    where
        Self: Sized,
    {
        match self.inner {
            OneOrManyWithParensIntoIterInner::One(one) => one.count(),

### Turn 215 (Assistant)
[tool_request: grep]
- pattern: impl<T: fmt::Display> fmt::Display for OneOrManyWithParens
- path: /workspace/repo/src/ast/mod.rs
- -A: 20

### Turn 216 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
No matches found
</workspace_result>

### Turn 217 (Assistant)
[tool_request: grep]
- pattern: OneOrManyWithParens
- path: /workspace/repo/src/ast/mod.rs

### Turn 218 (Function)
[tool_response]
<workspace_result workspace_path="/workspace/repo">
Found 70 matching lines
/workspace/repo/src/ast/mod.rs
1424:    pub params: OneOrManyWithParens<Ident>,
1440:                    OneOrManyWithParens::One(p) => write!(f, "{p}")?,
1441:                    OneOrManyWithParens::Many(ps) => write!(f, "{}", display_comma_separated(ps))?,
1471:/// `OneOrManyWithParens` implements `Deref<Target = [T]>` and `IntoIterator`,
1476:/// # use sqlparser::ast::OneOrManyWithParens;
1477:/// let one = OneOrManyWithParens::One("a");
1484:/// # use sqlparser::ast::OneOrManyWithParens;
1485:/// let one = OneOrManyWithParens::One("a");
1486:/// let many = OneOrManyWithParens::Many(vec!["a", "b"]);
1493:pub enum OneOrManyWithParens<T> {
1500:impl<T> Deref for OneOrManyWithParens<T> {
1505:            OneOrManyWithParens::One(one) => core::slice::from_ref(one),
1506:            OneOrManyWithParens::Many(many) => many,
1511:impl<T> AsRef<[T]> for OneOrManyWithParens<T> {
1517:impl<'a, T> IntoIterator for &'a OneOrManyWithParens<T> {
1526:/// Owned iterator implementation of `OneOrManyWithParens`
1528:pub struct OneOrManyWithParensIntoIter<T> {
1529:    inner: OneOrManyWithParensIntoIterInner<T>,
1533:enum OneOrManyWithParensIntoIterInner<T> {
1538:impl<T> core::iter::FusedIterator for OneOrManyWithParensIntoIter<T>
1545:impl<T> core::iter::ExactSizeIterator for OneOrManyWithParensIntoIter<T>
1552:impl<T> core::iter::Iterator for OneOrManyWithParensIntoIter<T> {
1557:            OneOrManyWithParensIntoIterInner::One(one) => one.next(),
1558:            OneOrManyWithParensIntoIterInner::Many(many) => many.next(),
1564:            OneOrManyWithParensIntoIterInner::One(one) => one.size_hint(),
1565:            OneOrManyWithParensIntoIterInner::Many(many) => many.size_hint(),
1574:            OneOrManyWithParensIntoIterInner::One(one) => one.count(),
1575:            OneOrManyWithParensIntoIterInner::Many(many) => many.count(),
1585:            OneOrManyWithParensIntoIterInner::One(one) => one.fold(init, f),
1586:            OneOrManyWithParensIntoIterInner::Many(many) => many.fold(init, f),
1591:impl<T> core::iter::DoubleEndedIterator for OneOrManyWithParensIntoIter<T> {
1594:            OneOrManyWithParensIntoIterInner::One(one) => one.next_back(),
1595:            OneOrManyWithParensIntoIterInner::Many(many) => many.next_back(),
1600:impl<T> IntoIterator for OneOrManyWithParens<T> {
1603:    type IntoIter = OneOrManyWithParensIntoIter<T>;
1607:            OneOrManyWithParens::One(one) => {
1608:                OneOrManyWithParensIntoIterInner::One(core::iter::once(one))
1610:            OneOrManyWithParens::Many(many) => {
1611:                OneOrManyWithParensIntoIterInner::Many(many.into_iter())
1615:        OneOrManyWithParensIntoIter { inner }
1619:impl<T> fmt::Display for OneOrManyWithParens<T>
1625:            OneOrManyWithParens::One(value) => write!(f, "{value}"),
1626:            OneOrManyWithParens::Many(values) => {
12009:        let one = OneOrManyWithParens::One("a");
12012:        assert_eq!(<OneOrManyWithParens<_> as Deref>::deref(&one), &["a"]);
12017:            <<OneOrManyWithParens<_> as Deref>::Target as Index<usize>>::index(&one, 0),
12022:        assert_eq!(<OneOrManyWithParens<_> as Deref>::Target::len(&one), 1);
12024:        let many1 = OneOrManyWithParens::Many(vec!["b"]);
12027:        assert_eq!(<OneOrManyWithParens<_> as Deref>::deref(&many1), &["b"]);
12032:            <<OneOrManyWithParens<_> as Deref>::Target as Index<usize>>::index(&many1, 0),
12037:        assert_eq!(<OneOrManyWithParens<_> as Deref>::Target::len(&many1), 1);
12039:        let many2 = OneOrManyWithParens::Many(vec!["c", "d"]);
12043:            <OneOrManyWithParens<_> as Deref>::deref(&many2),
12050:            <<OneOrManyWithParens<_> as Deref>::Target as Index<usize>>::index(&many2, 0),
12057:            <<OneOrManyWithParens<_> as Deref>::Target as Index<usize>>::index(&many2, 1),
12062:        assert_eq!(<OneOrManyWithParens<_> as Deref>::Target::len(&many2), 2);
12067:        let one = OneOrManyWithParens::One("a");
12070:        assert_eq!(<OneOrManyWithParens<_> as AsRef<_>>::as_ref(&one), &["a"]);
12072:        let many1 = OneOrManyWithParens::Many(vec!["b"]);
12075:        assert_eq!(<OneOrManyWithParens<_> as AsRef<_>>::as_ref(&many1), &["b"]);
12077:        let many2 = OneOrManyWithParens::Many(vec!["c", "d"]);
12081:            <OneOrManyWithParens<_> as AsRef<_>>::as_ref(&many2),
12088:        let one = OneOrManyWithParens::One("a");
12092:        let many1 = OneOrManyWithParens::Many(vec!["b"]);
12096:        let many2 = OneOrManyWithParens::Many(vec!["c", "d"]);
12106:        fn test_steps<I>(ours: OneOrManyWithParens<usize>, inner: I, n: usize)
12110:            fn checks<I>(ours: OneOrManyWithParensIntoIter<usize>, inner: I)
12174:        test_steps(OneOrManyWithParens::One(1), once(1), 3);
12175:        test_steps(OneOrManyWithParens::Many(vec![2]), vec![2], 3);
12176:        test_steps(OneOrManyWithParens::Many(vec![3, 4]), vec![3, 4], 4);
</workspace_result>

### Turn 219 (Assistant)
[tool_request: read_file]
- target_file: /workspace/repo/src/ast/spans.rs
- offset: 1293
- limit: 50

### Turn 220 (Function)
[tool_response]
1293→impl Spanned for Insert {
    fn span(&self) -> Span {
        let Insert {
            insert_token,
            optimizer_hint: _,
            or: _,     // enum, sqlite specific
            ignore: _, // bool
1300→            into: _,   // bool
            table,
            table_alias,
            columns,
            overwrite: _, // bool
            source,
            partitioned,
            after_columns,
            has_table_keyword: _, // bool
            on,
1310→            returning,
            replace_into: _, // bool
            priority: _,     // todo, mysql specific
            insert_alias: _, // todo, mysql specific
            assignments,
            settings: _,      // todo, clickhouse specific
            format_clause: _, // todo, clickhouse specific
        } = self;

        union_spans(
1320→            core::iter::once(insert_token.0.span)
                .chain(core::iter::once(table.span()))
                .chain(table_alias.as_ref().map(|i| i.span))
                .chain(columns.iter().map(|i| i.span))
                .chain(source.as_ref().map(|q| q.span()))
                .chain(assignments.iter().map(|i| i.span()))
                .chain(partitioned.iter().flat_map(|i| i.iter().map(|k| k.span())))
                .chain(after_columns.iter().map(|i| i.span))
                .chain(on.as_ref().map(|i| i.span()))
                .chain(returning.iter().flat_map(|i| i.iter().map(|k| k.span()))),
1330→        )
    }
}

impl Spanned for OnInsert {
    fn span(&self) -> Span {
        match self {
            OnInsert::DuplicateKeyUpdate(vec) => union_spans(vec.iter().map(|i| i.span())),
            OnInsert::OnConflict(on_conflict) => on_conflict.span(),
        }
1340→    }
}


### Turn 221 (Assistant)
The spec’s new AST nodes are clear; I’ll add those types and then update constructors so the crate still type-checks.
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     /// Remove the clustering key from the table.
    DropClusteringKey,
    /// Suspend background reclustering operations.
- new_string:     /// Remove the clustering key from the table.
    DropClusteringKey,
    /// Redshift `ALTER SORTKEY (column_list)`
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_ALTER_TABLE.html>
    AlterSortKey {
        /// Column references in the sort key.
        columns: Vec<Expr>,
    },
    /// Suspend background reclustering operations.
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:             AlterTableOperation::DropClusteringKey => {
                write!(f, "DROP CLUSTERING KEY")?;
                Ok(())
            }
            AlterTableOperation::SuspendRecluster => {
- new_string:             AlterTableOperation::DropClusteringKey => {
                write!(f, "DROP CLUSTERING KEY")?;
                Ok(())
            }
            AlterTableOperation::AlterSortKey { columns } => {
                write!(f, "ALTER SORTKEY({})", display_comma_separated(columns))?;
                Ok(())
            }
            AlterTableOperation::SuspendRecluster => {
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     /// `ICEBERG` clause
    pub iceberg: bool,
    /// Table name
- new_string:     /// `ICEBERG` clause
    pub iceberg: bool,
    /// `SNAPSHOT` clause
    /// <https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_snapshot_table_statement>
    pub snapshot: bool,
    /// Table name
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     /// Snowflake "WITH ROW ACCESS POLICY" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Snowflake "WITH TAG" clause
- new_string:     /// Snowflake "WITH ROW ACCESS POLICY" clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_row_access_policy: Option<RowAccessPolicy>,
    /// Snowflake `WITH STORAGE LIFECYCLE POLICY` clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
    pub with_storage_lifecycle_policy: Option<StorageLifecyclePolicy>,
    /// Snowflake "WITH TAG" clause
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     /// Snowflake "REQUIRE USER" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub require_user: bool,
}
- new_string:     /// Snowflake "REQUIRE USER" clause for dybamic tables
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-dynamic-table>
    pub require_user: bool,
    /// Redshift `DISTSTYLE` option
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub diststyle: Option<DistStyle>,
    /// Redshift `DISTKEY` option
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub distkey: Option<Expr>,
    /// Redshift `SORTKEY` option
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub sortkey: Option<Vec<Expr>>,
    /// Redshift `BACKUP` option: `BACKUP { YES | NO }`
    /// <https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html>
    pub backup: Option<bool>,
}

/// Redshift distribution style for `CREATE TABLE`.
///
/// See [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/r_CREATE_TABLE_NEW.html)
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum DistStyle {
    /// `DISTSTYLE AUTO`
    Auto,
    /// `DISTSTYLE EVEN`
    Even,
    /// `DISTSTYLE KEY`
    Key,
    /// `DISTSTYLE ALL`
    All,
}

impl fmt::Display for DistStyle {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str(match self {
            DistStyle::Auto => "AUTO",
            DistStyle::Even => "EVEN",
            DistStyle::Key => "KEY",
            DistStyle::All => "ALL",
        })
    }
}

/// Snowflake `[ WITH ] STORAGE LIFECYCLE POLICY <policy_name> ON ( <col_name> [ , ... ] )`
///
/// <https://docs.snowflake.com/en/sql-reference/sql/create-table>
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct StorageLifecyclePolicy {
    /// The fully-qualified policy object name.
    pub policy: ObjectName,
    /// Column names the policy applies to.
    pub on: Vec<Ident>,
}

impl fmt::Display for StorageLifecyclePolicy {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
            "WITH STORAGE LIFECYCLE POLICY {} ON ({})",
            self.policy,
            display_comma_separated(self.on.as_slice())
        )
    }
}
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:             "CREATE {or_replace}{external}{global}{temporary}{transient}{volatile}{dynamic}{iceberg}TABLE {if_not_exists}{name}",
- new_string:             "CREATE {or_replace}{external}{global}{temporary}{transient}{volatile}{dynamic}{iceberg}{snapshot}TABLE {if_not_exists}{name}",
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:             iceberg = if self.iceberg { "ICEBERG " } else { "" },
            dynamic = if self.dynamic { "DYNAMIC " } else { "" },
- new_string:             iceberg = if self.iceberg { "ICEBERG " } else { "" },
            snapshot = if self.snapshot { "SNAPSHOT " } else { "" },
            dynamic = if self.dynamic { "DYNAMIC " } else { "" },
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:                 Some(HiveIOFormat::FileFormat { format }) if !self.external => {
                    write!(f, " STORED AS {format}")?
                }
                _ => (),
- new_string:                 Some(HiveIOFormat::FileFormat { format }) if !self.external => {
                    write!(f, " STORED AS {format}")?
                }
                Some(HiveIOFormat::Using { format }) => write!(f, " USING {format}")?,
                _ => (),
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:         if let Some(row_access_policy) = &self.with_row_access_policy {
            write!(f, " {row_access_policy}",)?;
        }

        if let Some(tag) = &self.with_tags {
- new_string:         if let Some(row_access_policy) = &self.with_row_access_policy {
            write!(f, " {row_access_policy}",)?;
        }

        if let Some(storage_lifecycle_policy) = &self.with_storage_lifecycle_policy {
            write!(f, " {storage_lifecycle_policy}")?;
        }

        if let Some(tag) = &self.with_tags {
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:         if self.strict {
            write!(f, " STRICT")?;
        }
        if let Some(query) = &self.query {
- new_string:         if self.strict {
            write!(f, " STRICT")?;
        }
        if let Some(diststyle) = &self.diststyle {
            write!(f, " DISTSTYLE {diststyle}")?;
        }
        if let Some(distkey) = &self.distkey {
            write!(f, " DISTKEY({distkey})")?;
        }
        if let Some(sortkey) = &self.sortkey {
            write!(f, " SORTKEY({})", display_comma_separated(sortkey))?;
        }
        if let Some(backup) = self.backup {
            write!(f, " BACKUP {}", if backup { "YES" } else { "NO" })?;
        }
        if let Some(query) = &self.query {
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     /// The return type of the function.
    pub return_type: Option<DataType>,
- new_string:     /// The return type of the function.
    pub return_type: Option<FunctionReturnType>,

### Turn 222 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 223 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 224 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 225 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 226 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 227 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 228 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 229 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 230 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 231 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 232 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 233 (Assistant)
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string: #[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// CREATE FUNCTION statement
pub struct CreateFunction {
- new_string: /// The return type of a `CREATE FUNCTION` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum FunctionReturnType {
    /// `RETURNS <type>`
    DataType(DataType),
    /// `RETURNS SETOF <type>`
    ///
    /// [PostgreSQL](https://www.postgresql.org/docs/current/sql-createfunction.html)
    SetOf(DataType),
}

impl fmt::Display for FunctionReturnType {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            FunctionReturnType::DataType(data_type) => write!(f, "{data_type}"),
            FunctionReturnType::SetOf(data_type) => write!(f, "SETOF {data_type}"),
        }
    }
}

#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
/// CREATE FUNCTION statement
pub struct CreateFunction {
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     /// if true, has SQLite `TEMP` or `TEMPORARY` clause <https://www.sqlite.org/lang_createview.html>
    pub temporary: bool,
    /// if not None, has Clickhouse `TO` clause, specify the table into which to insert results
- new_string:     /// if true, has SQLite `TEMP` or `TEMPORARY` clause <https://www.sqlite.org/lang_createview.html>
    pub temporary: bool,
    /// Snowflake: `COPY GRANTS` clause
    /// <https://docs.snowflake.com/en/sql-reference/sql/create-view>
    pub copy_grants: bool,
    /// if not None, has Clickhouse `TO` clause, specify the table into which to insert results
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:             "{secure}{materialized}{temporary}VIEW {if_not_and_name}{to}",
- new_string:             "{secure}{materialized}{temporary}VIEW {if_not_and_name}{copy_grants}{to}",
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:             temporary = if self.temporary { "TEMPORARY " } else { "" },
            to = self
- new_string:             temporary = if self.temporary { "TEMPORARY " } else { "" },
            copy_grants = if self.copy_grants { " COPY GRANTS" } else { "" },
            to = self
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string:     FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,
    FunctionDeterminismSpecifier, FunctionParallel, FunctionSecurity, HiveDistributionStyle,
- new_string:     FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,
    FunctionDeterminismSpecifier, FunctionParallel, FunctionSecurity, HiveDistributionStyle,
    ResetConfig,
[tool_request: search_replace]
- file_path: /workspace/repo/src/ast/ddl.rs
- old_string: impl From<AlterPolicy> for crate::ast::Statement {
    fn from(v: AlterPolicy) -> Self {
        crate::ast::Statement::AlterPolicy(v)
    }
}
- new_string: impl From<AlterPolicy> for crate::ast::Statement {
    fn from(v: AlterPolicy) -> Self {
        crate::ast::Statement::AlterPolicy(v)
    }
}

/// CREATE COLLATION statement.
/// Note: this is a PostgreSQL-specific statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct CreateCollation {
    /// Whether `IF NOT EXISTS` was specified.
    pub if_not_exists: bool,
    /// Name of the collation being created.
    pub name: ObjectName,
    /// Source definition for the collation.
    pub definition: CreateCollationDefinition,
}

impl fmt::Display for CreateCollation {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(
            f,
            "CREATE COLLATION {if_not_exists}{name} {definition}",
            if_not_exists = if self.if_not_exists {
                "IF NOT EXISTS "
            } else {
                ""
            },
            name = self.name,
            definition = self.definition,
        )
    }
}

/// Definition forms supported by `CREATE COLLATION`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum CreateCollationDefinition {
    /// Create from an existing collation.
    ///
    /// ```sql
    /// CREATE COLLATION name FROM existing_collation
    /// ```
    From(ObjectName),
    /// Create with an option list.
    ///
    /// ```sql
    /// CREATE COLLATION name (key = value, ...)
    /// ```
    Options(Vec<SqlOption>),
}

impl fmt::Display for CreateCollationDefinition {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            CreateCollationDefinition::From(name) => write!(f, "FROM {name}"),
            CreateCollationDefinition::Options(options) => {
                write!(f, "({})", display_comma_separated(options))
            }
        }
    }
}

/// ALTER COLLATION statement.
/// Note: this is a PostgreSQL-specific statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterCollation {
    /// Name of the collation being altered.
    pub name: ObjectName,
    /// The operation to perform on the collation.
    pub operation: AlterCollationOperation,
}

impl fmt::Display for AlterCollation {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "ALTER COLLATION {} {}", self.name, self.operation)
    }
}

/// Operations supported by `ALTER COLLATION`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterCollationOperation {
    /// Rename the collation.
    ///
    /// ```sql
    /// ALTER COLLATION name RENAME TO new_name
    /// ```
    RenameTo {
        /// New collation name.
        new_name: Ident,
    },
    /// Change the collation owner.
    ///
    /// ```sql
    /// ALTER COLLATION name OWNER TO role_name
    /// ```
    OwnerTo(Owner),
    /// Move the collation to another schema.
    ///
    /// ```sql
    /// ALTER COLLATION name SET SCHEMA new_schema
    /// ```
    SetSchema {
        /// Target schema name.
        schema_name: ObjectName,
    },
    /// Refresh collation version metadata.
    ///
    /// ```sql
    /// ALTER COLLATION name REFRESH VERSION
    /// ```
    RefreshVersion,
}

impl fmt::Display for AlterCollationOperation {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AlterCollationOperation::RenameTo { new_name } => write!(f, "RENAME TO {new_name}"),
            AlterCollationOperation::OwnerTo(owner) => write!(f, "OWNER TO {owner}"),
            AlterCollationOperation::SetSchema { schema_name } => {
                write!(f, "SET SCHEMA {schema_name}")
            }
            AlterCollationOperation::RefreshVersion => write!(f, "REFRESH VERSION"),
        }
    }
}

/// `ALTER FUNCTION` / `ALTER AGGREGATE` statement.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub struct AlterFunction {
    /// Object type being altered.
    pub kind: AlterFunctionKind,
    /// Function or aggregate signature.
    pub function: FunctionDesc,
    /// `ORDER BY` argument list for aggregate signatures.
    ///
    /// This is only used for `ALTER AGGREGATE`.
    pub aggregate_order_by: Option<Vec<OperateFunctionArg>>,
    /// Whether the aggregate signature uses `*`.
    ///
    /// This is only used for `ALTER AGGREGATE`.
    pub aggregate_star: bool,
    /// Operation applied to the object.
    pub operation: AlterFunctionOperation,
}

impl fmt::Display for AlterFunction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "ALTER {} {}", self.kind, self.function.name)?;
        if self.aggregate_star {
            write!(f, "(*)")?;
        } else if self.function.args.is_some() || self.aggregate_order_by.is_some() {
            write!(f, "(")?;
            if let Some(args) = &self.function.args {
                write!(f, "{}", display_comma_separated(args))?;
            }
            if let Some(order_by) = &self.aggregate_order_by {
                if self.function.args.is_some() {
                    write!(f, " ")?;
                }
                write!(f, "ORDER BY {}", display_comma_separated(order_by))?;
            }
            write!(f, ")")?;
        }
        write!(f, " {}", self.operation)
    }
}

/// Function-like object type used by [`AlterFunction`].
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterFunctionKind {
    /// `FUNCTION`
    Function,
    /// `AGGREGATE`
    Aggregate,
}

impl fmt::Display for AlterFunctionKind {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str(match self {
            AlterFunctionKind::Function => "FUNCTION",
            AlterFunctionKind::Aggregate => "AGGREGATE",
        })
    }
}

/// Operation for `ALTER FUNCTION` / `ALTER AGGREGATE`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterFunctionOperation {
    /// `RENAME TO new_name`
    RenameTo {
        /// New unqualified function or aggregate name.
        new_name: Ident,
    },
    /// `OWNER TO { new_owner | CURRENT_ROLE | CURRENT_USER | SESSION_USER }`
    OwnerTo(Owner),
    /// `SET SCHEMA schema_name`
    SetSchema {
        /// The target schema name.
        schema_name: ObjectName,
    },
    /// `[ NO ] DEPENDS ON EXTENSION extension_name`
    DependsOnExtension {
        /// `true` when `NO DEPENDS ON EXTENSION`.
        no: bool,
        /// Extension name.
        extension_name: ObjectName,
    },
    /// `action [ ... ] [ RESTRICT ]` (function only).
    Actions {
        /// One or more function actions.
        actions: Vec<AlterFunctionAction>,
        /// Whether `RESTRICT` is present.
        restrict: bool,
    },
}

impl fmt::Display for AlterFunctionOperation {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AlterFunctionOperation::RenameTo { new_name } => write!(f, "RENAME TO {new_name}"),
            AlterFunctionOperation::OwnerTo(owner) => write!(f, "OWNER TO {owner}"),
            AlterFunctionOperation::SetSchema { schema_name } => {
                write!(f, "SET SCHEMA {schema_name}")
            }
            AlterFunctionOperation::DependsOnExtension { no, extension_name } => {
                write!(
                    f,
                    "{}DEPENDS ON EXTENSION {extension_name}",
                    if *no { "NO " } else { "" }
                )
            }
            AlterFunctionOperation::Actions { actions, restrict } => {
                write!(f, "{}", display_separated(actions, " "))?;
                if *restrict {
                    write!(f, " RESTRICT")?;
                }
                Ok(())
            }
        }
    }
}

/// Function action in `ALTER FUNCTION ... action [ ... ] [ RESTRICT ]`.
#[derive(Debug, Clone, PartialEq, PartialOrd, Eq, Ord, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
#[cfg_attr(feature = "visitor", derive(Visit, VisitMut))]
pub enum AlterFunctionAction {
    /// `CALLED ON NULL INPUT` / `RETURNS NULL ON NULL INPUT` / `STRICT`
    CalledOnNull(FunctionCalledOnNull),
    /// `IMMUTABLE` / `STABLE` / `VOLATILE`
    Behavior(FunctionBehavior),
    /// `[ NOT ] LEAKPROOF`
    Leakproof(bool),
    /// `[ EXTERNAL ] SECURITY { DEFINER | INVOKER }`
    Security {
        /// Whether the optional `EXTERNAL` keyword was present.
        external: bool,
        /// Security mode.
        security: FunctionSecurity,
    },
    /// `PARALLEL { UNSAFE | RESTRICTED | SAFE }`
    Parallel(FunctionParallel),
    /// `COST execution_cost`
    Cost(Expr),
    /// `ROWS result_rows`
    Rows(Expr),
    /// `SUPPORT support_function`
    Support(ObjectName),
    /// `SET configuration_parameter { TO | = } { value | DEFAULT }`
    /// or `SET configuration_parameter FROM CURRENT`
    Set(FunctionDefinitionSetParam),
    /// `RESET configuration_parameter` or `RESET ALL`
    Reset(ResetConfig),
}

impl fmt::Display for AlterFunctionAction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AlterFunctionAction::CalledOnNull(called_on_null) => write!(f, "{called_on_null}"),
            AlterFunctionAction::Behavior(behavior) => write!(f, "{behavior}"),
            AlterFunctionAction::Leakproof(true) => write!(f, "LEAKPROOF"),
            AlterFunctionAction::Leakproof(false) => write!(f, "NOT LEAKPROOF"),
            AlterFunctionAction::Security { external, security } => {
                if *external {
                    write!(f, "EXTERNAL ")?;
                }
                write!(f, "{security}")
            }
            AlterFunctionAction::Parallel(parallel) => write!(f, "{parallel}"),
            AlterFunctionAction::Cost(expr) => write!(f, "COST {expr}"),
            AlterFunctionAction::Rows(expr) => write!(f, "ROWS {expr}"),
            AlterFunctionAction::Support(name) => write!(f, "SUPPORT {name}"),
            AlterFunctionAction::Set(param) => write!(f, "{param}"),
            AlterFunctionAction::Reset(ResetConfig::ALL) => write!(f, "RESET ALL"),
            AlterFunctionAction::Reset(ResetConfig::ConfigName(name)) => write!(f, "RESET {name}"),
        }
    }
}

### Turn 234 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 235 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 236 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 237 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.

### Turn 238 (Function)
[tool_response]
The string to replace was not found in the file, use the read_file tool to see the correct string. The user may have changed the file since you last read it.

Nearest match: line 46:     FileFormat, FunctionBehavior, FunctionCalledOnNull, FunctionDefinitionSetParam, FunctionDesc,

### Turn 239 (Function)
[tool_response]
The file /workspace/repo/src/ast/ddl.rs has been updated successfully.
