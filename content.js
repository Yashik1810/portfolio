"use strict";

// Case studies and service descriptions. The page shows them in dialogs, and the build prints them in quick.html.
const cases = {
  builder: {
    name: "Visual Site Builder",
    type: "Workspace platform · Publishing",
    intro: "Editors compose pages from reusable widgets in Neptune. Pluto publishes release snapshots, and storefronts render those snapshots with live catalogue or editorial content.",
    body: `
      <h3 class="case-heading">My contributions</h3>
      <p class="case-text">I worked on editing sessions, reusable widgets, the shared renderer, and delivery by URL path. In storefront integrations, published layouts received live catalogue data and used existing cart and quotation features. A Remix storefront could fall back to its existing route when no published page was available.</p>
      <div class="case-demo">
        <p class="eyebrow">Follow a page through the platform</p>
        <div class="demo-switch" role="group" aria-label="Publishing route">
          <button type="button" data-route="editor" aria-pressed="true">Editing</button>
          <button type="button" data-route="delivery" aria-pressed="false">Public delivery</button>
        </div>
        <ol class="flow" id="route-flow"></ol>
        <p class="demo-small" id="route-detail" role="status"></p>
      </div>
      <h3 class="case-heading">Engineering decisions</h3>
      <details class="case-detail" open><summary>Release snapshot and live data</summary><p>A release snapshot supplies the widget tree and is resolved for a published URL path. The delivery step supplies live catalogue or blog data, so one template can render many entries. A storefront can fall through to its existing route when no release resolves.</p></details>
      <details class="case-detail"><summary>Shared rendering</summary><p>The editor owns editing sessions and widget configuration. Draft previews and published pages use the same rendering package for widgets, scoped styles, and page documents. I tested the renderer, preview, and delivery paths.</p></details>
      <details class="case-detail"><summary>Workspace capabilities</summary><p>The Visual Site Builder has its own workspace capability and delivery module. Pluto manages that capability alongside structured CMS content, media, and catalogues.</p></details>
      <p class="case-footer"><a class="text-link" href="#builder" data-close-case-link>Try the reconstructed builder ↓</a></p>
    `
  },
  "workspace-ui": {
    name: "Configuration-driven UI",
    type: "Workspace product system",
    intro: "The shared workspace app can expose different views for different businesses. Capability definitions describe dependencies and can provision typed data models, while workspace configuration shapes what the app shows.",
    body: `
      <h3 class="case-heading">Configuration and access</h3>
      <p class="case-text">Neptune renders workspace views. Pluto manages the workspace capabilities and configuration, while Fides applies the gateway access checks. A view can be absent from the navigation even when the same UI code supports it elsewhere.</p>
      <div class="case-demo">
        <p class="eyebrow">Workspace configuration · Illustrative example</p>
        <label for="workspace-profile">Workspace</label>
        <select id="workspace-profile"><option value="catalogue">Catalogue operations</option><option value="editorial">Editorial team</option></select>
        <ol class="flow" id="workspace-views" aria-label="Enabled views"></ol>
        <p class="demo-small" id="workspace-result" role="status"></p>
      </div>
    `
  },
  bam: {
    name: "Blogs Automation Management",
    type: "BAM · Editorial automation",
    intro: "The workspace blog tools bring editorial workflows, content and media management, and published delivery together.",
    body: `
      <h3 class="case-heading">Publishing and automation boundaries</h3>
      <p class="case-text">Neptune provides the editorial UI. Pluto owns the blog workflows and public delivery. Vertumnus exposes supported blog and media actions to external assistants through the gateway and backend services.</p>
      <div class="case-demo">
        <p class="eyebrow">Blog lifecycle · Illustrative example</p>
        <ol class="flow"><li><span>Draft</span></li><li><span>Publish</span></li><li><span>Public article</span></li></ol>
        <p class="case-text" id="blog-status" role="status">“Workshop lighting guide” is saved as a draft.</p>
        <button type="button" class="button primary" id="blog-publish">Publish sample draft</button>
      </div>
    `
  },
  "content-crm": {
    name: "CMS & CRM services",
    type: "Structured content · Customer operations",
    intro: "CMS services manage content models, publishing, SEO settings, and URL redirects. CRM workflows use workspace-scoped customer and lead records.",
    body: `
      <h3 class="case-heading">My CMS work</h3>
      <p class="case-text">I built Spring Boot APIs for creating, editing, publishing, and looking up CMS pages. Drafts could be incomplete. Publication checked required fields, and PostgreSQL enforced unique slugs.</p>
      <h3 class="case-heading">SEO and redirects</h3>
      <p class="case-text">The editor stores structured metadata alongside content. Public delivery uses the resolved entry to render title, description, and canonical URL. A redirect maps an old path to its canonical destination, independent of the content lookup result. CRM uses scoped customer and lead records with permissions enforced at the gateway and workspace layer.</p>
      <div class="case-demo">
        <p class="eyebrow">URL resolution · Illustrative example</p>
        <label for="cms-path">Requested path</label>
        <select id="cms-path"><option value="current">/guides/work-lighting</option><option value="old">/blog/work-lights</option><option value="missing">/guides/missing</option></select>
        <output id="cms-result" class="demo-small" for="cms-path"></output>
      </div>
    `
  },
  "credit-cards": {
    name: "Credit-card discovery",
    type: "Financial services · Client implementation",
    intro: "A public credit-card catalogue and discovery experience built with Astro and React.",
    body: `
      <h3 class="case-heading">My contribution</h3>
      <p class="case-text">I worked on the homepage card discovery experience and product showcases, including how visitors browse the lineup on mobile and desktop.</p>
      <h3 class="case-heading">Team platform</h3>
      <p class="case-text">The site also connects card discovery to comparison and application flows. A separate Java/Spring backend supports applications, one-time passwords, reviews, and editorial content.</p>
      <ol class="flow"><li><span>Homepage discovery</span></li><li><span>Product showcase</span></li><li><span>Comparison / application</span></li></ol>
    `
  },
  industrial: {
    name: "Catalogue-powered storefront",
    type: "Industrial commerce · Client implementation",
    intro: "A Next.js storefront that combines visual builder pages with live product data and existing commerce actions.",
    body: `
      <h3 class="case-heading">My contribution</h3>
      <p class="case-text">I integrated published builder routes with machine-part and product pages. The page structure came from the release, while the storefront supplied catalogue data, search, cart and quotation integrations. I also worked on product editorial layouts and a shareable equipment-fitment grid.</p>
      <ol class="flow"><li><span>Published layout</span></li><li><span>Catalogue / fitment</span></li><li><span>Cart or quote</span></li></ol>
      <p class="case-footer"><a class="text-link" href="#builder" data-close-case-link>See a reconstructed builder integration →</a></p>
    `
  },
  regional: {
    name: "Localized publishing",
    type: "Regional commerce · Client implementation",
    intro: "A Remix storefront with city-level content and a public delivery path for pages published through the visual editor.",
    body: `
      <h3 class="case-heading">My contribution</h3>
      <p class="case-text">I worked on the city CMS loader and public builder routing. The requested path checks for a published release and falls through to the existing Remix route if delivery is unavailable or no release matches.</p>
      <ol class="flow"><li><span>Requested location path</span></li><li><span>Published page lookup</span></li><li><span>Release or Remix fallback</span></li></ol>
    `
  },
  retail: {
    name: "Editorial storefront & SEO",
    type: "Consumer retail · Client implementation",
    intro: "A consumer storefront with CMS-backed shop and accessory content and metadata for product-listing routes.",
    body: `
      <h3 class="case-heading">My contribution</h3>
      <p class="case-text">I connected hero content and listing SEO to headless CMS data. The route keeps rendering built-in content when the matching CMS content is unavailable.</p>
      <ol class="flow"><li><span>Collection route</span></li><li><span>CMS content / fallback</span></li><li><span>Hero and SEO metadata</span></li></ol>
    `
  },
  hospital: {
    name: "Hospital-scoped operations",
    type: "Healthcare operations",
    intro: "A multi-role healthcare platform for patient membership, hospital billing, and administrative operations.",
    body: `
      <h3 class="case-heading">My contributions</h3>
      <p class="case-text">I implemented hospital scoping in admin workflows and contributed to the transactions and billing screens. I added server-side pagination and database indexes for operational lists, and worked on a bulk-import and geographic allocation workflow.</p>
      <div class="case-demo">
        <p class="eyebrow">Hospital transactions · Fictional data</p>
        <label for="hospital">Hospital</label>
        <select id="hospital"><option value="northstar">Northstar Hospital</option><option value="cedar">Cedar General</option></select>
        <table>
          <thead><tr><th scope="col">Transaction</th><th scope="col">Status</th><th scope="col">Amount</th></tr></thead>
          <tbody id="hospital-rows"></tbody>
        </table>
        <p class="demo-small" id="hospital-scope" role="status"></p>
      </div>
      <h3 class="case-heading">Engineering decision</h3>
      <p class="case-text">The selected hospital belongs in the request and the database query. That keeps filtering and pagination aligned with the scope of the operational screen.</p>
    `
  },
  payments: {
    name: "Checkout & payment integration",
    type: "Payment gateways · Client implementation",
    intro: "A public checkout and payment API integrated with PayPal, PayU, and Razorpay, with payment history for customers and operational views for staff.",
    body: `
      <h3 class="case-heading">My contributions</h3>
      <p class="case-text">I worked across the public checkout, payment endpoints, and staff portal. My recurring integration covered monthly signup, donor history, and visibility of active plans in the staff portal.</p>
      <ul class="payment-gateways" aria-label="Integrated payment gateways">
        <li><img class="gateway-logo" src="assets/paypal-mark.webp" width="96" height="96" alt="">PayPal</li>
        <li><img class="gateway-wordmark" src="assets/payu-wordmark.svg" width="103" height="56" alt="PayU"></li>
        <li><img class="gateway-logo" src="assets/razorpay-mark.webp" width="163" height="163" alt="">Razorpay</li>
      </ul>
      <h3 class="case-heading">Gateway boundary</h3>
      <p class="case-text">The application API handles checkout requests and exposes payment records to customer and staff views. The downstream gateway processes the payment. The example below shows how either gateway outcome affects the application views.</p>
      <div class="case-demo">
        <p class="eyebrow">Simulated gateway checkout</p>
        <ol class="flow"><li><span>Checkout</span></li><li><span>Payment API</span></li><li><span>Gateway</span></li><li><span>Payment status</span></li></ol>
        <div class="demo-switch" role="group" aria-label="Payment view">
          <button type="button" data-payment-view="checkout" aria-pressed="true">Checkout</button>
          <button type="button" data-payment-view="history" aria-pressed="false">Customer history</button>
          <button type="button" data-payment-view="staff" aria-pressed="false">Staff portal</button>
        </div>
        <div class="payment-fields" id="payment-fields">
          <div><label for="payment-type">Payment type</label><select id="payment-type"><option value="once">One-time</option><option value="monthly">Monthly</option></select></div>
          <div><label for="amount">Amount</label><select id="amount"><option>₹250</option><option selected>₹500</option><option>₹1,000</option></select></div>
          <div><label for="gateway-response">Gateway response</label><select id="gateway-response"><option value="approved">Approved</option><option value="declined">Declined</option></select></div>
          <button type="button" class="button primary" id="run-payment">Run sample checkout</button>
        </div>
        <p class="case-text payment-status" id="payment-status" role="status"></p>
      </div>
    `
  },
  vertumnus: {
    name: "Vertumnus",
    type: "Workspace platform · MCP integration",
    intro: "Vertumnus exposes workspace capabilities to external assistants over the Model Context Protocol. Supported tools cover analytics, Headless CMS, blogs, and the media library.",
    body: `
      <h3 class="case-heading">Tools and workspace permissions</h3>
      <p class="case-text">I exposed workspace tools through MCP so an external assistant can invoke supported operations. Fides checks access and forwards the workspace context. Pluto handles content operations, while Erato serves analytics queries and validates filters.</p>
      <div class="case-demo">
        <p class="eyebrow">Sample tool trace</p>
        <label for="mcp-tool">Assistant tool</label>
        <select id="mcp-tool"><option value="blog">Read a blog draft</option><option value="media">List workspace media</option><option value="analytics">Read analytics</option></select>
        <ol class="flow" id="mcp-flow" aria-label="Tool routing"></ol>
        <output class="demo-small" id="mcp-result" for="mcp-tool"></output>
      </div>
    `
  },
  agenoria: {
    name: "Agenoria",
    type: "Execution infrastructure",
    intro: "A Deno execution service for long-running JavaScript and TypeScript jobs. My work integrated the team’s execution engine with the platform’s queue and worker lifecycle.",
    body: `
      <h3 class="case-heading">My contributions</h3>
      <p class="case-text">I integrated RabbitMQ dispatch and Valkey concurrency leases, persisted job state to PostgreSQL, and guarded against stale worker updates. I also added live logs and lifecycle tests for success, failure, timeout, and memory-limit errors.</p>
      <h3 class="case-heading">Concurrency and state</h3>
      <p class="case-text">Submission creates persisted execution state. RabbitMQ delivers the job independently of the request. A worker acquires a Valkey lease before it runs the job in Deno. PostgreSQL stores execution and audit records, and guarded writes keep a delayed worker from overwriting a newer attempt.</p>
      <h3 class="case-heading">Operating long-running jobs</h3>
      <p class="case-text">I analyzed 11,873 existing executions to set requirements for jobs averaging 47.5 minutes. I added live logs and Jenkins checks, and tested successful runs, failures, timeouts, and memory-limit outcomes.</p>
      <p class="case-footer"><a class="text-link" href="#trace-lab" data-close-case-link>Try the execution trace →</a></p>
    `
  },
  procurpal: {
    name: "Procurement assistant",
    type: "Experience · Procurpal internship",
    intro: "I built an LLM assistant that answered procurement questions, retrieved database information, and carried out requested actions.",
    body: `
      <h3 class="case-heading">Database retrieval and actions</h3>
      <p class="case-text">The assistant could retrieve stored information to answer a question or carry out a requested action within the procurement workflow.</p>
      <h3 class="case-heading">Intake and vendor discovery</h3>
      <p class="case-text">AI-assisted autofill reduced manual form completion by more than 70%. I also structured and categorized more than 920,000 vendor records to improve search.</p>
    `
  },
  "support-playbook": {
    name: "Support Playbook Assistant",
    type: "Personal project · ETL incident triage",
    intro: "I built a FastAPI and LangGraph service that uses synthetic job evidence to recommend a next step for ETL incidents.",
    body: `
      <h3 class="case-heading">Runbook retrieval and tool evidence</h3>
      <p class="case-text">Read-only MCP tools fetch job status and attempt history. SQLite stores sparse TF-IDF vectors for Markdown runbook sections, which are ranked by cosine similarity. The response cites a retrieved passage that supports its recommendation.</p>
      <h3 class="case-heading">Review, audit, and guardrails</h3>
      <p class="case-text">Typed tool results and deterministic rules route missing or conflicting evidence to manual review. Proposed restarts and configuration changes require approval before the service records a simulated action. Audit events capture stage latency, cited sections, and review decisions.</p>
      <h3 class="case-heading">Synthetic benchmark</h3>
      <p class="case-text">The 30-case suite placed the expected runbook in the top three and cited the expected section in all 20 answerable cases. It routed all 10 fallback cases correctly and produced zero fabricated citation IDs.</p>
      <p class="case-footer"><a class="text-link" href="https://github.com/Yashik1810/support-playbook-assistant" target="_blank" rel="noopener">Source and evals on GitHub <span aria-hidden="true">↗</span></a></p>
    `
  },
  relay: {
    name: "Relay",
    type: "Personal project · Issue tracking",
    intro: "I built a workspace where teams track issues, plan projects, and run cycles. It runs on Node.js with its built-in HTTP server and SQLite.",
    body: `
      <h3 class="case-heading">Shared work and access</h3>
      <p class="case-text">Members and guests see only the teams they can access. When someone changes a status or adds a comment, server-sent events tell the other open browsers to update without a reload. If two people edit the same issue, Relay asks the second to review the latest version before saving.</p>
      <h3 class="case-heading">Triage</h3>
      <p class="case-text">Requests from outside a team wait in a triage queue, where reviewers accept, decline, snooze, or link a duplicate. Routing rules can assign a reviewer, set a missing priority, and add a label.</p>
      <h3 class="case-heading">MCP connector</h3>
      <p class="case-text">A local connector gives an assistant read-only access to issues, teams, projects, and initiatives. An optional HTTP connector checks an OAuth token on every request and applies the account’s current team permissions before it creates or updates an issue.</p>
      <h3 class="case-heading">Test results</h3>
      <p class="case-text">The schema has 83 tables, covered by 60 automated tests. In each of 20 rounds, 50 edits to the same issue arrived at once and exactly one was saved. Live updates reached 100 open connections with a 41 ms p95 delay, measured locally with 10,000 issues.</p>
      <p class="case-footer"><a class="text-link" href="https://github.com/Yashik1810/relay" target="_blank" rel="noopener">Source on GitHub <span aria-hidden="true">↗</span></a></p>
    `
  },
  "renal-monitoring": {
    name: "Renal Monitoring System",
    type: "Personal project · Applied AI",
    intro: "A distributed prototype for chronic kidney disease monitoring that combines a question-answering assistant, image analysis, and automated reports.",
    body: `
      <h3 class="case-heading">Retrieval-augmented generation</h3>
      <p class="case-text">I built the Gemini chatbot to retrieve relevant CKD reference material and pass it as context before Gemini generates an answer.</p>
      <h3 class="case-heading">Image modeling and reporting</h3>
      <p class="case-text">I implemented a CNN-based palm-image model for anemia detection and designed the reporting workflow. The prototype evaluation reported 98.24% classification accuracy.</p>
      <ol class="flow"><li><span>Question and image inputs</span></li><li><span>Retrieval and model outputs</span></li><li><span>Report generation</span></li></ol>
      <p class="case-footer"><a class="text-link" href="https://colab.research.google.com/drive/1Zv8haIWLob9JAyUiDgZw8uMem4rzFOY7?usp=sharing" target="_blank" rel="noopener">Open Colab notebook <span aria-hidden="true">↗</span></a></p>
    `
  },
  "network-handover": {
    name: "LiFi/WiFi Network Handover System",
    type: "Personal project · Machine learning and networking",
    intro: "A hybrid network selection system that predicts link quality and uses reinforcement learning to decide when to switch between LiFi and WiFi.",
    body: `
      <h3 class="case-heading">Link prediction</h3>
      <p class="case-text">I generated a dataset and compared random forests, deep neural networks, and multilayer perceptrons for predicting signal-to-noise metrics and data rates. The project reported 96.35% prediction accuracy on that dataset.</p>
      <h3 class="case-heading">Handover policy</h3>
      <p class="case-text">I used proximal policy optimization to choose when to switch networks, with the goal of reducing unnecessary handovers.</p>
      <ol class="flow"><li><span>Link measurements</span></li><li><span>Supervised prediction</span></li><li><span>PPO handover policy</span></li></ol>
    `
  },
  "web-ticketing": {
    name: "Web Ticketing System",
    type: "Personal project · Transactions and check-in",
    intro: "A web-based reservation and attendee check-in system using atomic inventory updates and real-time QR verification.",
    body: `
      <h3 class="case-heading">Reservation under load</h3>
      <p class="case-text">I used atomic transactions to update inventory so simultaneous requests could reserve available tickets without overbooking. In a project load test, it processed more than 3,000 requests for 500 tickets in 17 seconds.</p>
      <h3 class="case-heading">On-site check-in</h3>
      <p class="case-text">I implemented QR scanning and real-time verification for attendee check-in, then optimized the supporting database operations.</p>
      <ol class="flow"><li><span>Reserve ticket</span></li><li><span>Atomic inventory update</span></li><li><span>Scan and verify QR</span></li></ol>
    `
  },
  vigil: {
    name: "Vigil",
    type: "Monitoring prototype",
    intro: "An uptime and Lighthouse proof of concept with Deno-scheduled checks and a dedicated frontend view for site performance.",
    body: `
      <h3 class="case-heading">My contributions</h3>
      <p class="case-text">I worked on the Lighthouse worker and its frontend integration, pairing audit results with the status and latency of scheduled checks.</p>
      <div class="case-demo">
        <p class="eyebrow">Check history · Illustrative data</p>
        <label for="check">Run</label>
        <select id="check"><option value="0">10:00</option><option value="1">10:15</option><option value="2">10:30</option></select>
        <output class="case-text" id="check-result" for="check"></output>
      </div>
      <h3 class="case-heading">Engineering decision</h3>
      <p class="case-text">A site can be reachable while its pages still load slowly. Pairing a lightweight availability check with a separate browser audit surfaces both conditions.</p>
    `
  }
};

