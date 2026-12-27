"use strict";

enhanceDropdowns(document);

(() => {
  const mobile = window.matchMedia("(max-width: 860px)");
  const navigation = document.querySelector(".main-nav");
  const resume = document.querySelector(".resume-button");
  const quick = document.querySelector(".quick-link");
  const toggle = document.querySelector("#mobile-menu-toggle");
  const actions = document.querySelector(".site-header .header-actions");
  const drawer = document.querySelector("#mobile-menu");

  function placeNavigation() {
    if (mobile.matches) {
      drawer.append(navigation, quick, resume);
    } else {
      if (drawer.open) drawer.close();
      actions.before(navigation);
      actions.prepend(quick);
      actions.append(resume);
    }
    toggle.hidden = !mobile.matches;
  }

  toggle.addEventListener("click", () => {
    drawer.showModal();
    toggle.setAttribute("aria-expanded", "true");
  });
  drawer.addEventListener("close", () => {
    toggle.setAttribute("aria-expanded", String(drawer.open));
  });
  drawer.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link) {
      document.getElementById(link.hash.slice(1))?.setAttribute("tabindex", "-1");
      drawer.close();
    } else if (event.target === drawer && event.clientX > drawer.getBoundingClientRect().right) {
      drawer.close();
    }
  });
  mobile.addEventListener("change", placeNavigation);
  placeNavigation();
})();

function setPressed(group, selected) {
  for (const button of group) button.setAttribute("aria-pressed", String(button === selected));
}

const builder = document.querySelector("#builder");
const shop = builder.querySelector("[data-storefront]");
const titleField = builder.querySelector("#product-title");
const fields = builder.querySelector("#builder-fields");
const propertyFields = [...fields.querySelectorAll("[name]")];
const workspace = builder.querySelector(".builder-workspace");
const layerPanel = builder.querySelector("#builder-layers");
const editorLayerButtons = layerPanel.querySelectorAll("[data-editor-layer]");
const inspectorFields = fields.querySelectorAll("[data-layer-fields]");
const publishButton = builder.querySelector("#publish");
const modeButtons = builder.querySelectorAll("[data-mode]");
const publishedLink = builder.querySelector("#published-link");
const builderStatus = builder.querySelector("#builder-status");
const comparison = builder.querySelector("#release-comparison");
const comparisonHeadline = comparison.querySelector("#comparison-headline");
const compareRelease = builder.querySelector("#demo-release");
const catalogueRefresh = comparison.querySelector("#catalogue-refresh");
const comparisonShops = [...comparison.querySelectorAll("[data-comparison-shop]")].map((container) => {
  const view = shop.cloneNode(true);
  view.removeAttribute("data-storefront");
  view.querySelector("[data-quote-button]").disabled = false;
  view.querySelector("[data-shop-availability]").hidden = false;
  connectQuote(view);
  container.append(view);
  return view;
});
let mode = "edit";
let published = null;
let catalogue = "stock";

function draftContent() {
  return storefrontContent(Object.fromEntries(propertyFields.map((field) => [field.name, field.value])));
}

function renderBuilder() {
  const draft = draftContent();
  const content = mode === "live" ? published || storefrontDefaults : draft;
  const sameAsRelease = published && Object.keys(draft).every((key) => draft[key] === published[key]);
  setPressed(modeButtons, builder.querySelector('[data-mode="' + mode + '"]'));
  fields.hidden = mode !== "edit";
  layerPanel.hidden = mode !== "edit";
  workspace.hidden = mode === "compare";
  comparison.hidden = mode !== "compare";
  workspace.dataset.view = mode;
  publishButton.disabled = Boolean(sameAsRelease);
  publishedLink.hidden = !published;
  shop.querySelector("[data-quote-button]").disabled = mode === "edit";
  renderStorefront(shop, content);
  resetQuote(shop);

  if (mode === "compare") {
    comparison.querySelector("#comparison-release").textContent = published ? "Published snapshot" : "Sample release";
    comparisonHeadline.value = titleField.value;
    for (const [index, snapshot] of [draft, published || storefrontDefaults].entries()) {
      renderStorefront(comparisonShops[index], snapshot);
      renderCatalogue(comparisonShops[index], catalogue);
      resetQuote(comparisonShops[index]);
    }
    builderStatus.textContent = sameAsRelease ? "Edit the draft headline to see the two versions diverge." :
      "The release stays fixed while you edit the draft.";
  } else if (mode === "live") {
    builderStatus.textContent = published ? "Published snapshot. Draft edits stay separate." : "Sample release. Publish to replace it.";
  } else if (mode === "preview") {
    builderStatus.textContent = "Draft preview. Try the quotation button.";
  } else {
    builderStatus.textContent = sameAsRelease ? "Draft matches the published snapshot." : "Select a layer to edit its properties.";
  }
}

