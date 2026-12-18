"use strict";

(() => {
  const dock = document.querySelector("#visitor-dock");
  const within = (selector) => dock.querySelector(selector);
  const tourPanel = within("#tour-panel");
  const chatPanel = within("#chat-panel");
  const guideLaunch = within("#guide-launch");
  const tourTitle = within("#tour-title");
  const tourDescription = within("#tour-description");
  const tourProgress = within("#tour-progress");
  const tourAction = within("#tour-action");
  const tourNext = within("#tour-next");
  const tourBack = within("#tour-back");
  const header = document.querySelector(".site-header");
  const spotlight = document.querySelector("#tour-spotlight");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const guideSessionKey = "yashik-portfolio-tour-invited";
  const gutter = 12;
  const gap = 16;
  const spotlightPadding = 7;
  const stops = [
    { title: "Yashik Garg", target: "#hero-name", region: "#top", anchor: "#top .hero-copy", text: "Yashik works across the stack. Follow the tour to see what he’s built, from user interfaces to backend services." },
    { title: "Architecture breakdown", target: "#platform-title", region: "#workspace-platform", text: "Explore how the workspaces connect their editor, backend services, and shared renderer." },
    {
      title: "Agenoria", target: "#replay-retry", region: "#agenoria", anchor: ".architecture-lab",
      text: "Replay a worker retry and see how PostgreSQL protects the second attempt’s result.",
      action: { label: "Replay worker retry", result: ".architecture-lab", highlight: "#retry-log-title", text: "Follow the diagram and event log to see what happens when Worker A’s late result arrives." }
    },
    {
      title: "Visual Site Builder", target: "#demo-release", region: "#vsb", anchor: "#builder",
      text: "Compare an edited draft with its published snapshot, then change the sample catalogue availability.",
      action: { label: "Compare a release", result: "#release-comparison, .builder-footer", highlight: "#catalogue-refresh", text: "Edit the draft headline and try changing catalogue availability. The published copy stays fixed." }
    },
    { title: "Client work", target: "#client-work h3", region: "#client-work, #client-work ~ :is(.project-card, .project-note)", placement: "above", text: "Explore the client implementations for checkout, commerce, and publishing." },
    { title: "Personal projects", target: "#personal-title", region: "#personal-work", text: "See projects in ticketing, kidney-disease monitoring, and hybrid-network handover." },
    { title: "Experience", target: "#experience-title", region: "#experience", text: "Follow the timeline from internships and LiFi research to building production software." },
    { title: "Contact", target: "#contact-title", region: "#contact", text: "Find my contact details, résumé, and profiles. Ask the portfolio assistant if you’re looking for something specific." }
  ];
  let stopIndex = -1;
  let highlighted;
  let focusRegions = [];
  let guideAnchors = [];
  let placementFrame;
  let guideChoice;
  const guideResizeObserver = new ResizeObserver(schedulePlacement);
  try {
    guideChoice = sessionStorage.getItem(guideSessionKey);
  } catch {
    // The current page can still remember the visitor's choice.
  }

  function panels(guideState, chatOpen = false) {
    const tourOpen = guideState !== "closed";
    const modal = guideState === "invitation";
    if (tourPanel.open && (!tourOpen || tourPanel.matches(":modal") !== modal)) tourPanel.close();
    tourPanel.dataset.state = guideState;
    tourPanel.hidden = !tourOpen;
    guideLaunch.hidden = tourOpen;
    guideLaunch.setAttribute("aria-expanded", String(tourOpen || chatOpen));
    guideLaunch.setAttribute("aria-label", chatOpen ? "Close chat" : "Open portfolio guide");
    chatPanel.hidden = !chatOpen;
    if (tourOpen && !tourPanel.open) {
      if (modal) tourPanel.showModal();
      else tourPanel.show();
    }
  }

  function rememberChoice(choice) {
    guideChoice = choice;
    try {
      sessionStorage.setItem(guideSessionKey, choice);
    } catch {
      // The current page can still remember the visitor's choice.
    }
  }

  function clearHighlight() {
    highlighted?.removeAttribute("data-tour-highlight");
    highlighted = undefined;
    focusRegions = [];
    guideAnchors = [];
    spotlight.hidden = true;
    guideResizeObserver.disconnect();
  }

  function showInvitation() {
    rememberChoice("invited");
    panels("invitation");
  }

  function moveGuide(left, top) {
    tourPanel.style.setProperty("--guide-x", Math.round(left) + "px");
    tourPanel.style.setProperty("--guide-y", Math.round(top) + "px");
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function viewportBounds() {
    return { left: gutter, right: document.documentElement.clientWidth - gutter, top: header.getBoundingClientRect().bottom + gutter, bottom: window.innerHeight - gutter };
  }

  function regionBounds(elements) {
    const bounds = elements.filter((element) => element.getClientRects().length).map((element) => element.getBoundingClientRect());
    if (!bounds.length) return null;
    return {
      left: Math.min(...bounds.map((rect) => rect.left)) - spotlightPadding,
      right: Math.max(...bounds.map((rect) => rect.right)) + spotlightPadding,
      top: Math.min(...bounds.map((rect) => rect.top)) - spotlightPadding,
      bottom: Math.max(...bounds.map((rect) => rect.bottom)) + spotlightPadding
    };
  }

  function cueBounds() {
    if (highlighted.matches("h2, h3, h4")) {
      const heading = document.createRange();
      heading.selectNodeContents(highlighted);
      return heading.getBoundingClientRect();
    }
    return highlighted.getBoundingClientRect();
  }

  function paintSpotlight(focus, viewport) {
    const left = Math.max(focus.left, 0);
    const right = Math.min(focus.right, document.documentElement.clientWidth);
    const top = Math.max(focus.top, viewport.top - gutter);
    const bottom = Math.min(focus.bottom, window.innerHeight);
    spotlight.hidden = right <= left || bottom <= top;
    if (!spotlight.hidden) {
      Object.assign(spotlight.style, { left: left + "px", top: top + "px", width: right - left + "px", height: bottom - top + "px" });
    }
  }

  function placeGuide() {
    placementFrame = undefined;
    if (!focusRegions.length || tourPanel.dataset.state !== "tour") return;
    const focus = regionBounds(focusRegions);
    const viewport = viewportBounds();
    const width = tourPanel.offsetWidth;
    const height = tourPanel.offsetHeight;
    const maxX = viewport.right - width;
    const maxY = Math.max(gutter, viewport.bottom - height);
    const minY = Math.min(viewport.top, maxY);
    if (!focus || focus.bottom <= viewport.top || focus.top >= viewport.bottom) {
      spotlight.hidden = true;
      moveGuide(maxX, maxY);
      return;
    }

    paintSpotlight(focus, viewport);
    const cue = cueBounds();
    const left = window.innerWidth < 640 ? maxX : clamp(cue.right + gap, viewport.left, maxX);
    const above = focus.top - height - gap;
    if (stops[stopIndex].placement === "above") {
      moveGuide(left, clamp(above, minY, maxY));
      return;
    }

    // Prefer space outside the whole section, then keep the current controls clear.
    for (const region of [focus, regionBounds(guideAnchors)]) {
      if (!region) continue;
      const rightSide = region.right + gap;
      const leftSide = region.left - width - gap;
      if (rightSide <= maxX || leftSide >= viewport.left) {
        moveGuide(rightSide <= maxX ? rightSide : leftSide, clamp(cue.top, minY, maxY));
        return;
      }

      const aboveRegion = region.top - height - gap;
      const belowRegion = region.bottom + gap;
      if (aboveRegion >= minY || belowRegion <= maxY) {
        const top = aboveRegion >= minY ? aboveRegion : belowRegion;
        moveGuide(left, clamp(top, minY, maxY));
        return;
      }
    }

    const guideAbove = cue.top - minY >= viewport.bottom - cue.bottom;
    moveGuide(left, guideAbove ? minY : maxY);
  }

  function schedulePlacement() {
    if (focusRegions.length && placementFrame === undefined) placementFrame = requestAnimationFrame(placeGuide);
  }

  function focusTourRegion(anchorSelector) {
    const stop = stops[stopIndex];
    focusRegions = [...document.querySelectorAll(stop.region)];
    guideAnchors = anchorSelector ? [...document.querySelectorAll(anchorSelector)] : focusRegions;
    guideResizeObserver.observe(tourPanel);
    for (const element of new Set([...focusRegions, ...guideAnchors])) guideResizeObserver.observe(element);
    const anchor = regionBounds(guideAnchors);
    if (!anchor) return;
    const viewport = viewportBounds();
    const sideRoom = Math.max(anchor.left - viewport.left, viewport.right - anchor.right);
    const above = stop.placement === "above";
    const desiredTop = !above && sideRoom >= tourPanel.offsetWidth + gap
      ? viewport.top + gap : viewport.top + tourPanel.offsetHeight + gap + (above ? spotlightPadding : 0);
    const keepCueVisible = cueBounds().bottom - viewport.bottom + gap;
    window.scrollTo({
      top: window.scrollY + Math.max(anchor.top - desiredTop, keepCueVisible),
      behavior: reducedMotion.matches ? "instant" : "smooth"
    });
    if (!reducedMotion.matches) tourPanel.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180 });
    schedulePlacement();
  }

  function showStop(index) {
    const stop = stops[index];
    clearHighlight();
    stopIndex = index;
    highlighted = document.querySelector(stop.target);
    if (highlighted.closest("[data-category][hidden]")) document.querySelector('[data-filter="all"]').click();
    if (stop.target === "#demo-release") takeOverBuilder();
    highlighted.setAttribute("data-tour-highlight", "");
    tourProgress.hidden = false;
    tourProgress.textContent = "Stop " + (index + 1) + " of " + stops.length;
    tourTitle.textContent = stop.title;
    tourDescription.textContent = stop.text;
    tourAction.hidden = !stop.action;
    tourAction.textContent = stop.action?.label || "";
    within("#tour-invite-actions").hidden = true;
    within("#tour-followup").hidden = true;
    within("#tour-navigation").hidden = false;
    tourBack.disabled = index === 0;
    tourNext.textContent = index === stops.length - 1 ? "Finish" : "Next";
    panels("tour");
    tourTitle.focus({ preventScroll: true });
    focusTourRegion(stop.anchor);
  }

  function closeTour() {
    if (tourPanel.dataset.state !== "followup") rememberChoice("chat");
    clearHighlight();
    stopIndex = -1;
    panels("closed");
    guideLaunch.focus({ preventScroll: true });
  }

  function showFollowup(completed) {
    rememberChoice(completed ? "finished" : "chat");
    clearHighlight();
    stopIndex = -1;
    tourTitle.textContent = completed ? "That’s the tour!" : "Want to ask a question?";
    tourDescription.textContent = completed ? "Ask me something about Yashik or take another look around." : "Ask me about Yashik’s projects, skills, or experience.";
    tourProgress.hidden = true;
    tourAction.hidden = true;
    within("#tour-invite-actions").hidden = true;
    within("#tour-navigation").hidden = true;
    within("#tour-followup").hidden = false;
    within("#tour-restart").hidden = !completed;
    panels("followup");
    tourTitle.focus({ preventScroll: true });
  }

  guideLaunch.addEventListener("click", () => {
    if (!chatPanel.hidden) closeChat();
    else if (guideChoice === "finished") showFollowup(true);
    else if (guideChoice === "chat") openChat();
    else showInvitation();
  });
  within("#tour-close").addEventListener("click", closeTour);
  within("#tour-later").addEventListener("click", () => showFollowup(false));
  within("#tour-exit").addEventListener("click", () => showFollowup(false));
  within("#tour-start").addEventListener("click", () => showStop(0));
  within("#tour-restart").addEventListener("click", () => showStop(0));
  within("#tour-ask").addEventListener("click", openChat);
  tourPanel.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeTour();
  });
  tourBack.addEventListener("click", () => showStop(stopIndex - 1));
  tourNext.addEventListener("click", () => {
    if (stopIndex === stops.length - 1) showFollowup(true);
    else showStop(stopIndex + 1);
  });
  tourAction.addEventListener("click", () => {
    const stop = stops[stopIndex];
    const action = stop.action;
    if (!action || tourAction.hidden) return;
    if (stop.target !== "#replay-retry" || highlighted.textContent !== "Pause replay") highlighted.click();
    clearHighlight();
    highlighted = document.querySelector(action.highlight);
    highlighted.setAttribute("data-tour-highlight", "");
    tourDescription.textContent = action.text;
    tourAction.hidden = true;
    tourTitle.focus({ preventScroll: true });
    focusTourRegion(action.result);
  });
  window.addEventListener("scroll", schedulePlacement, { passive: true });
  window.addEventListener("resize", schedulePlacement);

  const chatLog = within("#chat-log");
  const chatForm = within("#chat-form");
  const chatInput = within("#chat-question");
  const chatStatus = within("#chat-status");
  const suggestionButtons = [...within("#chat-suggestions").querySelectorAll("button")];
  const send = chatForm.querySelector("button");
  const questions = [];
  const portfolioSources = [
    { label: "Work", href: "#work" },
    { label: "Experience", href: "#experience" },
    { label: "Résumé", href: "assets/Yashik_Garg_Resume.pdf" }
  ];
  const formatList = new Intl.ListFormat("en");

  function readText(element) {
    return element.textContent.replace(/\s+/g, " ").trim();
  }

  function questionKey(value) {
    return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function internshipAnswer(id, label) {
    const entry = document.getElementById(id);
    const role = readText(entry.querySelector("h3"));
    const organization = readText(entry.querySelector(".timeline-organization")).split(" · ")[0];
    const highlights = [...entry.querySelectorAll(".experience-points li")].map((item) => "• " + readText(item));
    return {
      text: `Yashik worked as a ${role} at ${organization}.\n\n${highlights.join("\n")}`,
      sources: [{ label, href: "#" + id }]
    };
  }

  const quickAnswers = {
    skills() {
      const groups = [...document.querySelectorAll("#core-technologies .stack-bank")].map((group) => {
        const skills = [...group.querySelectorAll("li")].map(readText);
        return `${readText(group.querySelector("h3"))} · ${formatList.format(skills)}`;
      });
      return {
        text: groups.join("\n\n"),
        sources: [{ label: "Tools I build with", href: "#core-technologies" }, portfolioSources[2]]
      };
    },
    "growthjockey-intern": () => internshipAnswer("growthjockey-intern", "GrowthJockey internship"),
    "iiit-delhi": () => internshipAnswer("iiit-delhi", "IIIT Delhi experience")
  };

  function closeChat() {
    panels("closed");
    guideLaunch.focus({ preventScroll: true });
  }

  function openChat() {
    clearHighlight();
    stopIndex = -1;
    panels("closed", true);
    within("#chat-title").focus({ preventScroll: true });
  }

  within("#chat-close").addEventListener("click", closeChat);

  function addMessage(speaker, text, sources = []) {
    const message = document.createElement("div");
    message.className = "chat-message";
    message.dataset.speaker = speaker;
    const name = document.createElement("strong");
    name.textContent = speaker;
    const body = document.createElement("p");
    body.textContent = text;
    message.append(name, body);
    const links = document.createElement("div");
    links.className = "chat-message-links";
    for (const { label, href } of sources) {
      if (!/^#[a-z][\w-]*$|^assets\/Yashik_Garg_Resume\.pdf$/.test(href)) continue;
      const link = document.createElement("a");
      link.href = href;
      link.textContent = label;
      const target = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
      if (target) {
        link.addEventListener("click", () => {
          if (target.closest("[data-category][hidden]")) document.querySelector('[data-filter="all"]').click();
          closeChat();
        });
      }
      links.append(link);
    }
    if (links.childElementCount) message.append(links);
    chatLog.append(message);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  async function ask(value, topic) {
    const question = value.trim();
    if (send.disabled || !question) return;
    addMessage("You", question);
    chatInput.value = "";
    const previousQuestions = questions.slice(-3);
    questions.push(question);
    if (questions.length > 4) questions.shift();
    const suggestion = suggestionButtons.find((button) => questionKey(button.textContent) === questionKey(question));
    const answerKey = topic ?? suggestion?.dataset.chatTopic;
    if (Object.hasOwn(quickAnswers, answerKey)) {
      const { text, sources } = quickAnswers[answerKey]();
      addMessage("Portfolio quick answer", text, sources);
      return;
    }

    const unavailable = "The AI assistant is unavailable right now. Try a suggested question or open the portfolio sources below.";
    if (location.protocol === "file:") {
      addMessage("Portfolio assistant", unavailable, portfolioSources);
      return;
    }
    send.disabled = true;
    chatStatus.textContent = "Looking through the portfolio…";
    try {
      const response = await fetch("/api/portfolio-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, previousQuestions }),
        signal: AbortSignal.timeout(20000)
      });
      if (!response.ok) throw new Error(response.status === 429 ? "rate" : "unavailable");
      const { answer, sources } = await response.json();
      addMessage("Portfolio assistant", answer, sources);
    } catch (error) {
      const text = error.message === "rate" ? "The assistant is busy. Try again in a minute." : unavailable;
      addMessage("Portfolio assistant", text, portfolioSources);
    } finally {
      send.disabled = false;
      chatStatus.textContent = "";
    }
  }

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void ask(chatInput.value);
  });
  for (const button of suggestionButtons) button.addEventListener("click", () => void ask(button.textContent, button.dataset.chatTopic));

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal")) return;
    if (!tourPanel.hidden) closeTour();
    else if (!chatPanel.hidden) closeChat();
  });

  function showDock() {
    dock.hidden = false;
    if (!location.hash && !guideChoice) showInvitation();
  }

  if (document.documentElement.hasAttribute("data-startup")) {
    document.addEventListener("portfolio:ready", showDock, { once: true });
  } else {
    showDock();
  }
})();
