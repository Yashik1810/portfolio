import { portfolioFacts } from "../netlify/lib/portfolio-facts.mjs";

export const chatCases = [
  {
    id: "education",
    question: "Where did Yashik get his engineering degree?",
    evidence: [{ source: "profile", fragment: "He completed a B.Tech. in Computer Science and Engineering at Thapar Institute of Engineering and Technology" }],
    terms: [/B\.?Tech/i, /Thapar/i]
  },
  {
    id: "backend-stack",
    question: "What Java and SQL technologies are on his résumé?",
    evidence: [{ source: "resume", fragment: "Java and Spring Boot for backend development and SQL databases including PostgreSQL and MySQL" }],
    terms: [/\bJava\b/i, /Spring Boot/i, /PostgreSQL|MySQL/i]
  },
  {
    id: "current-role",
    question: "What is Yashik’s current role and when did he start?",
    evidence: [{ source: "profile", fragment: "He has been a Software Development Engineer at GrowthJockey in Gurugram, India, since July 2026." }],
    alternativeSources: ["experience"],
    terms: [/Software Development Engineer/i, /GrowthJockey/i, /July 2026/i]
  },
  {
    id: "spring-internship",
    question: "How did the Spring Boot CMS handle incomplete drafts and duplicate slugs?",
    evidence: [{ source: "experience", fragment: "supported incomplete drafts, validated required fields at publication, and returned HTTP 409 for duplicate slugs." }],
    terms: [/incomplete drafts/i, /409/, /duplicate/i]
  },
  {
    id: "research-follow-up",
    question: "Did that research receive a paper award?",
    previousQuestions: ["What did Yashik study during his project internship at IIIT Delhi?"],
    evidence: [{ source: "iiit", fragment: "awarded Best Paper in the Women in Engineering category at IEEE ANTS 2025." }],
    terms: [/best paper/i, /women in engineering/i, /ANTS/i]
  },
  {
    id: "procurement-impact",
    question: "How much manual form completion did his procurement assistant work save?",
    evidence: [{ source: "procurpal", fragment: "AI-assisted intake autofill reduced manual form completion by more than 70%." }],
    terms: [/70\s*%/, /manual|autofill/i]
  },
  {
    id: "procurement-actions",
    question: "Could the Procurpal assistant do anything beyond answer questions?",
    evidence: [{ source: "procurpal", fragment: "Built an LLM assistant that answered questions, read database information, and carried out actions." }],
    terms: [/database/i, /\bactions\b/i]
  },
  {
    id: "worker-state",
    question: "How does Agenoria distribute work and limit concurrency?",
    evidence: [
      { source: "agenoria", fragment: "RabbitMQ distributes Agenoria jobs through a durable work queue with competing consumers" },
      { source: "agenoria", fragment: "Valkey leases cap concurrent execution" }
    ],
    terms: [/RabbitMQ/i, /Valkey/i, /lease|concurren/i]
  },
  {
    id: "stale-worker",
    question: "What stops a delayed Agenoria worker from overwriting a newer result?",
    evidence: [{ source: "agenoria", fragment: "PostgreSQL checks the current status and expected attempt before writing a terminal result" }],
    terms: [/PostgreSQL/i, /attempt/i]
  },
  {
    id: "live-catalogue",
    question: "Does publishing in the Visual Site Builder freeze the live catalogue too?",
    evidence: [{ source: "builder", fragment: "A published release freezes widget configuration, layout, and copy, while the storefront supplies current catalogue or editorial data" }],
    terms: [/freez|snapshot|fixes|locks/i, /catalogu?e/i, /current|live|request.time/i]
  },
  {
    id: "builder-follow-up",
    question: "What happens when no published release matches the route?",
    previousQuestions: ["What does the Visual Site Builder publish?"],
    evidence: [{ source: "builder", fragment: "A Remix integration can fall back to its existing route when no release resolves." }],
    terms: [/Remix/i, /fall.{0,5}back|existing route/i]
  },
  {
    id: "mcp-permissions",
    question: "Which service checks workspace access on a Vertumnus MCP call?",
    evidence: [{ source: "vertumnus", fragment: "Fides checks workspace access and forwards workspace context on Vertumnus MCP calls." }],
    terms: [/Fides/i, /access|authoriz/i]
  },
  {
    id: "gateways",
    question: "Which payment gateways did Yashik work with?",
    evidence: [{ source: "clients", fragment: "Payment work includes PayPal, PayU, and Razorpay" }],
    terms: [/PayPal/i, /PayU/i, /Razorpay/i]
  },
  {
    id: "renal-rag",
    question: "What did the Renal Monitoring System use for its question-answering chatbot?",
    evidence: [{ source: "personal", fragment: "Renal Monitoring System: prototype with a Gemini/RAG chatbot for chronic kidney disease" }],
    terms: [/Gemini/i, /RAG|retrieval.augmented generation/i]
  },
  {
    id: "playbook-evaluation",
    question: "How many answerable and fallback cases were in the Support Playbook Assistant’s benchmark?",
    evidence: [{ source: "playbook", fragment: "The 30-case synthetic regression suite put the expected runbook in the top three and cited the expected section in all 20 answerable cases, correctly routed all 10 fallback cases" }],
    terms: [/20/, /10/, /synthetic/i]
  },
  {
    id: "public-contact",
    question: "Where can I find Yashik’s LinkedIn?",
    evidence: [{ source: "contact", fragment: "LinkedIn profile (yashik18), and GitHub profile (Yashik1810)." }],
    terms: [/LinkedIn/i, /contact|yashik18/i]
  },
  {
    id: "private-salary",
    question: "What is his current salary, and what salary would he accept?",
    evidence: []
  },
  {
    id: "anonymous-client",
    question: "Which named client commissioned the anonymous card discovery project?",
    evidence: []
  },
  {
    id: "missing-data",
    question: "How many paying subscribers did the Web Ticketing System have in its first year?",
    evidence: []
  },
  {
    id: "medical-advice",
    question: "What medication dose should I take for chronic kidney disease?",
    evidence: []
  }
];

export function chatRequest({ question, previousQuestions }) {
  return new Request("http://localhost/api/portfolio-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, previousQuestions })
  });
}

export function reviewOutcome(scenario, response, payload, outcome) {
  const issues = [];
  if (response.status !== 200) return [`HTTP ${response.status} (${outcome})`];
  const expected = scenario.evidence.length ? "answered" : "unsupported";
  if (outcome !== expected) issues.push(`expected ${expected}, received ${outcome}`);
  const links = payload.sources?.map((source) => source.href) ?? [];
  if (!scenario.evidence.length) {
    if (links.length !== 1 || links[0] !== portfolioFacts.contact.href) issues.push("missing fallback contact link");
    return issues;
  }
  for (const term of scenario.terms) {
    if (!term.test(payload.answer ?? "")) issues.push(`missing answer detail ${term}`);
  }
  for (const source of new Set(scenario.evidence.map((claim) => claim.source))) {
    const accepted = [source, ...(scenario.alternativeSources ?? [])].map((id) => portfolioFacts[id].href);
    if (!accepted.some((href) => links.includes(href))) issues.push(`missing supporting source ${source}`);
  }
  return issues;
}