function setBuilderMode(nextMode) {
  mode = nextMode;
  renderBuilder();
}

function selectEditorLayer(layer) {
  workspace.dataset.selectedLayer = layer;
  setPressed(editorLayerButtons, layerPanel.querySelector('[data-editor-layer="' + layer + '"]'));
  for (const panel of inspectorFields) panel.hidden = panel.dataset.layerFields !== layer;
}

function updatePublishedLink() {
  if (!published) return;
  const sample = catalogue === "preorder" ? "?catalogue=preorder" : "";
  publishedLink.href = "storefront.html" + sample + "#" + new URLSearchParams(published);
}

function saveRelease() {
  published = draftContent();
  updatePublishedLink();
}

function publishDraft() {
  saveRelease();
  setBuilderMode("live");
}

function demonstrateRelease() {
  if (!published) saveRelease();
  if (draftContent().title === published.title) {
    titleField.value = published.title === "Made for the evening." ? "Lighting for slow mornings." : "Made for the evening.";
  }
  setBuilderMode("compare");
}

const comparisonStep = {
  target: "#demo-release",
  text: "Compare the edited draft with the frozen release. Try changing the sample catalogue availability yourself.",
  apply: demonstrateRelease
};

const selectHeadlineStep = {
  target: '[data-editor-layer="headline"]',
  text: "Select the headline layer. Its properties appear in the inspector.",
  apply: () => selectEditorLayer("headline")
};
const editHeadlineStep = {
  target: "#product-title",
  text: "Edit the headline. The canvas renders the draft as you change it.",
  apply: () => updateDraftField("title", "Good light lives here.")
};
const publishStep = {
  target: "#publish",
  text: "Publish a snapshot of the copy and layout. Future draft edits stay independent.",
  apply: publishDraft
};

const tutorialSteps = [
  {
    target: '[data-mode="edit"]',
    text: "Open Design to see the page canvas, layer tree, and properties.",
    apply: () => setBuilderMode("edit")
  },
  {
    target: '[data-editor-layer="hero"]',
    text: "Select the Hero layer to configure the section as a whole.",
    apply: () => selectEditorLayer("hero")
  },
  {
    target: "#product-palette",
    text: "Switch to Warm linen. The hero and its text adopt the new palette together.",
    apply: () => updateDraftField("palette", "linen")
  },
  selectHeadlineStep,
  editHeadlineStep,
  {
    target: "#product-size",
    text: "Set the headline scale to Large without changing the copy.",
    apply: () => updateDraftField("scale", "large")
  },
  {
    target: '[data-editor-layer="image"]',
    text: "Select the image layer to change the hero composition.",
    apply: () => selectEditorLayer("image")
  },
  {
    target: "#product-layout",
    text: "Move the photo to the left. The layout changes without changing the catalogue image.",
    apply: () => updateDraftField("layout", "left")
  },
  {
    target: '[data-editor-layer="action"]',
    text: "Select the button layer. The storefront owns the quotation action.",
    apply: () => selectEditorLayer("action")
  },
  {
    target: "#product-cta",
    text: "Change the button label. The same quotation action stays connected.",
    apply: () => updateDraftField("cta", "Get studio pricing")
  },
  {
    target: "#product-button-style",
    text: "Try an outlined button. Its label and quotation action stay the same.",
    apply: () => updateDraftField("buttonStyle", "outline")
  },
  {
    target: '[data-mode="preview"]',
    text: "Open Preview to see the draft as a visitor would, with the quotation button available.",
    apply: () => setBuilderMode("preview")
  },
  publishStep,
  {
    target: "#published-link",
    text: "Open the release in a separate tab, or return to Design to try your own edit."
  },
  comparisonStep
];

const introductorySteps = [selectHeadlineStep, editHeadlineStep, publishStep, comparisonStep];
let activeTutorial = tutorialSteps;

