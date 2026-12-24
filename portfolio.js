"use strict";

enhanceDropdowns(document);

(() => {
  const mobile = window.matchMedia("(max-width: 620px)");
  const navigation = document.querySelector(".main-nav");
  const resume = document.querySelector(".resume-button");
  const toggle = document.querySelector("#mobile-menu-toggle");
  const actions = document.querySelector(".site-header .header-actions");
  const drawer = document.querySelector("#mobile-menu");

  function placeNavigation() {
    if (mobile.matches) {
      drawer.append(navigation, resume);
    } else {
      if (drawer.open) drawer.close();
      actions.before(navigation);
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

const stackControls = document.querySelector(".art-controls");
const stackTabs = [...stackControls.querySelectorAll('[role="tab"]')];

function selectStackLayer(selected) {
  for (const tab of stackTabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}

for (const tab of stackTabs) tab.addEventListener("click", () => selectStackLayer(tab));

stackControls.addEventListener("keydown", (event) => {
  const index = stackTabs.indexOf(event.target);
  const last = stackTabs.length - 1;
  let next;
  if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
  else if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = last;
  else return;

  event.preventDefault();
  selectStackLayer(stackTabs[next]);
  stackTabs[next].focus();
});

const filterButtons = document.querySelectorAll("[data-filter]");
const cards = document.querySelectorAll("[data-category]");

function filterWork(filter) {
  const selected = document.querySelector('[data-filter="' + filter + '"]');
  setPressed(filterButtons, selected);
  for (const card of cards) {
    card.hidden = filter !== "all" && !card.dataset.category.split(" ").includes(filter);
  }
  document.querySelector("#filter-status").textContent = selected.textContent + " view selected.";
}

for (const button of filterButtons) {
  button.addEventListener("click", () => filterWork(button.dataset.filter));
}

for (const link of document.querySelectorAll(".art-caption a")) {
  link.addEventListener("click", () => {
    const project = document.querySelector(link.hash);
    if (project.hidden) filterWork(project.dataset.category.split(" ")[0]);
  });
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
if (document.documentElement.hasAttribute("data-startup")) {
  document.addEventListener("portfolio:ready", () => autoplayObserver.observe(builder), { once: true });
} else {
  autoplayObserver.observe(builder);
}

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
      <p class="case-footer"><a class="text-link" href="#agenoria" data-close-case-link data-trace-link>Try the execution trace →</a></p>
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
      <p class="case-footer"><a class="text-link" href="https://github.com/Yashik1810/support-playbook-assistant" target="_blank" rel="noopener">Source and evals <span aria-hidden="true">↗</span></a></p>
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
    name: "LiFi/Wi-Fi Network Handover System",
    type: "Personal project · Machine learning and networking",
    intro: "A hybrid network selection system that predicts link quality and uses reinforcement learning to decide when to switch between LiFi and Wi-Fi.",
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
  if (link.hasAttribute("data-trace-link") && document.querySelector("#agenoria").hidden) filterWork("platform");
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

const experienceTimeline = document.querySelector(".timeline-list");
const experienceIndex = document.querySelector(".timeline-index-list");
const experienceEntries = [...experienceTimeline.children];
const experienceLinks = [...experienceIndex.querySelectorAll("a")];
const siteHeader = document.querySelector(".site-header");
let currentExperience = -1;
let experienceFrame = 0;

function updateExperienceTimeline() {
  experienceFrame = 0;
  const readingLine = Math.max(siteHeader.getBoundingClientRect().bottom + 18, Math.min(240, innerHeight * .35));
  const milestoneTops = experienceEntries.map((entry) => entry.getBoundingClientRect().top);
  const next = milestoneTops.findIndex((top) => top > readingLine);
  const current = next < 0 ? milestoneTops.length - 1 : Math.max(0, next - 1);
  const following = Math.min(current + 1, milestoneTops.length - 1);
  const segment = milestoneTops[following] - milestoneTops[current];
  const fraction = segment ? Math.max(0, Math.min(1, (readingLine - milestoneTops[current]) / segment)) : 0;
  const distance = milestoneTops.at(-1) - milestoneTops[0];
  experienceTimeline.style.setProperty("--rail-distance", distance + "px");
  experienceTimeline.style.setProperty("--rail-position", (milestoneTops[current] - milestoneTops[0] + fraction * segment) + "px");

  if (experienceIndex.offsetWidth) {
    const first = experienceLinks[0].getBoundingClientRect().top;
    const last = experienceLinks.at(-1).getBoundingClientRect().top;
    const start = experienceLinks[current].getBoundingClientRect().top;
    const end = experienceLinks[following].getBoundingClientRect().top;
    experienceIndex.style.setProperty("--rail-distance", (last - first) + "px");
    experienceIndex.style.setProperty("--rail-position", (start - first + fraction * (end - start)) + "px");
  }

  if (current !== currentExperience) {
    experienceEntries[currentExperience]?.removeAttribute("data-current");
    experienceLinks[currentExperience]?.removeAttribute("aria-current");
    experienceEntries[current].setAttribute("data-current", "");
    experienceLinks[current].setAttribute("aria-current", "location");
    currentExperience = current;
  }
}

function scheduleExperienceTimeline() {
  if (!experienceFrame) experienceFrame = requestAnimationFrame(updateExperienceTimeline);
}

window.addEventListener("scroll", scheduleExperienceTimeline, { passive: true });
window.addEventListener("resize", scheduleExperienceTimeline);
new ResizeObserver(scheduleExperienceTimeline).observe(experienceTimeline);
scheduleExperienceTimeline();
