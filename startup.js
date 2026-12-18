"use strict";

(() => {
  const loader = document.querySelector("#startup-loader");
  const root = document.documentElement;
  if (window.location.hash || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  try {
    const sessionKey = "yashik-portfolio-intro-seen";
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, "1");
  } catch {
    // The intro still works when session storage is unavailable.
  }

  const lines = [
    "Engineering from interface to infrastructure.",
    "Building tools that take a draft all the way to production.",
    "Tracing a user action from the UI to the database.",
    "Building reliable workers for long-running jobs.",
    "Designing APIs around the way people work.",
    "Connecting checkout to the systems behind it.",
    "Carrying workspace context from the interface to the query.",
    "Turning visual edits into published pages."
  ];

  let previous = -1;
  try {
    previous = Number.parseInt(localStorage.getItem("yashik-portfolio-startup-line"), 10);
  } catch {
    // Private browsing can restrict storage.
  }
  const next = previous >= 0 && previous < lines.length
    ? (previous + 1) % lines.length
    : Math.floor(Math.random() * lines.length);
  try {
    localStorage.setItem("yashik-portfolio-startup-line", String(next));
  } catch {
    // The intro can still pick a line on this visit.
  }

  document.querySelector("#startup-line").textContent = lines[next];
  root.setAttribute("data-startup", "");
  loader.hidden = false;

  const started = performance.now();
  let drawingFrame;
  const introTimer = window.setTimeout(dismiss, 950);

  function dismiss() {
    if (loader.classList.contains("startup-leaving")) return;
    clearTimeout(introTimer);
    cancelAnimationFrame(drawingFrame);
    document.removeEventListener("keydown", dismissOnEscape);
    document.removeEventListener("focusin", dismiss);
    loader.classList.add("startup-leaving");
    loader.inert = true;

    window.setTimeout(() => {
      loader.hidden = true;
      root.removeAttribute("data-startup");
      document.dispatchEvent(new Event("portfolio:ready"));
    }, 180);
  }

  function dismissOnEscape(event) {
    if (event.key === "Escape") dismiss();
  }

  document.addEventListener("keydown", dismissOnEscape);
  document.addEventListener("focusin", dismiss);

  const canvas = document.querySelector("#startup-doodle");
  const context = canvas.getContext("2d");
  if (!context) return;

  const width = canvas.width;
  const height = canvas.height;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  context.lineJoin = "round";
  context.lineCap = "round";

  const palette = getComputedStyle(root);
  const color = (variable) => palette.getPropertyValue(variable).trim();
  const ink = color("--ink");
  const muted = color("--muted");
  const paper = color("--paper");
  const green = color("--green");
  const lime = color("--lime");
  const accentInk = color("--on-accent");

  const wires = [
    [[32, 66], [78, 65], [98, 87], [136, 87]],
    [[54, 128], [88, 128], [108, 108], [138, 108]],
    [[224, 79], [263, 79], [285, 55], [325, 54]],
    [[223, 104], [252, 104], [274, 126], [311, 126]]
  ];

  function line(points) {
    context.beginPath();
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.stroke();
  }

  function render(frame) {
    context.clearRect(0, 0, width, height);
    context.strokeStyle = muted;
    context.lineWidth = 1.6;
    for (const points of wires) line(points);

    context.strokeStyle = green;
    context.lineWidth = 2.7;
    context.setLineDash([2, 38]);
    context.lineDashOffset = -(frame - started) / 20;
    for (const points of wires) line(points);
    context.setLineDash([]);

    context.lineWidth = 1.9;
    for (const [x, y] of [wires[0][0], wires[1][0], wires[2].at(-1), wires[3].at(-1)]) {
      context.beginPath();
      context.arc(x, y, 4.1, 0, Math.PI * 2);
      context.fillStyle = paper;
      context.fill();
      context.stroke();
    }

    context.save();
    context.translate(180, 94);
    context.rotate(-.055);
    context.strokeStyle = ink;
    for (const pin of [-26, -9, 9, 26]) {
      line([[pin, -45], [pin - 1, -55]]);
      line([[pin, 45], [pin + 1, 55]]);
      line([[-45, pin], [-55, pin + 1]]);
      line([[45, pin], [55, pin - 1]]);
    }
    context.beginPath();
    context.roundRect(-46, -45, 92, 90, 12);
    context.fillStyle = paper;
    context.fill();
    context.stroke();
    context.beginPath();
    context.roundRect(-30, -27, 60, 54, 7);
    context.fillStyle = lime;
    context.fill();
    context.strokeStyle = accentInk;
    context.lineWidth = 2.2;
    line([[-9, -8], [-18, 0], [-9, 8]]);
    line([[9, -8], [18, 0], [9, 8]]);
    line([[5, -12], [-4, 12]]);
    context.restore();

    context.strokeStyle = green;
    context.lineWidth = 1.6;
    line([[70, 33], [70, 47]]);
    line([[63, 39], [77, 41]]);
    line([[290, 146], [291, 159]]);
    line([[284, 153], [298, 152]]);
    line([[106, 147], [113, 141]]);
    line([[108, 154], [118, 146]]);
    drawingFrame = requestAnimationFrame(render);
  }

  render(started);
})();