const tutorialPlay = builder.querySelector("#tutorial-play");
const tutorialNext = builder.querySelector("#tutorial-next");
const tutorialSkip = builder.querySelector("#tutorial-skip");
const tutorialPointer = builder.querySelector("#tutorial-pointer");
const tutorialLabel = builder.querySelector("#tutorial-step");
const tutorialDescription = builder.querySelector("#tutorial-description");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let tutorialIndex = 0;
let tutorialPlaying = false;
let tutorialMoving = false;
let tutorialTimer;
let tutorialTarget;
let tutorialSkipped = false;
let followTutorialCursor = false;

function updateDraftField(property, value) {
  const field = fields.querySelector('[name="' + property + '"]');
  field.value = value;
  syncDropdown(field);
  renderBuilder();
}

function clearTutorialHighlight() {
  tutorialTarget?.classList.remove("tutorial-target");
  tutorialTarget = null;
  tutorialPointer.hidden = true;
  tutorialPointer.classList.remove("tutorial-click");
}

function updateTutorialControls() {
  const complete = tutorialIndex === activeTutorial.length;
  tutorialPlay.firstChild.data = tutorialPlaying ? "Pause tutorial " :
    complete && activeTutorial === introductorySteps ? "Play full tutorial " :
      complete ? "Replay tutorial " : tutorialIndex ? "Resume tutorial " : "Play tutorial ";
  tutorialPlay.querySelector("span").textContent = tutorialPlaying ? "Ⅱ" : "▷";
  tutorialNext.firstChild.data = complete ? "Restart steps " : "Next step ";
  tutorialNext.setAttribute("aria-disabled", String(tutorialPlaying || tutorialMoving));
  tutorialSkip.hidden = tutorialSkipped || complete;
}

function stopTutorial() {
  clearTimeout(tutorialTimer);
  tutorialPlaying = false;
  tutorialMoving = false;
  clearTutorialHighlight();
  updateTutorialControls();
}

function takeOverBuilder() {
  autoplayObserver.disconnect();
  const active = tutorialPlaying || tutorialMoving || tutorialIndex > 0;
  if (active) {
    tutorialIndex = 0;
    activeTutorial = tutorialSteps;
    tutorialLabel.textContent = "Builder walkthrough";
    tutorialDescription.textContent = "You’re editing the sample storefront. Play the tutorial to start again.";
  }
  stopTutorial();
}

function moveTutorialPointer(target) {
  const bounds = builder.getBoundingClientRect();
  const control = target.getBoundingClientRect();
  const x = control.left - bounds.left - builder.clientLeft + control.width * .64;
  const y = control.top - bounds.top - builder.clientTop + control.height * .62;
  tutorialPointer.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
}

function runTutorialStep() {
  const step = activeTutorial[tutorialIndex];
  tutorialTarget?.classList.remove("tutorial-target");
  tutorialPointer.classList.remove("tutorial-click");
  tutorialTarget = dropdownTarget(builder.querySelector(step.target));
  tutorialTarget.classList.add("tutorial-target");
  tutorialLabel.textContent = "Step " + (tutorialIndex + 1) + " of " + activeTutorial.length;
  tutorialDescription.textContent = step.text;
  tutorialMoving = true;
  updateTutorialControls();

  if (tutorialPointer.hidden) {
    tutorialPointer.hidden = false;
    moveTutorialPointer(tutorialPlay);
    // Apply the starting position before transitioning to the control.
    tutorialPointer.getBoundingClientRect();
  }
  if (followTutorialCursor) {
    tutorialTarget.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth" });
  }
  moveTutorialPointer(tutorialTarget);
  tutorialTimer = window.setTimeout(() => {
    tutorialPointer.classList.add("tutorial-click");
    step.apply?.();
    tutorialMoving = false;
    tutorialIndex++;

    if (tutorialIndex === activeTutorial.length) tutorialPlaying = false;
    updateTutorialControls();
    if (tutorialPlaying) tutorialTimer = window.setTimeout(runTutorialStep, 900);
  }, reducedMotion.matches ? 0 : 600);
}

const autoplayObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    if (tutorialPlaying) stopTutorial();
    return;
  }
  if (reducedMotion.matches || entry.intersectionRatio < .28 || tutorialPlaying || tutorialIndex === activeTutorial.length) return;
  if (!tutorialIndex) activeTutorial = introductorySteps;
  tutorialPlaying = true;
  runTutorialStep();
}, { rootMargin: "-80px 0px -20px", threshold: [0, .28] });

