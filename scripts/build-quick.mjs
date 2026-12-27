// Builds quick.html: everything on the site as one plain page that prints well, with no 3D.
import { readFile, writeFile } from "node:fs/promises";
import { parse } from "node-html-parser";

export async function buildQuickView(root, output) {
  const page = parse(await readFile(new URL("index.html", root), "utf8"));
  const content = await readFile(new URL("content.js", root), "utf8");
  const { cases, platformServices } = new Function(content + "\nreturn { cases, platformServices };")();
  const get = (selector, from = page) => {
    const element = from.querySelector(selector);
    if (!element) throw new Error("quick.html: index.html no longer has " + selector);
    return element;
  };
  const inner = (selector, from) => get(selector, from).innerHTML.trim();

  /** Drop what only works in the interactive page, and turn dialog buttons into links down this page. */
  function plain(html) {
    const part = parse(html);
    for (const extra of part.querySelectorAll("[data-scene-action], .scene-control, picture, .bench, .case-demo, .case-footer:has([data-close-case-link]), .job-dot")) extra.remove();
    for (const button of part.querySelectorAll("[data-case]")) {
      const label = button.getAttribute("aria-label");
      button.replaceWith(`<a href="#case-${button.getAttribute("data-case")}"${label ? ` aria-label="${label}"` : ""}>${button.innerHTML} <span aria-hidden="true">↓</span></a>`);
    }
    // Links into the interactive demos go back to the main page.
    for (const link of part.querySelectorAll('a[href="#builder"], a[href="#trace-lab"], a[href="#replay-retry"]')) link.setAttribute("href", "./" + link.getAttribute("href"));
    for (const group of part.querySelectorAll(".stop-actions")) if (!group.textContent.trim()) group.remove();
    return part.toString();
  }

  const projects = ["ui", "network", "api", "queue", "worker"];
  const stops = projects.map((name) => get(`.stop[data-stop="${name}"]`));
  const work = stops.map((stop) => {
    const id = stop.querySelector("#vsb, #research")?.id ?? stop.id;
    return `<article id="${id}">${plain(inner(".stop-copy", stop))}</article>`;
  }).join("\n").replaceAll(/<(\/?)h3/g, "<$1h4").replaceAll(/<(\/?)h2/g, "<$1h3");

  const roles = page.querySelectorAll(".timeline-list > li").map((role) => {
    const text = (selector) => inner(selector, role);
    return `<article id="${role.id}" class="role"><p class="when">${text(".timeline-date")}</p><div><h3>${text("h3")}</h3><p class="where">${text(".timeline-organization")}</p><p>${text(".experience-summary")}</p>${plain(text(".experience-detail"))}</div></article>`;
  }).join("\n");

  const demote = (html) => html.replaceAll(/<(\/?)h4/g, "<$1h5").replaceAll(/<(\/?)h3/g, "<$1h4");
  const groupIds = { "client-title": "client-work", "personal-title": "personal-work", "platform-tools-title": "workspace-tools" };
  const groups = page.querySelectorAll(".job-group").map((group) => {
    const jobs = group.querySelectorAll(".client, .job-list > li").map((job) => {
      for (const image of job.querySelectorAll("img, svg")) image.remove();
      return `<article${job.id ? ` id="${job.id}"` : ""}>${plain(job.innerHTML)}</article>`;
    });
    return `<section id="${groupIds[group.getAttribute("aria-labelledby")]}"><h3>${inner("h3", group)}</h3><div class="pairs">${jobs.join("\n")}</div></section>`;
  }).join("\n");

  const services = Object.values(platformServices).map(([name, role, detail]) => `<div><dt>${name}, ${role}</dt><dd>${detail}</dd></div>`).join("");
  const skills = page.querySelectorAll(".stack-bank").map((bank) => `<div><dt>${inner("h3", bank)}</dt><dd>${bank.querySelectorAll(".sr-only").map((skill) => skill.innerHTML).join(", ")}</dd></div>`).join("");
  const studies = Object.entries(cases).map(([id, { name, type, intro, body }]) => `<details id="case-${id}"><summary><h3>${name}</h3> <span>${type}</span></summary><p>${intro}</p>${plain(demote(body)).replaceAll("<details ", "<div ").replaceAll("</details>", "</div>").replaceAll("<summary>", "<h4>").replaceAll("</summary>", "</h4>")}</details>`).join("\n");
  const contact = inner(".contact-links").replace(/<a href="quick\.html">.*?<\/a>\s*/s, "");

  await writeFile(new URL("quick.html", output), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Yashik Garg · Quick view</title>
  <meta name="description" content="Yashik Garg’s work, experience, skills, and case studies on one plain page.">
  <meta name="theme-color" content="#101a22">
  <link rel="canonical" href="https://yashik.is-a.dev/">
  <link rel="icon" href="assets/mark-48.png?v=3" sizes="48x48" type="image/png">
  <link rel="icon" href="assets/mark.svg?v=3" sizes="any" type="image/svg+xml">
  <link rel="apple-touch-icon" href="assets/mark-180.png?v=3">
  <link rel="stylesheet" href="quick.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header>
    <div>
      <h1>Yashik Garg</h1>
      <p class="lede">${inner(".hero-role")}. ${inner(".hero-line")} ${inner(".hero-description")}</p>
    </div>
    <address>
      <a href="${get(".email-link").getAttribute("href")}">${get(".email-link").childNodes[0].text.trim()}</a>
      <a href="${get(".phone-link").getAttribute("href")}">${get(".phone-link").childNodes[0].text.trim()}</a>
      ${contact}
    </address>
  </header>
  <nav aria-label="On this page"><a href="./">Full details</a><a href="#about">About</a><a href="#experience">Experience</a><a href="#work">Projects</a><a href="#other-projects">Other projects</a><a href="#skills">Skills</a><a href="#cases">Case studies</a></nav>
  <main id="main">
    <section id="about"><h2>About</h2>${plain(inner("#about .stop-copy").replace(/<h2.*?<\/h2>/s, "").replace(/<div class="stop-actions">.*?<\/div>/s, ""))}</section>
    <section id="experience"><h2>Experience</h2>
${roles}
      <section id="leadership"><h3>${inner("#leadership-title")}</h3><dl class="facts">${inner("#leadership .stop-facts")}</dl></section>
    </section>
    <section id="work"><h2>Selected projects</h2><div class="pairs">
${work}
    </div></section>
    <section id="other-projects"><h2>Other projects</h2>
      <section id="workspace-platform"><h3>${inner("#platform-title")}</h3><p>${inner(".platform-copy > p")}</p><dl class="terms">${services}</dl></section>
${groups}
    </section>
    <section id="skills"><h2>Skills</h2><dl class="terms">${skills}</dl>
      <h3 id="credentials-title">Certifications</h3><ul class="plain">${inner(".credentials ul").replaceAll("</strong><span>", "</strong>, <span>")}</ul>
    </section>
    <section id="off-the-record"><h2>Off the Record</h2><p>${inner("#off-the-record .stop-lede")} The player and training log are on the <a href="./#off-the-record">main page</a>.</p></section>
    <section id="cases"><h2>Case studies</h2><p>Open one to read it. They all print.</p>
${studies}
    </section>
  </main>
  <script>
    // A link to a case study opens it.
    const open = () => { const study = document.getElementById(location.hash.slice(1)); if (study?.matches("details")) study.open = true; };
    addEventListener("hashchange", open);
    open();
    // Browsers that cannot print closed details get them opened.
    addEventListener("beforeprint", () => { for (const study of document.querySelectorAll("details")) study.open = true; });
  </script>
</body>
</html>
`);
}
