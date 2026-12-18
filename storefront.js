"use strict";

const storefrontDefaults = Object.freeze({
  brand: "ALDER / LIGHT",
  eyebrow: "STUDIO COLLECTION",
  title: "Light, softly drawn.",
  description: "Sculptural lighting for the everyday.",
  cta: "Request a quote",
  palette: "rose",
  spacing: "balanced",
  scale: "standard",
  layout: "right",
  crop: "fill",
  buttonStyle: "solid"
});

const storefrontTextLimits = {
  brand: 24,
  eyebrow: 32,
  title: 40,
  description: 110,
  cta: 24
};

const storefrontOptions = {
  palette: ["rose", "linen", "night"],
  spacing: ["compact", "balanced", "airy"],
  scale: ["small", "standard", "large"],
  layout: ["right", "left"],
  crop: ["fill", "center", "full"],
  buttonStyle: ["solid", "outline"]
};

function storefrontContent(values) {
  const content = { ...storefrontDefaults };
  for (const [key, limit] of Object.entries(storefrontTextLimits)) {
    content[key] = values[key]?.trim().slice(0, limit) || storefrontDefaults[key];
  }
  for (const [key, options] of Object.entries(storefrontOptions)) {
    if (options.includes(values[key])) content[key] = values[key];
  }
  return content;
}

function renderStorefront(shop, content) {
  for (const copy of shop.querySelectorAll("[data-shop-text]")) {
    copy.textContent = content[copy.dataset.shopText];
  }
  for (const key of ["palette", "spacing", "scale", "crop", "buttonStyle"]) {
    shop.dataset[key] = content[key];
  }
  shop.querySelector("[data-shop-layout]").dataset.shopLayout = content.layout;
}

function resetQuote(shop) {
  const status = shop.querySelector("[data-quote-status]");
  status.textContent = "";
  status.hidden = true;
}

function renderCatalogue(shop, catalogue) {
  const label = shop.querySelector("[data-shop-availability]");
  label.textContent = catalogue === "preorder" ? "Catalogue · Available to preorder" : "Catalogue · In stock";
}

function connectQuote(shop) {
  shop.querySelector("[data-quote-button]").addEventListener("click", () => {
    const status = shop.querySelector("[data-quote-status]");
    const name = shop.dataset.productName;
    status.hidden = false;
    status.textContent = "Sample quote requested for " + name + ". No request was sent.";
  });
}

for (const shop of document.querySelectorAll("[data-storefront]")) {
  connectQuote(shop);
  if (shop.hasAttribute("data-release")) {
    const renderRelease = () => {
      const release = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
      renderStorefront(shop, storefrontContent(release));
      renderCatalogue(shop, new URLSearchParams(location.search).get("catalogue"));
      resetQuote(shop);
    };
    window.addEventListener("hashchange", renderRelease);
    renderRelease();
  }
}