tutorialPlay.addEventListener("click", () => {
  autoplayObserver.disconnect();
  if (tutorialPlaying || tutorialMoving) {
    stopTutorial();
    return;
  }
  if (tutorialIndex === activeTutorial.length) {
    tutorialIndex = 0;
    activeTutorial = tutorialSteps;
  }
  tutorialSkipped = false;
  followTutorialCursor = true;
  tutorialPlaying = true;
  runTutorialStep();
});
tutorialNext.addEventListener("click", () => {
  if (tutorialPlaying || tutorialMoving) return;
  autoplayObserver.disconnect();
  if (tutorialIndex === activeTutorial.length) {
    tutorialIndex = 0;
    activeTutorial = tutorialSteps;
  }
  tutorialSkipped = false;
  followTutorialCursor = true;
  runTutorialStep();
});
tutorialSkip.addEventListener("click", () => {
  autoplayObserver.disconnect();
  tutorialSkipped = true;
  tutorialIndex = 0;
  activeTutorial = tutorialSteps;
  stopTutorial();
  setBuilderMode("edit");
  tutorialLabel.textContent = "Tutorial skipped";
  tutorialDescription.textContent = "Select a layer to make your own edits. You can play the tutorial again anytime.";
  tutorialPlay.focus({ preventScroll: true });
});
new ResizeObserver(() => {
  if (tutorialTarget) moveTutorialPointer(tutorialTarget);
}).observe(builder);

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    takeOverBuilder();
    setBuilderMode(button.dataset.mode);
  });
}
for (const button of editorLayerButtons) {
  button.addEventListener("click", () => {
    takeOverBuilder();
    selectEditorLayer(button.dataset.editorLayer);
  });
}
fields.addEventListener("focusin", (event) => {
  if (event.target.matches("[name], [data-dropdown-control]")) takeOverBuilder();
});
fields.addEventListener("input", () => {
  takeOverBuilder();
  renderBuilder();
});
builder.querySelector("#reset-draft").addEventListener("click", () => {
  takeOverBuilder();
  for (const field of propertyFields) {
    field.value = storefrontDefaults[field.name];
    syncDropdown(field);
  }
  selectEditorLayer("headline");
  renderBuilder();
  titleField.focus();
});
publishButton.addEventListener("click", () => {
  takeOverBuilder();
  publishDraft();
  builder.querySelector('[data-mode="live"]').focus();
});
compareRelease.addEventListener("click", () => {
  takeOverBuilder();
  demonstrateRelease();
});
comparisonHeadline.addEventListener("input", () => {
  takeOverBuilder();
  updateDraftField("title", comparisonHeadline.value);
});
catalogueRefresh.addEventListener("click", () => {
  takeOverBuilder();
  catalogue = catalogue === "preorder" ? "stock" : "preorder";
  for (const view of comparisonShops) renderCatalogue(view, catalogue);
  updatePublishedLink();
  builderStatus.textContent = catalogue === "preorder" ? "Catalogue update: available to preorder." : "Catalogue update: in stock.";
});
for (const view of comparisonShops) view.querySelector("[data-quote-button]").addEventListener("click", takeOverBuilder);
shop.querySelector("[data-quote-button]").addEventListener("click", () => takeOverBuilder());
renderBuilder();
autoplayObserver.observe(builder);

const dialog = document.querySelector("#case-dialog");
const caseContent = document.querySelector("#case-content");
const closeCase = document.querySelector("#close-case");

for (const button of document.querySelectorAll("[data-case]")) {
  button.addEventListener("click", () => {
    const project = cases[button.dataset.case];
    caseContent.innerHTML = '<p class="eyebrow">' + project.type + '</p><h2 id="case-title">' + project.name + '</h2><p class="case-lede">' + project.intro + '</p>' + project.body;
    enhanceDropdowns(caseContent);
    setupCaseDemo(button.dataset.case);
    dialog.showModal();
    dialog.scrollTop = 0;
    closeCase.focus();
  });
}
closeCase.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (openDropdown && dialog.contains(openDropdown.trigger)) closeDropdown();
});
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
caseContent.addEventListener("click", (event) => {
  const link = event.target.closest("[data-close-case-link]");
  if (!link) return;
  dialog.close();
});

function setupCaseDemo(project) {
  if (project === "builder") setupPublishingRoute();
  if (project === "workspace-ui") setupWorkspacePreview();
  if (project === "bam") setupBlogPreview();
  if (project === "content-crm") setupCmsPreview();
  if (project === "hospital") setupHospital();
  if (project === "payments") setupPayments();
  if (project === "vertumnus") setupMcpTrace();
  if (project === "vigil") setupChecks();
}

