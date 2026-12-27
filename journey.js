"use strict";

(() => {
  const journey = document.querySelector("#journey");
  const stage = journey.querySelector("#journey-stage");
  const canvas = journey.querySelector("#journey-canvas");
  const header = document.querySelector(".site-header");
  const root = document.documentElement;
  const readout = journey.querySelector("#job-readout");
  const readoutText = journey.querySelector("#job-state");
  const notice = journey.querySelector("#job-notice");
  const benches = [...journey.querySelectorAll(".bench")];
  const controls = [...journey.querySelectorAll(".scene-control")];
  const rail = journey.querySelector(".journey-rail");
  const tags = journey.querySelector("#scene-tags");
  const shades = [...journey.querySelectorAll("[data-shade]")];
  const navLinks = [...journey.querySelectorAll(".journey-nav a")];
  const menuLinks = [...document.querySelectorAll(".main-nav a")];
  // Which part of the menu each stop belongs to. Leadership and music are not in the menu.
  const chapters = { about: "#about", career: "#experience", skills: "#core-technologies", contact: "#contact" };
  for (const name of ["ui", "network", "api", "queue", "worker", "clients", "workshop"]) chapters[name] = "#work";
  const stops = [...journey.querySelectorAll(".stop")].map((section) => ({
    section,
    name: section.dataset.stop,
    track: section.querySelector(".stop-track") ?? section,
    copy: section.querySelector(".stop-copy"),
    beats: Number(section.querySelector(".stop-track")?.dataset.beats ?? 1),
    bench: section.querySelector(".bench")
  }));
  // Hides the text while the camera crosses the hall. It always comes back, even if the scene stops halfway.
  let fading;
  function fade(on) {
    clearTimeout(fading);
    root.toggleAttribute("data-flight", on);
    if (on) fading = setTimeout(() => root.removeAttribute("data-flight"), 2200);
  }
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 860px)");
  const toggles = { network: ["Switch the carrier", "Switch it back"] };
  // Where each stop begins on the scene's scale. A stop with two beats takes up two places.
  const at = {};
  let places = 0;
  for (const { name, beats } of stops) {
    at[name] = places;
    places += beats;
  }
  // The job's stop starts at the worker and ends at the database.
  const vault = at.worker + 1;
  // What the simulated network and job are doing. Each entry holds until progress passes its number, and an empty one hides the readout.
  const states = [
    [at.network - 0.2, ""], [at.network + 0.3, "Connected by LiFi"], [at.network + 0.7, "Handing over"], [at.network + 1.2, "Connected by WiFi"],
    [at.api - 0.2, ""], [at.api + 0.12, "Checking a page"], [at.api + 1.2, "Page accepted"],
    [at.queue - 0.2, ""], [at.queue + 0.3, "Job waiting for a slot"], [at.queue + 1.2, "Slot leased"],
    [at.worker - 0.2, "Going to a worker"], [at.worker + 0.25, "Job running"], [vault - 0.1, "Going to the database"], [vault + 0.3, "Result recorded"],
    [Infinity, ""]
  ];
  const beyond = (progress, name, reach) => progress < at[name] - reach || progress > at[name] + stops.find((stop) => stop.name === name).beats - 1 + reach;
  let scene;
  let loading = false;
  let queued = false;
  let onScreen = true;
  let keys = [];
  let message;
  let messageTimer;
  // Where to rest at each stop on the guided tour.
  let rests = [];
  // How far the career text reaches across the stage.
  let textEdge = 0;

  const stillsOnly = () => reducedMotion.matches || navigator.connection?.saveData;
  // Settle the layout before following a link into the page.
  if (stillsOnly()) root.classList.add("scene-off");

  // The demos stay folded until someone asks for them. Links to anything inside still work.
  function openBench(target) {
    const bench = target && benches.find((item) => item.contains(target));
    if (!bench || bench.open) return false;
    bench.open = true;
    return true;
  }
  const linked = (hash) => hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  function revealTarget() {
    const target = linked(location.hash);
    if (openBench(target)) target.scrollIntoView();
  }
  let followed = -1000;
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && linked(link.hash);
    if (!target) return;
    followed = performance.now();
    openBench(target);
    if (!scene || !root.classList.contains("scene-live") || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    measure();
    const { top } = target.getBoundingClientRect();
    if (Math.abs(progressAt(top + scrollY - header.offsetHeight) - progressAt(scrollY)) < 1.35) return;
    // Scrolling past every stop on the way would be a blur. Fade the text, move the page at once, and let the camera fly.
    event.preventDefault();
    fade(true);
    setTimeout(() => {
      root.style.scrollBehavior = "auto";
      if (location.hash === link.hash) target.scrollIntoView();
      else location.hash = link.hash;
      requestAnimationFrame(() => { root.style.scrollBehavior = ""; });
    }, 170);
  });
  // Back and Forward go straight to their place, without scrolling past everything in between.
  window.addEventListener("popstate", () => {
    if (performance.now() - followed < 500) return;
    root.style.scrollBehavior = "auto";
    setTimeout(() => { root.style.scrollBehavior = ""; }, 250);
  });
  window.addEventListener("hashchange", revealTarget);
  revealTarget();

  /**
   * Match scroll positions to scene progress. On a wide screen each stop's text is pinned while its part of the
   * scene plays, and the camera travels while one text hands over to the next.
   */
  function measure() {
    const top = narrow.matches ? stage.getBoundingClientRect().height + header.offsetHeight : header.offsetHeight;
    const room = innerHeight - top;
    keys = [[room * 0.05, 0]];
    rests = [];
    const { copy: careerText } = stops.find(({ name }) => name === "career");
    textEdge = narrow.matches ? 0 : careerText.offsetLeft + careerText.offsetWidth + 24;
    let beat = 0;
    let left = 0;
    for (const stop of stops) {
      const { name, track, copy, beats, bench } = stop;
      if (beat === 0) {
        stop.pin = copy.getBoundingClientRect().top + scrollY;
        beat = 1;
        continue;
      }
      const box = track.getBoundingClientRect();
      const height = copy.offsetHeight;
      let start;
      let end;
      if (narrow.matches) {
        const bounds = copy.getBoundingClientRect();
        start = bounds.top + scrollY - top - room * 0.45;
        end = Math.max(start + 160, bounds.bottom + scrollY - top - room * 0.5);
      } else {
        const { text } = copy.closest(".stop").dataset;
        const pin = height > room - 48 || text === "bottom" ? innerHeight - height - 24 : top + (room - height) / 2;
        copy.style.setProperty("--pin", pin + "px");
        stop.pin = pin;
        start = box.top + scrollY - pin;
        end = box.bottom + scrollY - parseFloat(getComputedStyle(track).paddingBottom) - height - pin;
      }
      const span = end - start;
      // On a phone, start with the first line under the stage and finish with the last line in view.
      const first = narrow.matches ? copy.getBoundingClientRect().top + scrollY - top - 14 : Math.max(start + span * 0.1, left + GONE + 160);
      left = end;
      const last = narrow.matches ? first + height + 96 - room : first;
      if (beats === 2) rests.push([name, Math.min(first, start + span * 0.3)], [name, Math.max(last, start + span * 0.74)]);
      else rests.push([name, first], ...(last - first > 40 ? [[name, last]] : []));
      keys.push([start + span * 0.04, beat]);
      if (beats === 2) {
        keys.push([start + span * 0.34, beat], [start + span * 0.68, beat + 1]);
        beat += 1;
      }
      keys.push([start + span * 0.92, beat]);
      // While a demo is open, the scene waits at that stop until the visitor has scrolled past it.
      if (bench?.open) keys.push([Math.max(end, bench.getBoundingClientRect().bottom + scrollY - top - room * 0.45), beat]);
      beat += 1;
    }
  }

  function progressAt(y) {
    if (y <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (y <= keys[i][0]) {
        const [from, a] = keys[i - 1];
        const [to, b] = keys[i];
        return a + (b - a) * ((y - from) / Math.max(1, to - from));
      }
    }
    return keys.at(-1)[1];
  }

  function describe(progress) {
    const [, text] = states.find(([until]) => progress < until);
    const attempt = scene?.attempt ?? 1;
    if (attempt === 1) return text;
    return text === "Job running" ? `Attempt ${attempt} running` : text === "Result recorded" ? `Attempt ${attempt} recorded` : text;
  }

  /**
   * On a wide screen one text leaves before the next arrives, so the scene has the whole stage while the cart travels.
   * The stage is only darkened behind the text that shows, and the readout keeps to the other side.
   */
  const GONE = 174;
  function handOver() {
    const pinned = !narrow.matches && root.classList.contains("scene-live");
    const part = (value) => Math.min(1, Math.max(0, value));
    const offsets = pinned ? stops.map(({ copy, pin }) => copy.getBoundingClientRect().top - pin) : [];
    const strength = { left: 0, right: 0, bottom: 0, wide: 0 };
    stops.forEach((stop, index) => {
      let shown = 1;
      if (pinned) {
        const offset = offsets[index];
        // Text taller than the stage is read on its way to its place, so it has to show sooner.
        const early = Math.max(50, header.offsetHeight + 24 - stop.pin);
        // It also waits until the text before it has gone.
        const free = index ? part((-offsets[index - 1] - GONE) / 150) : 1;
        shown = Math.min(1 - part((-offset - GONE + 150) / 150), 1 - part((offset - early) / 170), free);
        const side = stop.section.dataset.text ?? "left";
        strength[side] = Math.max(strength[side], shown);
      }
      if (stop.shown === shown) return;
      stop.shown = shown;
      stop.copy.style.opacity = shown === 1 ? "" : shown.toFixed(3);
      stop.copy.toggleAttribute("data-away", shown < 0.3);
    });
    for (const shade of shades) shade.style.opacity = strength[shade.dataset.shade].toFixed(3);
    const strongest = Math.max(...Object.values(strength));
    if (strongest > 0.1) readout.toggleAttribute("data-left", strength.right === strongest);
    readout.style.opacity = pinned ? part(strongest * 3 - 0.3) : "";
  }

  function update() {
    queued = false;
    const progress = progressAt(scrollY);
    const swapped = !beyond(progress, "network", 0.2) && pressed("network");
    const state = describe(progress);
    const text = (progress > at.api - 0.5 && progress < vault + 0.45 && message) || (swapped ? `Switched to ${progress < at.network + 0.5 ? "WiFi" : "LiFi"}` : state);
    if (text && readoutText.textContent !== text) readoutText.textContent = text;
    readout.hidden = !text;
    // The map follows the text on screen, so it also works without the scene.
    const middle = innerHeight * (narrow.matches ? 0.75 : 0.5);
    const current = stops.findLast(({ section }) => section.getBoundingClientRect().top < middle)?.name;
    for (const link of navLinks) {
      if (link.dataset.for.split(" ").includes(current)) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    for (const link of menuLinks) {
      if (link.hash === chapters[current]) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    handOver();
    // An open panel or text on the right runs under the map, so the map drops its label there.
    rail.toggleAttribute("data-crowded", ["right", "wide"].includes(stops.find(({ name }) => name === current)?.section.dataset.text) || benches.some((bench) => bench.open && bench.getBoundingClientRect().top < innerHeight && bench.getBoundingClientRect().bottom > 0));
    const reading = narrow.matches && benches.some((bench) => {
      const box = bench.open && bench.getBoundingClientRect();
      return box && box.top < innerHeight * 0.36 && box.bottom > innerHeight * 0.55;
    });
    root.toggleAttribute("data-reading", reading);
    if (!scene) return;
    scene.setProgress(progress);
    const climbed = progress < at.career - 0.3 ? -1 : (progress - at.career) * 4.6 + 0.4;
    for (const role of roles) role.toggleAttribute("data-passed", Number(role.dataset.point) <= climbed);
    // Reset a control once its stop is behind the visitor.
    if (beyond(progress, "network", 0.4)) press("network", false);
    const covered = benches.some((bench) => {
      const box = bench.open && bench.getBoundingClientRect();
      return box && box.top <= header.offsetHeight && box.bottom >= innerHeight;
    });
    scene.setRunning(onScreen && !covered && !reading && !document.hidden);
  }
  function queue() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }
  function remeasure() {
    measure();
    queue();
  }

  const controlFor = (name) => controls.find((button) => button.dataset.sceneAction === name);
  const pressed = (name) => controlFor(name).getAttribute("aria-pressed") === "true";
  function press(name, on) {
    if (pressed(name) === on) return;
    controlFor(name).setAttribute("aria-pressed", String(on));
    controlFor(name).textContent = toggles[name][Number(on)];
  }
  // Some controls belong to a machine the visitor has scrolled past or not reached. Take them there, then run it.
  let errand;
  function act(name) {
    if (!scene) return;
    clearTimeout(errand);
    if (!scene.ready(name)) {
      const stop = rests.filter(([stop]) => stop === "worker");
      const place = name === "worker" ? stop[0] : stop.at(-1);
      if (Math.abs(progressAt(scrollY) - (name === "worker" ? at.worker : vault)) > 0.1) scrollTo({ top: place[1], behavior: "smooth" });
      const until = performance.now() + 12000;
      const from = name === "worker" ? at.worker : vault;
      const wait = () => {
        if (scene.ready(name)) act(name);
        // Give up if the visitor goes elsewhere.
        else if (performance.now() < until && Math.abs(progressAt(scrollY) - from) < 1.3) errand = setTimeout(wait, 150);
      };
      errand = setTimeout(wait, 150);
      return;
    }
    const on = scene.act(name);
    if (toggles[name]) press(name, on);
    queue();
  }
  for (const control of controls) {
    if (control.dataset.sceneAction) control.addEventListener("click", () => act(control.dataset.sceneAction));
  }

  /** Show what an action did in the readout, and tell screen readers. */
  function announce(event) {
    message = { refused: "Duplicate refused: 409", retry: "Attempt 2 queued", late: "Late attempt 1 rejected" }[event];
    notice.textContent = message;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = undefined;
      queue();
    }, 2600);
    queue();
  }

  // Hovering or focusing a name brings up its building or platform in the scene.
  for (const item of journey.querySelectorAll("[data-point]")) {
    const { stop } = item.closest(".stop").dataset;
    const point = (index) => scene?.point(stop, index);
    item.addEventListener("pointerenter", () => point(Number(item.dataset.point)));
    item.addEventListener("focusin", () => point(Number(item.dataset.point)));
    // When the pointer leaves, a name reached by keyboard keeps its place.
    item.addEventListener("pointerleave", () => point(Number(item.parentElement.querySelector(":focus-visible")?.closest("[data-point]").dataset.point ?? -1)));
    item.addEventListener("focusout", () => point(-1));
  }
  // The dots on the career line fill as the cart climbs past each building.
  const roles = [...journey.querySelectorAll(".stop-roles [data-point]")];

  function showStills() {
    root.classList.remove("scene-live");
    root.classList.add("scene-off");
    for (const control of controls) control.hidden = true;
    scene?.setRunning(false);
    remeasure();
    openPage();
  }

  // The loading screen covers the page until the tour is ready, or until the visitor asks for the page.
  const loader = document.querySelector("#loader");
  // Reload, Back, and Forward keep the visitor's own place.
  const fresh = performance.getEntriesByType("navigation")[0]?.type === "navigate";
  const loaderStatus = loader.querySelector("#loader-status");
  const loaderPercent = loader.querySelector("#loader-percent");
  const behind = [...document.body.children].filter((element) => element !== loader);
  const steps = [[0.15, "Opening the drawing"], [0.9, "Placing the desk and the cart"], [0.98, "Fitting the parts together"], [Infinity, "Switching on the lights"]];
  // The number counts up with the pen instead of jumping ahead of it.
  let counted = 0;
  let reached = 0;
  let counting = false;
  function count() {
    counted = Math.min(reached, counted + Math.max(0.4, (reached - counted) * 0.09));
    loaderPercent.textContent = `${Math.round(counted)}%`;
    counting = counted < reached && root.classList.contains("scene-loading");
    if (counting) requestAnimationFrame(count);
  }
  function report(part) {
    loader.style.setProperty("--part", part);
    reached = part * 100;
    if (!counting) count();
    const [, text] = steps.find(([until]) => part < until);
    if (loaderStatus.textContent !== text) loaderStatus.textContent = text;
  }
  function openPage() {
    // The text above a linked section can change height while the fonts load, so land on it again before showing the page.
    const target = root.classList.contains("scene-loading") && fresh && linked(location.hash);
    if (target) target.scrollIntoView();
    root.classList.remove("scene-loading");
    for (const element of behind) element.inert = false;
  }
  if (root.classList.contains("scene-loading")) {
    for (const element of behind) element.inert = true;
    loader.querySelector("#loader-skip").addEventListener("click", openPage);
    setTimeout(openPage, 15000);
  }

  async function start() {
    if (!window.JourneyScene || reducedMotion.matches) return;
    try {
      scene ??= await window.JourneyScene.mount(canvas, {
        onPick(name) {
          if (name !== "cart") act(name);
          else if (progressAt(scrollY) < 0.7) document.querySelector("#start-tour").click();
        },
        onHover(name) { canvas.style.cursor = name ? "pointer" : ""; },
        onEvent: announce,
        // Marks the name whose platform is on the stage.
        onShow(stop, index) {
          for (const item of journey.querySelectorAll(`[data-stop="${stop}"] [data-point]`)) item.toggleAttribute("data-shown", Number(item.dataset.point) === index);
        },
        // Keeps each name above its building.
        onTags(points, strength, current) {
          tags.style.opacity = strength;
          points.forEach(([x, y], index) => {
            tags.children[index].style.translate = `${x}px ${y}px`;
            tags.children[index].toggleAttribute("data-current", index === current);
            // A name waits until its building is up, and stays off the text.
            tags.children[index].hidden = index > current || x < textEdge;
          });
        },
        onProgress: (part) => report(0.15 + part * 0.85),
        onLost: showStills,
        onFlight: fade,
        from: progressAt(scrollY)
      });
    } catch {
      showStills();
      return;
    }
    for (const control of controls) control.hidden = false;
    root.classList.remove("scene-off");
    root.classList.add("scene-live");
    measure();
    scene.settle(progressAt(scrollY));
    update();
    report(1);
    // Let the pen finish the drawing before the lines give way to the real thing.
    setTimeout(openPage, 550);
  }

  function load() {
    if (loading) return;
    if (stillsOnly()) {
      showStills();
      return;
    }
    loading = true;
    const script = document.createElement("script");
    script.src = "journey-scene.js";
    script.addEventListener("load", () => {
      report(0.15);
      start();
    });
    script.addEventListener("error", showStills);
    document.head.append(script);
  }

  measure();
  update();
  window.addEventListener("scroll", queue, { passive: true });
  document.addEventListener("visibilitychange", queue);
  const sizes = new ResizeObserver(remeasure);
  for (const element of [journey, ...benches, ...stops.map(({ copy }) => copy)]) sizes.observe(element);
  window.addEventListener("resize", remeasure);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    queue();
  }).observe(stage);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) showStills();
    else if (scene) start();
    else load();
  });
  load();

  // The guided tour scrolls from stop to stop and waits at each one long enough to read it. Scrolling by hand pauses it.
  const tour = document.querySelector("#tour");
  const tourText = tour.querySelector("#tour-text");
  const tourToggle = tour.querySelector("#tour-toggle");
  const labels = Object.fromEntries(navLinks.flatMap((link) => link.dataset.for.split(" ").map((name) => [name, link.textContent])));
  let leg = 0;
  let ride = 0;
  let expected = 0;
  let wait;

  function holdTour() {
    cancelAnimationFrame(ride);
    ride = 0;
    wait?.pause();
    tourToggle.textContent = "Resume";
  }
  function goTo(index) {
    wait?.cancel();
    wait = undefined;
    cancelAnimationFrame(ride);
    if (index >= rests.length) {
      endTour();
      return;
    }
    leg = index;
    tourToggle.textContent = "Pause";
    const [name] = rests[leg];
    const names = [...new Set(rests.map(([stop]) => stop))];
    const text = `${names.indexOf(name) + 1} of ${names.length}: ${labels[name]}`;
    if (tourText.textContent !== text) tourText.textContent = text;
    const from = scrollY;
    const began = performance.now();
    const seconds = Math.min(4.4, Math.max(1.2, Math.abs(rests[leg][1] - from) / innerHeight * 2.6));
    const glide = (now) => {
      const way = Math.min(1, Math.max(0, (now - began) / 1000 / seconds));
      expected = from + (rests[leg][1] - from) * way * way * (3 - 2 * way);
      scrollTo({ top: expected, behavior: "instant" });
      if (way < 1) {
        ride = requestAnimationFrame(glide);
        return;
      }
      ride = 0;
      const words = stops.find((stop) => stop.name === name).copy.innerText.split(/\s+/).length;
      const share = rests.filter(([stop]) => stop === name).length;
      wait = tour.querySelector("#tour-time").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: Math.min(8, Math.max(3, words / 4.6 / share)) * 1000, fill: "forwards" });
      wait.onfinish = () => goTo(leg + 1);
    };
    ride = requestAnimationFrame(glide);
  }
  function endTour() {
    if (tour.hidden) return;
    holdTour();
    wait?.cancel();
    wait = undefined;
    // Keep the keyboard where the visitor is on the page.
    if (tour.contains(document.activeElement)) {
      const heading = stops.find(({ name }) => name === rests[leg][0]).copy.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    tour.hidden = true;
  }
  document.querySelector("#start-tour").addEventListener("click", (event) => {
    if (reducedMotion.matches || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    tour.hidden = false;
    goTo(0);
    tourToggle.focus({ preventScroll: true });
  });
  tourToggle.addEventListener("click", () => {
    if (ride || wait?.playState === "running") holdTour();
    else if (wait && Math.abs(scrollY - expected) < 40) {
      wait.play();
      tourToggle.textContent = "Pause";
    } else {
      const next = rests.findIndex(([, y]) => y > scrollY - 40);
      goTo(next < 0 ? rests.length - 1 : next);
    }
  });
  tour.querySelector("#tour-next").addEventListener("click", () => goTo(leg + 1));
  tour.querySelector("#tour-end").addEventListener("click", endTour);
  const takeOver = (event) => {
    if (tour.hidden || tourToggle.textContent === "Resume") return;
    if (event.type === "keydown" && (!["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key) || (event.key === " " && tour.contains(event.target)))) return;
    if (event.type === "click" && !event.target.closest("a, summary, [data-case], #chat-open")) return;
    holdTour();
  };
  for (const type of ["wheel", "touchmove", "keydown"]) window.addEventListener(type, takeOver, { passive: true });
  document.addEventListener("click", (event) => { if (!event.target.closest("#start-tour")) takeOver(event); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !document.querySelector("dialog:modal")) endTour(); });
})();
