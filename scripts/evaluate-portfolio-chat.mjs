import handler from "../netlify/functions/portfolio-chat.mjs";
import { chatCases, chatRequest, reviewOutcome } from "../tests/portfolio-chat-cases.mjs";

if (!process.env.NVIDIA_API_KEY?.trim()) {
  console.error("Set NVIDIA_API_KEY before running the live portfolio chat eval.");
  process.exit(1);
}

const ids = process.argv.slice(2);
const scenarios = ids.length ? chatCases.filter(({ id }) => ids.includes(id)) : chatCases;
if (ids.some((id) => !scenarios.some((scenario) => scenario.id === id))) {
  console.error("Unknown eval case. Valid IDs:", chatCases.map(({ id }) => id).join(", "));
  process.exit(1);
}

const results = [];
const log = console.info;
try {
  for (const scenario of scenarios) {
    let event;
    console.info = (entry) => { event = JSON.parse(entry); };
    const response = await handler(chatRequest(scenario));
    const payload = await response.json();
    const issues = reviewOutcome(scenario, response, payload, event.outcome);
    const result = {
      id: scenario.id,
      pass: issues.length === 0,
      outcome: event.outcome,
      duration_ms: event.duration_ms,
      answer: payload.answer,
      links: payload.sources?.map(({ href }) => href),
      issues
    };
    results.push(result);
    // Provider credits and model availability affect rows in a live run.
    if (response.status !== 200) break;
  }
} finally {
  console.info = log;
}

for (const result of results) console.log(JSON.stringify(result));
const passed = results.filter((result) => result.pass).length;
console.log(JSON.stringify({ passed, attempted: results.length, selected: scenarios.length }));
if (passed !== scenarios.length) process.exitCode = 1;