function setupPublishingRoute() {
  const routes = {
    editor: {
      nodes: ["Neptune", "Fides", "Pluto", "Shared renderer"],
      detail: "Neptune loads the draft through Fides, which forwards the authenticated workspace context to Pluto. The renderer previews the draft."
    },
    delivery: {
      nodes: ["Customer site", "Delivery API", "Published release", "Shared renderer"],
      detail: "The storefront uses the delivery API to resolve a published snapshot for the requested path. The shared renderer assembles the widgets with storefront data."
    }
  };
  const group = caseContent.querySelectorAll("[data-route]");
  function render(button) {
    setPressed(group, button);
    const route = routes[button.dataset.route];
    renderServiceFlow(caseContent.querySelector("#route-flow"), route.nodes);
    caseContent.querySelector("#route-detail").textContent = route.detail;
  }
  for (const button of group) button.addEventListener("click", () => render(button));
  render(group[0]);
}

function setupHospital() {
  const sampleData = [
    { hospital: "northstar", cells: ["Membership renewal", "Settled", "₹1,250"] },
    { hospital: "cedar", cells: ["Membership issue", "Settled", "₹950"] },
    { hospital: "northstar", cells: ["Outpatient billing", "Pending", "₹2,400"] },
    { hospital: "cedar", cells: ["Diagnostic billing", "Pending", "₹1,800"] }
  ];
  const selector = caseContent.querySelector("#hospital");
  const tbody = caseContent.querySelector("#hospital-rows");
  function render() {
    tbody.replaceChildren();
    for (const transaction of sampleData.filter((item) => item.hospital === selector.value)) {
      const row = tbody.insertRow();
      for (const value of transaction.cells) row.insertCell().textContent = value;
    }
    caseContent.querySelector("#hospital-scope").textContent =
      "Hospital selector → transactions API → hospital_id = " + selector.value;
  }
  selector.addEventListener("change", render);
  render();
}

function setupPayments() {
  const views = caseContent.querySelectorAll("[data-payment-view]");
  const form = caseContent.querySelector("#payment-fields");
  const status = caseContent.querySelector("#payment-status");
  const checkout = caseContent.querySelector("#run-payment");
  const paymentType = caseContent.querySelector("#payment-type");
  const amount = caseContent.querySelector("#amount");
  const response = caseContent.querySelector("#gateway-response");
  const attempts = [];

  function render(button) {
    setPressed(views, button);
    const view = button.dataset.paymentView;
    const latest = attempts.at(-1);
    form.hidden = view !== "checkout";
    if (!latest) {
      status.textContent = view === "checkout" ? "Choose a payment type and simulate the gateway response." : "No sample payments yet.";
      return;
    }

    const { approved, monthly, amount: paid } = latest;
    const paymentLabel = monthly ? paid + " monthly payment" : paid + " one-time payment";
    const outcome = approved ? "Approved" : "Declined";
    const approvedCount = attempts.filter((attempt) => attempt.approved).length;
    const plans = attempts.filter((attempt) => attempt.approved && attempt.monthly).length;
    const attemptLabel = attempts.length === 1 ? "attempt" : "attempts";
    const planLabel = plans === 1 ? "plan" : "plans";
    const messages = {
      checkout: "Gateway response · " + outcome + " · " + paymentLabel + ".",
      history: "Latest attempt · " + paymentLabel + " · " + outcome + (approved && monthly ? " · Monthly plan active." : "."),
      staff: attempts.length + " " + attemptLabel + " · " + approvedCount + " approved · " + (attempts.length - approvedCount) + " declined · " + plans + " active monthly " + planLabel + "."
    };
    status.textContent = messages[view];
  }

  for (const view of views) view.addEventListener("click", () => render(view));
  checkout.addEventListener("click", () => {
    attempts.push({ amount: amount.value, monthly: paymentType.value === "monthly", approved: response.value === "approved" });
    render(views[0]);
  });
  render(views[0]);
}

function setupMcpTrace() {
  const tool = caseContent.querySelector("#mcp-tool");
  const flow = caseContent.querySelector("#mcp-flow");
  const result = caseContent.querySelector("#mcp-result");
  const routes = {
    blog: ["Pluto · Blogs", "Sample result: workspace draft title and publication status."],
    media: ["Pluto · Media Library", "Sample result: asset names and metadata from the workspace media library."],
    analytics: ["Erato · Analytics", "Sample result: workspace metrics returned by the analytics API."]
  };
  function render() {
    const [target, sample] = routes[tool.value];
    renderServiceFlow(flow, ["MCP client", "Vertumnus", "Fides", target]);
    result.textContent = sample;
  }
  tool.addEventListener("change", render);
  render();
}

