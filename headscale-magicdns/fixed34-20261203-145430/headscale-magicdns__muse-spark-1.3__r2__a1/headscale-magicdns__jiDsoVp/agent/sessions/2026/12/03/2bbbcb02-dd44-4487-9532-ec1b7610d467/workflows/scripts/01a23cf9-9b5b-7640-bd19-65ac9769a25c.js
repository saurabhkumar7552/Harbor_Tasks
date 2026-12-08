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
    { input: "Read /opt/probe/README.txt and /opt/probe/dnsprobe source next to it. List all scenario steps, compared outputs, and how comparison ignores ordering/prefixes. Use inherited Work tools to read files. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Inspect /workspace/repo DNS implementation: config DNS fields, hscontrol DNS manager, node name logic. Find files owning DNS config, MagicDNS, extra records, base domain, server_url check. Open each body you cite. Return complete/evidence/unresolved.", schema: evidenceSchema },
    { input: "Run /opt/reference/headscale --help and probe it with small scenarios via /opt/probe/dnsprobe to discover DNS hotfix behavior differences vs v0.23.0 checkout. Focus on: MagicDNS without nameservers, removed/added DNS options, server_url check, extra records file watch, Domain vs base domain, hostname-derived names, rename validation, name formatting in maps. Use inherited tools to run commands. Return complete/evidence/unresolved.", schema: evidenceSchema },
  ]);
  const synthesis = await host.agent({
    input: `Synthesize these compact reports into a concrete file-level change list for /workspace/repo to match reference DNS behavior. Reports: ${reports.map(r => r.ref).join("\n")}`,
    schema: evidenceSchema,
  });
  return { status: "complete", reports, synthesis };
}