"use strict";

const portfolioDropdowns = new WeakMap();
let openDropdown = null;

function syncDropdown(select) {
  const dropdown = portfolioDropdowns.get(select);
  if (!dropdown) return;
  dropdown.value.textContent = select.selectedOptions[0]?.label || "Choose an option";
  dropdown.options.forEach((option, index) => {
    option.setAttribute("aria-selected", String(index === select.selectedIndex));
  });
}

function dropdownTarget(control) {
  return portfolioDropdowns.get(control)?.trigger || control;
}

function closeDropdown() {
  if (!openDropdown) return;
  const { trigger, popup } = openDropdown;
  openDropdown = null;
  trigger.setAttribute("aria-expanded", "false");
  trigger.removeAttribute("aria-activedescendant");
  popup.hidePopover();
}

function positionDropdown(dropdown) {
  const { trigger, popup } = dropdown;
  const bounds = trigger.getBoundingClientRect();
  const gutter = 8;
  const spaceBelow = innerHeight - bounds.bottom - 2 * gutter;
  const spaceAbove = bounds.top - 2 * gutter;
  if (bounds.bottom <= 0 || bounds.top >= innerHeight || bounds.width === 0) {
    closeDropdown();
    return;
  }

  const wantedHeight = Math.min(popup.scrollHeight + 2, 240);
  const opensUp = spaceBelow < wantedHeight && spaceAbove > spaceBelow;
  const available = opensUp ? spaceAbove : spaceBelow;
  const width = Math.min(Math.max(bounds.width, 155), innerWidth - 2 * gutter);
  popup.style.width = width + "px";
  popup.style.left = Math.max(gutter, Math.min(bounds.left, innerWidth - width - gutter)) + "px";
  popup.style.maxHeight = Math.max(40, Math.min(available, 240)) + "px";
  popup.style.top = opensUp ? "auto" : (bounds.bottom + 5) + "px";
  popup.style.bottom = opensUp ? (innerHeight - bounds.top + 5) + "px" : "auto";
}

function highlightDropdown(dropdown, index) {
  const { options, trigger, popup } = dropdown;
  options[dropdown.highlight]?.removeAttribute("data-active");
  dropdown.highlight = (index + options.length) % options.length;
  const option = options[dropdown.highlight];
  option.setAttribute("data-active", "");
  trigger.setAttribute("aria-activedescendant", option.id);

  const optionBounds = option.getBoundingClientRect();
  const popupBounds = popup.getBoundingClientRect();
  if (optionBounds.top < popupBounds.top) popup.scrollTop -= popupBounds.top - optionBounds.top;
  if (optionBounds.bottom > popupBounds.bottom) popup.scrollTop += optionBounds.bottom - popupBounds.bottom;
}

function showDropdown(dropdown, index = dropdown.select.selectedIndex) {
  closeDropdown();
  openDropdown = dropdown;
  dropdown.trigger.focus({ preventScroll: true });
  dropdown.trigger.setAttribute("aria-expanded", "true");
  dropdown.popup.showPopover();
  positionDropdown(dropdown);
  if (openDropdown === dropdown) highlightDropdown(dropdown, Math.max(0, index));
}

function chooseDropdownOption(dropdown, index) {
  const { select } = dropdown;
  const previous = select.selectedIndex;
  select.selectedIndex = index;
  syncDropdown(select);
  closeDropdown();
  if (index !== previous) {
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function handleDropdownKey(event, dropdown) {
  const { select } = dropdown;
  const key = event.key;
  const expanded = openDropdown === dropdown;

  if (key === "Tab") {
    closeDropdown();
    return;
  }
  if (key === "Escape" && expanded) {
    event.preventDefault();
    event.stopPropagation();
    closeDropdown();
    return;
  }
  if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
    event.preventDefault();
    const current = expanded ? dropdown.highlight : select.selectedIndex;
    const next = key === "Home" ? 0 : key === "End" ? dropdown.options.length - 1 :
      expanded ? current + (key === "ArrowDown" ? 1 : -1) : current;
    if (expanded) highlightDropdown(dropdown, next);
    else showDropdown(dropdown, next);
    return;
  }
  if (key === "Enter" || key === " ") {
    event.preventDefault();
    if (expanded) chooseDropdownOption(dropdown, dropdown.highlight);
    else showDropdown(dropdown);
    return;
  }
  if (key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
    const options = dropdown.options;
    const current = expanded ? dropdown.highlight : select.selectedIndex;
    const match = options.findIndex((_, offset) => {
      const index = (current + offset + 1) % options.length;
      return options[index].textContent.toLowerCase().startsWith(key.toLowerCase());
    });
    if (match === -1) return;
    event.preventDefault();
    const index = (current + match + 1) % options.length;
    if (expanded) highlightDropdown(dropdown, index);
    else showDropdown(dropdown, index);
  }
}

function enhanceDropdowns(root) {
  for (const select of root.querySelectorAll("select")) {
    if (portfolioDropdowns.has(select)) continue;
    const container = document.createElement("span");
    container.className = "portfolio-dropdown";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.id = select.id + "-control";
    trigger.dataset.dropdownControl = "";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    const value = document.createElement("span");
    value.id = select.id + "-value";
    const chevron = document.createElement("span");
    chevron.className = "dropdown-chevron";
    chevron.setAttribute("aria-hidden", "true");
    trigger.append(value, chevron);

    const popup = document.createElement("div");
    popup.id = select.id + "-choices";
    popup.className = "dropdown-options";
    popup.setAttribute("popover", "manual");
    popup.setAttribute("role", "listbox");
    trigger.setAttribute("aria-controls", popup.id);

    const label = select.labels[0];
    if (label) {
      label.htmlFor = trigger.id;
      label.id ||= select.id + "-label";
    }
    trigger.setAttribute("aria-labelledby", [label?.id, value.id].filter(Boolean).join(" "));
    popup.setAttribute("aria-labelledby", label?.id || value.id);

    const options = [...select.options].map((item, index) => {
      const option = document.createElement("div");
      option.id = popup.id + "-" + index;
      option.setAttribute("role", "option");
      option.textContent = item.label;
      option.addEventListener("pointermove", () => highlightDropdown(dropdown, index));
      option.addEventListener("click", () => chooseDropdownOption(dropdown, index));
      return option;
    });

    const dropdown = { select, trigger, value, popup, options, highlight: -1 };
    portfolioDropdowns.set(select, dropdown);
    popup.append(...options);
    select.before(container);
    select.hidden = true;
    container.append(trigger, select, popup);
    syncDropdown(select);

    trigger.addEventListener("click", () => {
      if (openDropdown === dropdown) closeDropdown();
      else showDropdown(dropdown);
    });
    trigger.addEventListener("keydown", (event) => handleDropdownKey(event, dropdown));
    popup.addEventListener("mousedown", (event) => event.preventDefault());
    select.addEventListener("change", () => syncDropdown(select));
  }
}

function dismissDropdownOutside(event) {
  if (!openDropdown) return;
  const { trigger, popup } = openDropdown;
  if (!trigger.contains(event.target) && !popup.contains(event.target)) closeDropdown();
}

document.addEventListener("pointerdown", dismissDropdownOutside);
document.addEventListener("focusin", dismissDropdownOutside);
window.addEventListener("resize", () => {
  if (openDropdown) positionDropdown(openDropdown);
});
window.addEventListener("scroll", (event) => {
  if (openDropdown && !openDropdown.popup.contains(event.target)) positionDropdown(openDropdown);
}, { capture: true, passive: true });