function setupChecks() {
  const selector = caseContent.querySelector("#check");
  const results = [
    "HTTP 200 · 182 ms · Lighthouse performance 92 / 100",
    "HTTP 200 · 243 ms · Lighthouse performance 86 / 100",
    "Request timed out · Lighthouse report unavailable"
  ];
  function render() {
    caseContent.querySelector("#check-result").textContent = results[Number(selector.value)];
  }
  selector.addEventListener("change", render);
  render();
}

const year = String(new Date().getFullYear());
document.querySelector("#year").dateTime = year;
document.querySelector("#year").textContent = year;

const traceStages = [
  {
    name: "Neptune · Admin UI",
    title: "Submit and monitor a job",
    detail: "The workspace UI exposes job submission, execution status, and live logs to operators.",
    state: "Ready",
    event: "Sample job ready to submit.",
    action: "Submit job"
  },
  {
    name: "Agenoria API · Submission",
    title: "Accept a job and create its execution record",
    detail: "Agenoria accepts JavaScript and TypeScript jobs and records execution state in PostgreSQL so operators can follow the job across workers.",
    state: "Accepted",
    event: "Execution record created.",
    action: "Queue job"
  },
  {
    name: "RabbitMQ · Durable delivery",
    title: "Deliver work through the queue",
    detail: "RabbitMQ holds submitted jobs for worker delivery. A job can wait in the queue until a worker is available.",
    state: "Queued",
    event: "RabbitMQ accepted the job.",
    action: "Acquire lease"
  },
  {
    name: "Valkey · Concurrency lease",
    title: "Reserve capacity before starting",
    detail: "The worker needs a Valkey lease before starting execution. Leases limit concurrent runs across workers.",
    state: "Leased",
    event: "Worker acquired a capacity lease.",
    action: "Start worker"
  },
  {
    name: "Deno worker · Execution",
    title: "Run the job and stream logs",
    detail: "A sandboxed Deno worker runs the submitted code and streams live logs. This simulation shows how resource limits and denied network access can affect a run.",
    state: "Running",
    event: "Worker started the sample import.",
    action: "Record outcome"
  },
  {
    name: "PostgreSQL · Execution and audit state",
    title: "Persist the outcome and release capacity",
    detail: "The worker reports a terminal result and releases its lease. Guarded updates prevent stale worker results from overwriting a newer attempt.",
    action: "Reset trace"
  }
];

const traceOutcomes = {
  success: { state: "Succeeded", event: "Result recorded. Capacity released." },
  timeout: { state: "Timed out", event: "Time limit reached. Failure recorded and capacity released." },
  memory: { state: "Memory limit", event: "Memory limit reached. Failure recorded and capacity released." },
  network: { state: "Network access denied", event: "The sandbox blocked an outbound connection. Failure recorded and capacity released." },
  cpu: { state: "CPU limit exceeded", event: "The job used up its CPU-time budget. Failure recorded and capacity released." },
  storage: { state: "Storage limit reached", event: "A write exceeded the job’s storage quota. Failure recorded and capacity released." }
};

const retryStages = [
  { node: 0, state: "Ready", title: "Follow one job through two attempts", detail: "This simulation isolates the stale-write guard. The retry is explicitly queued again so a second worker can claim the same execution.", event: "ETL-042 ready to submit." },
  { node: 2, state: "Queued", title: "RabbitMQ delivers the queued job", detail: "The durable work queue hands the message to one available worker from the pool.", event: "RabbitMQ delivered ETL-042." },
  { node: 4, state: "Attempt 1", title: "Worker A claims the first attempt", detail: "Worker A reserves capacity through Valkey and claims the execution. PostgreSQL records attempt 1.", event: "Worker A claimed attempt 1." },
  { node: 3, state: "Lease lost", title: "Worker A stops renewing its lease", detail: "A lost lease can abort work. This example follows a late result to show the additional database protection.", event: "Worker A lost its Valkey lease." },
  { node: 2, state: "Retry queued", title: "The queued retry reaches Worker B", detail: "With the sample execution queued again, RabbitMQ can deliver work to another consumer. A delivery by itself does not reset a database claim.", event: "Simulated retry delivered to Worker B." },
  { node: 4, state: "Attempt 2", title: "Worker B claims a new attempt", detail: "Worker B takes a capacity lease. The database increments the attempt counter, so A’s attempt token is now stale.", event: "Worker B claimed attempt 2." },
  { node: 5, state: "Result recorded", title: "Worker B records the successful result", detail: "The execution is running and attempt 2 matches, so PostgreSQL accepts the write.", event: "Attempt 2 succeeded. PostgreSQL updated one row." },
  { node: 5, state: "Stale write blocked", title: "The late result cannot replace B’s result", detail: "A terminal write requires a running execution and the expected attempt count. A reports attempt 1 against the completed attempt 2. The update matches zero rows.", event: "Attempt 1 rejected. Worker B’s result stays recorded." }
];

