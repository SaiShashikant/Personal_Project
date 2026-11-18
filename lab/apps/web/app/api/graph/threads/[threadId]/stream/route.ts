const orchestratorUrl = process.env.ORCHESTRATOR_URL ?? "http://localhost:4000";

export async function POST(
  request: Request,
  context: { params: Promise<{ threadId: string }> },
) {
  const { threadId } = await context.params;
  const upstream = await fetch(
    `${orchestratorUrl}/graph/threads/${encodeURIComponent(threadId)}/stream`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await request.text(),
    },
  );

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
