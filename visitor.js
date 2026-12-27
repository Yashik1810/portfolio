"use strict";

(() => {
  const dock = document.querySelector("#visitor-dock");
  const within = (selector) => dock.querySelector(selector);
  const chatPanel = within("#chat-panel");
  // The button sits in the header, where it cannot cover the scene or the text.
  const launch = document.querySelector("#chat-open");

  function showChat(open) {
    chatPanel.hidden = !open;
    launch.setAttribute("aria-expanded", String(open));
  }

  launch.addEventListener("click", () => chatPanel.hidden ? openChat() : closeChat());

  const chatLog = within("#chat-log");
  const chatForm = within("#chat-form");
  const chatInput = within("#chat-question");
  const chatStatus = within("#chat-status");
  const suggestions = within("#chat-suggestions");
  const suggestionButtons = [...suggestions.querySelectorAll("button")];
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
    showChat(false);
    launch.focus({ preventScroll: true });
  }

  function openChat() {
    showChat(true);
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
        link.addEventListener("click", () => closeChat());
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
    // The suggestions are only there to start the conversation.
    const chosen = suggestions.contains(document.activeElement);
    suggestions.hidden = true;
    // Keep the keyboard in the chat, without opening the keys on a touch screen.
    if (chosen) (matchMedia("(pointer: coarse)").matches ? within("#chat-title") : chatInput).focus({ preventScroll: true });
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

    const unavailable = "The AI assistant is unavailable right now. You can find the answer in the portfolio sources below.";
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
    if (!chatPanel.hidden) closeChat();
  });

  dock.hidden = false;
  launch.hidden = false;
})();