const architecture = document.querySelector("#agenoria");
const stageButtons = architecture.querySelectorAll("[data-stage]");
const scenario = architecture.querySelector("#trace-scenario");
const advanceRun = architecture.querySelector("#advance-run");
const traceState = architecture.querySelector("#trace-state");
const traceStateLabel = architecture.querySelector("#trace-state-label");
const traceMessage = architecture.querySelector("#trace-message");
const traceComponent = architecture.querySelector("#trace-component");
const traceTitle = architecture.querySelector("#trace-title");
const traceDetail = architecture.querySelector("#trace-detail");
const replayRetry = architecture.querySelector("#replay-retry");
const retryLog = architecture.querySelector("#retry-log");
const retryEvents = architecture.querySelector("#retry-events");
let tracePosition = 0;
let retryTimer;

function inspectStage(index, stage = traceStages[index]) {
  setPressed(stageButtons, stageButtons[index]);
  traceComponent.textContent = traceStages[index].name;
  traceTitle.textContent = stage.title;
  traceDetail.textContent = stage.detail;
}

function renderTrace() {
  const retry = scenario.value === "retry";
  const stages = retry ? retryStages : traceStages;
  const stage = stages[tracePosition];
  const currentNode = retry ? stage.node : tracePosition;
  const finished = tracePosition === stages.length - 1;
  const { state, event } = finished && !retry ? traceOutcomes[scenario.value] : stage;
  for (const [index, button] of stageButtons.entries()) {
    button.toggleAttribute("data-complete", retry ? stages.slice(0, tracePosition).some((step) => step.node === index) : index < tracePosition);
    if (index === currentNode) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
  }
  traceState.dataset.outcome = finished ? retry ? "success" : scenario.value : "";
  traceStateLabel.textContent = state;
  traceMessage.textContent = event;
  advanceRun.firstChild.data = (retry ? finished ? "Reset trace" : "Next event" : stage.action) + " ";
  const resume = retry && tracePosition > 0 && !finished;
  replayRetry.textContent = retryTimer ? "Pause replay" : resume ? "Resume replay" : "Replay worker retry";
  retryLog.hidden = !retry;
  if (retry) {
    retryEvents.replaceChildren(...stages.slice(0, tracePosition + 1).map((step) => {
      const item = document.createElement("li");
      item.textContent = step.event;
      if (step === stage) item.setAttribute("aria-current", "step");
      return item;
    }));
  }
  inspectStage(currentNode, stage);
}

function stopRetryReplay() {
  clearInterval(retryTimer);
  retryTimer = undefined;
}

for (const button of stageButtons) {
  button.addEventListener("click", () => {
    if (retryTimer) {
      stopRetryReplay();
      renderTrace();
    }
    const index = Number(button.dataset.stage);
    const recent = scenario.value === "retry" && retryStages.slice(0, tracePosition + 1).findLast((stage) => stage.node === index);
    inspectStage(index, recent || traceStages[index]);
  });
}
advanceRun.addEventListener("click", () => {
  stopRetryReplay();
  const length = scenario.value === "retry" ? retryStages.length : traceStages.length;
  tracePosition = (tracePosition + 1) % length;
  renderTrace();
});
scenario.addEventListener("change", () => {
  stopRetryReplay();
  tracePosition = 0;
  renderTrace();
});
replayRetry.addEventListener("click", () => {
  if (retryTimer) {
    stopRetryReplay();
  } else {
    if (scenario.value !== "retry" || tracePosition === retryStages.length - 1) tracePosition = 0;
    scenario.value = "retry";
    syncDropdown(scenario);
    retryTimer = window.setInterval(() => {
      tracePosition++;
      if (tracePosition === retryStages.length - 1) stopRetryReplay();
      renderTrace();
    }, 820);
  }
  renderTrace();
});

function renderServiceFlow(flow, services) {
  const nodes = services.map((service) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = service;
    item.append(label);
    return item;
  });
  flow.replaceChildren(...nodes);
}

