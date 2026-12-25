# Portfolio chatbot implementation plan

The first release keeps the public fact bank, the `/api/portfolio-chat` route, the NVIDIA model, and three local starter answers. It adds validated passage selection, structured request metrics, and a 20-question eval suite. See the [eval report](portfolio-chat-evals.md) for the current behavior and results.

The rest of this document describes possible extensions. Revisit retrieval if evals show that the fact bank misses relevant context. Consider tools and authorization when visitors need actions or private data. Review shared quotas if traffic regularly reaches the existing per-IP limit or provider budget.

## Request flow

```text
Browser → Vercel Firewall rate limit → validate input and assign public scope
  → route to preset answer, approved public tool, or retrieval
  → check the shared cache and provider budget where applicable
  → retrieve authorized passages → generate with NVIDIA
  → validate evidence and source links → respond or use a safe fallback
```

Keep `POST /api/portfolio-chat` and its `{ answer, sources }` response. The browser continues to handle local starter answers and uses the current sources UI. Instrument each server-side stage before changing the routing.

## 2. System prompt

Move the prompt into a server-side module with an explicit version. Keep personality and answer policy in the system message. Give the latest question, bounded follow-up context, retrieved passages, and tool results separate fields. Treat all those values as data. Ask for a short third-person answer with citations to supplied evidence, or a supported fallback when the evidence is weak.

Define a response contract with an answer, its source IDs, and an outcome of answered or unsupported. Validate the output in the function. Resolve source IDs through the server-owned source map and require each cited ID to belong to the evidence supplied for that turn. Enforce anonymous client naming and direct contact requests to the public contact section.

## 3. RAG and vector database

Start with the reviewed `portfolio-facts.mjs` entries plus public case summaries. Give each chunk a stable ID, source ID, title, topic, visibility, content hash, and corpus version. Keep one claim group per chunk and split long résumé entries by section. A new ingestion script should check source anchors and upsert changed chunks to PostgreSQL with pgvector. Promote the new version only after ingestion and retrieval checks pass. Keep the previous corpus available for rollback. [pgvector](https://github.com/pgvector/pgvector)

Use NVIDIA’s embedding API with passage-mode embeddings at ingestion and query-mode embeddings at runtime. Verify credentials and quota for the embedding model on a Vercel preview. Start with exact cosine search for the small corpus. Add keyword matching for names and acronyms such as Agenoria, VSB, and CKD. Filter by access scope and corpus version before ranking. Send at most four relevant passages within a fixed token budget. Tune the relevance threshold against the eval set. [NVIDIA embedding API](https://docs.api.nvidia.com/nim/reference/nvidia-nv-embedqa-e5-v5-infer)

When retrieval is weak or its dependencies are unavailable, return an approved preset if one applies. Otherwise return the relevant portfolio link or state that the portfolio has insufficient information.

## 4. Tools

Expose a small server-side registry of read-only portfolio functions such as `get_project_summary`, `get_experience_entry`, and `get_public_links`. Give inputs fixed schemas with published slugs, and return typed evidence with source IDs. Route simple lookups in code. If model-selected tools are added, validate the tool name, arguments, and required permission before invoking it. Limit tool calls to two per turn with a shared deadline.

The registry works with local handlers. Add an MCP adapter only when a separate authorized client needs those same tools. The Support Playbook Assistant and Relay connector provide existing examples of typed tools and permission enforcement. The public portfolio function uses its own published data.

## 5. User permissions

Assign anonymous visitors a server-side `public_read` scope. Apply it before retrieval, source and tool lookups, and cache access. Use separate database credentials for the runtime reader and ingestion job. Keep source maintenance and index rebuilds in authenticated CI with the writer credential. The browser supplies questions and follow-up context. The function derives permissions from trusted server configuration.

Test public access against private fixture records and disallowed tool names. Every denied request should stay denied with a warm cache and across concurrent requests.

## 6. Cache, routing, and rate limits

Choose among preset answers, direct public lookups, and RAG. Preserve the edge per-IP rule as the first request cap. Add a shared Redis quota for provider calls so concurrent function instances stay within the NVIDIA budget. Use an atomic counter and expiry, return `429` with `Retry-After` on quota exhaustion, and preserve presets when provider quota is unavailable. [Vercel rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) · [Redis rate limiter](https://redis.io/docs/latest/develop/use-cases/rate-limiter/)

Cache validated responses for a small allowlist of canonical, context-free public questions. Use a key containing question ID, scope, corpus version, and prompt and model versions. Set a short TTL and skip storage for follow-ups, errors, and refusals. A Redis cache miss can proceed through retrieval when quota is available. If Redis quota checks are unavailable, serve presets or a brief fallback.

## 7. Observability and evals

Record request ID, route, stage durations, retrieval source IDs, cache outcome, provider status and token counts, and fallback reason. Keep raw questions, model prompts, answers, credentials, and IP addresses out of application logs. Track p95 latency, provider errors, quota responses, out-of-scope refusals, and retrieval hit rates. Make telemetry configuration optional so the same path works locally.

Build a versioned 40-case initial suite with paraphrases, follow-ups, ambiguous questions, unsupported or private questions, invalid citations, denied tools, and provider failures. Use fixed fixtures in CI for known outcomes and run the live provider on demand against a small holdout. Review answer claims against the supporting passage in addition to checking citation IDs. Capture baseline and post-change latency and model calls.

Initial release gates are evidence in the top four for at least 90% of answerable holdout cases, zero fabricated citation IDs or unauthorized tool calls in the suite, and correct routing for all expected fallback cases. Measure cache hits and provider calls on repeated questions. Validate rate limiting with concurrent requests before promoting the preview.

## 8. Guardrails

Keep the function’s request and history limits. Add strict input field validation, a total prompt budget, tool deadlines, and a checked response schema. Treat instructions embedded in questions, documents, or tool results as untrusted. Restrict the knowledge set to approved, published material. Validate names, links, and in-turn citations on output, and route unsupported or sensitive requests to a short refusal or an existing public link. Render responses as plain text and map links through the source allowlist.

Test that a model or tool failure leaves the chat usable. Deployment checks should cover a citation opening the correct section, a follow-up using the right subject, and a user receiving a clear retry or fallback response.

## Delivery order

1. Extract and version the prompt. Add server-validated citations, request tracing, and the baseline eval runner.
2. Ingest the reviewed corpus and add vector retrieval. Test ranking and fallback behavior on a Vercel preview before routing public traffic to it.
3. Add typed public tools, server-side permissions, route selection, and shared cache and quota control. Exercise concurrency and denied access in CI.
4. Run the holdout on the preview, compare the release gates with the baseline, and smoke-test the existing UI. Keep a runtime switch for the last verified route so a rollback can restore it without rebuilding the portfolio.
