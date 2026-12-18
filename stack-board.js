"use strict";

(() => {
  const board = document.querySelector(".stack-board");
  const canvas = board.querySelector(".stack-traces");
  const context = canvas.getContext("2d");
  const processor = board.querySelector(".stack-processor");
  const tooltip = board.querySelector(".stack-tooltip");
  const chips = [...board.querySelectorAll(".stack-chip")];
  const compact = matchMedia("(max-width: 760px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let routes = new Map();
  let lanes = [];
  let pulses = [];
  let nextBurstAt = 0;
  let traces = new Path2D();
  let hovered;
  let pinned;
  let litChips = new Set();
  let labeledChip;
  let visible = false;
  let frame = 0;
  let width;
  let height;

  function scheduleDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function bevel(points) {
    const corners = points.slice(1, -1).flatMap(([x, y], i) => {
      const before = points[i];
      const after = points[i + 2];
      const incoming = Math.hypot(before[0] - x, before[1] - y);
      const outgoing = Math.hypot(after[0] - x, after[1] - y);
      const cut = Math.min(8, incoming / 2, outgoing / 2);
      if (!cut) return [[x, y]];
      return [before, after].map(([px, py], j) => {
        const ratio = cut / (j === 0 ? incoming : outgoing);
        return [x + (px - x) * ratio, y + (py - y) * ratio];
      });
    });
    return [points[0], ...corners, points.at(-1)];
  }

  function measure() {
    const bounds = canvas.getBoundingClientRect();
    const hub = processor.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.lineJoin = "round";
    context.lineCap = "round";

    routes = new Map();
    lanes = Array.from({ length: 4 }, () => ({ routes: [], remaining: [], last: null }));
    pulses = [];
    nextBurstAt = 0;
    const routedBySide = [0, 0];
    traces = new Path2D();
    for (const chip of chips) {
      const group = chip.closest(".stack-bank").getBoundingClientRect();
      const rect = chip.getBoundingClientRect();
      const center = compact.matches ? bounds.left + width / 2 : hub.left + hub.width / 2;
      const left = group.right < center;
      const side = left ? 0 : 1;
      const branch = routedBySide[side]++ % 2;
      const direction = left ? 1 : -1;
      const hubX = left ? hub.left : hub.right;
      const groupX = left ? group.right : group.left;
      const bus = compact.matches
        ? groupX + direction * (branch ? 7 : 2.5)
        : (hubX + groupX) / 2 + direction * (branch ? 4 : -4);
      const x = rect.left + rect.width / 2;
      const y = rect.bottom;
      const start = hub.top + hub.height / 2 + (branch ? 14 : -14);
      const portX = hub.left + hub.width / 2 - direction * (branch ? 20 : 8);
      const bendY = hub.bottom + (branch ? 13 : 8);
      const origin = compact.matches
        ? [[portX, hub.bottom], [portX, bendY], [bus, bendY]]
        : [[hubX, start], [bus, start]];
      const points = bevel([...origin, [bus, y + 5], [x, y + 5], [x, y]]).map(([px, py]) => [px - bounds.left, py - bounds.top]);
      traces.moveTo(...points[0]);
      let length = 0;
      const segments = [];
      for (let i = 1; i < points.length; i++) {
        const from = points[i - 1];
        const to = points[i];
        const distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
        if (!distance) continue;
        segments.push({ from, to, distance, start: length });
        length += distance;
        traces.lineTo(...to);
      }
      const route = { chip, segments, length };
      routes.set(chip, { ...route, labelX: x - bounds.left, labelY: rect.top - bounds.top });
      lanes[side * 2 + branch].routes.push(route);
    }
    labeledChip = null;
    scheduleDraw();
  }

  function strokeRoute(route, start, end, color, lineWidth, glow = 0) {
    context.beginPath();
    for (const segment of route.segments) {
      const first = Math.max(0, (start - segment.start) / segment.distance);
      const last = Math.min(1, (end - segment.start) / segment.distance);
      if (first >= last) continue;
      const [x, y] = segment.from;
      const dx = segment.to[0] - x;
      const dy = segment.to[1] - y;
      context.moveTo(x + dx * first, y + dy * first);
      context.lineTo(x + dx * last, y + dy * last);
    }
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.shadowColor = "#baf35b";
    context.shadowBlur = glow;
    context.stroke();
    context.shadowBlur = 0;
  }

  const pulseLinger = 560;

  function startBurst(time) {
    pulses = lanes.map((lane) => {
      if (!lane.remaining.length) lane.remaining = [...lane.routes];
      let index = Math.floor(Math.random() * lane.remaining.length);
      if (lane.remaining.length > 1 && lane.remaining[index] === lane.last) {
        index = (index + 1) % lane.remaining.length;
      }
      const [route] = lane.remaining.splice(index, 1);
      const travel = Math.max(3400, route.length * (13 + Math.random() * 5));
      lane.last = route;
      return { route, start: time, travel, trail: 37 + Math.random() * 23 };
    });
    nextBurstAt = time + Math.max(...pulses.map(({ travel }) => travel)) + pulseLinger + 450 + Math.random() * 1400;
  }

  function drawPulse({ route, start, travel, trail }, time, nextLit) {
    const elapsed = time - start;
    if (elapsed >= travel + pulseLinger) return;
    const progress = Math.min(1, elapsed / travel);
    const end = route.length * progress;
    if (progress === 1) nextLit.add(route.chip);
    context.globalAlpha = 1 - Math.max(0, elapsed - travel) / pulseLinger;
    strokeRoute(route, Math.max(0, end - trail), end, "#a9d961", 2, 8);
    strokeRoute(route, Math.max(0, end - 11), end, "#e1ff9e", 2.5, 10);
    context.globalAlpha = 1;
  }

  function draw(time) {
    frame = 0;
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    context.strokeStyle = "#70895154";
    context.lineWidth = 1;
    context.stroke(traces);

    const nextLit = new Set();
    const focused = board.querySelector(".stack-chip:focus-visible");
    const selected = routes.get(hovered || focused || pinned);
    if (selected?.chip !== labeledChip) {
      labeledChip = selected?.chip;
      tooltip.hidden = !selected;
      if (selected) {
        tooltip.textContent = selected.chip.textContent.trim();
        tooltip.style.top = `${selected.labelY}px`;
        const margin = tooltip.offsetWidth / 2 + 6;
        tooltip.style.left = `${Math.max(margin, Math.min(width - margin, selected.labelX))}px`;
      }
    }
    if (selected) {
      strokeRoute(selected, 0, selected.length, "#9fcd5c", 1.5, 7);
      nextLit.add(selected.chip);
    }
    if (!reducedMotion.matches && visible && !document.hidden) {
      if (time >= nextBurstAt) startBurst(time);
      for (const pulse of pulses) drawPulse(pulse, time, nextLit);
      scheduleDraw();
    }
    for (const chip of litChips) if (!nextLit.has(chip)) chip.removeAttribute("data-powered");
    for (const chip of nextLit) if (!litChips.has(chip)) chip.setAttribute("data-powered", "");
    litChips = nextLit;
  }

  board.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = board.getBoundingClientRect();
    board.style.setProperty("--stack-x", `${event.clientX - rect.left}px`);
    board.style.setProperty("--stack-y", `${event.clientY - rect.top}px`);
    board.setAttribute("data-hover", "");
    hovered = event.target.closest(".stack-chip");
    scheduleDraw();
  });
  board.addEventListener("pointerleave", () => {
    board.removeAttribute("data-hover");
    hovered = null;
    scheduleDraw();
  });
  board.addEventListener("click", (event) => {
    const chip = event.target.closest(".stack-chip");
    if (!chip) return;
    const current = pinned === chip ? null : chip;
    pinned?.setAttribute("aria-pressed", "false");
    current?.setAttribute("aria-pressed", "true");
    pinned = current;
    scheduleDraw();
  });
  board.addEventListener("focusin", scheduleDraw);
  board.addEventListener("focusout", scheduleDraw);
  reducedMotion.addEventListener("change", scheduleDraw);
  document.addEventListener("visibilitychange", scheduleDraw);
  new ResizeObserver(measure).observe(board);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scheduleDraw();
  }).observe(board);
})();