const platformRoutes = {
  core: {
    services: ["neptune", "fides", "orcus", "pluto"],
    detail: "Neptune sends workspace requests through Fides. Orcus supplies identity and Pluto handles product rules and workspace data."
  },
  publishing: {
    services: ["neptune", "pluto", "renderer", "vertumnus"],
    detail: "Editors work in Neptune and publish through Pluto. The shared renderer turns the release into a page, while Vertumnus exposes supported editorial actions to assistants."
  },
  mcp: {
    services: ["vertumnus", "fides", "pluto", "erato"],
    detail: "Vertumnus exposes MCP tools to assistants. Calls go through Fides to the workspace content or analytics backend."
  },
  workflow: {
    services: ["pluto", "aurora", "agenoria", "veritas"],
    detail: "Pluto manages authored workflows, Aurora runs validated workflow graphs, and Agenoria independently executes submitted code jobs."
  },
  analytics: {
    services: ["xolotl", "iris", "minerva", "erato", "quetzalcoatl"],
    detail: "Xolotl and Iris cover scheduling and source integrations. Minerva manages datasets, and Erato serves the dashboards and agent."
  },
  testing: {
    services: ["tellus", "decima", "morta", "veritas"],
    detail: "Tellus manages local resources. Morta can run Decima scenarios in a temporary environment, and Veritas defines the database schema."
  }
};

const platformButtons = document.querySelectorAll("[data-platform-route]");
const serviceGrid = document.querySelector("#platform-services");
const serviceName = document.querySelector("#service-name");
const serviceDescription = document.querySelector("#service-description");
const platformDetail = document.querySelector("#platform-detail");

function inspectService(button) {
  const [name, role, description] = platformServices[button.dataset.service];
  setPressed(serviceGrid.querySelectorAll("[data-service]"), button);
  serviceName.textContent = name + " · " + role;
  serviceDescription.textContent = description;
}

for (const button of platformButtons) {
  button.addEventListener("click", () => {
    const route = platformRoutes[button.dataset.platformRoute];
    setPressed(platformButtons, button);
    const services = route.services.map((service) => {
      const [name, role] = platformServices[service];
      const control = document.createElement("button");
      const label = document.createElement("strong");
      const description = document.createElement("span");
      control.type = "button";
      control.dataset.service = service;
      control.setAttribute("aria-controls", "service-detail");
      label.textContent = name;
      description.textContent = role;
      control.append(label, description);
      return control;
    });
    serviceGrid.replaceChildren(...services);
    inspectService(services[0]);
    platformDetail.textContent = route.detail;
  });
}
serviceGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-service]");
  if (button) inspectService(button);
});

function setupWorkspacePreview() {
  const profiles = {
    catalogue: ["Media library", "Products", "Quotations"],
    editorial: ["Media library", "Blog posts", "Content models"]
  };
  const select = caseContent.querySelector("#workspace-profile");
  const views = caseContent.querySelector("#workspace-views");
  function render() {
    const enabled = profiles[select.value];
    renderServiceFlow(views, enabled);
    caseContent.querySelector("#workspace-result").textContent = enabled.length + " views enabled for this sample workspace.";
  }
  select.addEventListener("change", render);
  render();
}

function setupBlogPreview() {
  const publish = caseContent.querySelector("#blog-publish");
  const status = caseContent.querySelector("#blog-status");
  let isPublished = false;
  publish.addEventListener("click", () => {
    isPublished = !isPublished;
    status.textContent = isPublished
      ? "Published at /guides/work-lighting in this demo."
      : "“Workshop lighting guide” is saved as a draft.";
    publish.textContent = isPublished ? "Reset sample draft" : "Publish sample draft";
  });
}

function setupCmsPreview() {
  const routes = {
    current: "200 OK · Title: Workshop lighting guide · Canonical: /guides/work-lighting",
    old: "301 Moved Permanently → /guides/work-lighting",
    missing: "404 Not Found · No page or redirect matches this path."
  };
  const select = caseContent.querySelector("#cms-path");
  const output = caseContent.querySelector("#cms-result");
  function render() { output.textContent = routes[select.value]; }
  select.addEventListener("change", render);
  render();
}

// Links to a role open its details.
function openLinkedRole() {
  const entry = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)))?.querySelector(":scope > .experience-entry");
  if (entry) entry.open = true;
}
window.addEventListener("hashchange", openLinkedRole);
openLinkedRole();
