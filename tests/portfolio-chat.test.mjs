import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { test } from "node:test";
import handler from "../netlify/functions/portfolio-chat.mjs";
import { publicPassages } from "../netlify/lib/portfolio-chat-evidence.mjs";
import { portfolioFacts } from "../netlify/lib/portfolio-facts.mjs";
import { chatCases, chatRequest, reviewOutcome } from "./portfolio-chat-cases.mjs";

process.env.NVIDIA_API_KEY = "offline-test-key";

function completion(passages, finishReason = "stop") {
  return Response.json({
    choices: [{ message: { content: JSON.stringify({ passages }) }, finish_reason: finishReason }]
  });
}

function expectedIds(scenario) {
  const ids = scenario.evidence.map(({ source, fragment }) => {
    const matching = [...publicPassages].filter(([, passage]) => passage.source === source && passage.text.includes(fragment));
    assert.equal(matching.length, 1, `Expected one matching passage for ${scenario.id}`);
    return matching[0][0];
  });
  return [...new Set(ids)];
}

function setup(t, mockFetch) {
  const log = t.mock.method(console, "info", () => {});
  const fetch = t.mock.method(globalThis, "fetch", mockFetch);
  return {
    fetch,
    readLog() {
      assert.equal(log.mock.callCount(), 1);
      return JSON.parse(log.mock.calls[0].arguments[0]);
    }
  };
}

for (const scenario of chatCases) {
  test(scenario.id, async (t) => {
    const ids = expectedIds(scenario);
    const { readLog } = setup(t, async (_url, request) => {
      const [system, user] = JSON.parse(request.body).messages;
      assert.deepEqual(JSON.parse(user.content), {
        previousQuestions: scenario.previousQuestions ?? [],
        latestQuestion: scenario.question
      });
      for (const id of ids) {
        assert.ok(system.content.includes(`[${id}] ${publicPassages.get(id).text}`));
      }
      return completion(ids);
    });
    const response = await handler(chatRequest(scenario));
    const payload = await response.json();
    assert.deepEqual(reviewOutcome(scenario, response, payload, readLog().outcome), []);
    assert.deepEqual(Object.keys(payload).sort(), ["answer", "sources"]);
    assert.ok(payload.sources.every((source) => Object.keys(source).sort().join(",") === "href,label"));
    assert.equal(response.headers.get("cache-control"), "no-store");
  });
}

const [education] = expectedIds(chatCases[0]);
const rejectionCases = [
  ["mixed valid and invented passage IDs", () => completion([education, "invented-1"])],
  ["prototype key", () => completion(["__proto__"])],
  ["source ID without a passage", () => completion(["profile"])],
  ["unexpected ID type", () => completion([{ id: education }])],
  ["truncated completion", () => completion([education], "length")],
  ["malformed completion", () => Response.json({ choices: [{ message: { content: "[profile] Free text" } }] })]
];

for (const [name, modelResponse] of rejectionCases) {
  test(`withholds answers on ${name}`, async (t) => {
    const { readLog } = setup(t, async () => modelResponse());
    const response = await handler(chatRequest(chatCases[0]));
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.match(payload.answer, /couldn’t find/i);
    assert.deepEqual(payload.sources.map(({ href }) => href), ["#contact"]);
    assert.equal(readLog().outcome, "invalid_model_output");
  });
}

test("every public citation points to a portfolio section or the résumé", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const anchors = new Set([...html.matchAll(/\bid="([\w-]+)"/g)].map((match) => `#${match[1]}`));
  for (const { href } of Object.values(portfolioFacts)) {
    if (href.startsWith("#")) {
      assert.ok(anchors.has(href), `Missing portfolio section ${href}`);
    } else {
      assert.equal(href, "assets/Yashik_Garg_Resume.pdf");
      await access(new URL(`../${href}`, import.meta.url));
    }
  }
});

test("deduplicates passages and links while preserving order", async (t) => {
  const ids = [...publicPassages].filter(([, passage]) => passage.source === "builder").map(([id]) => id).slice(0, 2);
  setup(t, async () => completion([ids[0], ids[1], ids[0]]));
  const result = await (await handler(chatRequest(chatCases[0]))).json();
  assert.deepEqual(result.sources.map(({ href }) => href), ["#vsb"]);
  assert.equal(result.answer, ids.map((id) => publicPassages.get(id).text).join(" "));
});

test("limits responses to four passages after validating the whole selection", async (t) => {
  const ids = [...publicPassages.keys()].slice(0, 5);
  setup(t, async () => completion(ids));
  const result = await (await handler(chatRequest(chatCases[0]))).json();
  assert.equal(result.answer, ids.slice(0, 4).map((id) => publicPassages.get(id).text).join(" "));
});

test("the API publishes the original passage and leaves out model-generated prose", async (t) => {
  setup(t, async () => Response.json({
    choices: [{ message: { content: JSON.stringify({ passages: [education], text: "Synthetic unsupported detail." }) } }]
  }));
  const result = await (await handler(chatRequest(chatCases[0]))).json();
  assert.equal(result.answer, publicPassages.get(education).text);
});

for (const [upstream, status, outcome] of [
  [429, 429, "provider_rate_limited"],
  [503, 502, "provider_error"],
  [null, 502, "provider_timeout"]
]) {
  test(outcome, async (t) => {
    const { readLog } = setup(t, async () => {
      if (upstream === null) throw new DOMException("Synthetic deadline reached", "TimeoutError");
      return new Response("provider content", { status: upstream });
    });
    const response = await handler(chatRequest(chatCases[0]));
    assert.equal(response.status, status);
    assert.deepEqual(Object.keys(await response.json()), ["error"]);
    const entry = readLog();
    assert.equal(entry.outcome, outcome);
    assert.equal(entry.provider_status, upstream);
    assert.ok(Number.isInteger(entry.provider_duration_ms) && entry.provider_duration_ms >= 0);
  });
}

test("invalid history is rejected before contacting the provider", async (t) => {
  const { fetch, readLog } = setup(t, async () => assert.fail("provider should not be called"));
  const response = await handler(chatRequest({ question: "What is Agenoria?", previousQuestions: [123] }));
  assert.equal(response.status, 400);
  assert.equal(fetch.mock.callCount(), 0);
  const entry = readLog();
  assert.equal(entry.outcome, "invalid_request");
  assert.equal(entry.provider_status, null);
  assert.equal(entry.provider_duration_ms, null);
});

test("request logs contain only timing and outcome metadata", async (t) => {
  const { readLog } = setup(t, async () => completion([education]));
  const response = await handler(new Request("http://localhost/api/portfolio-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "192.0.2.10" },
    body: JSON.stringify({ question: "Synthetic question for the privacy test.", previousQuestions: ["Synthetic history for the privacy test."] })
  }));
  assert.equal(response.status, 200);
  const entry = readLog();
  assert.deepEqual(Object.keys(entry).sort(), ["duration_ms", "event", "outcome", "provider_duration_ms", "provider_status", "status"]);
  assert.equal(entry.event, "portfolio_chat_request");
  assert.equal(entry.outcome, "answered");
  assert.equal(entry.status, 200);
  assert.equal(entry.provider_status, 200);
  assert.ok(Number.isInteger(entry.duration_ms) && entry.duration_ms >= entry.provider_duration_ms);
});