const platformServices = {
  neptune: ["Neptune", "Workspace UI", "React workspace app for site editing, structured content, catalogues, workflow authoring, and dashboards."],
  fides: ["Fides", "API gateway", "Routes requests, checks configured authentication and authorization, and forwards workspace context."],
  orcus: ["Orcus", "Identity", "Manages OAuth and OpenID Connect login, tokens, sessions, and identity-provider integrations."],
  pluto: ["Pluto", "Product backend", "Manages capabilities, typed workspace data, publishing, commerce, customer and lead workflows, and workflow authoring."],
  renderer: ["Shared renderer", "Publishing package", "Composes widgets, scoped styles, and page documents for draft previews and published releases."],
  vertumnus: ["Vertumnus", "MCP integration", "Exposes supported Headless CMS, Media Library, Blogs, and analytics operations via platform APIs."],
  aurora: ["Aurora", "Business workflows", "Runs enabled workflow artifacts that the shared engine compiled, then records the execution outcome."],
  agenoria: ["Agenoria", "Code execution", "Runs submitted JavaScript and TypeScript jobs. RabbitMQ delivers jobs, Valkey limits concurrency, and PostgreSQL stores execution records."],
  xolotl: ["Xolotl", "Data orchestration", "Schedules data sources and dispatches ingestion jobs. Also manages data-source connections and freshness views."],
  iris: ["Iris", "Source integrations", "Java/Spring connectors and pipeline processing for advertising, analytics, marketplaces, and other sources."],
  minerva: ["Minerva", "Analytical datasets", "Manages analytical dataset definitions, refresh scheduling, background tasks, and workers."],
  erato: ["Erato", "Analytics queries", "Serves aggregations and dashboard reads, with access checks, filter validation, and caching."],
  quetzalcoatl: ["Quetzalcoatl", "Agent runtime", "Runs the analytics assistant behind Pluto. The agent calls Erato for analytics data."],
  tellus: ["Tellus", "Local environments", "Provisions and manages local runtime environments and their resources."],
  decima: ["Decima", "Scenario runner", "Uses a controllable clock to run workspace scenarios such as enquiries and quotations."],
  morta: ["Morta", "Simulation CLI", "Can provision a temporary environment, run a Decima scenario, and clean up or keep the environment for debugging."],
  veritas: ["Veritas", "Schema project", "Declares PostgreSQL schemas for identity, authorization, routing, workflows, assets, and execution records."]
};
